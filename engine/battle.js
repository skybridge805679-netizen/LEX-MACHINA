'use strict';
// 턴제 전투 — 문제 = 몬스터(docs/배틀-설계.md, docs/엔진-설계.md §7).
//  무대 가운데 몬스터, 아래 명령 창 · 작업대 · 파티(상철 HP, 오르페이아 SYNC). 왼쪽 위 「적 정보」 = 문제(의뢰문)와 그림.
//  페이즈(= 장벽·HP 칸)
//   input  : 잡몹 — 【공격】 값 + 단위를 직접 넣는다(현실 계산기). 단위도 맞아야 명중
//   spell  : 술식 장벽 — 【영창】 패에서 카드 → 술식진의 기호 자리에 「값 조각」(스캔한 값·앞 영창의 결과)을 끼워 조립 → 계산기로 결과 → 발동
//   ox     : 진위 공방 — 몬스터가 외는 진술을 【판별】: 참이면 공명, 거짓이면 반박
//   choice : 약점 찌르기 — 몬스터 몸에 뜬 약점(보기)을 골라 【일격】(네임드 = 실전 기출, 보스의 마지막 일격)
//  틀리면 몬스터의 반격(함정 기술 = 그 실수 이름). HP 0 = 게임 오버(훈련장은 훈련 종료). 시간 제한 없음.
const Battle=(()=>{
const N='①②③④⑤';
let B=null;
const EX=k=>(QBY[k]?.exp)||(window.QUESTION_EXPLANATIONS||{})[k]||{};
const conceptOf=k=>(window.QMAP||{})[k]||QBY[k]?.unit||'';
const CON=()=>Object.fromEntries((window.CONCEPTS||[]).map(c=>[c.id,c]));
const cardBy=id=>(window.CARDS||[]).find(c=>c.id===id);
const bossOf=k=>(window.BOSSES||{})[k]||(window.BOSSES_OX||{})[k]||null;
const fmt=v=>{if(!isFinite(v))return '?';const a=Math.abs(v);if(a!==0&&(a>=1e6||a<1e-3)){const [m,e]=v.toExponential(3).split('e');return `${+m}×10${String(+e).replace(/./g,c=>({'-':'⁻'}[c]||'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]))}`;}return String(+v.toPrecision(5));};
const TIER={mob:'잡몹',boss:'보스',named:'네임드'};
const close=(a,b,tol=1e-6)=>Math.abs(a-b)<=Math.max(Math.abs(b)*tol,1e-12);

// ── 몬스터 정보(필드 이름표·도감에도 쓴다)
function tier(k){return bossOf(k)?'boss':QBY[k]?.r==='연습'?'mob':'named';}
function info(k){const q=QBY[k],c=CON()[conceptOf(k)];return {lv:RPG.level(k),tier:tier(k),concept:c?.id||'',cname:c?.name||q?.t||k,subj:c?.subj||q?.subj||'기초',locked:missing(k).length>0};}
function title(k){const i=info(k);return `${i.cname} ${TIER[i.tier]}`;}
function missing(k){const b=bossOf(k);if(!b||!RPG.state())return [];return [...new Set((b.phases||[]).filter(p=>p.card).map(p=>p.card))].filter(id=>!RPG.hasCard(id));}
function labels(c){return Object.fromEntries(Object.entries(c?.sym||{}).map(([k,v])=>[k,v.label]));}
function front(c){if(!c?.lhs)return c?.name||'';const L=labels(c);try{return `${L[c.lhs]||c.lhs} = ${Spell.pretty(c.rhs,L)}`;}catch{return c.name;}}
// 가슴 룬: 그 개념 첫 술식 카드의 좌변 기호(없으면 개념 이름 첫 글자)
function glyph(k){const cid=conceptOf(k),c=(window.CARDS||[]).find(x=>x.concept===cid&&x.lhs);return c?(labels(c)[c.lhs]||c.lhs).slice(0,3):(CON()[cid]?.name||'?')[0];}

// ── 페이즈 만들기. 보스 영창 페이즈는 정답 값을 미리 계산(앞 페이즈 결과는 참값으로 흘려보냄)
function build(k){
 const q=QBY[k],b=bossOf(k);const ph=[];
 if(b){const env={...(b.test||{})};
  for(const p of b.phases){
   if(p.type==='ox'){ph.push({type:'ox',text:p.text,truth:p.truth,note:p.note});continue;}
   const c=cardBy(p.card);const known={},src={};
   for(const [s,v] of Object.entries(p.in||{})){known[s]=typeof v==='number'?v:Spell.evaluate(Spell.parse(String(v)),env);src[s]=typeof v==='number'?'given':'calc';}
   const target=p.solve||c.lhs;let val;
   try{val=p.solve?Spell.solve(c,target,known):Spell.evaluate(Spell.parse(c.rhs),known);}catch(e){val=NaN;}
   env[p.as]=val;ph.push({type:'spell',card:p.card,say:p.say,known,src,target,val,unit:p.unit,as:p.as});
  }
  ph.push({type:'choice',final:true,test:b.test});
 }else if(q.r==='연습'&&q.calc){let v;try{v=Function('"use strict";return ('+q.calc+')')();}catch{v=NaN;}
  const unit=String(q.ch[q.a-1]).replace(/^[-−]?[\d.,]+\s*(×\s*10\S*)?\s*/,'').trim();ph.push({type:'input',val:v,unit,units:unitChoices(unit)});}
 else ph.push({type:'choice'});
 return ph;
}
// 단위 고르기 후보: 정답 단위 + 접두어만 바꾼 것(접두어 착시를 걸러 낸다)
function unitChoices(u){if(!u)return [];const m=u.match(/^(k|M|G|m|μ|c)?(N|Pa|W|J|g|m|L|s|N\/mm²|mm²|m²|mm|cm|km)(.*)$/);
 const fam={N:['N','kN','MN'],Pa:['Pa','kPa','MPa','GPa'],W:['W','kW','MW'],J:['J','kJ','MJ'],g:['g','kg'],m:['mm','cm','m','km'],mm:['mm','cm','m','km'],cm:['mm','cm','m'],km:['m','km'],'mm²':['mm²','cm²','m²'],'m²':['mm²','cm²','m²']};
 if(!m)return [u];const base=m[2],list=(fam[base]||fam[(m[1]||'')+base]||[u]).map(x=>x+(m[3]||''));return list.includes(u)?list:[u,...list].slice(0,4);}

// ── 시작 → Promise('win'|'lose'|'flee')
function start(k,opts={}){return new Promise(done=>{
 const q=QBY[k];if(!q){toast('몬스터 데이터가 없어요: '+k);return done('flee');}
 Field.stop?.();RPG.scene='battle';RPG.dex(k,'seen');
 const inf=info(k),phases=build(k);
 B={k,q,ex:EX(k),info:inf,phases,i:0,mistakes:0,phaseMiss:0,done,arena:!!opts.arena,state:'intro',sel:0,hand:null,card:null,fill:{},chipSel:null,elim:new Set(),tried:new Set(),
  maxHp:inf.lv*20,hp:inf.lv*20,atk:6+Math.round(inf.lv/5),sync:RPG.state().sync||0,chips:[],log:[]};
 seedChips();
 document.body.classList.add('vn-mode');BGM.play(inf.tier==='boss'?'bgm_tension':'bgm_challenge');
 layout();SFX.play('vb_start');
 banner(inf.tier==='boss'?'BOSS BATTLE':inf.tier==='named'?'NAMED':'ENCOUNTER',`${inf.cname} ${TIER[inf.tier]} · Lv ${inf.lv}`,1300).then(()=>{B&&(B.state='cmd',say(opening()),draw());});
 RPG.handler=keys;
});}
function opening(){const t=B.info.tier;
 if(B.info.locked)return `술식 장벽이 너무 단단해요. 마도서에 장벽을 깰 카드가 없어요 (${missing(B.k).map(id=>cardBy(id)?.name||id).join(', ')}). 그 개념을 배운 뒤에 다시 와요.`;
 if(t==='boss')return `보스 「${B.info.cname}」! 술식 장벽 ${B.phases.filter(x=>x.type==='spell'||x.type==='ox').length}겹이에요. 적 정보를 읽고, 【영창】으로 한 겹씩 깨요.`;
 if(t==='mob')return '잡몹이에요. 적 정보를 읽고 계산기로 값을 구해 【공격】 — 숫자와 단위를 같이 맞혀야 들어가요.';
 return `네임드예요. 몸에 약점 ${B.q.ch.length}곳이 떠 있어요. 진짜 약점을 【일격】으로 찔러요.`;}
// 값 조각: 문제에서 스캔한 값(영창 페이즈의 숫자 입력) — 앞 영창이 끝나면 그 결과가 조각으로 더해진다
function seedChips(){const seen=new Set();
 for(const p of B.phases)if(p.type==='spell'){const c=cardBy(p.card);for(const [s,v] of Object.entries(p.known))if(p.src[s]==='given'){const u=c.sym?.[s]?.unit||'';const id=fmt(v)+'|'+u;if(!seen.has(id)){seen.add(id);B.chips.push({v,u,from:'scan'});}}}}

// ── 화면 뼈대
function layout(){
 const q=B.q,fig=(window.QUESTION_FIGURES||{})[B.k],inf=B.info;
 $('#main').innerHTML=`<section class="bx ${inf.tier}${B.arena?' arena':''}" aria-label="전투">
  <div class="bx-stage"><div class="bx-floor"></div><div class="bx-aura"></div>
   <div class="bx-plate"><span class="bx-badge ${inf.tier}">${TIER[inf.tier]}</span><b>${esc(inf.cname)}</b><em>Lv ${inf.lv}</em>
    <div class="bx-hpbar"><i id="bxHp"></i></div><div class="bx-pips" id="bxPips"></div><small>${esc(MonsterArt.kin(inf.subj).name)} · ${esc(inf.subj)}</small></div>
   <div class="bx-mon" id="bxMon">${MonsterArt.svg(B.k,{subj:inf.subj,tier:inf.tier,glyph:glyph(B.k)})}<div class="bx-weak" id="bxWeak"></div></div>
   <div class="bx-fx" id="bxFx"></div><div class="bx-banner" id="bxBanner"></div></div>
  <aside class="bx-intel"><header><b>적 정보</b><small>${esc(B.k)}</small></header><div class="bx-q${q.qh?' qz-qh':''}">${q.qh||esc(q.q)}</div>${fig?.src?`<button class="bx-fig" data-zoom><img src="${esc(fig.src)}" alt="${esc(fig.alt||'')}"><span>그림 크게 ⤢</span></button>`:''}</aside>
  <div class="bx-bottom"><nav class="bx-cmd" id="bxCmd"></nav><div class="bx-work" id="bxWork"></div>
   <div class="bx-party"><div class="bx-pc"><b>상철</b><span>HP</span><div class="bx-bar hp"><i id="bxMe"></i></div><em id="bxMeN"></em></div>
    <div class="bx-pc orp"><b>오르페이아</b><span>SYNC</span><div class="bx-bar sync"><i id="bxSync"></i></div><em id="bxSyncN"></em></div><div class="bx-say" id="bxSay"></div></div></div>
  <div class="bx-hand" id="bxHand" hidden></div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 $('[data-zoom]')?.addEventListener('click',()=>zoom(fig));
 draw();
}
function zoom(fig){const z=document.createElement('div');z.className='qz-zoom';z.innerHTML=`<img src="${esc(fig.src)}" alt=""><span>닫기 ✕</span>`;z.onclick=()=>z.remove();document.body.appendChild(z);}
// 상태가 바뀔 때마다: HP·SYNC·장벽 칸·명령 창·작업대
function draw(){
 if(!B)return;const g=RPG.state();
 $('#bxHp').style.width=Math.max(0,B.hp/B.maxHp*100)+'%';
 $('#bxPips').innerHTML=B.phases.map((p,i)=>`<i class="${p.type}${i<B.i?' gone':i===B.i?' now':''}" title="${p.type==='spell'?'술식 장벽':p.type==='ox'?'진위 장벽':p.type==='input'?'몸통':'약점'}"></i>`).join('');
 $('#bxMe').style.width=Math.max(0,g.hp/g.hpMax*100)+'%';$('#bxMe').classList.toggle('low',g.hp/g.hpMax<.3);$('#bxMeN').textContent=`${g.hp}/${g.hpMax}`;
 $('#bxSync').style.width=B.sync+'%';$('#bxSyncN').textContent=B.sync>=100?'BURST!':B.sync+'%';$('.bx-pc.orp').classList.toggle('full',B.sync>=100);
 cmd();work();weak();
}
// ── 명령 창: 페이즈에 맞는 행동만 밝게
function commands(){const ph=B.phases[B.i]||{},lock=B.info.locked,st=B.state;
 const main={input:['attack','⚔ 공격','값과 단위로 직접 친다'],spell:['cast','✦ 영창','카드를 골라 술식을 조립'],ox:['judge','⚖ 판별','진술의 참·거짓을 가린다'],choice:['strike','✸ 일격','약점 하나를 찌른다']}[ph.type]||['attack','⚔ 공격',''];
 const list=[main];if(ph.type==='spell')list.push(['attack','⚔ 공격','장벽에는 튕겨 나간다']);
 list.push(['scan','◎ 분석','오르페이아가 적을 분석']);if(B.sync>=100)list.push(['burst','✧ 버스트','오르페이아가 한 수 보여 준다']);list.push(['flee','↩ 후퇴','도망친다']);
 return list.map(x=>({k:x[0],t:x[1],d:x[2],off:(lock&&!['scan','flee'].includes(x[0]))||st!=='cmd'}));}
function cmd(){const el=$('#bxCmd');if(!el)return;const cs=commands();B.sel=Math.min(B.sel,cs.length-1);
 el.innerHTML=`<header>COMMAND</header>${cs.map((c,i)=>`<button data-cmd="${c.k}" class="${i===B.sel&&B.state==='cmd'?'on':''}" ${c.off?'disabled':''}><b>${c.t}</b><small>${c.d}</small></button>`).join('')}`;
 el.querySelectorAll('[data-cmd]').forEach((b,i)=>{b.onclick=()=>{B.sel=i;act(b.dataset.cmd);};b.onmouseenter=()=>{if(B.state==='cmd'&&!b.disabled){B.sel=i;el.querySelectorAll('button').forEach((x,j)=>x.classList.toggle('on',j===i));}};});}

// ── 작업대: 지금 하는 일(입력·술식진·진위·약점 목록)
function work(){const el=$('#bxWork');if(!el)return;const ph=B.phases[B.i];
 const head=`<div class="bx-wh"><span>PHASE ${Math.min(B.i+1,B.phases.length)} / ${B.phases.length}</span>${ph?.type==='spell'?'<b class="rune">술식 장벽</b>':ph?.type==='ox'?'<b class="rune">진위 장벽</b>':ph?.final?'<b class="gold">마지막 일격</b>':''}</div>`;
 if(!ph){el.innerHTML='';return;}
 if(B.state==='attack'){el.innerHTML=head+`<p class="bx-hint">계산기로 구한 값을 넣고, 단위를 골라 공격해요.</p><form class="bx-in" data-in><input inputmode="decimal" autocomplete="off" placeholder="값" aria-label="값"><div class="bx-units">${(ph.units.length?ph.units:['—']).map((u,i)=>`<button type="button" data-u="${esc(u)}" class="${B.unit===u?'on':''}">${esc(u)}</button>`).join('')}</div><button class="bx-go">⚔ 공격</button></form><button class="bx-back" data-back>← 명령으로</button>`;}
 else if(B.state==='circle'||B.state==='charge'){el.innerHTML=head+circleHtml(ph);}
 else if(B.state==='judge'){el.innerHTML=head+`<p class="bx-hint">몬스터가 술식을 외고 있다 — 이 진술은?</p><blockquote class="bx-chant">「${esc(ph.text)}」</blockquote><div class="bx-ox"><button data-ox="1"><b>공명</b><small>참이다 · O</small></button><button data-ox="0"><b>반박</b><small>거짓이다 · X</small></button></div><button class="bx-back" data-back>← 명령으로</button>`;}
 else if(B.state==='strike'){const q=B.q;el.innerHTML=head+`<p class="bx-hint">${ph.final?'장벽이 다 깨졌다! 원래 문제의 답 — ':''}몸에 뜬 약점을 골라 찔러요.${ph.test?` <small>(문자로 된 문제 — 앞 영창은 시험값 ${esc(Object.entries(ph.test).map(([a,b])=>a+'='+b).join(', '))}으로 확인)</small>`:''}</p><div class="bx-weaklist">${q.ch.map((c,i)=>`<button data-c="${i+1}" ${B.tried.has(i+1)||B.elim.has(i+1)?'disabled':''}><span>${N[i]}</span>${q.chh?q.chh[i]:esc(c)}</button>`).join('')}</div><button class="bx-back" data-back>← 명령으로</button>`;}
 else el.innerHTML=head+`<p class="bx-hint">${ph.type==='spell'&&!B.info.locked?esc(ph.say||''):''}</p><div class="bx-log">${B.log.slice(-3).map(l=>`<p class="${l.c||''}">${esc(l.t)}</p>`).join('')}</div>`;
 wireWork();
}
function circleHtml(ph){
 const c=cardBy(ph.card),S=c.sym||{},L=labels(c);
 const slots=Object.keys(ph.known);
 const filled=slots.every(s=>B.fill[s]!=null);
 const eq=(()=>{const lab={...L};for(const s of slots)if(B.fill[s]!=null)lab[s]=`(${fmt(B.fill[s].v)})`;lab[ph.target]='?';try{return `${lab[c.lhs]} = ${Spell.pretty(c.rhs,lab)}`;}catch{return front(c);}})();
 const socket=s=>{const f=B.fill[s];return `<button class="bx-sock${f?' set':''}${B.chipSel!=null&&!f?' ready':''}" data-sock="${s}"><b>${esc(L[s]||s)}</b><span>${f?esc(fmt(f.v)+' '+(f.u||'')):'＿＿'}</span><small>${esc(S[s]?.name||'')}${S[s]?.unit?' · '+esc(S[s].unit):''}</small></button>`;};
 const chips=B.chips.map((ch,i)=>`<button class="bx-chip${B.chipSel===i?' on':''}${ch.from==='calc'?' calc':''}" data-chip="${i}" draggable="true">${esc(fmt(ch.v))}<small>${esc(ch.u||'')}</small></button>`).join('');
 return `<div class="bx-circle"><div class="bx-rune"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="74"/><path d="M100 8 L180 146 L20 146Z"/><path d="M100 192 L20 54 L180 54Z"/></svg></div>
  <div class="bx-spell"><small>${esc(c.name)} — ${esc(ph.say||'')}</small><code>${esc(eq)}</code><p>구할 것 <b>${esc(L[ph.target]||ph.target)}</b>${ph.target!==c.lhs?' <em>(이 문자에 대해 정리 — 역상 영창)</em>':''}</p></div></div>
  <div class="bx-socks">${slots.map(socket).join('')}</div>
  ${B.state==='charge'?`<form class="bx-in" data-in><span class="bx-lbl">${esc(L[ph.target]||ph.target)} =</span><input inputmode="decimal" autocomplete="off" placeholder="계산기로 구한 값" aria-label="결과"><span class="bx-unit">${esc(ph.unit||S[ph.target]?.unit||'')}</span><button class="bx-go rune">✦ 발동</button></form>`
   :`<div class="bx-chips"><header>값 조각 <small>스캔한 값 · 앞 영창의 결과 — 골라서(또는 끌어서) 기호 자리에 끼워요</small></header>${chips}</div>`}
  <button class="bx-back" data-back>← 카드 다시 고르기</button>`;
}
function wireWork(){const el=$('#bxWork');
 el.querySelector('[data-back]')?.addEventListener('click',back);
 const f=el.querySelector('[data-in]');if(f){f.onsubmit=e=>{e.preventDefault();submit(f.querySelector('input').value);};setTimeout(()=>f.querySelector('input')?.focus(),30);}
 el.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{B.unit=b.dataset.u;el.querySelectorAll('[data-u]').forEach(x=>x.classList.toggle('on',x===b));});
 el.querySelectorAll('[data-ox]').forEach(b=>b.onclick=()=>judge(b.dataset.ox==='1'));
 el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>strike(+b.dataset.c));
 el.querySelectorAll('[data-chip]').forEach(b=>{b.onclick=()=>{B.chipSel=B.chipSel===+b.dataset.chip?null:+b.dataset.chip;work();};b.ondragstart=e=>e.dataTransfer.setData('text/plain',b.dataset.chip);});
 el.querySelectorAll('[data-sock]').forEach(b=>{b.onclick=()=>{if(B.fill[b.dataset.sock]){delete B.fill[b.dataset.sock];work();return;}if(B.chipSel!=null)place(b.dataset.sock,B.chipSel);};
  b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();place(b.dataset.sock,+e.dataTransfer.getData('text/plain'));};});
}
// 약점 표시(보기 고르기 페이즈): 몬스터 몸 위에 번호 표식
function weak(){const el=$('#bxWeak');if(!el)return;const ph=B.phases[B.i];
 if(ph?.type!=='choice'||B.info.locked){el.innerHTML='';return;}
 const pos=[[30,30],[70,28],[22,62],[78,60],[50,48]];
 el.innerHTML=B.q.ch.map((_,i)=>`<button style="left:${pos[i][0]}%;top:${pos[i][1]}%" data-wk="${i+1}" class="${B.tried.has(i+1)||B.elim.has(i+1)?'dead':''}" ${B.state!=='strike'?'tabindex="-1"':''}>${N[i]}</button>`).join('');
 el.querySelectorAll('[data-wk]').forEach(b=>b.onclick=()=>{if(B.state!=='strike'){B.state='strike';draw();return;}strike(+b.dataset.wk);});}

// ── 행동
function act(k){
 if(!B||B.state!=='cmd')return;const ph=B.phases[B.i];
 if(B.info.locked&&!['scan','flee'].includes(k))return;
 SFX.play('select');
 if(k==='flee'){if(B.mistakes)logAnswer(B.k,false,false);return finish('flee');}
 if(k==='scan')return scan();
 if(k==='burst')return burst();
 if(k==='attack'){if(ph.type==='spell'){return bounce();}B.state='attack';B.unit=ph.units?.length===1?ph.units[0]:null;return draw();}
 if(k==='cast')return openHand();
 if(k==='judge'){B.state='judge';return draw();}
 if(k==='strike'){B.state='strike';return draw();}
}
function back(){if(B.state==='circle'||B.state==='charge'){B.fill={};B.chipSel=null;B.card=null;B.state='cmd';return openHand();}B.state='cmd';closeHand();draw();}
function bounce(){SFX.play('thud');fxClass('#bxMon','barrier');floatText('BLOCKED','block');say('술식 장벽에 튕겨 나갔어요! 식을 세워야 하는 장벽이에요 — 【영창】으로 깨요.');}
// 패: 필요한 카드 + 헷갈리는 카드 + 같은 개념 카드 + 마도서 카드 = 5장
function openHand(){
 const ph=B.phases[B.i],need=cardBy(ph.card),own=RPG.cards().filter(c=>c.type==='spell'||c.type==='convert');
 const pool=new Set([need.id]);for(const d of need.decoy||[])if(RPG.hasCard(d))pool.add(d);
 for(const c of own)if(pool.size<4&&c.concept===need.concept&&c.id!==need.id)pool.add(c.id);
 const rest=own.filter(c=>!pool.has(c.id));while(pool.size<5&&rest.length)pool.add(rest.splice(Math.floor(Math.random()*rest.length),1)[0].id);
 B.hand=[...pool].sort(()=>Math.random()-.5).map(cardBy);B.state='hand';draw();
 const h=$('#bxHand');h.hidden=false;SFX.play('card');
 h.innerHTML=`<p><b>마도서가 열렸다</b> — 「${esc(ph.say||'')}」에 쓸 술식은? <small>1~${B.hand.length} · Esc 닫기</small></p><div class="bx-fan">${B.hand.map((c,i)=>`<button class="bx-card${B.hint===c.id?' hint':''}" style="--i:${i};--n:${B.hand.length}" data-h="${i}"><small>${i+1}</small><b>${esc(c.name)}</b><code>${esc(front(c))}</code><em>${esc(c.type==='convert'?'변환':'술식')}</em></button>`).join('')}</div>`;
 h.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>chooseCard(+b.dataset.h));
}
function closeHand(){const h=$('#bxHand');if(h){h.hidden=true;h.innerHTML='';}B.hand=null;}
function chooseCard(i){
 const ph=B.phases[B.i],c=B.hand[i];closeHand();B.hint=null;
 if(c.id!==ph.card){B.state='cmd';return hurt(.5,'불협화음',`「${c.name}」는 이 장벽의 술식이 아니에요. 「${ph.say||''}」 — 그 일을 하는 식을 골라요.`);}
 B.card=c.id;B.fill={};B.chipSel=null;B.state='circle';SFX.play('vb_go');draw();
 say(`「${c.name}」 술식진을 폈어요. 값 조각을 기호 자리에 끼워 영창을 완성해요.`);
}
// 값 조각을 기호 자리에: 맞는 값이면 끼워지고, 다 차면 충전 단계(계산기로 결과)
function place(s,ci){
 const ph=B.phases[B.i],ch=B.chips[ci];if(!ch)return;B.chipSel=null;
 if(!close(ch.v,ph.known[s],1e-4)){const c=cardBy(ph.card);work();return hurt(.4,'오배치',`${fmt(ch.v)} ${ch.u||''}는 ${c.sym?.[s]?.label||s}(${c.sym?.[s]?.name||''}) 자리가 아니에요. 단위와 접두어까지 맞는 조각을 골라요.`);}
 B.fill[s]=ch;SFX.play('stamp');
 if(Object.keys(ph.known).every(x=>B.fill[x]!=null)){B.state='charge';SFX.play('vb_combo');say('영창 조립 완료! 이제 계산기로 결과를 구해 발동해요.');}
 work();
}
function submit(raw){
 const ph=B.phases[B.i],v=parseNum(raw);if(v==null){toast('숫자로 입력해 주세요 (예: 12.5, 3.2e3)');return;}
 if(ph.type==='input'){
  if(ph.units.length>1&&!B.unit){toast('단위도 골라 주세요');return;}
  const okV=close(v,ph.val,.01),okU=!ph.units.length||B.unit===ph.unit;
  if(okV&&okU)return hit(`명중! ${fmt(ph.val)} ${ph.unit}`);
  if(okV&&!okU)return hurt(1,'접두어 착시',`숫자는 맞는데 단위가 ${B.unit}이에요. ${ph.unit}로 읽어야 해요.`);
  return hurt(1,trapName(v,ph.val),`${fmt(v)}는 아니에요. ${trapNote(v,ph.val)}`);}
 if(close(v,ph.val,.01)){B.chips.push({v:ph.val,u:ph.unit||'',from:'calc'});return hit(`발동! ${cardBy(ph.card).sym?.[ph.target]?.label||ph.target} = ${fmt(ph.val)} ${ph.unit||''}`);}
 return hurt(1,trapName(v,ph.val),`${fmt(v)}는 아니에요. ${trapNote(v,ph.val)}`);
}
function judge(o){const ph=B.phases[B.i];if(o===ph.truth)return hit(`${o?'공명':'반박'} 성공! ${ph.note||''}`);return hurt(1,'거짓 진술',`${ph.truth?'옳은':'틀린'} 진술이었어요. ${ph.note||''}`);}
function strike(n){if(B.tried.has(n)||B.elim.has(n))return;if(n===B.q.a)return hit('약점 명중!');B.tried.add(n);const w=(B.ex.wrong||{})[n];return hurt(1,'가짜 약점',w||'그곳은 약점이 아니었어요. 【분석】으로 단서를 다시 봐요.');}
function parseNum(s){s=String(s||'').trim().replace(/,/g,'').replace(/[×x]\s*10\s*\^?\s*/i,'e').replace(/−/g,'-').replace(/\s+/g,'');if(!s)return null;const v=Number(s);return isFinite(v)?v:null;}
function trapName(v,w){if(!w||!v)return '헛짚기';const r=Math.abs(v/w),l=Math.log10(r);
 if(Math.abs(l-Math.round(l))<.005&&Math.round(l)!==0)return Math.abs(Math.round(l))%3===0?'접두어 착시':'자릿수 함정';
 if([2,.5,4,.25].some(x=>Math.abs(r-x)<.01))return '지름 바꿔치기';if([Math.PI,1/Math.PI].some(x=>Math.abs(r-x)/x<.01))return 'π 빠뜨리기';
 if(Math.abs(v+w)<Math.abs(w)*.01)return '부호 뒤집기';if([60,1/60,9.55,1/9.55,9.8,1/9.8].some(x=>Math.abs(r-x)/x<.02))return '단위 혼선';return '계산 미끄러짐';}
function trapNote(v,w){return {'접두어 착시':'정확히 1000의 거듭제곱만큼 어긋났어요. k·M·G, mm·m를 다시 봐요.','자릿수 함정':'10의 거듭제곱만큼 어긋났어요. 단위 변환이나 소수점을 확인해요.','지름 바꿔치기':'2배(또는 4배) 어긋났어요. 지름과 반지름, 제곱을 다시 봐요.','π 빠뜨리기':'π만큼 어긋났어요.','부호 뒤집기':'크기는 맞는데 부호가 반대예요.','단위 혼선':'60·9.55·9.8 같은 환산 한 번이 빠졌거나 더해졌어요.'}[trapName(v,w)]||'대입한 값과 계산 순서를 하나씩 다시 짚어 봐요.';}

// ── 맞힘·맞음
function hit(t){
 const first=B.phaseMiss===0,last=B.i===B.phases.length-1;
 const dmg=last?B.hp:Math.min(B.hp-1,Math.round(B.maxHp/B.phases.length*(.9+Math.random()*.2)));
 B.hp-=dmg;if(first)B.sync=Math.min(100,B.sync+34);
 B.log.push({t,c:'ok'});SFX.play(last?'vb_ko':'vb_break');
 const sp=B.phases[B.i].type==='spell';fxBeam(sp);
 setTimeout(()=>{fxClass('#bxMon','hit');floatText((first?'CRITICAL ':'')+dmg,first?'crit':'dmg');},sp?380:120);
 B.i++;B.phaseMiss=0;B.state='busy';B.fill={};B.card=null;B.tried=new Set();B.elim=new Set();closeHand();
 setTimeout(()=>{if(!B)return;if(B.i>=B.phases.length)return win();B.state='cmd';B.sel=0;draw();say(t+(B.phases[B.i].type==='spell'?` 다음 장벽 — ${B.phases[B.i].say||''}`:''),'hit');},sp?1100:800);
 draw();
}
function hurt(scale,name,t){
 B.mistakes++;B.phaseMiss++;const g=RPG.state(),dmg=Math.max(1,Math.round(B.atk*scale));g.hp=Math.max(0,g.hp-dmg);
 B.log.push({t:`함정 기술 「${name}」 −${dmg}`,c:'bad'});
 const prev=B.state;B.state='busy';SFX.play('wrong');fxClass('#bxMon','lunge');
 setTimeout(()=>{fxClass('.bx','hurt');floatText('-'+dmg,'me');},260);
 banner('함정 기술',name,1000).then(()=>{if(!B)return;
  if(g.hp<=0){logAnswer(B.k,false,true);if(B.arena)return arenaOut();const d=B.done;B=null;RPG.handler=null;d('lose');return RPG.gameOver();}
  B.state=['circle','charge','attack','judge','strike'].includes(prev)?prev:'cmd';draw();say(t,'hurt');});
 draw();
}
function arenaOut(){$('#bxWork').innerHTML=`<div class="bx-win lose"><small>TRAINING OVER</small><h3>집중력이 바닥났어요</h3><p>훈련장이라 잃는 건 없어요. 풀이 기록과 도감은 남아요.</p><button class="bx-go" data-back>돌아가기 ▶</button></div>`;$('#bxWork [data-back]').onclick=()=>finish('lose');RPG.state().hp=RPG.state().hpMax;}

// ── 분석(스캔) · 버스트
function scan(){const ex=B.ex,box=RPG.layer();const prev=RPG.handler;
 const ans=String(B.q.ch[B.q.a-1]||'');const leak=t=>ans.length>1&&String(t||'').includes(ans);
 box.innerHTML=`<div class="bx-scan"><header><span class="bx-scanline"></span><b>◎ 오르페이아 분석</b><small>${esc(B.info.cname)} · Lv ${B.info.lv}</small><button data-close>닫기 ✕</button></header><div class="bx-scan-body">
  ${ex.given?.length?`<section><h4>스캔한 값</h4><ul>${ex.given.map(g=>`<li><b>${esc(g[0])}</b><span>${esc(g[1]||'')}</span></li>`).join('')}</ul></section>`:''}
  ${ex.find&&!leak(ex.find)?`<section><h4>약점(구할 것)</h4><p>${esc(ex.find)}</p></section>`:''}${ex.key&&!leak(ex.key)?`<section><h4>공략</h4><p>${esc(ex.key)}</p></section>`:''}
  ${(ex.mistakes||[]).length?`<section><h4>이 종족의 함정 기술</h4><ul>${ex.mistakes.map(m=>`<li><b>${esc(m[0])}</b><span>${esc(m[1])}</span></li>`).join('')}</ul></section>`:''}</div></div>`;
 const done=()=>{box.innerHTML='';RPG.handler=prev;};box.querySelector('[data-close]').onclick=done;RPG.handler=e=>{if(RPG.isCancel(e)||RPG.isOk(e)){e.preventDefault();done();}};}
function burst(){const ph=B.phases[B.i];B.sync=0;SFX.play('vb_purify');banner('ORPHEIA BURST','오르페이아가 한 수 보여 줘요',900);
 if(ph.type==='spell'){B.hint=ph.card;say(`이 장벽엔 「${cardBy(ph.card).name}」이에요. 빛나는 카드를 골라요!`,'hit');}
 else if(ph.type==='choice'){const wrong=B.q.ch.map((_,i)=>i+1).filter(n=>n!==B.q.a&&!B.tried.has(n)&&!B.elim.has(n));wrong.sort(()=>Math.random()-.5).slice(0,Math.max(1,wrong.length-1)).forEach(n=>B.elim.add(n));say('가짜 약점을 지워 뒀어요. 남은 곳에서 골라요!','hit');}
 else if(ph.type==='ox')say(`힌트: ${ph.note||'핵심 낱말을 다시 봐요.'}`,'hit');
 else say(B.ex.key?`공략: ${B.ex.key}`:'주어진 값의 단위부터 맞춰요.','hit');
 draw();}

// ── 연출
function say(t,kind){const s=$('#bxSay');if(s)s.innerHTML=`<p class="${kind||''}">${esc(t)}</p>`;}
function fxClass(sel,c){const e=$(sel);if(!e)return;e.classList.remove(c);void e.offsetWidth;e.classList.add(c);setTimeout(()=>e.classList.remove(c),700);}
function floatText(t,kind){const f=$('#bxFx');if(!f)return;const d=document.createElement('div');d.className='bx-num '+kind;d.textContent=t;d.style.left=(45+Math.random()*12)+'%';f.appendChild(d);setTimeout(()=>d.remove(),1300);}
function fxBeam(spell){const f=$('#bxFx');if(!f)return;const d=document.createElement('div');d.className=spell?'bx-beam':'bx-slash';f.appendChild(d);setTimeout(()=>d.remove(),900);}
function banner(a,b,ms){return new Promise(ok=>{const el=$('#bxBanner');if(!el)return ok();el.innerHTML=`<div><small>${esc(a)}</small><b>${esc(b)}</b></div>`;el.className='bx-banner show';setTimeout(()=>{if(el)el.className='bx-banner';ok();},ms);});}

// ── 끝
function win(){
 const g=RPG.state(),first=B.mistakes===0,had=B.k in g.defeated,lv=B.info.lv;g.sync=B.sync;
 if(!had&&!B.arena)g.defeated[B.k]=first;RPG.dex(B.k,'beat');logAnswer(B.k,true,first);
 const gain=had||B.arena?0:Math.round(lv*(first?1.5:1)),r=RPG.rank();
 $('#bxMon').classList.add('dead');B.state='done';cmd();
 banner('VICTORY',`${B.info.cname} 처치!`,1400);
 const st=B.ex.steps||[];
 $('#bxWork').innerHTML=`<div class="bx-win"><small>VICTORY</small><h3>${esc(B.info.cname)} 처치</h3>
  <div class="bx-tally"><span>모험가 랭크</span><b>${B.arena?'훈련장 — 랭크 없음':had?'이미 쓰러뜨린 개체':`+${gain}점${first?' <em>첫 시도 ×1.5</em>':''}`}</b><span>지금 랭크</span><b>${r.name} · ${r.pts}점${r.next?` <em>${r.nextName}까지 ${r.next-r.pts}</em>`:''}</b><span>받은 함정 기술</span><b>${B.mistakes}번</b></div>
  ${st.length?`<details><summary>풀이 복기</summary><ol>${st.map(s=>`<li><b>${esc(s[0])}</b> ${esc(s[1]||'')}${s[2]?`<code>${esc(s[2])}</code>`:''}</li>`).join('')}</ol></details>`:''}<button class="bx-go" data-back>계속 ▶</button></div>`;
 say(first?'완벽해요, 주인님! 한 대도 안 맞고 이겼어요♪':'이겼어요! 맞은 함정 기술은 다음엔 피할 수 있어요.','hit');
 const b=$('#bxWork [data-back]');b.onclick=()=>finish('win');setTimeout(()=>b.focus(),50);
}
function finish(r){if(!B)return;RPG.state().sync=B.sync;const d=B.done;B=null;RPG.handler=null;d(r);}

// ── 키보드: 명령 창 ↑↓ Enter / 패 1~5 / 약점 1~5 / 판별 O·X / Esc 뒤로
function keys(e){
 if(!B)return;
 if(B.hand){if(/^[1-9]$/.test(e.key)&&+e.key<=B.hand.length){e.preventDefault();chooseCard(+e.key-1);}else if(RPG.isCancel(e)){e.preventDefault();closeHand();B.state='cmd';draw();}return;}
 if(e.target.closest?.('input'))return;
 if(B.state==='done'&&RPG.isOk(e)){e.preventDefault();$('#bxWork [data-back]')?.click();return;}
 if(B.state==='cmd'){const cs=commands();
  if(e.key==='ArrowDown'||e.key==='s'){e.preventDefault();B.sel=(B.sel+1)%cs.length;cmd();}
  else if(e.key==='ArrowUp'||e.key==='w'){e.preventDefault();B.sel=(B.sel+cs.length-1)%cs.length;cmd();}
  else if(RPG.isOk(e)){e.preventDefault();if(!e.repeat&&!cs[B.sel].off)act(cs[B.sel].k);}
  RPG.held.clear();return;}
 if(B.state==='strike'&&/^[1-5]$/.test(e.key)){e.preventDefault();strike(+e.key);return;}
 if(B.state==='judge'&&/^[oOxX]$/.test(e.key)){e.preventDefault();judge(/o/i.test(e.key));return;}
 if(RPG.isCancel(e)&&B.state!=='busy'){e.preventDefault();back();}
}
return {start,info,title,front,missing,build,glyph,_b:()=>B};
})();

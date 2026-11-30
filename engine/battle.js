'use strict';
// 턴제 전투 — 문제 = 몬스터(docs/배틀-설계.md, docs/엔진-설계.md §7).
//  무대 가운데 몬스터, 아래 명령 창 · 작업대 · 파티(상철 HP, 오르페이아 SYNC). 왼쪽 위 「적 정보」 = 문제(의뢰문)와 그림.
//  페이즈(= 장벽·HP 칸)
//   input  : 잡몹 — 【공격】 값 + 단위를 직접 넣는다(현실 계산기). 단위도 맞아야 명중
//   spell  : 술식 장벽 — 【영창】 패에서 카드 → 술식진의 기호 자리에 「값 조각」(스캔한 값·앞 영창의 결과)을 끼워 조립 → 계산기로 결과 → 발동
//   ox     : 진위 공방 — 몬스터가 외는 진술을 【판별】: 참이면 공명, 거짓이면 반박
//   choice : 약점 찌르기 — 몬스터 몸에 뜬 약점(보기)을 골라 【일격】(네임드 = 실전 기출, 보스의 마지막 일격)
//  틀리면 몬스터의 반격(함정 기술 = 그 실수 이름). HP 0 = 게임 오버(훈련장은 훈련 종료). 시간 제한 없음.
//  풀이 경로(docs/배틀-설계.md §4-5): 술식 장벽은 순서가 없다 — 재료(앞 값)가 갖춰진 장벽이면 아무거나 깬다.
//   ✎ 암산(기술 — 0부 단위 종족 숙련): 장벽 하나의 값을 카드 없이 머릿속으로 구해 적으면, 그 장벽과 그것만 받치던 앞 장벽이 한꺼번에 깨진다(연쇄)
//   ✧ 무영창(그 종족 달인): 약점 값(답)을 바로 계산해 일격 — 남은 장벽 전부. 달인 전에는 「도전」(실패 위험 ×2, 성공하면 바로 달인)
//   ✍ 자작 영창: 장벽 하나를 골라 그 사슬을 한 식으로 적는다(engine/forge.js가 아무 값에서나 맞는지·차원을 판정) → 계산기로 발동. 두 장 이상 접은 식이면 마도서에 새겨진다
//   합성 카드(유도 각인·자작 영창으로 새긴 것)는 같은 사슬이 있는 보스에서 패에 뜬다 — 한 장으로 사슬 전체를 깬다
//  문자로 된 보스(bosses.js의 test가 있는 것 — 답이 식인 문제): 숫자 대신 기호식으로 영창한다.
//   기호 자리에 식(b*h), 결과도 식(b^2*h^2/4) — 판정은 문자 값을 ±15%로 여러 번 바꿔 넣어도 늘 같은가(symCheck). 깬 장벽의 결과 이름(RB 등)도 식에 쓸 수 있다
//   적은 턴으로 잡을수록 랭크 점수에 경로 압축 보너스(최대 ×2). 숙련도는 engine/mastery.js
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
function info(k){const q=QBY[k],c=CON()[conceptOf(k)];return {lv:RPG.level(k),tier:tier(k),concept:c?.id||'',cname:c?.name||q?.t||k,subj:c?.subj||q?.subj||'기초',elem:Elements.of(c?.id),form:bossOf(k)?.test?'symbol':(c?.kind==='concept'||q?.kind==='concept'||tier(k)==='boss'&&!bossOf(k)?.phases?.some(p=>p.card))?'truename':'spell',locked:missing(k).length>0};}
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
   const deps=[],links={};for(const [sy,v] of Object.entries(p.in||{}))if(typeof v==='string'){for(const id of Spell.vars(v)){const j=ph.findIndex(x=>x.as===id);if(j>=0&&!deps.includes(j))deps.push(j);}
    if(/^[A-Za-z_]\w*$/.test(v)){const j=ph.findIndex(x=>x.as===v);if(j>=0)links[sy]=j;}}
   env[p.as]=val;ph.push({type:'spell',card:p.card,say:p.say,known,src,target,val,unit:p.unit,as:p.as,deps,links});
  }
  let fv=NaN;try{fv=Spell.evaluate(Spell.parse(String(b.final?.value??'')),env);}catch(e){}
  const fu=String(q.ch[q.a-1]||'').match(/^[-−]?[\d.,]+\s*(×\s*10\S*)?\s*(.*)$/);
  ph.push({type:'choice',final:true,test:b.test,ans:{val:fv,unit:b.test?'':(fu?fu[2].trim():''),expr:b.final?.value}});
 }else if(q.r==='연습'&&q.calc){let v;try{v=Function('"use strict";return ('+q.calc+')')();}catch{v=NaN;}
  const unit=String(q.ch[q.a-1]).replace(/^[-−]?[\d.,]+\s*(×\s*10\S*)?\s*/,'').trim();ph.push({type:'input',val:v,unit,units:unitChoices(unit)});}
 else ph.push({type:'choice',ans:directAns(q)});
 return ph;
}
// 실전 기출(보기 고르기)의 「직격」: 보기가 모두 숫자(+단위)면 계산한 값으로 바로 친다 → {val, unit, vals:[보기 값…]}
function choiceNum(t){const m=String(t).replace(/,/g,'').replace(/−/g,'-').match(/^\s*(-?\d+(?:\.\d+)?)\s*(?:[×x]\s*10\s*\^?\s*([-⁻]?[\d⁰¹²³⁴⁵⁶⁷⁸⁹]+))?\s*([^\d=+]*)$/);if(!m)return null;
 let e=0;if(m[2]){const sup='⁰¹²³⁴⁵⁶⁷⁸⁹';e=+m[2].replace(/⁻/,'-').replace(/[⁰-⁹¹²³]/g,c=>sup.indexOf(c));}return {v:+m[1]*10**e,u:m[3].trim()};}
function directAns(q){if(!q||q.kind!=='calc')return null;const xs=q.ch.map(choiceNum);if(xs.some(x=>!x||!isFinite(x.v)))return null;const a=xs[q.a-1];
 if(xs.some((x,i)=>i!==q.a-1&&Math.abs(x.v-a.v)<=Math.abs(a.v)*.03))return null;return {val:a.v,unit:a.u,vals:xs.map(x=>x.v),direct:true};}
// ── 문자 보스: 시험 값 env로 장벽 값을 모두 다시 푼다 → {known:[…], val:[…], env(결과 이름 포함), fin(답)}
function chainAt(env){const b=bossOf(B.k),e={...env},known=[],val=[];
 b.phases.forEach((p,i)=>{if(p.type==='ox'||!p.card)return;const c=cardBy(p.card),kn={};
  for(const [s,v] of Object.entries(p.in||{}))kn[s]=typeof v==='number'?v:Spell.evaluate(Spell.parse(String(v)),e);
  let x;try{x=p.solve?Spell.solve(c,p.solve,kn):Spell.evaluate(Spell.parse(c.rhs),kn);}catch(er){x=NaN;}known[i]=kn;val[i]=x;e[p.as]=x;});
 let fin=NaN;try{fin=Spell.evaluate(Spell.parse(String(b.final?.value)),e);}catch(er){}
 return {known,val,env:e,fin};}
// 적은 기호식 판정: 문자 값을 흔든 여러 env에서 truth(C)와 같은가. 쓸 수 있는 기호 = 문제의 문자 + 깬 장벽의 결과 이름
function symVars(){const t=Object.keys(bossOf(B.k).test||{}),r=[...B.broken].map(i=>B.phases[i]).filter(p=>p.type==='spell').map(p=>p.as);return [...t,...r];}
function symCheck(expr,truth){let t;try{t=Spell.parse(String(expr));}catch(e){return {ok:false,why:'식을 읽을 수 없어요 — 곱하기는 *, 거듭제곱은 ^ 로 적어요.'};}
 const allow=new Set(symVars()),bad=Spell.vars(t).filter(v=>!allow.has(v));if(bad.length)return {ok:false,why:`쓸 수 없는 기호 ${bad.join(', ')} — 아래 목록의 기호만 써요.`};
 const test=bossOf(B.k).test||{};let good=0;
 for(let n=0;n<16&&good<6;n++){const env=Object.fromEntries(Object.entries(test).map(([k,v])=>[k,v*(1+(Math.random()-.5)*.3)]));let C,a,b;
  try{C=chainAt(env);a=truth(C);b=Spell.evaluate(t,C.env);}catch(e){continue;}if(!isFinite(a)||!isFinite(b))continue;
  if(Math.abs(a-b)>Math.max(Math.abs(a)*1e-6,1e-12))return {ok:false,why:'문자 값을 바꿔 넣으면 어긋나요 — 대입한 자리나 정리를 다시 봐요.'};good++;}
 return good>=3?{ok:true}:{ok:false,why:'이 식은 시험할 수 없었어요.'};}
const isSym=()=>!!bossOf(B.k)?.test;
function symKeys(){const t=bossOf(B.k).test||{};return `<div class="bx-keys sym">${Object.keys(t).map(k=>`<button type="button" data-key="${esc(k)}"><b>${esc(k)}</b><small>문제의 문자</small></button>`).join('')}${[...B.broken].map(i=>B.phases[i]).filter(p=>p.type==='spell').map(p=>`<button type="button" data-key="${esc(p.as)}"><b>${esc(p.as)}</b><small>깬 장벽 · ${esc(cardBy(p.card)?.sym?.[p.target]?.label||'')}</small></button>`).join('')}</div>`;}
// 단위 고르기 후보: 정답 단위 + 접두어만 바꾼 것(접두어 착시를 걸러 낸다)
function unitChoices(u){if(!u)return [];const m=u.match(/^(k|M|G|m|μ|c)?(N|Pa|W|J|g|m|L|s|N\/mm²|mm²|m²|mm|cm|km)(.*)$/);
 const fam={N:['N','kN','MN'],Pa:['Pa','kPa','MPa','GPa'],W:['W','kW','MW'],J:['J','kJ','MJ'],g:['g','kg'],m:['mm','cm','m','km'],mm:['mm','cm','m','km'],cm:['mm','cm','m'],km:['m','km'],'mm²':['mm²','cm²','m²'],'m²':['mm²','cm²','m²']};
 if(!m)return [u];const base=m[2],list=(fam[base]||fam[(m[1]||'')+base]||[u]).map(x=>x+(m[3]||''));return list.includes(u)?list:[u,...list].slice(0,4);}

// ── 시작 → Promise('win'|'lose'|'flee')
function start(k,opts={}){return new Promise(done=>{
 const q=QBY[k];if(!q){toast('몬스터 데이터가 없어요: '+k);return done('flee');}
 Field.stop?.();RPG.scene='battle';RPG.dex(k,'seen');
 const inf=info(k),phases=build(k);
 B={k,q,ex:EX(k),info:inf,phases,i:0,cur:null,broken:new Set(),turns:0,noch:false,challenge:false,stage:Mastery.stage(inf.concept),mistakes:0,phaseMiss:0,done,arena:!!opts.arena,state:'intro',sel:0,hand:null,card:null,fill:{},chipSel:null,elim:new Set(),tried:new Set(),
  duel:opts.duel||null,maxHp:inf.lv*20,hp:inf.lv*20,atk:6+Math.round(inf.lv/5),sync:RPG.state().sync||0,chips:[],log:[]};
 seedChips();
 document.body.classList.add('vn-mode');BGM.play(inf.tier==='boss'||opts.duel?'bgm_tension':'bgm_challenge');
 layout();SFX.play('vb_start');
 banner(B.duel?(B.duel.core?'律靈 · 核':'律靈 · 部位'):inf.tier==='boss'?'BOSS BATTLE':inf.tier==='named'?'NAMED':'ENCOUNTER',B.duel?`${B.duel.name} — ${B.duel.part} · Lv ${inf.lv}`:`${inf.cname} ${TIER[inf.tier]} · Lv ${inf.lv}`,1300).then(()=>{B&&(B.state='cmd',say(opening()),draw());});
 RPG.handler=keys;
});}
function opening(){const t=B.info.tier;
 if(B.info.locked)return `술식 장벽이 너무 단단해요. 마도서에 장벽을 깰 카드가 없어요 (${missing(B.k).map(id=>cardBy(id)?.name||id).join(', ')}). 그 개념을 배운 뒤에 다시 와요.`;
 if(t==='boss'){const n=B.phases.filter(x=>x.type==='spell'||x.type==='ox').length,sp=B.phases.some(x=>x.type==='spell');
  if(!sp)return `보스 「${B.info.cname}」! 진위 장벽 ${n}겹 — 몬스터가 외는 진술을 하나씩 판별해요.`;
  if(isSym())return `문자로 된 보스예요(답이 식). 숫자 대신 <기호식>으로 영창해요 — 기호 자리에 식을, 결과도 식으로 적으면 문자 값을 바꿔 가며 맞는지 봐요. 장벽 ${n}겹.`.replace(/[<>]/g,'');
  if(B.stage>=2)return `「${B.info.cname}」는 주인님이 달인인 종족이에요. 【무영창】으로 답을 바로 계산해 한 번에 끝낼 수도 있어요.`;
  if(B.stage===1)return `술식 장벽 ${n}겹. 이 종족은 손에 익었죠? 장벽은 순서 상관없이 깨도 돼요${Mastery.mental()?' — 【암산】으로 중간값을 바로 적으면 여러 겹이 한꺼번에 깨져요':''}.`;
  return `보스 「${B.info.cname}」! 술식 장벽 ${n}겹이에요. 처음엔 차근차근 — 【영창】으로 카드 한 장씩, 한 겹씩 깨요.`;}
 if(B.duel&&B.phases[0]?.type==='input')return `${B.duel.core?'핵':B.duel.part} — 「${B.info.cname}」 실전 술식. 보기는 없어요 — 계산기로 구한 값을 【공격】으로 바로 넣어요. 반격 기술은 「${(B.duel.traps||[]).slice(0,2).join('」·「')||'—'}」예요.`;
 if(t==='mob')return '잡몹이에요. 적 정보를 읽고 계산기로 값을 구해 【공격】 — 숫자와 단위를 같이 맞혀야 들어가요.';
 const A=B.phases[0]?.ans;
 if(B.duel)return `${B.duel.core?'핵':B.duel.part} — 「${B.info.cname}」 실전 술식${B.duel.left>1?` (이 부위 남은 ${B.duel.left}겹)`:''}. 약점 ${B.q.ch.length}곳 중 진짜를 【일격】${A?', 아니면 계산한 값으로 바로 【직격】':''}. 반격 기술은 「${(B.duel.traps||[]).slice(0,2).join('」·「')||'—'}」예요.`;
 return `네임드예요. 몸에 약점 ${B.q.ch.length}곳이 떠 있어요. 진짜 약점을 【일격】으로 찔러요${A?' — 계산한 값으로 바로 【직격】해도 돼요':''}.`;}
// 값 조각: 문제에서 스캔한 값(영창 페이즈의 숫자 입력) — 앞 영창이 끝나면 그 결과가 조각으로 더해진다
function seedChips(){const seen=new Set();
 for(const p of B.phases)if(p.type==='spell'){const c=cardBy(p.card);for(const [s,v] of Object.entries(p.known))if(p.src[s]==='given'){const u=c.sym?.[s]?.unit||'';const id=fmt(v)+'|'+u;if(!seen.has(id)){seen.add(id);B.chips.push({v,u,from:'scan'});}}}}

// ── 화면 뼈대
function layout(){
 const q=B.q,fig=(window.QUESTION_FIGURES||{})[B.k],inf=B.info,st=Mastery.stage(inf.concept);
 $('#main').innerHTML=`<section class="bx ${inf.tier}${B.arena?' arena':''} el-${inf.elem}" style="${Elements.vars(inf.elem)}" data-st="intro" aria-label="전투">
  <div class="bx-stage"><div class="bx-sky"></div><div class="bx-floor"></div><div class="bx-aura"></div>
   <div class="bx-mon${B.duel?' law':''}" id="bxMon">${B.duel&&typeof LawArt!=='undefined'?LawArt.html(B.duel.id,{...B.duel.art,cls:'aim-'+B.duel.slot}):MonsterArt.svg(B.k,{subj:inf.subj,elem:inf.elem,tier:inf.tier,glyph:glyph(B.k)})}<div class="bx-weak" id="bxWeak"></div></div>
   <div class="bx-fx" id="bxFx"></div><div class="bx-banner" id="bxBanner"></div></div>
  <div class="bx-plate"><div class="bx-plate-top"><span class="bx-badge ${inf.tier}${B.duel?' duel':''}">${B.duel?'율령 · '+esc(B.duel.part):TIER[inf.tier]}</span><b>${esc(inf.cname)}</b><em>Lv ${inf.lv}</em><span class="bx-stage-badge s${st}" title="이 종족에 대한 주인님의 숙련도">${Mastery.NAMES[st]}</span></div>
   <div class="bx-plate-el">${Elements.badge(inf.elem)}<span class="bx-form">${esc((window.ATTACK_FORMS||{})[inf.form]?.name||'')}</span><small>${esc(Elements.get(inf.elem).foe)}</small></div>
   <div class="bx-hpbar"><i id="bxHp"></i></div><div class="bx-pips" id="bxPips"></div></div>
  <div class="bx-hud"><div class="bx-hud-job">${esc(Elements.job().name)} <em>MP 0</em></div><div class="bx-hud-row"><b>상철</b><div class="bx-bar hp"><i id="bxMe"></i></div><em id="bxMeN"></em></div>
   <div class="bx-hud-row orp"><b>SYNC</b><div class="bx-bar sync"><i id="bxSync"></i></div><em id="bxSyncN"></em></div></div>
  <aside class="bx-intel${B.intel===false?' shut':''}" id="bxIntel"><button class="bx-intel-tab" data-intel title="Q">적 정보 <kbd>Q</kbd></button>
   <div class="bx-intel-body"><div class="bx-q${q.qh?' qz-qh':''}">${q.qh||esc(q.q)}</div>${fig?.src?`<button class="bx-fig" data-zoom><img src="${esc(fig.src)}" alt="${esc(fig.alt||'')}"><span>그림 크게 ⤢</span></button>`:''}</div></aside>
  <nav class="bx-cmd" id="bxCmd" aria-label="명령"></nav><div class="bx-next" id="bxNext"></div>
  <div class="bx-pop" id="bxWork"></div>
  <div class="bx-say" id="bxSay"></div><div class="bx-log" id="bxLog"></div>
  <div class="bx-hand" id="bxHand" hidden></div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 $('[data-zoom]')?.addEventListener('click',()=>zoom(fig));
 $('[data-intel]').onclick=toggleIntel;
 draw();
}
function toggleIntel(){B.intel=!$('#bxIntel').classList.toggle('shut');SFX.play('select');}
function zoom(fig){const z=document.createElement('div');z.className='qz-zoom';z.innerHTML=`<img src="${esc(fig.src)}" alt=""><span>닫기 ✕</span>`;z.onclick=()=>z.remove();document.body.appendChild(z);}
// 상태가 바뀔 때마다: HP·SYNC·장벽 칸·명령 창·작업대
function draw(){
 if(!B)return;const g=RPG.state(),sec=$('.bx');if(!sec)return;sec.dataset.st=B.state;
 $('#bxHp').style.width=Math.max(0,B.hp/B.maxHp*100)+'%';
 $('#bxPips').innerHTML=B.phases.map((p,i)=>`<i class="${p.type}${B.broken.has(i)?' gone':(i===B.i||(p.type==='spell'&&ready(i)))?' now':''}" title="${p.type==='spell'?'술식 장벽':p.type==='ox'?'진위 장벽':p.type==='input'?'몸통':'약점'}"></i>`).join('');
 $('#bxMe').style.width=Math.max(0,g.hp/g.hpMax*100)+'%';$('#bxMe').classList.toggle('low',g.hp/g.hpMax<.3);$('#bxMeN').textContent=`${g.hp}/${g.hpMax}`;
 $('#bxSync').style.width=B.sync+'%';$('#bxSyncN').textContent=B.sync>=100?'BURST!':B.sync+'%';$('.bx-hud-row.orp').classList.toggle('full',B.sync>=100);
 cmd();work();weak();next();logDraw();
}
// 내 차례에 무대 아래 가운데: 지금 깰 수 있는 장벽(룬 띠)
function next(){const el=$('#bxNext');if(!el)return;const ph=B.phases[B.i];
 if(B.state!=='cmd'||!ph||B.info.locked){el.innerHTML='';return;}
 const ws=ph.type==='spell'?spellLeft().filter(ready).map(i=>B.phases[i].say):[ph.type==='ox'?'진위 장벽 — 몬스터의 진술':ph.type==='choice'?(ph.final?'마지막 일격 — 약점':'약점 찌르기'):'몸통 — 값과 단위'];
 el.innerHTML=`<small>${ph.type==='spell'?'깰 수 있는 장벽':'지금 노릴 곳'}</small>${ws.map(w=>`<span>${esc(w)}</span>`).join('')}`;}
function logDraw(){const el=$('#bxLog');if(!el)return;el.innerHTML=B.log.slice(-4).map((l,i,a)=>`<p class="${l.c||''}" style="opacity:${.45+.55*(i+1)/a.length}">${esc(l.t)}</p>`).join('');}
// ── 명령 창: 페이즈에 맞는 행동만 밝게
function commands(){const ph=B.phases[B.i]||{},lock=B.info.locked,st=B.state;
 const main={input:['attack','⚔ 공격','값과 단위로 직접 친다'],spell:['cast','✦ 영창','카드를 골라 술식을 조립'],ox:['judge','⚖ 판별','진술의 참·거짓을 가린다'],choice:['strike','✸ 일격','약점 하나를 찌른다']}[ph.type]||['attack','⚔ 공격',''];
 const list=[main];
 if(ph.type==='spell'){if(Mastery.mental())list.push(['mind','✎ 암산','장벽 값을 머릿속으로 구해 적는다']);
  if(writable().length)list.push(['write','✍ 자작 영창','외운 식을 직접 적는다']);
  if(nochOK())list.push(B.stage>=2?['noch','✧ 무영창','답을 바로 계산해 일격']:['noch','✧ 무영창 도전','위험 ×2 · 성공하면 달인']);
  list.push(['attack','⚔ 공격','장벽에는 튕겨 나간다']);}
 if(ph.type==='choice'&&!ph.final&&ph.ans)list.push(['noch','✧ 직격','보기를 보지 않고 계산한 값으로']);
 list.push(['scan','◎ 분석','오르페이아가 적을 분석']);if(B.sync>=100)list.push(['burst','✧ 버스트','오르페이아가 한 수 보여 준다']);list.push(['flee','↩ 후퇴','도망친다']);
 return list.map(x=>({k:x[0],t:x[1],d:x[2],off:(lock&&!['scan','flee'].includes(x[0]))||st!=='cmd'}));}
function cmd(){const el=$('#bxCmd');if(!el)return;const cs=commands();B.sel=Math.min(B.sel,cs.length-1);
 el.innerHTML=`<header>${B.info.locked?'LOCKED':'YOUR TURN'}</header>${cs.map((c,i)=>`<button data-cmd="${c.k}" style="--i:${i}" class="${i===B.sel&&B.state==='cmd'?'on':''}" ${c.off?'disabled':''}><b>${c.t}</b><small>${c.d}</small></button>`).join('')}`;
 el.querySelectorAll('[data-cmd]').forEach((b,i)=>{b.onclick=()=>{B.sel=i;act(b.dataset.cmd);};b.onmouseenter=()=>{if(B.state==='cmd'&&!b.disabled){B.sel=i;el.querySelectorAll('button').forEach((x,j)=>x.classList.toggle('on',j===i));}};});}

// ── 작업대: 지금 하는 일(입력·술식진·진위·약점 목록)
function work(){const el=$('#bxWork');if(!el)return;const ph=B.phases[B.i];
 if(B.state==='done')return;
 if(!ph||['cmd','busy','intro','hand'].includes(B.state)){el.innerHTML='';el.className='bx-pop';return;}
 const box=(cls,title,body,back='← 명령으로')=>{el.className='bx-pop show '+cls;el.innerHTML=`<div class="bx-pop-in"><header><b>${title}</b><span>PHASE ${Math.min(B.i+1,B.phases.length)} / ${B.phases.length}</span><button class="bx-back" data-back>${back} <kbd>Esc</kbd></button></header>${body}</div>`;};
 if(B.state==='attack')box('p-attack','⚔ 공격 — 값과 단위',`<p class="bx-hint">계산기로 구한 값을 넣고, 단위를 골라 쳐요.</p><form class="bx-in big" data-in><input inputmode="decimal" autocomplete="off" placeholder="값" aria-label="값"><div class="bx-units">${(ph.units.length?ph.units:['—']).map(u=>`<button type="button" data-u="${esc(u)}" class="${B.unit===u?'on':''}">${esc(u)}</button>`).join('')}</div><button class="bx-go">⚔ 공격</button></form>`);
 else if(B.state==='circle'||B.state==='charge'){el.className='bx-pop show p-circle';el.innerHTML=circleHtml(B.spec);}
 else if(B.state==='write')box('p-write','✍ 자작 영창',writeHtml(),B.wt==null?'← 명령으로':'← 장벽 다시 고르기');
 else if(B.state==='mind'){const open=spellLeft().filter(i=>i!==answerWall());box('p-mind','✎ 암산 돌파',`<p class="bx-hint">남은 장벽 하나의 ${isSym()?'식':'값'}을 <b>카드 없이</b> 구해 적어요. 맞으면 그 장벽과, 그것만 받치던 앞 장벽이 한꺼번에 깨져요.</p><div class="bx-walls">${open.map(i=>`<span>${esc(B.phases[i].say||'')} <em>${esc(B.phases[i].unit||'')}</em></span>`).join('')}</div>${isSym()?symKeys():''}<form class="bx-in big" data-in ${isSym()?'data-sym':''}><input ${isSym()?'id="bxExpr" spellcheck="false"':'inputmode="decimal"'} autocomplete="off" placeholder="${isSym()?'장벽 하나의 식':'장벽 하나의 값'}" aria-label="암산"><button class="bx-go">✎ 돌파</button></form>`);}
 else if(B.state==='noch'&&ph.ans?.direct)box('p-noch','✧ 직격',`<p class="bx-hint">보기를 보기 전에 — 계산기로 구한 값을 바로 적어요. 가장 가까운 약점이 진짜면 명중이에요(빗나가면 반격 ×1.5).${ph.ans.unit?'':' 단위는 문제가 묻는 단위로.'}</p><form class="bx-in big" data-in><span class="bx-lbl">약점 =</span><input inputmode="decimal" autocomplete="off" placeholder="계산한 값" aria-label="직격"><span class="bx-unit">${esc(ph.ans.unit||'')}</span><button class="bx-go rune">✧ 직격</button></form>`);
 else if(B.state==='noch'){const f=B.phases[B.phases.length-1].ans;box('p-noch',B.stage>=2?'✧ 무영창':'✧ 무영창 도전',`<p class="bx-hint">${B.stage>=2?'달인의 일격 — ':'<b class="gold">도전</b> — 틀리면 반격이 두 배예요. 성공하면 이 종족은 바로 달인. '}장벽을 거치지 않고 <b>약점(답)</b>을 바로 ${isSym()?'식으로':'계산해'} 적어요.</p>${isSym()?symKeys():''}<form class="bx-in big" data-in ${isSym()?'data-sym':''}><span class="bx-lbl">약점 =</span><input ${isSym()?'id="bxExpr" spellcheck="false"':'inputmode="decimal"'} autocomplete="off" placeholder="${isSym()?'답(식)':'답'}" aria-label="무영창"><span class="bx-unit">${esc(f?.unit||'')}</span><button class="bx-go rune">✧ 무영창</button></form>`);}
 else if(B.state==='judge')box('p-judge','⚖ 진위 공방',`<p class="bx-hint">몬스터가 술식을 외고 있다 — 이 진술은?</p><blockquote class="bx-chant">「${esc(ph.text)}」</blockquote><div class="bx-ox"><button data-ox="1"><b>공명</b><small>참이다 · O</small></button><button data-ox="0"><b>반박</b><small>거짓이다 · X</small></button></div>`);
 else if(B.state==='strike'){const q=B.q;box('p-strike',ph.final?'✸ 마지막 일격':'✸ 약점 찌르기',`<p class="bx-hint">${ph.final?'장벽이 다 깨졌다! 원래 문제의 답 — ':''}몸에 뜬 약점을 골라 찔러요(1~${q.ch.length}).${ph.test?' 장벽에서 세운 식과 같은 보기를 찔러요.':''}</p><div class="bx-weaklist">${q.ch.map((c,i)=>`<button data-c="${i+1}" ${B.tried.has(i+1)||B.elim.has(i+1)?'disabled':''}><span>${N[i]}</span>${q.chh?q.chh[i]:esc(c)}</button>`).join('')}</div>`);}
 wireWork();
}
// 영창 명세: 카드 한 장(기본) 또는 합성 카드 → {card, socks:[{key,label,name,unit,val}], tkey, tLabel, unit, val, chain:[장벽 번호…], say}
function specOf(c,P,chain,socks){const ph=B.phases[P],S=c.sym||{};
 return {P,getVal:C=>C.val[P],card:c,socks,tkey:c.compound?'T':ph.target,tLabel:S[c.compound?'T':ph.target]?.label||ph.target,unit:ph.unit||'',val:ph.val,chain,say:c.compound?`${chain.length}겹 사슬 — ${chain.map(x=>B.phases[x].say).join(' → ')}`:ph.say,inverse:!c.compound&&ph.target!==c.lhs};}
function basicSpec(c,P){const ph=B.phases[P],S=c.sym||{};return specOf(c,P,[P],Object.entries(ph.known).map(([k,v])=>({key:k,label:S[k]?.label||k,name:S[k]?.name||'',unit:S[k]?.unit||'',val:v,get:C=>C.known[P][k]})));}
function circleHtml(sp){
 if(isSym())return circleSym(sp);
 const c=sp.card,L=labels(c),n=sp.socks.length;
 const eq=(()=>{const lab={...L};for(const k of sp.socks.map(x=>x.key))if(B.fill[k]!=null)lab[k]=`(${fmt(B.fill[k].v)})`;lab[sp.tkey]='?';try{return `${lab[c.lhs]} = ${Spell.pretty(c.rhs,lab)}`;}catch{return front(c);}})();
 const socket=(x,i)=>{const f=B.fill[x.key];return `<button class="bx-sock${f?' set':''}${B.chipSel!=null&&!f?' ready':''}" style="--a:${-90+i*360/n}deg" data-sock="${esc(x.key)}"><b>${esc(x.label)}</b><span>${f?esc(fmt(f.v)+' '+(f.u||'')):'?'}</span><small>${esc(x.name)}${x.unit?' · '+esc(x.unit):''}</small></button>`;};
 const chips=B.chips.map((ch,i)=>`<button class="bx-chip${B.chipSel===i?' on':''}${ch.from==='calc'?' calc':''}" data-chip="${i}" draggable="true">${esc(fmt(ch.v))}<small>${esc(ch.u||'')}</small></button>`).join('');
 return `${circleCore(sp,eq,sp.socks.map(socket).join(''))}
  ${B.state==='charge'?`<form class="bx-in big bx-charge" data-in><span class="bx-lbl">${esc(sp.tLabel)} =</span><input inputmode="decimal" autocomplete="off" placeholder="계산기로 구한 값" aria-label="결과"><span class="bx-unit">${esc(sp.unit)}</span><button class="bx-go rune">✦ 발동</button></form>`
   :`<div class="bx-chips"><header>값 조각 — 골라서(또는 끌어서) 술식진의 기호 자리에</header>${chips}</div>`}`;
}
// 둥근 술식진: 가운데 식, 둘레에 기호 자리
function circleCore(sp,eq,around){const c=sp.card;
 return `<button type="button" class="bx-back float" data-back>← 카드 다시 고르기 <kbd>Esc</kbd></button><div class="bx-magic${c.compound?' compound':''}${B.state==='charge'?' charged':''}">
  <svg class="bx-magic-ring" viewBox="0 0 400 400"><circle cx="200" cy="200" r="196"/><circle cx="200" cy="200" r="170"/><circle cx="200" cy="200" r="104"/><path d="M200 30 L347 285 L53 285Z"/><path d="M200 370 L53 115 L347 115Z"/>${[...Array(36)].map((_,i)=>`<line x1="200" y1="4" x2="200" y2="${i%3?14:22}" transform="rotate(${i*10} 200 200)"/>`).join('')}</svg>
  <div class="bx-magic-core"><small>${esc(c.name)}</small><code>${esc(eq)}</code><p>구할 것 <b>${esc(sp.tLabel)}</b>${sp.inverse?' · 역상(이 문자로 정리)':''}${c.compound?` · 합성 ${sp.chain.length}겹`:''}</p><em>${esc(sp.say||'')}</em></div>
  ${around}</div>`;}
// 문자 보스의 술식진: 기호 자리마다 식을 적고 「조립」 → 결과 식을 적어 발동
function circleSym(sp){const c=sp.card,L=labels(c),n=sp.socks.length;
 const eq=(()=>{const lab={...L};for(const x of sp.socks)if(B.fill[x.key]!=null)lab[x.key]=`(${B.fill[x.key]})`;lab[sp.tkey]='?';try{return `${lab[c.lhs]} = ${Spell.pretty(c.rhs,lab)}`;}catch{return front(c);}})();
 if(B.state==='charge')return circleCore(sp,eq,sp.socks.map((x,i)=>`<div class="bx-sock set" style="--a:${-90+i*360/n}deg"><b>${esc(x.label)}</b><span>${esc(B.fill[x.key]||'')}</span></div>`).join(''))+`${symKeys()}<form class="bx-in big bx-charge" data-in data-sym><span class="bx-lbl">${esc(sp.tLabel)} =</span><input id="bxExpr" autocomplete="off" spellcheck="false" placeholder="결과를 기호식으로 (예: b^2*h^2/4)"><button class="bx-go rune">✦ 발동</button></form>`;
 return `<form data-symsock>`+circleCore(sp,eq,sp.socks.map((x,i)=>`<label class="bx-sock sym" style="--a:${-90+i*360/n}deg"><b>${esc(x.label)}</b><input data-ss="${esc(x.key)}" autocomplete="off" spellcheck="false" value="${esc(B.fill[x.key]||'')}" placeholder="식"><small>${esc(x.name)}</small></label>`).join(''))+`${symKeys()}<div class="bx-symgo"><span>기호 자리마다 무엇이 들어가는지 식으로 — 문제의 문자·숫자·깬 장벽 이름</span><button class="bx-go">조립 ▶</button></div></form>`;}
function symAssemble(form){const sp=B.spec;
 for(const x of sp.socks){const v=form.querySelector(`[data-ss="${x.key}"]`).value.trim();if(!v){toast(`${x.label} 자리가 비었어요`);return;}B.fill[x.key]=v;}
 for(const x of sp.socks){const r=symCheck(B.fill[x.key],x.get);if(!r.ok){delete B.fill[x.key];return hurt(.4,'오배치',`${x.label}(${x.name}) 자리의 식이 맞지 않아요. ${r.why}`);}}
 B.state='charge';SFX.play('vb_combo');say('기호 조립 완료! 이제 결과를 식으로 적어 발동해요.');work();}
// ── 자작 영창: 장벽 고르기 → 그 사슬의 기호로 식 적기 → 판정 → 계산기로 발동
function chainFor(P){const ch=Forge.chainOf(B.phases,P,j=>!B.broken.has(j));const out=ch.every(x=>(B.phases[x].deps||[]).every(d=>ch.includes(d)||B.broken.has(d)));return out?ch:null;}
function writable(){return spellLeft().filter(P=>cardBy(B.phases[P].card)?.type==='spell'&&chainFor(P));}
function writeHtml(){
 if(B.wt==null)return `<p class="bx-hint">외워 둔 식으로 깰 장벽을 골라요. 그 장벽과, 그 장벽까지 이어진 술식 사슬 전체를 <b>한 식</b>으로 적으면 한꺼번에 깨져요.</p><div class="bx-wtlist">${writable().map(P=>{const ch=chainFor(P),y=cardBy(B.phases[P].card).sym[B.phases[P].target];return `<button data-wt="${P}"><b>${esc(y?.label||'')} <small>${esc(y?.name||'')} [${esc(B.phases[P].unit||'')}]</small></b><span>${ch.length}겹 — ${esc(ch.map(x=>B.phases[x].say).join(' → '))}</span></button>`;}).join('')}</div><button class="bx-back" data-back>← 명령으로</button>`;
 const r=B.wr;return `<p class="bx-hint">구할 것 <b>${esc(r.target.label)}</b> (${esc(r.target.name)}, ${esc(B.phases[B.wt].unit||r.target.unit||'')}) — 아래 기호로 식을 적어요. 맞으면 값이 대입되고, 계산기로 발동해요. <small>(곱하기 *, 거듭제곱 ^, sqrt( ), π = pi)</small></p>
  <div class="bx-keys">${r.free.map(f=>`<button type="button" data-key="${esc(f.key)}"><b>${esc(f.label)}</b><small>${esc(f.key)} · ${esc(f.name)} = ${esc(fmt(B.wbase[f.key]))} ${esc(f.unit||'')}</small></button>`).join('')}</div>
  <form class="bx-in" data-wform><span class="bx-lbl">${esc(r.target.label)} =</span><input id="bxExpr" autocomplete="off" spellcheck="false" placeholder="예: p*d*S/(2*su)" aria-label="식"><button class="bx-go rune">✍ 영창</button></form><button class="bx-back" data-back>← 장벽 다시 고르기</button>`;
}
function pickWrite(P){const ch=chainFor(P);if(!ch)return;B.wt=P;B.wchain=ch;B.wr=Forge.recipeOf(B.phases,ch);B.wbase=Forge.baseOf(B.phases,ch,B.wr);work();setTimeout(()=>$('#bxExpr')?.focus(),30);}
function writeSubmit(expr){
 const r=B.wr,v=Forge.verify(r,expr,B.wbase);
 if(!v.ok)return hurt(v.dim?.8:1,'술식 붕괴',v.why+' 막히면 카드로 한 장씩 깨는 기본 경로도 있어요.');
 const c={id:'write',type:'spell',compound:true,name:'자작 영창',lhs:'T',rhs:expr,sym:{T:{label:r.target.label,unit:r.target.unit,name:r.target.name},...Object.fromEntries(r.free.map(f=>[f.key,{label:f.label,unit:f.unit,name:f.name}]))}};
 B.spec=specOf(c,B.wt,B.wchain,r.free.map(f=>({key:f.key,label:f.label,name:f.name,unit:f.unit,val:B.wbase[f.key]})));B.spec.write={r,expr};
 B.spec.socks.forEach(x=>{const f=r.free.find(y=>y.key===x.key);x.get=C=>C.known[B.wchain[f.step]][f.sym];});
 B.fill=Object.fromEntries(B.spec.socks.map(x=>[x.key,isSym()?x.key:{v:x.val,u:x.unit}]));B.state='charge';SFX.play('vb_combo');
 say(isSym()?`공명! 식이 맞아요. 이제 그 식에 문제의 문자를 넣어 ${r.target.label}를 기호식으로 적어 발동해요.`:`공명! 식이 맞아요 — 값이 대입됐어요. 이제 계산기로 ${r.target.label}를 구해 발동해요.`,'hit');draw();
}
function wireWork(){const el=$('#bxWork');
 el.querySelector('[data-back]')?.addEventListener('click',back);
 const f=el.querySelector('[data-in]');if(f){f.onsubmit=e=>{e.preventDefault();f.hasAttribute('data-sym')?submitSym(f.querySelector('input').value.trim()):submit(f.querySelector('input').value);};setTimeout(()=>f.querySelector('input')?.focus(),30);}
 const ssf=el.querySelector('[data-symsock]');if(ssf){ssf.onsubmit=e=>{e.preventDefault();symAssemble(ssf);};ssf.querySelectorAll('input').forEach(i=>i.onfocus=()=>{B.focusIn=i;});setTimeout(()=>ssf.querySelector('input')?.focus(),30);}
 el.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{B.unit=b.dataset.u;el.querySelectorAll('[data-u]').forEach(x=>x.classList.toggle('on',x===b));});
 el.querySelectorAll('[data-ox]').forEach(b=>b.onclick=()=>judge(b.dataset.ox==='1'));
 el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>strike(+b.dataset.c));
 el.querySelectorAll('[data-chip]').forEach(b=>{b.onclick=()=>{B.chipSel=B.chipSel===+b.dataset.chip?null:+b.dataset.chip;work();};b.ondragstart=e=>e.dataTransfer.setData('text/plain',b.dataset.chip);});
 el.querySelectorAll('#bxExpr').forEach(i=>i.onfocus=()=>{B.focusIn=i;});
 el.querySelectorAll('[data-wt]').forEach(b=>b.onclick=()=>pickWrite(+b.dataset.wt));
 el.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{const i=(B.focusIn&&document.body.contains(B.focusIn))?B.focusIn:$('#bxExpr');if(!i)return;const p=i.selectionStart??i.value.length;i.value=i.value.slice(0,p)+b.dataset.key+i.value.slice(p);i.focus();});
 const wf=el.querySelector('[data-wform]');if(wf)wf.onsubmit=e=>{e.preventDefault();writeSubmit($('#bxExpr').value.trim());};
 el.querySelectorAll('[data-sock]').forEach(b=>{b.onclick=()=>{if(B.state==='charge')return;if(B.fill[b.dataset.sock]){delete B.fill[b.dataset.sock];work();return;}if(B.chipSel!=null)place(b.dataset.sock,B.chipSel);};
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
 if(k==='mind'){B.state='mind';return draw();}
 if(k==='write'){B.state='write';B.wt=null;return draw();}
 if(k==='noch'){B.state='noch';B.challenge=B.info.tier==='boss'&&B.stage<2;return draw();}
 if(k==='judge'){B.state='judge';return draw();}
 if(k==='strike'){B.state='strike';return draw();}
}
function back(){if(B.state==='write'&&B.wt!=null){B.wt=null;return work();}if(B.spec?.write&&(B.state==='charge')){B.spec=null;B.fill={};B.state='write';return work();}if(B.state==='circle'||B.state==='charge'){B.fill={};B.chipSel=null;B.card=null;B.state='cmd';return openHand();}B.state='cmd';closeHand();draw();}
function bounce(){SFX.play('thud');fxClass('#bxMon','barrier');floatText('BLOCKED','block');say('술식 장벽에 튕겨 나갔어요! 식을 세워야 하는 장벽이에요 — 【영창】으로 깨요.');}
// 패: 필요한 카드 + 헷갈리는 카드 + 같은 개념 카드 + 마도서 카드 = 5장
function openHand(){
 const rd=spellLeft().filter(ready),ph=B.phases[rd[0]],need=cardBy(ph.card),own=RPG.cards().filter(c=>(c.type==='spell'||c.type==='convert')&&!c.compound);
 B.comp=compounds();
 const pool=new Set([...B.comp.slice(0,2).map(x=>x.card.id),...rd.slice(0,3).map(i=>B.phases[i].card)]);for(const d of need.decoy||[])if(RPG.hasCard(d)&&pool.size<4)pool.add(d);
 for(const c of own)if(pool.size<4&&c.concept===need.concept&&c.id!==need.id)pool.add(c.id);
 const rest=own.filter(c=>!pool.has(c.id));while(pool.size<5&&rest.length)pool.add(rest.splice(Math.floor(Math.random()*rest.length),1)[0].id);
 B.hand=[...pool].sort(()=>Math.random()-.5).map(id=>cardBy(id)||Forge.card(id));B.state='hand';draw();
 const h=$('#bxHand');h.hidden=false;SFX.play('card');
 h.innerHTML=`<p><b>마도서가 열렸다</b> — 깰 수 있는 장벽: ${esc(rd.map(i=>B.phases[i].say).join(' · '))} — 어느 술식으로? <small>1~${B.hand.length} · Esc 닫기</small></p><div class="bx-fan">${B.hand.map((c,i)=>`<button class="bx-card${B.hint===c.id?' hint':''}${c.compound?' compound':''}" style="--i:${i};--n:${B.hand.length};${Elements.vars(Elements.ofCard(c))}" data-h="${i}"><small>${i+1}</small><i class="bx-card-el">${Elements.get(Elements.ofCard(c)).hanja}</i><b>${esc(c.name)}</b><code>${esc(front(c))}</code><em>${esc(c.compound?'합성':c.type==='convert'?'변환':'술식')}</em></button>`).join('')}</div>`;
 h.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>chooseCard(+b.dataset.h));
}
function closeHand(){const h=$('#bxHand');if(h){h.hidden=true;h.innerHTML='';}B.hand=null;}
function chooseCard(i){
 const c=B.hand[i];closeHand();B.hint=null;
 if(c.compound){const m=(B.comp||[]).find(x=>x.card.id===c.id);if(!m){B.state='cmd';draw();return say(`「${c.name}」로 접을 사슬이 지금은 열려 있지 않아요.`);}
  B.spec=m.spec;B.cur=m.spec.chain[m.spec.chain.length-1];B.fill={};B.chipSel=null;B.state='circle';SFX.play('vb_go');draw();return say(`합성 술식 「${c.name}」 — ${m.spec.chain.length}겹을 한 번에 깰 술식진이에요. 값 조각을 끼워요.`);}
 const j=spellLeft().find(x=>B.phases[x].card===c.id&&ready(x));
 if(j==null){B.state='cmd';if(spellLeft().some(x=>B.phases[x].card===c.id)){draw();return say(`「${c.name}」에 넣을 값이 아직 없어요. 그 값을 만드는 앞 장벽부터 깨요.`);}
  return hurt(.5,'불협화음',`「${c.name}」는 지금 깰 수 있는 장벽의 술식이 아니에요.`);}
 B.cur=j;B.card=c.id;B.spec=basicSpec(c,j);B.fill={};B.chipSel=null;B.state='circle';SFX.play('vb_go');draw();
 say(`「${c.name}」 술식진을 폈어요. 값 조각을 기호 자리에 끼워 영창을 완성해요.`);
}
// 값 조각을 기호 자리에: 맞는 값이면 끼워지고, 다 차면 충전 단계(계산기로 결과)
function place(s,ci){
 const sp=B.spec,x=sp.socks.find(y=>y.key===s),ch=B.chips[ci];if(!ch||!x)return;B.chipSel=null;
 if(!close(ch.v,x.val,1e-4)){work();return hurt(.4,'오배치',`${fmt(ch.v)} ${ch.u||''}는 ${x.label}(${x.name}) 자리가 아니에요. 단위와 접두어까지 맞는 조각을 골라요.`);}
 B.fill[s]=ch;SFX.play('stamp');
 if(sp.socks.every(y=>B.fill[y.key]!=null)){B.state='charge';SFX.play('vb_combo');say('영창 조립 완료! 이제 계산기로 결과를 구해 발동해요.');}
 work();
}
// 이 보스에서 쓸 수 있는 합성 카드: 사슬이 들어맞고(구조), 사슬 밖 재료가 갖춰졌고, 이 문제 값에서도 식이 맞는 것
function compounds(){const out=[];
 for(const c of Forge.cards()){const m=Forge.match(B.phases,c.recipe,x=>!B.broken.has(x));if(!m)continue;const chain=[...m.map];
  if(!chain.every(x=>(B.phases[x].deps||[]).every(d=>chain.includes(d)||B.broken.has(d))))continue;
  const base={};c.recipe.free.forEach(f=>base[f.key]=B.phases[m.map[f.step]].known[f.sym]);if(!Forge.verify(c.recipe,c.rhs,base).ok)continue;
  out.push({card:c,spec:specOf(c,m.P,chain,c.recipe.free.map(f=>({key:f.key,label:f.label,name:f.name,unit:f.unit,val:base[f.key],get:C=>C.known[m.map[f.step]][f.sym]})))});}
 return out;}
function submit(raw){
 const v=parseNum(raw);if(v==null){toast('숫자로 입력해 주세요 (예: 12.5, 3.2e3)');return;}
 if(B.state==='mind')return mind(v);
 if(B.state==='noch')return noch(v);
 if(B.state==='charge')return cast(v);
 const ph=B.phases[B.i];
 if(ph.type==='input'){
  if(ph.units.length>1&&!B.unit){toast('단위도 골라 주세요');return;}
  const okV=close(v,ph.val,.01),okU=!ph.units.length||B.unit===ph.unit;
  if(okV&&okU)return hit(`명중! ${fmt(ph.val)} ${ph.unit}`);
  if(okV&&!okU)return hurt(1,'접두어 착시',`숫자는 맞는데 단위가 ${B.unit}이에요. ${ph.unit}로 읽어야 해요.`);
  const wi=B.q.ch.findIndex((c,i)=>{const x=choiceNum(c);return i!==B.q.a-1&&x&&Math.abs(x.v-v)<=Math.abs(x.v)*.01;}),wn=wi>=0&&(B.ex.wrong||{})[wi+1];   // 이 값이 나오는 실수를 문제가 알고 있으면 그 설명으로
  if(wn)return hurt(1,B.duel?.traps?.length?B.duel.traps[B.mistakes%B.duel.traps.length]:trapName(v,ph.val),`${fmt(v)}는 아니에요. ${wn}`);
  return hurt(1,trapName(v,ph.val),`${fmt(v)}는 아니에요. ${trapNote(v,ph.val)}`);}
 return hurt(1,trapName(v,ph.val),`${fmt(v)}는 아니에요. ${trapNote(v,ph.val)}`);
}
// 문자 보스의 입력(식): 발동·암산·무영창
function submitSym(expr){if(!expr){toast('식을 적어 주세요');return;}
 if(B.state==='charge'){const sp=B.spec,r=symCheck(expr,sp.getVal);if(!r.ok)return hurt(1,'계산 미끄러짐',r.why);
  let msg=`발동! ${sp.tLabel} = ${expr}`;
  if(sp.write&&sp.chain.length>=2&&!Forge.has(sp.write.r)&&!B.arena){const fc=Forge.forge({...sp.write.r,base:undefined},sp.write.expr,B.info.concept,'battle');msg+=` — 자작 영창 「${fc.name}」이(가) 마도서에 새겨졌어요!`;B.forged=fc.name;}
  return hit(msg,sp.chain);}
 if(B.state==='mind'){const fs=answerWall(),P=spellLeft().find(i=>i!==fs&&symCheck(expr,C=>C.val[i]).ok);
  if(P==null){if(symCheck(expr,C=>C.fin).ok)return say('그건 약점(답) 식 자체예요 — 【무영창】으로 쳐요.');return hurt(1.2,'오산','그 식은 남은 장벽 어느 것과도 맞지 않아요.');}
  return hit(`암산 돌파! ${B.phases[P].say} → ${expr}`,mindSet(P));}
 if(B.state==='noch'){const r=symCheck(expr,C=>C.fin);if(r.ok){B.noch=true;return hit(`무영창! 약점 = ${expr}`,B.phases.map((p,i)=>i).filter(i=>!B.broken.has(i)));}
  return hurt(B.stage>=2?1.5:2.5,'무영창 역류',r.why+' 막히면 장벽을 하나씩 깨는 기본 경로로 돌아가도 돼요.');}
}
// 발동(술식진이 다 찼을 때): 값이 맞으면 사슬 전체를 깬다. 자작 영창이 두 장 이상을 접었으면 마도서에 새긴다
function cast(v){const sp=B.spec;
 if(!close(v,sp.val,.01))return hurt(1,trapName(v,sp.val),`${fmt(v)}는 아니에요. ${trapNote(v,sp.val)}`);
 B.chips.push({v:sp.val,u:sp.unit,from:'calc'});
 let msg=`발동! ${sp.tLabel} = ${fmt(sp.val)} ${sp.unit}`;
 if(sp.write&&sp.chain.length>=2&&!Forge.has(sp.write.r)&&!B.arena){const fc=Forge.forge({...sp.write.r,base:undefined},sp.write.expr,B.info.concept,'battle');msg+=` — 자작 영창 「${fc.name}」이(가) 마도서에 새겨졌어요!`;B.forged=fc.name;}
 return hit(msg,sp.chain);
}
function judge(o){const ph=B.phases[B.i];if(o===ph.truth)return hit(`${o?'공명':'반박'} 성공! ${ph.note||''}`);return hurt(1,'거짓 진술',`${ph.truth?'옳은':'틀린'} 진술이었어요. ${ph.note||''}`);}
function strike(n){if(B.tried.has(n)||B.elim.has(n))return;if(n===B.q.a)return hit('약점 명중!');B.tried.add(n);const w=(B.ex.wrong||{})[n];return hurt(1,B.duel?.traps?.length?B.duel.traps[B.mistakes%B.duel.traps.length]:'가짜 약점',w||'그곳은 약점이 아니었어요. 【분석】으로 단서를 다시 봐요.');}
function parseNum(s){s=String(s||'').trim().replace(/,/g,'').replace(/[×x]\s*10\s*\^?\s*/i,'e').replace(/−/g,'-').replace(/\s+/g,'');if(!s)return null;const v=Number(s);return isFinite(v)?v:null;}
function trapName(v,w){if(!w||!v)return '헛짚기';const r=Math.abs(v/w),l=Math.log10(r);
 if(Math.abs(l-Math.round(l))<.005&&Math.round(l)!==0)return Math.abs(Math.round(l))%3===0?'접두어 착시':'자릿수 함정';
 if([2,.5,4,.25].some(x=>Math.abs(r-x)<.01))return '지름 바꿔치기';if([Math.PI,1/Math.PI].some(x=>Math.abs(r-x)/x<.01))return 'π 빠뜨리기';
 if(Math.abs(v+w)<Math.abs(w)*.01)return '부호 뒤집기';if([60,1/60,9.55,1/9.55,9.8,1/9.8].some(x=>Math.abs(r-x)/x<.02))return '단위 혼선';return '계산 미끄러짐';}
function trapNote(v,w){return {'접두어 착시':'정확히 1000의 거듭제곱만큼 어긋났어요. k·M·G, mm·m를 다시 봐요.','자릿수 함정':'10의 거듭제곱만큼 어긋났어요. 단위 변환이나 소수점을 확인해요.','지름 바꿔치기':'2배(또는 4배) 어긋났어요. 지름과 반지름, 제곱을 다시 봐요.','π 빠뜨리기':'π만큼 어긋났어요.','부호 뒤집기':'크기는 맞는데 부호가 반대예요.','단위 혼선':'60·9.55·9.8 같은 환산 한 번이 빠졌거나 더해졌어요.'}[trapName(v,w)]||'대입한 값과 계산 순서를 하나씩 다시 짚어 봐요.';}

// ── 맞힘·맞음
// 깬다: list = 이번에 깨지는 장벽 번호들(기본은 지금 장벽 하나). 여러 개면 연쇄
function hit(t,list){
 list=list||[B.state==='charge'?B.cur:B.i];const first=B.phaseMiss===0;
 // 속성: 영창한 카드의 속성이 몬스터와 같으면 「속성 공명」(SYNC +10), 율(律) 카드는 촉매. 기술 이름은 카드(또는 몬스터) 개념 마디의 것
 const ce=B.spec?Elements.ofCard(B.spec.card):B.info.elem,reso=!!B.spec&&ce===B.info.elem,arte=Elements.arte(B.spec?.card?.concept||B.info.concept);
 if(reso)B.sync=Math.min(100,B.sync+10);
 setTimeout(()=>{floatText(`${Elements.get(ce).hanja} ${arte}`,'arte');if(reso)setTimeout(()=>floatText('속성 공명','reso'),260);else if(B.spec&&ce==='rul'&&B.info.elem!=='rul')setTimeout(()=>floatText('율 촉매','reso'),260);},60);
 for(const x of list)B.broken.add(x);B.turns++;
 const left=B.phases.findIndex((_,x)=>!B.broken.has(x)),last=left<0;
 const per=B.maxHp/B.phases.length,dmg=last?B.hp:Math.min(B.hp-1,Math.round(per*list.length*(.9+Math.random()*.2)));
 B.hp-=dmg;if(first)B.sync=Math.min(100,B.sync+34*list.length);
 B.log.push({t,c:'ok'});SFX.play(last?'vb_ko':list.length>1?'vb_combo':'vb_break');
 const sp=B.phases[list[0]].type==='spell';fxBeam(sp);
 if(B.duel)LawArt.face($('#bxMon'),last?'hurt':'angry',1400);
 setTimeout(()=>{fxClass('#bxMon','hit');floatText((list.length>1?`${list.length}연쇄 `:first?'CRITICAL ':'')+dmg,first||list.length>1?'crit':'dmg');},sp?380:120);
 B.i=last?B.phases.length:left;B.cur=null;B.spec=null;B.wt=null;B.focusIn=null;B.phaseMiss=0;B.state='busy';B.fill={};B.card=null;B.tried=new Set();B.elim=new Set();closeHand();
 setTimeout(()=>{if(!B)return;if(last)return win();B.state='cmd';B.sel=0;draw();const nx=spellLeft().filter(ready);say(t+(nx.length?` 다음 — ${nx.map(x=>B.phases[x].say).join(' · ')}`:''),'hit');},sp?1100:800);
 draw();
}
// 경로 도우미: 남은 술식 장벽, 재료가 갖춰졌나, 약점(마지막 술식) 장벽
function spellLeft(){return B.phases.map((p,i)=>i).filter(i=>B.phases[i].type==='spell'&&!B.broken.has(i));}
function ready(i){return (B.phases[i].deps||[]).every(d=>B.broken.has(d));}
function finalSpell(){let f=-1;B.phases.forEach((p,i)=>{if(p.type==='spell')f=i;});return f;}
// 답이 곧 장벽 하나의 값이면 그 장벽(암산 대상에서 뺀다 — 그건 무영창). 답이 식(R1+R2, P/1000 …)이면 -1
function answerWall(){const A=B.phases[B.phases.length-1].ans;return A?B.phases.findIndex(p=>p.type==='spell'&&p.as===A.expr):-1;}
function nochOK(){const A=B.phases[B.phases.length-1].ans;return B.info.tier==='boss'&&finalSpell()>=0&&A&&isFinite(A.val);}
// 암산: 값 하나로 장벽 P + 그것만 받치던 앞 장벽(다른 남은 장벽이 쓰지 않는 것)
function mind(v){
 const fs=answerWall(),P=spellLeft().find(i=>i!==fs&&close(v,B.phases[i].val,.005));
 if(P==null){const A=B.phases[B.phases.length-1].ans;if(A&&close(v,A.val,.01)){return say('그건 약점 값(답) 자체예요 — 【무영창】으로 쳐요.');}
  return hurt(1.2,'오산',`${fmt(v)}는 남은 장벽 어느 값과도 맞지 않아요. 단위는 그 장벽의 단위로 적어요.`);}
 B.chips.push({v:B.phases[P].val,u:B.phases[P].unit||'',from:'mind'});
 return hit(`암산 돌파! ${B.phases[P].say} → ${fmt(B.phases[P].val)} ${B.phases[P].unit||''}`,mindSet(P));
}
// 장벽 P와, P만 받치던(다른 남은 장벽이 쓰지 않는) 앞 장벽들
function mindSet(P){const brk=new Set([P]);let grew=true;
 while(grew){grew=false;for(const a of spellLeft()){if(brk.has(a))continue;const users=B.phases.map((p,i)=>i).filter(i=>(B.phases[i].deps||[]).includes(a));
  if(users.length&&users.every(u=>brk.has(u)||B.broken.has(u))&&[...brk].some(b=>anc(b).has(a))){brk.add(a);grew=true;}}}
 return [...brk];}
function anc(i,acc=new Set()){for(const d of B.phases[i].deps||[])if(!acc.has(d)){acc.add(d);anc(d,acc);}return acc;}
// 무영창: 약점 값(답) 바로 — 남은 장벽 전부(마지막 일격 포함)
function noch(v){
 const f=B.phases[B.phases.length-1].ans;
 if(f.direct){const near=f.vals.reduce((b,x,i)=>Math.abs(x-v)<Math.abs(f.vals[b]-v)?i:b,0);
  if(near===B.q.a-1&&Math.abs(v-f.val)<=Math.abs(f.val)*.03){B.noch=true;return hit(`직격! ${fmt(v)} ${f.unit||''} — 약점 ${N[near]}`);}
  return hurt(1.5,B.duel?.traps?.[B.mistakes%B.duel.traps.length]||trapName(v,f.val),`${fmt(v)}는 약점 값이 아니에요. ${trapNote(v,f.val)} 보기를 보며 【일격】으로 찔러도 돼요.`);}
 if(close(v,f.val,.01)){B.noch=true;const all=B.phases.map((p,i)=>i).filter(i=>!B.broken.has(i));return hit(`무영창! 약점 = ${fmt(f.val)} ${f.unit||''}`,all);}
 const sc=B.stage>=2?1.5:2.5;return hurt(sc,'무영창 역류',`${fmt(v)}는 약점 값이 아니에요. ${trapNote(v,f.val)} 막히면 장벽을 하나씩 깨는 기본 경로로 돌아가도 돼요.`);
}
function hurt(scale,name,t){
 B.mistakes++;B.phaseMiss++;const g=RPG.state(),dmg=Math.max(1,Math.round(B.atk*scale));g.hp=Math.max(0,g.hp-dmg);
 B.log.push({t:`함정 기술 「${name}」 −${dmg}`,c:'bad'});
 const prev=B.state;B.state='busy';SFX.play('wrong');if(B.duel)LawArt.face($('#bxMon'),'smug',1600);fxClass('#bxMon','lunge');
 setTimeout(()=>{fxClass('.bx','hurt');floatText('-'+dmg,'me');},260);
 banner('함정 기술',name,1000).then(()=>{if(!B)return;
  if(g.hp<=0){logAnswer(B.k,false,true);if(!B.arena)Mastery.lose(B.info.concept);if(B.arena)return arenaOut();const d=B.done;B=null;RPG.handler=null;d('lose');return RPG.gameOver();}
  B.state=['circle','charge','attack','judge','strike','mind','noch','write'].includes(prev)?prev:'cmd';draw();say(t,'hurt');});
 draw();
}
function arenaOut(){B.state='done';$('.bx').dataset.st='done';$('#bxWork').className='bx-pop show p-win';$('#bxWork').innerHTML=`<div class="bx-win lose"><small>TRAINING OVER</small><h3>집중력이 바닥났어요</h3><p>훈련장이라 잃는 건 없어요. 풀이 기록과 도감은 남아요.</p><button class="bx-go" data-back>돌아가기 ▶</button></div>`;$('#bxWork [data-back]').onclick=()=>finish('lose');RPG.state().hp=RPG.state().hpMax;}

// ── 분석(스캔) · 버스트
function scan(){const ex=B.ex,box=RPG.layer();const prev=RPG.handler;
 const ans=String(B.q.ch[B.q.a-1]||'');const leak=t=>ans.length>1&&String(t||'').includes(ans);
 box.innerHTML=`<div class="bx-scan"><header><span class="bx-scanline"></span><b>◎ 오르페이아 분석</b><small>${esc(B.info.cname)} · Lv ${B.info.lv}</small><button data-close>닫기 ✕</button></header><div class="bx-scan-body">
  ${ex.given?.length?`<section><h4>스캔한 값</h4><ul>${ex.given.map(g=>`<li><b>${esc(g[0])}</b><span>${esc(g[1]||'')}</span></li>`).join('')}</ul></section>`:''}
  ${ex.find&&!leak(ex.find)?`<section><h4>약점(구할 것)</h4><p>${esc(ex.find)}</p></section>`:''}${ex.key&&!leak(ex.key)?`<section><h4>공략</h4><p>${esc(ex.key)}</p></section>`:''}
  ${(ex.mistakes||[]).length?`<section><h4>이 종족의 함정 기술</h4><ul>${ex.mistakes.map(m=>`<li><b>${esc(m[0])}</b><span>${esc(m[1])}</span></li>`).join('')}</ul></section>`:''}</div></div>`;
 const done=()=>{box.innerHTML='';RPG.handler=prev;};box.querySelector('[data-close]').onclick=done;RPG.handler=e=>{if(RPG.isCancel(e)||RPG.isOk(e)){e.preventDefault();done();}};}
function burst(){const ph=B.phases[B.i];B.sync=0;SFX.play('vb_purify');banner('ORPHEIA BURST','오르페이아가 한 수 보여 줘요',900);
 if(ph.type==='spell'){const r=B.phases[spellLeft().filter(ready)[0]];B.hint=r.card;say(`「${r.say}」엔 「${cardBy(r.card).name}」이에요. 빛나는 카드를 골라요!`,'hit');}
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
 const basic=B.phases.length,turns=Math.max(1,B.turns),comp=Math.min(2,basic/turns),mult=Math.round((first?1.5:1)*comp*100)/100;
 if(!had&&!B.arena)g.defeated[B.k]=mult;RPG.dex(B.k,'beat');logAnswer(B.k,true,first);
 const d=(records.dex||{})[B.k];if(d){d.best=Math.min(d.best||99,turns);save();}
 const ev=Mastery.win(B.info.concept,{first,mistakes:B.mistakes,noch:B.noch,challenge:B.challenge});
 const gain=had||B.arena?0:Math.round(lv*mult),r=RPG.rank();
 $('#bxMon').classList.add('dead');B.state='done';cmd();$('.bx').dataset.st='done';next();$('#bxWork').className='bx-pop show p-win';
 banner(B.noch?'NO-CHANT':'VICTORY',`${B.info.cname} 처치!`,1400).then(()=>{if(ev.some(e=>e.t==='up'||e.t==='skill'))banner('LEVEL UP',ev.find(e=>e.t==='up'||e.t==='skill').msg.split(' — ')[0],1600);});
 const st=B.ex.steps||[],stg=Mastery.stage(B.info.concept);
 $('#bxWork').innerHTML=`<div class="bx-win"><small>${B.noch?'NO-CHANT VICTORY':'VICTORY'}</small><h3>${esc(B.info.cname)} 처치 <em class="bx-turns">${turns}턴${basic>1?` / 기본 경로 ${basic}턴`:''}</em></h3>
  <div class="bx-tally"><span>모험가 랭크</span><b>${B.arena?'훈련장 — 랭크 없음':had?'이미 쓰러뜨린 개체':`+${gain}점${first?' <em>첫 시도 ×1.5</em>':''}${comp>1?` <em>경로 압축 ×${comp.toFixed(2)}</em>`:''}`}</b><span>지금 랭크</span><b>${r.name} · ${r.pts}점${r.next?` <em>${r.nextName}까지 ${r.next-r.pts}</em>`:''}</b>
   <span>종족 숙련도</span><b class="bx-stage-badge s${stg}">${Mastery.NAMES[stg]}</b><span>받은 함정 기술</span><b>${B.mistakes}번</b></div>
  ${ev.length||B.forged?`<ul class="bx-ev">${B.forged?`<li class="skill">마도서에 새 합성 술식 「${esc(B.forged)}」 — 같은 사슬의 보스에서 패에 떠요.</li>`:''}${ev.map(e=>`<li class="${e.t}">${esc(e.msg)}</li>`).join('')}</ul>`:''}
  ${st.length?`<details><summary>풀이 복기 — 기본 경로</summary><ol>${st.map(s=>`<li><b>${esc(s[0])}</b> ${esc(s[1]||'')}${s[2]?`<code>${esc(s[2])}</code>`:''}</li>`).join('')}</ol></details>`:''}<button class="bx-go" data-back>계속 ▶</button></div>`;
if(B.duel)say(B.duel.core?'핵이 갈라졌어요…!':B.duel.left>1?'한 겹 깼어요! 이 부위엔 아직 술식이 남아 있어요.':`${B.duel.part}에 금이 갔어요 — 부위 파괴까지 한 걸음!`,'hit');else say(B.noch?'무영창이라니… 주인님, 진짜 공학사 같았어요!':first?'완벽해요, 주인님! 한 대도 안 맞고 이겼어요♪':'이겼어요! 맞은 함정 기술은 다음엔 피할 수 있어요.','hit');
 const b=$('#bxWork [data-back]');b.onclick=()=>finish('win');setTimeout(()=>b.focus(),50);
}
function finish(r){if(!B)return;RPG.state().sync=B.sync;const d=B.done;B=null;RPG.handler=null;d(r);}

// ── 키보드: 명령 창 ↑↓ Enter / 패 1~5 / 약점 1~5 / 판별 O·X / Esc 뒤로
function keys(e){
 if(!B)return;
 if(B.hand){if(/^[1-9]$/.test(e.key)&&+e.key<=B.hand.length){e.preventDefault();chooseCard(+e.key-1);}else if(RPG.isCancel(e)){e.preventDefault();closeHand();B.state='cmd';draw();}return;}
 if(e.target.closest?.('input'))return;
 if(e.key==='q'||e.key==='Q'){e.preventDefault();toggleIntel();return;}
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

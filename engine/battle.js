'use strict';
// 턴제 전투 — 문제 = 몬스터(docs/배틀-설계.md). 문항 키 하나가 몬스터 한 마리.
//  등급: 연습 문제(계단 4단) = 잡몹 · data/bosses.js·bosses-ox.js에 페이즈가 있는 문항(5단 분해 기출) = 보스 · 나머지 기출 = 네임드(6단 실전 확인)
//  페이즈(= HP 칸) 종류
//   input  : 일반 공격 — 숫자를 직접 입력(현실 계산기로 계산). 연습 문제의 calc로 정답을 다시 계산해 견준다(1%)
//   spell  : 술식 장벽 — 마법 공격만 통한다. 패가 열리고 맞는 영창 카드를 고른 뒤, 대입한 값으로 계산한 결과를 입력
//   ox     : 보기 쪼개기 — 진술 하나의 O/X
//   choice : 결정타·실전 확인 — 원래 기출의 보기에서 고른다
//  틀리면 몬스터의 반격(함정 기술 = 그 실수 이름)으로 집중력(HP)이 준다. HP 0 = 게임 오버. 시간 제한은 없다.
const Battle=(()=>{
const N='①②③④⑤';
let B=null;                // 지금 전투
const EX=k=>(QBY[k]?.exp)||(window.QUESTION_EXPLANATIONS||{})[k]||{};
const conceptOf=k=>(window.QMAP||{})[k]||QBY[k]?.unit||'';
const CON=()=>Object.fromEntries((window.CONCEPTS||[]).map(c=>[c.id,c]));
const cardBy=id=>(window.CARDS||[]).find(c=>c.id===id);
const bossOf=k=>(window.BOSSES||{})[k]||(window.BOSSES_OX||{})[k]||null;
const fmt=v=>{if(!isFinite(v))return String(v);const a=Math.abs(v);if(a!==0&&(a>=1e6||a<1e-3))return v.toExponential(3).replace(/\.?0+e/,'e').replace('e','×10^');return String(+v.toPrecision(5));};
const TIER={mob:'잡몹',boss:'보스',named:'네임드'};

// ── 몬스터 정보(필드의 이름표·도감에도 쓴다)
function tier(k){return bossOf(k)?'boss':QBY[k]?.r==='연습'?'mob':'named';}
function info(k){const q=QBY[k],c=CON()[conceptOf(k)];return {lv:RPG.level(k),tier:tier(k),concept:c?.id||'',cname:c?.name||q?.t||k,locked:missing(k).length>0};}
function title(k){const i=info(k);return `${i.cname} ${TIER[i.tier]}`;}
// 이 몬스터의 술식 장벽을 깨는 데 필요한데 마도서에 없는 카드
function missing(k){const b=bossOf(k);if(!b||!RPG.state())return [];return [...new Set((b.phases||[]).filter(p=>p.card).map(p=>p.card))].filter(id=>!RPG.hasCard(id));}
// 카드 앞면: σ = p·d/(2·t)
function front(c){if(!c?.lhs)return c?.name||'';const L=Object.fromEntries(Object.entries(c.sym||{}).map(([k,v])=>[k,v.label]));try{return `${L[c.lhs]||c.lhs} = ${Spell.pretty(c.rhs,L)}`;}catch{return c.name;}}

// ── 페이즈 만들기. 보스의 영창 페이즈는 정답 값을 미리 계산해 둔다(앞 페이즈 결과는 참값으로 흘려보낸다)
function build(k){
 const q=QBY[k],b=bossOf(k);const ph=[];
 if(b){const env={...(b.test||{})};
  for(const p of b.phases){
   if(p.type==='ox'){ph.push({type:'ox',text:p.text,truth:p.truth,note:p.note,ask:b.ask});continue;}
   const c=cardBy(p.card);const known={};
   for(const [s,v] of Object.entries(p.in||{}))known[s]=typeof v==='number'?v:Spell.evaluate(Spell.parse(String(v)),env);
   const target=p.solve||c.lhs;let val;
   try{val=p.solve?Spell.solve(c,target,known):Spell.evaluate(Spell.parse(c.rhs),known);}catch(e){val=NaN;}
   env[p.as]=val;ph.push({type:'spell',card:p.card,say:p.say,known,target,val,unit:p.unit,as:p.as});
  }
  ph.push({type:'choice',final:true,test:b.test});
 }else if(q.r==='연습'&&q.calc){let v;try{v=Function('"use strict";return ('+q.calc+')')();}catch{v=NaN;}
  const unit=String(q.ch[q.a-1]).replace(/^[-−]?[\d.,]+\s*(×\s*10\S*)?\s*/,'').trim();ph.push({type:'input',val:v,unit});}
 else ph.push({type:'choice'});
 return ph;
}

// ── 전투 시작 → Promise('win'|'lose'|'flee')
function start(k,opts={}){return new Promise(done=>{
 const q=QBY[k];if(!q){toast('몬스터 데이터가 없어요: '+k);return done('flee');}
 RPG.scene='battle';RPG.dex(k,'seen');
 B={k,q,ex:EX(k),info:info(k),phases:build(k),i:0,mistakes:0,done,hand:null,cast:null,log:[],first:opts.first};
 B.atk=6+Math.round(B.info.lv/5);
 document.body.classList.add('vn-mode');BGM.play(B.info.tier==='mob'?'bgm_challenge':'bgm_tension');
 render();say(B.info.locked?`술식 장벽이 단단하다. 마도서에 이 장벽을 깰 카드가 없어요 (${missing(k).map(id=>cardBy(id)?.name||id).join(', ')}). 그 개념을 배운 뒤에 다시 와요.`:opening());
 RPG.handler=keys;
});}
function opening(){const t=B.info.tier,p=B.phases[0];
 if(t==='boss')return `보스 「${B.info.cname}」! 술식 장벽 ${B.phases.filter(x=>x.type!=='choice').length}겹 + 결정타. 페이즈마다 맞는 술식으로 깨요.`;
 if(t==='mob')return `잡몹 「${B.info.cname}」. 계산기로 값을 구해 일반 공격으로 쳐요.`;
 return `네임드 「${B.info.cname}」. 보기 다섯(넷) 중 진짜 약점을 골라 결정타를 넣어요.`;}

// ── 그리기
function render(){
 const q=B.q,ph=B.phases[B.i],g=RPG.state(),pct=Math.max(0,g.hp/g.hpMax*100);
 const fig=(window.QUESTION_FIGURES||{})[B.k];
 const blocks=B.phases.map((p,i)=>`<i class="${i<B.i?'gone':i===B.i?'now':''}${p.type==='spell'?' barrier':''}"></i>`).join('');
 $('#main').innerHTML=`<section class="rpg-battle${B.info.tier==='boss'?' boss':''}" aria-label="전투">
  <header class="bt-mon"><div class="bt-badge ${B.info.tier}">${TIER[B.info.tier]}</div><h2>${esc(B.info.cname)}</h2><span class="bt-lv">Lv ${B.info.lv}</span><div class="bt-hpblocks" title="HP 칸 = 풀이 단계">${blocks}</div><small class="bt-key">${esc(B.k)}</small></header>
  <div class="bt-main"><div class="bt-left"><div class="bt-q${q.qh?" qz-qh":""}">${q.qh?q.qh:esc(q.q)}</div>${fig?.src?`<figure class="bt-fig"><img src="${esc(fig.src)}" alt="${esc(fig.alt||'')}"></figure>`:''}</div>
   <div class="bt-right"><div class="bt-phase" id="btPhase">${phaseHtml(ph)}</div><div class="bt-say" id="btSay"></div></div></div>
  <footer class="bt-foot"><div class="bt-me"><b>상철</b><span>집중력</span><i><b style="width:${pct}%" class="${pct<30?'low':''}"></b></i><em>${g.hp}/${g.hpMax}</em></div>
   <nav class="bt-acts">${acts(ph)}</nav></footer>
  <div class="bt-hand" id="btHand" hidden></div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 wire();
}
function acts(ph){const lock=B.info.locked;
 const a=[['attack','⚔ 일반 공격',lock||ph.type==='choice'||ph.type==='ox'],['magic','✦ 마법 공격',lock||ph.type!=='spell'],['scan','🔍 스캔(단서 노트)',false],['flee','↩ 도망',false]];
 return a.map(([k,t,off],i)=>`<button data-act="${k}" ${off?'disabled':''}><small>${i+1}</small>${t}</button>`).join('');}
function phaseHtml(ph){
 if(!ph)return '';
 const head=`<div class="bt-ph-head">페이즈 ${B.i+1} / ${B.phases.length}${ph.type==='spell'?' · <b class="barrier">술식 장벽</b>':ph.final?' · <b>결정타</b>':''}</div>`;
 if(B.info.locked)return head+'<p class="bt-lock">🔒 아직 상대할 수 없는 적이에요. 필요한 영창 카드를 얻으면 다시 도전해요.</p>';
 if(ph.type==='input')return head+`<p>값을 계산기로 구해 입력해요.</p><form class="bt-input" data-in><input inputmode="decimal" autocomplete="off" placeholder="숫자" aria-label="값"><span class="bt-unit">${esc(ph.unit||'')}</span><button class="primary">일반 공격 ⚔</button></form>`;
 if(ph.type==='spell'){
  if(!B.cast)return head+`<p class="bt-step">${esc(ph.say||'')}</p><p class="bt-hint">마법 공격으로 패를 열고, 이 단계에 맞는 영창 카드를 골라요.</p>`;
  const c=cardBy(ph.card),S=c.sym||{},lab=k=>S[k]?.label||k;
  const rows=Object.entries(ph.known).map(([s,v])=>`<li><b>${esc(lab(s))}</b> = ${esc(fmt(v))} <small>${esc(S[s]?.unit||'')}</small> <span>${esc(S[s]?.name||'')}</span></li>`).join('');
  return head+`<p class="bt-step">${esc(ph.say||'')}</p><div class="bt-card big"><small>${esc(c.name)}</small><code>${esc(front(c))}</code></div>
   <p>대입할 값</p><ul class="bt-known">${rows}</ul><p>구할 것: <b>${esc(lab(ph.target))}</b> ${ph.target!==c.lhs?'<small>(식을 이 문자에 대해 정리 — 역상 영창)</small>':''}</p>
   <form class="bt-input" data-in><input inputmode="decimal" autocomplete="off" placeholder="계산 결과" aria-label="${esc(lab(ph.target))}"><span class="bt-unit">${esc(ph.unit||S[ph.target]?.unit||'')}</span><button class="primary">발동 ✦</button></form>`;}
 if(ph.type==='ox')return head+`<p class="bt-hint">이 진술은 옳은가?</p><blockquote class="bt-ox-text">${esc(ph.text)}</blockquote><div class="bt-ox"><button data-ox="1">O 옳다</button><button data-ox="0">X 틀리다</button></div>`;
 const q=B.q;
 return head+`${ph.final?'<p class="bt-hint">장벽이 모두 깨졌다! 원래 문제의 보기에서 결정타를 골라요.</p>':''}${ph.test?`<p class="bt-hint">(문자로 된 문제 — 앞 페이즈는 시험값 ${esc(Object.entries(ph.test).map(([a,b])=>a+'='+b).join(', '))}으로 확인했어요)</p>`:''}<div class="bt-choices">${q.ch.map((c,i)=>`<button data-c="${i+1}" ${B.tried?.has(i+1)?'disabled':''}><span>${N[i]}</span>${q.chh?q.chh[i]:esc(c)}</button>`).join('')}</div>`;
}
function wire(){
 const el=$('.rpg-battle');
 el.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act));
 el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>pick(+b.dataset.c));
 el.querySelectorAll('[data-ox]').forEach(b=>b.onclick=()=>ox(b.dataset.ox==='1'));
 const f=el.querySelector('[data-in]');if(f){f.onsubmit=e=>{e.preventDefault();submit(f.querySelector('input').value);};setTimeout(()=>f.querySelector('input')?.focus(),30);}
}
function say(t,kind){const s=$('#btSay');if(s)s.innerHTML=`<div class="bt-line ${kind||''}"><img src="${asset('ui/face_'+({hit:'smile',hurt:'worry'}[kind]||'neutral')+'.webp')}" alt=""><p><b>오르페이아</b>${esc(t)}</p></div>`;}

// ── 행동
function act(a){
 if(B.info.locked&&a!=='scan'&&a!=='flee')return;
 const ph=B.phases[B.i];
 if(a==='flee'){if(B.mistakes)logAnswer(B.k,false,false);return end('flee');}
 if(a==='scan')return scan();
 if(a==='attack'){
  if(ph.type==='spell'){SFX.play('thud');shake('.bt-mon');return say('술식 장벽에 튕겨 나갔다! 식을 세워야 하는 단계예요 — 마법 공격으로 맞는 영창 카드를 골라요.');}
  $('[data-in] input')?.focus();return;}
 if(a==='magic'&&ph.type==='spell')return openHand();
}
function openHand(){
 const ph=B.phases[B.i],need=cardBy(ph.card),own=RPG.cards().filter(c=>c.type==='spell'||c.type==='convert');
 const pool=new Set([need.id]);
 for(const d of need.decoy||[])if(RPG.hasCard(d))pool.add(d);
 for(const c of own)if(pool.size<4&&c.concept===need.concept&&c.id!==need.id)pool.add(c.id);
 const rest=own.filter(c=>!pool.has(c.id));while(pool.size<5&&rest.length)pool.add(rest.splice(Math.floor(Math.random()*rest.length),1)[0].id);
 const hand=[...pool].sort(()=>Math.random()-.5).map(cardBy);B.hand=hand;
 const h=$('#btHand');h.hidden=false;SFX.play('card');
 h.innerHTML=`<p>패가 열렸다 — 이 단계의 술식은? <small>(1~${hand.length} · Esc 닫기)</small></p><div class="bt-fan">${hand.map((c,i)=>`<button class="bt-card" style="--i:${i};--n:${hand.length}" data-h="${i}"><small>${i+1} · ${esc(c.name)}</small><code>${esc(front(c))}</code></button>`).join('')}</div>`;
 h.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>chooseCard(+b.dataset.h));
}
function closeHand(){const h=$('#btHand');if(h){h.hidden=true;h.innerHTML='';}B.hand=null;}
function chooseCard(i){
 const ph=B.phases[B.i],c=B.hand[i];closeHand();
 if(c.id===ph.card){B.cast=true;SFX.play('vb_go');$('#btPhase').innerHTML=phaseHtml(ph);wire();return say(`「${c.name}」 영창! 값을 대입하고, 계산기로 ${cardBy(ph.card).sym?.[ph.target]?.label||ph.target}를 구해 발동해요.`);}
 return hurt(.5,'불협화음',`「${c.name}」는 이 단계의 술식이 아니에요. ${need(ph)}`);
}
const need=ph=>`이 단계는 「${ph.say||'…'}」 — 그 일을 하는 식을 찾아요.`;
function submit(raw){
 const ph=B.phases[B.i];const v=parseNum(raw);if(v==null){toast('숫자로 입력해 주세요 (예: 12.5, 3.2e3)');return;}
 const want=ph.val,ok=Math.abs(v-want)<=Math.max(Math.abs(want)*0.01,1e-9);
 if(ok){B.cast=false;return hit(`명중! ${fmt(want)} ${ph.unit||''}`);}
 return hurt(1,trapName(v,want),`${fmt(v)}는 아니에요. ${trapNote(v,want)}`);
}
function parseNum(s){s=String(s||'').trim().replace(/,/g,'').replace(/[×x]\s*10\s*\^?\s*/i,'e').replace(/−/g,'-').replace(/\s+/g,'');if(!s)return null;const v=Number(s);return isFinite(v)?v:null;}
// 틀린 값과 정답의 비로 실수를 짐작해 함정 기술 이름을 붙인다(MISTAKES의 대표 실수와 같은 결)
function trapName(v,w){if(!w||!v)return '헛짚기';const r=Math.abs(v/w),l=Math.log10(r);
 if(Math.abs(l-Math.round(l))<.005&&Math.round(l)!==0)return Math.abs(Math.round(l))%3===0?'접두어 착시':'자릿수 함정';
 if([2,.5,4,.25].some(x=>Math.abs(r-x)<.01))return '지름 바꿔치기';
 if([Math.PI,1/Math.PI].some(x=>Math.abs(r-x)/x<.01))return 'π 빠뜨리기';
 if(Math.abs(v+w)<Math.abs(w)*.01)return '부호 뒤집기';
 if([60,1/60,9.55,1/9.55,9.8,1/9.8].some(x=>Math.abs(r-x)/x<.02))return '단위 혼선';
 return '계산 미끄러짐';}
function trapNote(v,w){const n=trapName(v,w);return {
 '접두어 착시':'정확히 1000의 거듭제곱만큼 어긋났어요. k·M·G, mm·m 접두어를 다시 봐요.','자릿수 함정':'10의 거듭제곱만큼 어긋났어요. 단위 변환이나 소수점을 확인해요.',
 '지름 바꿔치기':'2배(또는 4배) 어긋났어요. 지름과 반지름, 제곱을 다시 봐요.','π 빠뜨리기':'π만큼 어긋났어요.','부호 뒤집기':'크기는 맞는데 부호가 반대예요.',
 '단위 혼선':'60·9.55·9.8 같은 단위 환산 한 번이 빠졌거나 더해졌어요.'}[n]||'대입한 값과 계산 순서를 하나씩 다시 짚어 봐요.';}
function pick(n){
 const q=B.q;if(n===q.a)return hit('결정타!');
 (B.tried||(B.tried=new Set())).add(n);
 const w=(B.ex.wrong||{})[n];return hurt(1,'함정 기술',w||'그 보기는 약점이 아니에요. 스캔으로 단서를 다시 봐요.');
}
function ox(o){const ph=B.phases[B.i];if(o===ph.truth)return hit(`맞아요 — ${ph.note||''}`);return hurt(1,'거짓 진술',`${ph.truth?'옳은':'틀린'} 진술이에요. ${ph.note||''}`);}

function hit(t){
 SFX.play('correct');B.i++;B.tried=null;
 if(B.i>=B.phases.length)return win();
 render();say(t,'hit');shake('.bt-mon','hit');
}
function hurt(scale,name,t){
 B.mistakes++;const g=RPG.state(),dmg=Math.max(1,Math.round(B.atk*scale));g.hp=Math.max(0,g.hp-dmg);
 SFX.play('wrong');render();shake('.rpg-battle','hurt');say(`반격 — 함정 기술 「${name}」! 집중력 −${dmg}. ${t}`,'hurt');
 if(g.hp<=0){logAnswer(B.k,false,true);setTimeout(()=>{B=null;RPG.gameOver();},1100);}
}
function shake(sel,cls){const e=$(sel);if(!e)return;e.classList.remove('bt-shake','bt-hit');void e.offsetWidth;e.classList.add(cls==='hit'?'bt-hit':'bt-shake');}

// ── 스캔(전투 전에 안다 — 단서 노트: 주어진 것·구할 것·알고 풀기)
function scan(){const ex=B.ex,box=RPG.layer();const prev=RPG.handler;
 const ans=String(B.q.ch[B.q.a-1]||'');const leak=t=>ans.length>1&&String(t||'').includes(ans);
 box.innerHTML=`<div class="rpg-menu bt-scan"><nav><b>🔍 스캔 — ${esc(B.info.cname)}</b><button data-close>닫기 ✕</button></nav><div class="rpg-menu-body">
  ${ex.given?.length?`<h4>주어진 것</h4><ul>${ex.given.map(g=>`<li><b>${esc(g[0])}</b> ${esc(g[1]||'')}</li>`).join('')}</ul>`:''}
  ${ex.find&&!leak(ex.find)?`<h4>구할 것</h4><p>${esc(ex.find)}</p>`:''}${ex.key&&!leak(ex.key)?`<h4>알고 풀기</h4><p>${esc(ex.key)}</p>`:''}
  ${(ex.mistakes||[]).length?`<h4>이 종족의 함정 기술</h4><ul>${ex.mistakes.map(m=>`<li><b>${esc(m[0])}</b> ${esc(m[1])}</li>`).join('')}</ul>`:''}</div></div>`;
 const done=()=>{box.innerHTML='';RPG.handler=prev;};box.querySelector('[data-close]').onclick=done;RPG.handler=e=>{if(RPG.isCancel(e)||RPG.isOk(e)){e.preventDefault();done();}};}

// ── 끝
function win(){
 const g=RPG.state(),first=B.mistakes===0,had=B.k in g.defeated,lv=B.info.lv;
 if(!had)g.defeated[B.k]=first;RPG.dex(B.k,'beat');logAnswer(B.k,true,first);
 const gain=had?0:Math.round(lv*(first?1.5:1)),r=RPG.rank();SFX.play('vb_ko');
 const st=B.ex.steps||[];
 $('#btPhase').innerHTML=`<div class="bt-win"><small>VICTORY</small><h3>${esc(B.info.cname)} 처치!</h3><p>${had?'이미 쓰러뜨린 적 있는 개체예요 — 랭크 점수는 처음 한 번만.':`모험가 랭크 +${gain}점${first?' <b>(첫 시도 ×1.5)</b>':''}`}</p><p>지금 랭크 <b>${r.name}</b> · ${r.pts}점${r.next?` · ${r.nextName}까지 ${r.next-r.pts}`:''}</p>
  ${st.length?`<details><summary>풀이 다시 보기</summary><ol>${st.map(s=>`<li><b>${esc(s[0])}</b> ${esc(s[1]||'')}${s[2]?`<code>${esc(s[2])}</code>`:''}</li>`).join('')}</ol></details>`:''}<button class="primary" data-back>필드로 ▶</button></div>`;
 $('.bt-acts').innerHTML='';say(first?'완벽해요, 주인님! 한 번도 안 맞고 이겼어요♪':'이겼어요! 걸린 함정 기술은 다음엔 피할 수 있어요.','hit');
 const back=$('[data-back]');back.onclick=()=>end('win');back.focus();
}
function end(r){const d=B.done;B=null;RPG.handler=null;d(r);}

function keys(e){
 if(!B)return;
 if(B.hand){if(/^[1-9]$/.test(e.key)&&+e.key<=B.hand.length){e.preventDefault();chooseCard(+e.key-1);}else if(RPG.isCancel(e)){e.preventDefault();closeHand();}return;}
 const ph=B.phases[B.i];
 if(e.target.closest?.('input'))return;
 if(ph?.type==='choice'&&/^[1-5]$/.test(e.key)&&+e.key<=B.q.ch.length){e.preventDefault();const b=$(`[data-c="${e.key}"]`);if(b&&!b.disabled)pick(+e.key);return;}
 if(ph?.type==='ox'&&/^[oOxX]$/.test(e.key)){e.preventDefault();ox(/o/i.test(e.key));return;}
 if(/^[1-4]$/.test(e.key)){const b=$(`.bt-acts button:nth-child(${e.key})`);if(b&&!b.disabled){e.preventDefault();b.click();}}
 else if(e.key==='Enter'){const b=$('[data-back]');if(b){e.preventDefault();b.click();}}
}
return {start,info,title,front,missing,build,_b:()=>B};
})();

'use strict';
// 합성 술식 — 숙련 단계의 핵심 기술(docs/배틀-설계.md §4-7, 학습-설계 §5-4).
//  여러 기본 카드를 한 식으로 접은 카드. 얻는 길 두 가지:
//   ① 유도 각인(일시정지 메뉴 「작업대」): 그 종족 숙련이 되면 오르페이아가 접는 법을 알려 준다. 기본 카드 두세 장을 대입·정리해 접은 식을 직접 적는다.
//   ② 자작 영창(전투 「✍ 자작 영창」): 외워 둔 식을 바로 적는다. 맞으면 그 장벽 사슬이 한꺼번에 깨지고, 두 장 이상을 접은 식이면 마도서에 새겨진다.
//  레시피(접을 수 있는 사슬)는 data/bosses.js에서 자동으로 뽑는다 — 「어느 카드의 결과가 어느 카드의 어느 기호로 들어가는가」(in이 앞 결과 이름 하나인 칸).
//   단위 변환 카드(convert)는 사슬에 넣지 않는다(그건 암산의 몫). 사슬 = 술식 카드 2장 이상이 이어진 나무.
//  판정: 플레이어가 적은 식이 「아무 값에서나」 기본 카드를 차례로 푼 값과 같은가(무작위 값 6번) + 차원(공명). 숫자만 우연히 맞는 식은 통과하지 못한다.
//  새긴 합성 카드는 학습 기록(records.forged) — 게임 오버에도 남는다. 같은 구조의 사슬을 가진 보스에서 패에 뜬다.
const Forge=(()=>{
const cardBy=id=>(window.CARDS||[]).find(c=>c.id===id);
const isSpell=id=>cardBy(id)?.type==='spell';
const inputsOf=(c,target)=>[...new Set([...Spell.vars(c.lhs),...Spell.vars(c.rhs)])].filter(v=>v!==target&&(c.sym||{})[v]);

// ── 사슬(phase 목록 + 끝 장벽 P) → 레시피. phase는 {card, target, links:{기호: phase 번호}} 꼴(전투의 B.phases와 같은 모양)
function chainOf(phases,P,ok=()=>true){
 const out=[];const walk=i=>{if(out.includes(i))return;for(const j of Object.values(phases[i].links||{}))if(isSpell(phases[j].card)&&ok(j))walk(j);out.push(i);};
 walk(P);return out;   // 조상 먼저(위상 순서), 마지막이 P
}
function recipeOf(phases,chain){
 const loc=new Map(chain.map((p,i)=>[p,i])),used=new Set(),free=[];
 const steps=chain.map((p,i)=>{const ph=phases[p],c=cardBy(ph.card),links={};
  for(const [s,j] of Object.entries(ph.links||{}))if(loc.has(j))links[s]=loc.get(j);
  for(const s of inputsOf(c,ph.target))if(links[s]==null){let key=s,n=2;while(used.has(key)||key==='e'||key==='pi'||key==='T')key=s+(n++);used.add(key);const y=c.sym[s];free.push({step:i,sym:s,key,label:y.label+(key!==s?key.slice(s.length).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]):''),q:y.q,unit:y.unit,name:y.name});}
  return {card:ph.card,target:ph.target,links};});
 const last=steps[steps.length-1],lc=cardBy(last.card),ty=lc.sym[last.target];
 const sig=steps.map(s=>`${s.card}:${s.target}:${Object.entries(s.links).sort().map(([k,v])=>k+'>'+v).join(',')}`).join('|');
 return {sig,steps,free,target:{label:ty.label,q:ty.q,unit:ty.unit,name:ty.name},nodim:steps.some(s=>cardBy(s.card).nodim)};
}
// 레시피를 수치로 푼다: env = {key: 값}
function truth(r,env){const vals=[];
 r.steps.forEach((s,i)=>{const c=cardBy(s.card),known={};
  for(const v of inputsOf(c,s.target))known[v]=s.links[v]!=null?vals[s.links[v]]:env[r.free.find(f=>f.step===i&&f.sym===v).key];
  vals.push(s.target===c.lhs?Spell.evaluate(Spell.parse(c.rhs),known):Spell.solve(c,s.target,known));});
 return vals[vals.length-1];}
// 적은 식 판정 → {ok, why}
function verify(r,expr,base){if(base)r={...r,base:{...r.base,...base}};
 let t;try{t=Spell.parse(String(expr).replace(/\s+/g,' '));}catch(e){return {ok:false,why:'식을 읽을 수 없어요 — 곱하기는 * 로, 기호는 아래 목록의 이름으로 적어요.'};}
 const keys=new Set(r.free.map(f=>f.key)),vs=Spell.vars(t),bad=vs.filter(v=>!keys.has(v));
 if(bad.length)return {ok:false,why:`모르는 기호 ${bad.join(', ')} — 아래 목록의 기호만 써요.`};
 if(!r.nodim){try{const d=Spell.dim(t,Object.fromEntries(r.free.map(f=>[f.key,f.q])));const want=Spell.Q[r.target.q];if(want&&d&&String(d)!==String(want))return {ok:false,why:`차원이 맞지 않아요(불협화음) — ${r.target.name}의 차원이 나와야 해요.`,dim:true};}catch(e){return {ok:false,why:'더하기·빼기 양쪽의 차원이 달라요(불협화음).',dim:true};}}
 let good=0;
 const B0=r.base||{};
 for(let n=0;n<20&&good<6;n++){const env=Object.fromEntries(r.free.map(f=>[f.key,B0[f.key]!=null?B0[f.key]*(1+(Math.random()-.5)*.3):Math.pow(10,-.3+Math.random()*1.6)]));
  let a,b;try{a=truth(r,env);b=Spell.evaluate(t,env);}catch(e){continue;}if(!isFinite(a)||!isFinite(b))continue;
  if(Math.abs(a-b)>Math.max(Math.abs(a)*1e-6,1e-12))return {ok:false,why:'식은 공명하지만 값이 맞지 않아요 — 대입한 자리나 정리 방향을 다시 봐요.'};good++;}
 if(good<3)return {ok:false,why:'이 식은 시험할 수 없었어요.'};
 return {ok:true};
}
// 대입만 한(정리 전) 식 — 막혔을 때 오르페이아가 보여 주는 실마리
function substituted(r){
 try{const L={},show=[];r.free.forEach(f=>L[f.key]=f.key);
  const exprs=r.steps.map((s,i)=>{const c=cardBy(s.card),map={};for(const v of inputsOf(c,s.target))map[v]=s.links[v]!=null?`(${'@'+s.links[v]})`:r.free.find(f=>f.step===i&&f.sym===v).key;
   const side=t=>t.replace(/[A-Za-z_]\w*/g,w=>map[w]!=null?map[w]:w);return {lhs:side(c.lhs),rhs:side(c.rhs),target:s.target===c.lhs?null:map[s.target]||s.target};});
  let txt=exprs[exprs.length-1];const full=x=>x.replace(/@(\d+)/g,(_,k)=>{const e=exprs[+k];return e.target?`[${e.lhs} = ${e.rhs} 를 풀어 얻은 값]`:full(e.rhs);});
  return `${full(txt.lhs)} = ${full(txt.rhs)}`;}catch(e){return '';}}

// ── 레시피 목록(보스 데이터에서) — 개념(보스의 종족)별
let RECIPES=null;
function bossPhases(b){const ph=[],env={...(b.test||{})};for(const p of b.phases||[]){
  // 값 장벽(카드 없는 계산 단계)은 사슬에 넣지 않고 값만 흘려보낸다 — 뒤 카드에겐 주어진 값
  if(!p.card&&p.expr!=null){try{const kn={};for(const [s,v] of Object.entries(p.in||{}))kn[s]=typeof v==='number'?v:Spell.evaluate(Spell.parse(v),env);env[p.as]=Spell.evaluate(Spell.parse(String(p.expr)),{...env,...kn});}catch(e){}continue;}
  if(p.type==='ox'||!p.card)continue;const c=cardBy(p.card);if(!c)continue;const links={},known={};
  for(const [s,v] of Object.entries(p.in||{})){if(typeof v==='string'&&/^[A-Za-z_]\w*$/.test(v)){const j=ph.findIndex(x=>x.as===v);if(j>=0)links[s]=j;}
   try{known[s]=typeof v==='number'?v:Spell.evaluate(Spell.parse(v),env);}catch(e){}}
  const target=p.solve||c.lhs;let val;try{val=p.solve?Spell.solve(c,target,known):Spell.evaluate(Spell.parse(c.rhs),known);}catch(e){val=NaN;}env[p.as]=val;
  ph.push({card:p.card,target,links,as:p.as,known,val});}return ph;}
// 시험 값의 기준: 그 사슬이 실제 문제에서 받던 값(±15%로 흔들어 시험한다 — 정의역이 좁은 식도 시험할 수 있게)
function baseOf(phases,chain,r){const b={};for(const f of r.free){const v=phases[chain[f.step]].known?.[f.sym];if(isFinite(v))b[f.key]=v;}return b;}
function recipes(){if(RECIPES)return RECIPES;const out=new Map();
 for(const [k,b] of Object.entries(window.BOSSES||{})){if(!b.phases?.some(p=>p.card))continue;const ph=bossPhases(b);   // 문자 보스(test)도 넣는다 — 시험 값이 기준값
  ph.forEach((p,i)=>{if(!isSpell(p.card))return;const ch=chainOf(ph,i);if(ch.length<2)return;const r=recipeOf(ph,ch);if(!out.has(r.sig))out.set(r.sig,{...r,base:baseOf(ph,ch,r),concept:b.concept,from:k});});}
 return RECIPES=[...out.values()];}
// 새긴 카드
const R=()=>records.forged||(records.forged={});
function idOf(r){let h=0;for(const ch of r.sig)h=(h*31+ch.charCodeAt(0))>>>0;return 'cx-'+h.toString(36);}
function card(id){const f=R()[id];if(!f)return null;const r=f.recipe;
 return {id,type:'spell',compound:true,concept:f.concept,name:f.name,lhs:'T',rhs:f.expr,recipe:r,
  sym:{T:{label:r.target.label,q:r.target.q,unit:r.target.unit,name:r.target.name},...Object.fromEntries(r.free.map(x=>[x.key,{label:x.label,q:x.q,unit:x.unit,name:x.name}]))},
  note:`${r.steps.length}장을 접은 합성 술식 — ${r.steps.map(s=>cardBy(s.card)?.name).join(' → ')}`};}
function cards(){return Object.keys(R()).map(card).filter(Boolean);}
function has(r){return !!R()[idOf(r)];}
function forge(r,expr,concept,how){const id=idOf(r);const last=cardBy(r.steps[r.steps.length-1].card);
 R()[id]={recipe:r,expr,concept,how,name:`합성 · ${r.target.name||r.target.label}`,from:r.steps.map(s=>s.card),t:Date.now()};save();return card(id);}

// ── 전투 쪽: 이 보스에서 레시피가 들어맞는 사슬 찾기(끝 장벽 P에서 거꾸로 카드·연결이 같은지)
function match(phases,r,isOpen){
 for(let P=0;P<phases.length;P++){const last=r.steps[r.steps.length-1];if(phases[P].card!==last.card||phases[P].target!==last.target||!isOpen(P))continue;
  const map=new Array(r.steps.length);let ok=true;
  const go=(si,pi)=>{if(map[si]!=null&&map[si]!==pi){ok=false;return;}map[si]=pi;const s=r.steps[si];
   for(const [sym,sj] of Object.entries(s.links)){const pj=phases[pi].links?.[sym];if(pj==null||phases[pj].card!==r.steps[sj].card||phases[pj].target!==r.steps[sj].target||!isOpen(pj)){ok=false;return;}go(sj,pj);if(!ok)return;}};
  go(r.steps.length-1,P);if(ok&&map.every(x=>x!=null))return {P,map};}
 return null;}

// ── 작업대(유도 각인) — 일시정지 메뉴 탭에서 그린다
let wsel=0,wtry=0,wmsg='';const whint=new Set();
// 열린(숙련) 것 먼저, 그다음 개념·목표 이름 순 — 새겨도 순서가 바뀌지 않게
function sorted(){const open=r=>Mastery.stage(r.concept)>=1?0:1;return recipes().slice().sort((a,b)=>open(a)-open(b)||a.concept.localeCompare(b.concept)||a.sig.localeCompare(b.sig));}
function benchHtml(){
 const rs=recipes(),byC={};for(const r of rs)(byC[r.concept]||(byC[r.concept]=[])).push(r);
 const open=r=>Mastery.stage(r.concept)>=1,list=sorted();if(wsel>=list.length)wsel=0;const r=list[wsel];
 const CN=c=>(window.CONCEPTS||[]).find(x=>x.id===c)?.name||c;
 const fineMod=typeof RPG!=='undefined'&&RPG.hasOrpMod?.('c15'),g=typeof RPG!=='undefined'?RPG.state?.():null,freeHintLeft=fineMod&&!g?._forgeHintUsed;
 const showHint=r&&open(r)&&!has(r)&&(wtry>=3||whint.has(r.sig));
 const steps=r?r.steps.map((s,i)=>{const c=cardBy(s.card);const ln=Object.entries(s.links).map(([sym,k])=>`${c.sym[sym]?.label} 자리에 ②의 결과`.replace('②','①②③④⑤'[k])).join(', ');return `<li><b>${'①②③④⑤'[i]} ${esc(c.name)}</b> <code>${esc(Battle.front(c))}</code>${s.target!==c.lhs?` <em>→ ${esc(c.sym[s.target]?.label)}에 대해 정리</em>`:''}${ln?`<small>${esc(ln)}</small>`:''}</li>`;}).join(''):'';
 return `<h2>작업대 <small>유도 각인 — 기본 카드를 접어 합성 술식을 새긴다</small></h2>
  <div class="fg"><div class="fg-list">${list.map((x,i)=>`<button data-fg="${i}" class="${i===wsel?'on':''}${open(x)?'':' lock'}${has(x)?' done':''}"><b>${esc(x.target.name||x.target.label)}</b><small>${esc(CN(x.concept))} · ${x.steps.length}장${has(x)?' · 새김':open(x)?'':' · 🔒 숙련 필요'}</small></button>`).join('')||'<p class="pm-note">아직 접을 수 있는 식이 없어요.</p>'}</div>
  ${r?`<div class="fg-work">${open(r)?'':`<p class="pm-trap">「${esc(CN(r.concept))}」 종족을 숙련(2승)까지 올리면 오르페이아가 접는 법을 알려 줘요. 이미 아는 식이라면 전투에서 ✍ 자작 영창으로 바로 증명해도 돼요.</p>`}
   <p class="fg-orp">오르페이아 ▸ ${open(r)?`이 ${r.steps.length}장은 늘 붙어 다녀요. 앞 카드의 결과를 뒤 카드의 그 자리에 통째로 넣고, ${esc(r.target.label)}에 대해 정리하면 한 장으로 접혀요.`:'이 사슬은 아직 잠겨 있어요.'}</p>
   <ol class="fg-steps">${steps}</ol>
   <p>쓸 수 있는 기호 <small>(눌러서 넣기)</small></p><div class="fg-keys">${r.free.map(f=>`<button data-key="${esc(f.key)}" title="${esc(f.name)}"><b>${esc(f.label)}</b><small>${esc(f.key)} · ${esc(f.name)}${f.unit?' · '+esc(f.unit):''}</small></button>`).join('')}</div>
   ${has(r)?`<p class="fg-done">새긴 식: <code>${(()=>{const L=Object.fromEntries(r.free.map(f=>[f.key,f.label]));const h=window.MathType&&MathType.eq('T__',R()[idOf(r)].expr,{...L,T__:r.target.label});return h||`${esc(r.target.label)} = ${esc(Spell.pretty(R()[idOf(r)].expr,L))}`;})()}</code></p>`:''}
   <form class="fg-in" data-fgform ${open(r)?'':'hidden'}><span>${esc(r.target.label)} =</span><input id="fgExpr" autocomplete="off" spellcheck="false" placeholder="예: p*d*S/(2*su)"><button class="bx-go rune">각인 ✦</button></form>
   ${open(r)&&!has(r)&&!showHint&&freeHintLeft?`<button type="button" class="pm-btn" data-fghint>⌬ [제7설계도 · 정밀 손끝] 대입 실마리 바로 보기 (1회)</button>`:''}
   ${wmsg?`<p class="fg-msg">${wmsg}</p>`:''}${showHint?`<p class="fg-hint">실마리 — 대입만 하면: <code>${esc(substituted(r))}</code> 여기서 ${esc(r.target.label)}만 남게 정리해요.</p>`:''}
   <p class="pm-note">곱하기 *, 나누기 /, 거듭제곱 ^, 제곱근 sqrt( ), π는 pi. 기호는 버튼 아래 영문 이름으로 적어요.</p></div>`:''}</div>`;
}
function benchWire(box,redraw){
 box.querySelectorAll('[data-fg]').forEach(b=>b.onclick=()=>{wsel=+b.dataset.fg;wtry=0;wmsg='';redraw();});
 box.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{const i=$('#fgExpr');if(!i)return;const p=i.selectionStart??i.value.length;i.value=i.value.slice(0,p)+b.dataset.key+i.value.slice(p);i.focus();});
 box.querySelector('[data-fghint]')?.addEventListener('click',()=>{const r=sorted()[wsel],g=RPG.state?.();if(!r)return;whint.add(r.sig);if(g)g._forgeHintUsed=1;SFX.play('select');redraw();});
 const f=box.querySelector('[data-fgform]');if(f){f.onsubmit=e=>{e.preventDefault();const r=sorted()[wsel],ex=$('#fgExpr').value.trim();
  const v=verify(r,ex);if(v.ok){const c=forge(r,ex,r.concept,'bench');SFX.play('vb_purify');wmsg=`✦ 각인 성공 — 「${esc(c.name)}」가 마도서에 새겨졌어요. 같은 사슬의 보스에서 한 장으로 여러 겹을 깰 수 있어요.`;wtry=0;}
  else{wtry++;SFX.play('wrong');wmsg=`✕ ${esc(v.why)}`;}redraw();};
  f.querySelector('input').addEventListener('keydown',e=>e.stopPropagation());}
}
return {baseOf,recipes,recipeOf,chainOf,truth,verify,substituted,forge,cards,card,has,idOf,match,benchHtml,benchWire,inputsOf};
})();

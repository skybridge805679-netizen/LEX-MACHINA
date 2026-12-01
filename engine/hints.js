'use strict';
// 풀이 메모(힌트 아이템) — 2026.11.30 주인님 착상: 「힌트를 상점에서 판다, 돈만이 아니라 그 유형의 재화를 요구, 재화는 그 유형 잡몹에서」.
//  · 재화 = 개념마다 「○○ 조각」(G.materials['m:개념']) — 그 종족 잡몹을 잡으면 1개, 첫 시도에 맞혔으면 1개 더(훈련장 제외).
//  · 상점에서 「돈 + 그 개념 조각」으로 그 개념의 풀이 메모를 산다(G.hints[개념]). 값은 상점 데이터(SHOPS[..].hints).
//  · 쓰는 때·곳은 플레이어 재량: 전투 명령 「📜 풀이 메모」(차례 안 씀). 한 전투에서 한 번 펼치면 그 전투 동안 다시 보는 건 공짜.
//  · 알려 주는 것: 원리(계단표 비유·알고 풀기) · 쓰는 공식(카드 앞면·기호표·함정) · 풀이 순서(단계 이름과 설명). 계산 결과 숫자 칸은 싣지 않는다.
//  기록 records.hintUsed[문항] = 횟수(학습 기록 — 어디서 메모에 기댔는지 나중에 복습에 쓸 수 있게).
const Hints=(()=>{
const CON=id=>(window.CONCEPTS||[]).find(c=>c.id===id);
const short=id=>(CON(id)?.name||id).replace(/\(.*?\)/g,'').trim();
const matKey=c=>'m:'+c;
function matName(c){return `${short(c)} 조각`;}
function mats(c,g=RPG.state()){return g?.materials?.[matKey(c)]||0;}
function give(c,n=1,g=RPG.state()){if(!g||!c)return;const M=g.materials||(g.materials={});M[matKey(c)]=(M[matKey(c)]||0)+n;}
function count(c,g=RPG.state()){return g?.hints?.[c]||0;}
function price(shop){return {money:shop?.hints?.money??40,mats:shop?.hints?.mats??3};}
function canBuy(c,shop,g=RPG.state()){const p=price(shop);return (g.money||0)>=p.money&&mats(c,g)>=p.mats;}
function buy(c,shop,g=RPG.state()){if(!canBuy(c,shop,g))return false;const p=price(shop);g.money-=p.money;g.materials[matKey(c)]-=p.mats;const H=g.hints||(g.hints={});H[c]=(H[c]||0)+1;return true;}
// 상점에 올릴 개념: 조각이 하나라도 있거나 메모를 가진 개념
function shelf(g=RPG.state()){const ids=new Set([...Object.keys(g?.materials||{}).filter(k=>k.startsWith('m:')&&g.materials[k]>0).map(k=>k.slice(2)),...Object.keys(g?.hints||{}).filter(c=>g.hints[c]>0)]);return [...ids].filter(CON);}
// 메모 내용: 개념 + (있으면) 지금 장벽의 카드 + 문항 풀이
function body(concept,o={}){const S=(window.STAIRS||{})[concept]||{},ex=o.ex||{},cards=(o.cards&&o.cards.length?o.cards:(window.CARDS||[]).filter(c=>c.concept===concept&&(c.type==='spell'||c.type==='convert')).slice(0,3));
 const steps=(ex.steps||[]).map(s=>[s[0],s[1]||'']);
 return `<div class="hm-body"><section><div class="dw-cap">원리</div>${S.talk?`<p class="hm-big">${esc(S.talk)}</p>`:''}${ex.key?`<p>${esc(ex.key)}</p>`:''}${ex.reason&&!ex.key?`<p>${esc(ex.reason)}</p>`:''}${!S.talk&&!ex.key?`<p>${esc(S.can||'')}</p>`:''}</section>
  ${cards.length?`<section><div class="dw-cap">쓰는 공식</div>${cards.map(c=>Board.cardLine(c)).join('')}</section>`:''}
  ${steps.length?`<section><div class="dw-cap">풀이 순서</div><ol class="hm-steps">${steps.map(s=>`<li><b>${esc(s[0])}</b>${s[1]?` — ${esc(s[1])}`:''}</li>`).join('')}</ol><small class="hm-note">계산은 주인님 계산기로 — 단계마다 나오는 계산 결과 칸은 메모에 싣지 않았어요.</small></section>`:''}</div>`;}
function show(concept,o={}){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;
 box.innerHTML=`<div class="bs-veil"></div><div class="bs-win wide hm"><div class="dw-cap">풀이 메모 · ${esc(CON(concept)?.name||concept)}</div><h3>${esc(o.title||'이렇게 풀어요')}</h3>${body(concept,o)}<div class="bs-act"><button class="dw-go" data-x>메모 접기 <kbd>Esc</kbd></button></div></div>`;
 const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};box.querySelector('[data-x]').onclick=done;
 RPG.handler=e=>{if(RPG.isCancel(e)||RPG.isOk(e)){e.preventDefault();done();}};});}
return {matName,mats,give,count,price,canBuy,buy,shelf,body,show,short};
})();

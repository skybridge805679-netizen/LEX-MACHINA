'use strict';
// 애널라이저(힌트 아이템, 옛 이름 풀이 메모) — 2026.11.30 주인님 착상: 「힌트를 상점에서 판다, 돈만이 아니라 그 유형의 재화를 요구, 재화는 그 유형 잡몹에서」.
//  · 재화 = 개념마다 「○○ 조각」(G.materials['m:개념']) — 그 종족 잡몹을 잡으면 1개, 첫 시도에 맞혔으면 1개 더(훈련장 제외).
//  · 상점에서 「돈 + 그 개념 조각」으로 그 개념의 애널라이저를 산다(G.hints[개념]). 값은 상점 데이터(SHOPS[..].hints).
//  · 쓰는 때·곳은 플레이어 재량: 전투 명령 「⌬ 애널라이저」(차례 안 씀) — 몬스터의 술식 구조를 분석하고 장치는 부서진다(일회용).
//    그 전투 동안은 뽑아 둔 보고서를 「⌬ 분석 결과」로 다시 볼 수 있다.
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
 return `<div class="hm-body"><section><div class="dw-cap">핵심 원리</div>${S.talk?`<p class="hm-big">${esc(S.talk)}</p>`:''}${ex.key?`<p>${esc(ex.key)}</p>`:''}${ex.reason&&!ex.key?`<p>${esc(ex.reason)}</p>`:''}${!S.talk&&!ex.key?`<p>${esc(S.can||'')}</p>`:''}</section>
  ${cards.length?`<section><div class="dw-cap">대조된 공식</div>${cards.map(c=>Board.cardLine(c)).join('')}</section>`:''}
  ${steps.length?`<section><div class="dw-cap">추출된 풀이 경로</div><ol class="hm-steps">${steps.map(s=>`<li><b>${esc(s[0])}</b>${s[1]?` — ${esc(s[1])}`:''}</li>`).join('')}</ol><small class="hm-note">계산은 주인님 계산기로 — 단계마다의 계산 결과는 보고서에 싣지 않았어요.</small></section>`:''}</div>`;}
// 분석: ① 분석 중(조준·스캔·판독) → ② 과부하 파손(일회용) → ③ 반투명 홀로그램 보고서가 전투 화면 위에 떠 있는다.
//  홀로그램은 전투를 막지 않는다(보면서 싸울 수 있다) — 그 전투 동안 「⌬ 분석 결과」로 접고 펼친다. 전투가 끝나면 사라진다(battle.js finish).
let last=null;
function scanFx(concept){return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;RPG.handler=()=>{};
 box.innerHTML=`<div class="az-scan"><div class="az-aim"><i></i><i></i><i></i><i></i><span class="az-beam"></span></div>
  <div class="az-hud"><small>ANALYZER · ${esc(short(concept))}</small><b>술식 구조 분석 중</b><div class="az-bar"><s></s></div>
   <ul><li>대상 고정 <em>OK</em></li><li>술식 층 판독 <em class="d1">OK</em></li><li>공식 대조 <em class="d2">OK</em></li><li>풀이 경로 추출 <em class="d3">OK</em></li></ul></div>
  <div class="az-crack"><svg viewBox="0 0 400 240"><path d="M200 0 L188 70 L214 96 L176 150 L206 178 L190 240 M214 96 L280 80 L330 120 M176 150 L110 160 L60 210"/></svg><b>애널라이저 과부하 — 파손</b></div></div>`;
 SFX.play('transmit');
 setTimeout(()=>{box.querySelector('.az-scan')?.classList.add('broke');SFX.play('vb_glitch');SFX.play('vb_break');},1500);
 setTimeout(()=>{box.innerHTML='';RPG.handler=prev;ok();},2300);});}
function holo(concept,o){last={concept,o};let el=document.getElementById('azHolo');if(!el){el=document.createElement('aside');el.id='azHolo';document.body.appendChild(el);}
 const t=o.target||{},C=CON(concept),no=`AZ-${(concept.length*137+(t.lv||1)*29)%9000+1000}`;
 el.className='az-holo';el.innerHTML=`<div class="azh-beam"></div><div class="azh-in"><header><small>ANALYSIS<i>/</i>${no}</small><button data-x title="접기">✕</button><h3>${esc(t.cname||C?.name||concept)}</h3>
  <p class="azh-tag">${esc(C?.name||concept)} · ${t.tier==='boss'?'보스 · 술식 장벽':t.tier==='named'?'네임드':'잡몹'} · Lv ${t.lv||'?'} · <b>장치 파손</b></p></header>
  <div class="azh-body">${body(concept,o)}</div><footer>${o.left!=null?`남은 애널라이저 · ${esc(short(concept))} ${o.left}개`:''}<span>⌬ 분석 결과로 다시 펼침</span></footer></div>`;
 el.querySelector('[data-x]').onclick=()=>{hide();if(typeof Battle!=='undefined')Battle._redraw?.();};void el.offsetWidth;el.classList.add('on');}
function hide(){document.getElementById('azHolo')?.classList.remove('on');}
function open_(){return document.getElementById('azHolo')?.classList.contains('on');}
function toggle(){const el=document.getElementById('azHolo');if(!el&&last)return holo(last.concept,last.o);if(!el)return;el.classList.toggle('on');SFX.play('select');}
function clear(){document.getElementById('azHolo')?.remove();last=null;}
async function show(concept,o={}){if(o.fresh){await scanFx(concept);SFX.play('correct');}holo(concept,o);}
return {matName,mats,give,count,price,canBuy,buy,shelf,body,show,short,toggle,hide,clear,isOpen:open_};
})();

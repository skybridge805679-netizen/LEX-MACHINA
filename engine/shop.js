'use strict';
// 상점 — 맵 명령 ['shop', 상점 id](data/equip.js의 SHOPS). 장비 사기·팔기, 전술 카드 사기, 덱에서 카드 빼기(재미-설계 ③, 작업 계획 3단계).
const Shop=(()=>{
let tab='equip';
function open(id){return new Promise(ok=>{const S0=(window.SHOPS||{})[id];if(!S0){toast('없는 상점: '+id);return ok();}
 const X=k=>typeof Life!=='undefined'?Life.Town.shopExtra(id,k):[],S={...S0,equip:[...new Set([...S0.equip,...X('equip')])],tactics:[...new Set([...S0.tactics,...X('tactics')])]};   // 마을 발전이 더한 품목
 const box=RPG.layer(),prev=RPG.handler,g=RPG.state();tab='equip';
 const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};
 const E=window.EQUIP||{},T=window.TACTICS||{},tp=c=>(S.tacticPrice||[0,60,120,240])[c.rare||1];
 const draw=()=>{const items=g.items||(g.items={});
  const body=tab==='equip'?`<div class="sh-list">${S.equip.map(id=>{const e=E[id],own=items[id]||0;return `<button class="sh-row" data-buy="${id}" ${g.money<e.price?'disabled':''}><b>${itIco(e.slot)}${esc(e.name)}</b><small>${esc(slotName(e.slot))} · ${esc(whoName(e.who))} · ${esc(statTxt(e))}</small><em>은화 ${e.price}</em><span>${own?`가진 것 ${own}`:''}</span></button>`;}).join('')}</div>`
   :tab==='tactics'?`<div class="sh-list">${S.tactics.map(id=>{const c=T[id];return `<button class="sh-row" data-tbuy="${id}" ${g.money<tp(c)?'disabled':''}><b>${esc(c.name)} <i class="cost">${c.cost}</i></b><small>${esc(c.note||'')}</small><em>은화 ${tp(c)}</em><span>덱에 ${g.deck.filter(x=>x===id).length}</span></button>`;}).join('')}</div>`
   :tab==='hints'?`<p class="sh-note">애널라이저 — 몬스터의 술식 구조를 분석하는 일회용 장치. 분석이 끝나면 과부하로 부서진다. 조립에 그 유형 조각이 든다: 한 개 = 은화 ${Hints.price(S).money} + 조각 ${Hints.price(S).mats}개.</p><div class="sh-list">${Hints.shelf(g).map(c=>`<button class="sh-row" data-hbuy="${c}" ${Hints.canBuy(c,S,g)?'':'disabled'}><b>${itIco('analyzer')||'⌬ '}애널라이저 · ${esc(Hints.short(c))}</b><small>가진 ${esc(Hints.matName(c))} ${Hints.mats(c,g)}개</small><em>은화 ${Hints.price(S).money} + ${Hints.price(S).mats}조각</em><span>가진 것 ${Hints.count(c,g)}</span></button>`).join('')||'<p class="sh-note">아직 조각이 없다. 잡몹을 잡으면 그 유형의 조각이 나온다.</p>'}</div>`
   :tab==='remove'?`<p class="sh-note">덱을 날렵하게 — 한 장 빼는 데 은화 ${S.remove}닢. 덱은 최소 5장.</p><div class="sh-list">${g.deck.map((id,i)=>`<button class="sh-row" data-rm="${i}" ${g.money<S.remove||g.deck.length<=5?'disabled':''}><b>${esc(T[id]?.name||id)}</b><small>${esc(T[id]?.note||'')}</small><em>빼기</em></button>`).join('')}</div>`
   :`<p class="sh-note">가진 장비를 판다(산 값의 절반). 장착 중인 것은 빼고.</p><div class="sh-list">${Object.entries(items).filter(([,n])=>n>0).map(([id,n])=>`<button class="sh-row" data-sell="${id}"><b>${itIco(E[id]?.slot)}${esc(E[id]?.name||id)}</b><small>${esc(statTxt(E[id]||{}))}</small><em>은화 ${Math.floor((E[id]?.price||0)/2)}</em><span>${n}개</span></button>`).join('')||'<p class="sh-note">팔 것이 없어요.</p>'}</div>`;
  const uTac=!RPG.unlocked||RPG.unlocked('tactics'),uAna=!RPG.unlocked||RPG.unlocked('analyzer');
  box.innerHTML=`<div class="sh"><header><b>${esc(S.name)}</b><span>${itIco('coin')}은화 ${g.money||0}닢</span><button data-close>나가기 ✕</button></header><nav>${[['equip','장비'],...(uTac?[['tactics','전술 카드']]:[]),...(S.hints&&uAna?[['hints','애널라이저']]:[]),...(uTac?[['remove','카드 빼기']]:[]),['sell','팔기']].map(([k,t])=>`<button data-tab="${k}" class="${tab===k?'on':''}">${t}</button>`).join('')}</nav>${body}</div>`;
  box.querySelector('[data-close]').onclick=done;box.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;SFX.play('select');draw();});
  box.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const e=E[b.dataset.buy];if(g.money<e.price)return;g.money-=e.price;items[b.dataset.buy]=(items[b.dataset.buy]||0)+1;SFX.play('card');toast(`「${e.name}」을(를) 샀어요 — 메뉴 「파티」에서 장착`);draw();});
  box.querySelectorAll('[data-tbuy]').forEach(b=>b.onclick=()=>{const c=T[b.dataset.tbuy];if(g.money<tp(c))return;g.money-=tp(c);g.deck.push(b.dataset.tbuy);SFX.play('card');draw();});
  box.querySelectorAll('[data-hbuy]').forEach(b=>b.onclick=()=>{if(Hints.buy(b.dataset.hbuy,S,g)){SFX.play('card');toast('애널라이저를 조립했다');}draw();});
  box.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{if(g.money<S.remove||g.deck.length<=5)return;g.money-=S.remove;g.deck.splice(+b.dataset.rm,1);SFX.play('stamp');draw();});
  box.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{const id=b.dataset.sell;if(!(items[id]>0))return;items[id]--;g.money+=Math.floor((E[id]?.price||0)/2);SFX.play('select');draw();});};
 RPG.handler=e=>{if(RPG.isCancel(e)){e.preventDefault();done();}};draw();});}
const itIco=k=>typeof UIArt==='undefined'||!k?'':UIArt.it(k,'','sh-ico');
const slotName=s=>({weapon:'무기',armor:'옷',charm:'장신구'})[s]||s;
const whoName=w=>({sangcheol:'상철',law:'율령',any:'누구나'})[w]||w;
function statTxt(e){const K={hp:'HP',atk:'공격',def:'방어',spd:'속도'};const a=Object.entries(e.stat||{}).map(([k,v])=>`${K[k]} ${v>0?'+':''}${v}`);if(e.fx?.elem)a.push(`${Elements.get(e.fx.elem).name} 공격 +15%`);if(e.fx?.sync)a.push(`시작 SYNC +${e.fx.sync}`);if(e.fx?.focus)a.push(`첫 차례 집중 +${e.fx.focus}`);if(e.fx?.guardHeal)a.push(`가드 때 회복 ${e.fx.guardHeal*100}%`);return a.join(' · ')||e.note||'';}
return {open,statTxt,slotName,whoName};
})();

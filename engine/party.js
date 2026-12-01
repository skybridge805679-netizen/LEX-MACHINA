'use strict';
// 파티 도우미 — 진행 상태 G.party의 멤버(레벨·경험치·HP·장비)와 능력치 계산(docs/파티-설계.md §2·§8, data/party.js).
//  G.party = {members:{id:{lv,exp,hp,equip:{}}}, front:[상철 + 율령 최대 3], bench:[…]}
const Party=(()=>{
const D=()=>window.PARTY_DEFS||{};
function fresh(id,lv=1){const m={id,lv,exp:0,hp:0,equip:{...((window.EQUIP_START||{})[id]||{})}};m.hp=stats(m).hp;return m;}
// 장비: 슬롯마다 아이템 id → 능력치 더하기·전투 편의(data/equip.js)
const EQ=()=>window.EQUIP||{};
function gear(m){return Object.values(m.equip||{}).map(id=>EQ()[id]).filter(Boolean);}
function fx(m){const o={};for(const e of gear(m))for(const [k,v] of Object.entries(e.fx||{}))o[k]=typeof v==='number'?(o[k]||0)+v:v;return o;}
function canWear(id,itemId){const e=EQ()[itemId];if(!e)return false;return e.who==='any'||(e.who==='sangcheol'?id==='sangcheol':id!=='sangcheol');}
// 레벨·성향·장비(뒤 단계)로 능력치
function stats(m){const d=D()[m.id]||{},b=d.base||{hp:50,atk:10,def:8,spd:10},g=d.grow||{},r=(window.PARTY_ROLES||{})[d.role]||{},L=(m.lv||1)-1;
 const add=k=>gear(m).reduce((s,e)=>s+((e.stat||{})[k]||0),0);const f=k=>Math.max(1,Math.round(((b[k]||0)+(g[k]||0)*L)*(r[k]||1))+add(k));return {hp:f('hp'),atk:f('atk'),def:f('def'),spd:f('spd')};}
function need(lv){const e=window.PARTY_EXP||{base:20,pow:1.6};return Math.round(e.base*Math.pow(lv,e.pow));}
// 경험치 더하기 → 오른 레벨 수
function gain(m,exp){let up=0;const max=(window.PARTY_EXP||{}).max||99;m.exp+=exp;while(m.lv<max&&m.exp>=need(m.lv)){m.exp-=need(m.lv);m.lv++;up++;}if(up)m.hp=stats(m).hp;return up;}
function def(id){return D()[id]||{name:id};}
function members(G){return (G?.party?.front||[]).map(id=>G.party.members[id]).filter(Boolean);}
function join(G,id,front=true){const P=G.party;if(!P.members[id])P.members[id]=fresh(id,Math.max(1,...Object.values(P.members).map(m=>m.lv)));
 if(front&&!P.front.includes(id)&&P.front.length<4)P.front.push(id);else if(!P.front.includes(id)&&!P.bench.includes(id))P.bench.push(id);}
function healAll(G){for(const m of Object.values(G.party?.members||{}))m.hp=stats(m).hp;}
function healPct(G,p){for(const m of Object.values(G.party?.members||{})){const mx=stats(m).hp;m.hp=Math.min(mx,(m.hp??mx)+Math.round(mx*p));}}
return {fresh,stats,need,gain,def,members,join,healAll,healPct,gear,fx,canWear};
})();

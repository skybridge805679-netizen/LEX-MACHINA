'use strict';
// 월드맵 — 지역 사이를 거점(노드)으로 잇는다. 방향키로 이어진 거점을 고르고 Enter로 들어간다.
//  데이터: window.WORLD = {name, nodes:{id:{name, x, y(0~100 비율), map, at:[x,y,방향], links:[id…], cond?, note?}}} (docs/엔진-설계.md §3)
//  cond가 맞지 않는 거점은 잠긴 채 보인다(이야기·학습 진행으로 열린다).
const World=(()=>{
let sel=null;
// 이야기(새 모험)에서는 엔진 시험장 거점(test:1)을 숨기고, 시험장에서는 이야기 거점을 숨긴다 — 두 지도가 한 화면에 섞이지 않게.
const W=()=>{const w=window.WORLD||{nodes:{}},story=!!RPG.state()?.storyMode;return {...w,nodes:Object.fromEntries(Object.entries(w.nodes).filter(([,n])=>!!n.test!==story))};};
const open=n=>RPG.test(n.cond);
function enter(){
 const g=RPG.state(),nodes=W().nodes;
 if(!g.node||!nodes[g.node])g.node=Object.keys(nodes)[0];
 sel=g.node;RPG.scene='world';Field.stop?.();
 document.body.classList.add('vn-mode');BGM.play(W().bgm||'bgm_outing');
 $('#main').innerHTML=`<section class="rpg rpg-world" aria-label="월드맵"><div class="rpg-hud" id="rpgHud"></div><svg class="rpg-wmap" viewBox="0 0 100 62" preserveAspectRatio="xMidYMid meet"></svg><div class="rpg-winfo" id="rpgWinfo"></div><div class="rpg-keys">방향키 거점 고르기 · Enter 들어가기 · Esc 메뉴</div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 draw();RPG.handler=keys;
}
function draw(){
 const nodes=W().nodes,g=RPG.state(),svg=$('.rpg-wmap');if(!svg)return;
 const seen=new Set(),lines=[];
 for(const [id,n] of Object.entries(nodes))for(const l of n.links||[]){const k=[id,l].sort().join('|');if(seen.has(k)||!nodes[l])continue;seen.add(k);const m=nodes[l],on=open(n)&&open(m);lines.push(`<line x1="${n.x}" y1="${n.y}" x2="${m.x}" y2="${m.y}" class="${on?'':'off'}"/>`);}
 svg.innerHTML=`<rect x="0" y="0" width="100" height="62" class="sea"/><path class="land" d="M6 12 Q20 2 42 8 T78 6 Q96 10 94 30 T86 56 Q60 62 36 56 T6 46 Q0 28 6 12Z"/>${lines.join('')}
  ${Object.entries(nodes).map(([id,n])=>`<g class="node${open(n)?'':' locked'}${id===sel?' sel':''}${id===g.node?' here':''}" data-n="${id}" transform="translate(${n.x} ${n.y})"><circle r="${id===sel?2.6:2}"/><text y="-3.6">${esc(open(n)?n.name:'???')}</text>${id===g.node?'<text class="me" y="6.2">▲ 상철</text>':''}</g>`).join('')}`;
 svg.querySelectorAll('[data-n]').forEach(el=>el.onclick=()=>{if(sel===el.dataset.n)go();else{sel=el.dataset.n;draw();}});
 const n=nodes[sel],r=RPG.rank(),hp=g.hp;
 $('#rpgHud').innerHTML=`<div class="rpg-place">${esc(W().name||'월드맵')}</div><div class="rpg-hp"><span>집중력</span><i><b style="width:${hp/g.hpMax*100}%"></b></i><em>${hp}/${g.hpMax}</em></div><div class="rpg-rank">모험가 랭크 <b>${r.name}</b> <small>${r.pts}점</small></div>`;
 $('#rpgWinfo').innerHTML=n?`<b>${esc(open(n)?n.name:'잠긴 곳')}</b><p>${esc(open(n)?(n.note||''):(n.lockNote||'아직 갈 수 없어요.'))}</p>${open(n)?'<button class="primary" data-go>들어가기 ▶</button>':''}`:'';
 $('#rpgWinfo [data-go]')?.addEventListener('click',go);
}
// 방향키: 지금 고른 거점에서 이어진 거점 중 그 방향에 가장 가까운 것
function keys(e){
 const nodes=W().nodes,n=nodes[sel];
 const v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key];
 if(v&&n){e.preventDefault();let best=null,bs=-1;for(const l of n.links||[]){const m=nodes[l];if(!m)continue;const dx=m.x-n.x,dy=m.y-n.y,len=Math.hypot(dx,dy)||1,c=(dx*v[0]+dy*v[1])/len;if(c>.3&&c>bs){bs=c;best=l;}}if(best){sel=best;SFX.play('select');draw();}RPG.held.clear();return;}
 if(RPG.isOk(e)){e.preventDefault();if(!e.repeat)go();}
 else if(RPG.isCancel(e)){e.preventDefault();RPG.menu().then(draw);}
}
function go(){
 const n=W().nodes[sel],g=RPG.state();if(!n)return;
 if(!open(n)){SFX.play('wrong');toast(n.lockNote||'아직 갈 수 없어요.');return;}
 // 이어지지 않은 거점으로 바로 뛰지 않는다: 지금 거점이거나 지금 거점과 이어진 곳만
 if(sel!==g.node&&!(W().nodes[g.node]?.links||[]).includes(sel)){toast('길이 이어진 곳으로 한 칸씩 가요.');return;}
 g.node=sel;SFX.play('confirm');
 if(n.map){const [x,y,dir]=n.at||[1,1,'down'];Field.go(n.map,x,y,dir);}else draw();
}
return {enter};
})();

'use strict';
// 지도 화면(메트로바니아 지도) — 기반만(2026.12.03 주인님 지정: 「지도를 만들 기반만 다져, 전체 지도를 네가 완성하는 건 안 돼」).
//  지역 배치(어느 방이 지도의 어디에 놓이는지)는 시나리오 설계자가 정한다. 엔진은 적힌 대로 그리고, 밟은 곳·표식만 채운다.
//  데이터(docs/엔진-설계.md §12-1):
//   MAPS[id].mini = {x, y, w?, h?, region?, label?}   지도 칸 좌표(왼쪽 위)·크기 — 설계자가 적는다
//   window.MINIMAP = {cell?:12(횡스크롤 한 지도 칸 = 타일 수), regions?:{id:{name, color}}}
//   mini가 없는 맵은 「자리 미정」: 이미 밟은 방에서 출구(exits)로 이어진 순서대로만 임시로 옆에 붙여 점선으로 그린다(설계 대신이 아니라 빈칸 표시).
//  진행 상태: G.seen[맵] = 1(들어가 봄), G.explore[맵] = 밟은 지도 칸 번호들(횡스크롤 맵은 가로 칸마다).
//  표식: 지금 자리 · 세이브 포인트 · 포탈(공명하면 밝게) · 실내로 가는 문 · 안 치운 방해물(힘을 가졌으면 그 힘 아이콘, 아니면 ?) · 잠긴 출구 · 아직 안 가 본 출구.
const Minimap=(()=>{
const CFG=()=>window.MINIMAP||{};
const CELL=()=>CFG().cell||12;
const G=()=>RPG.state();
const M=()=>window.MAPS||{};
const story=()=>!!G()?.storyMode;
// 이야기/시험장 맵을 섞지 않는다: 지금 맵에서 출구·문으로 닿는 맵만
function reach(start){const seen=new Set([start]),q=[start];while(q.length){const id=q.shift();for(const t of links(id).map(l=>l.to))if(M()[t]&&!seen.has(t)){seen.add(t);q.push(t);}}return seen;}
// 맵에서 나가는 길: 좌우 출구 + 문·go 명령
function links(id){const mp=M()[id];if(!mp)return [];const out=[];
 for(const [side,v] of Object.entries(mp.exits||{}))out.push({to:v[0],side,lock:(mp.exitLock||{})[side],x:side==='left'?0:mp.w});
 const walk=(cmds,e)=>{for(const c of cmds||[]){if(c[0]==='go')out.push({to:c[1],door:true,x:e.x,cond:e.cond});else if(c[0]==='choice')for(const o of c[1]||[])walk(o[1],e);else if(c[0]==='if'){walk(c[2],e);walk(c[3],e);}}};
 for(const e of mp.events||[])walk(e.run,e);
 return out;}
const sizeOf=mp=>mp.mini?.w?[mp.mini.w,mp.mini.h||1]:mp.side?[Math.max(1,Math.ceil(mp.w/CELL())),1]:[2,1];
// 배치: mini 있는 방은 그대로, 없는 방은 좌우 출구로 이어진 이웃 옆에 임시로(점선)
function layout(){const here=G().map,ids=reach(here),pos={};
 for(const id of ids){const mp=M()[id];if(mp.mini)pos[id]={x:mp.mini.x,y:mp.mini.y,w:sizeOf(mp)[0],h:sizeOf(mp)[1],fixed:true};}
 const q=[...Object.keys(pos)];if(!q.length&&ids.has(here)){const [w,h]=sizeOf(M()[here]);pos[here]={x:0,y:0,w,h,fixed:false};q.push(here);}
 while(q.length){const id=q.shift(),p=pos[id];for(const l of links(id)){if(pos[l.to]||!ids.has(l.to)||!l.side)continue;const [w,h]=sizeOf(M()[l.to]);
   const x=l.side==='right'?p.x+p.w:p.x-w;if(Object.values(pos).some(o=>x<o.x+o.w&&x+w>o.x&&p.y<o.y+o.h&&p.y+h>o.y))continue;pos[l.to]={x,y:p.y,w,h,fixed:false};q.push(l.to);}}
 return pos;}
// 밟은 칸 기록(횡스크롤 필드가 프레임마다 부른다 — 칸이 바뀔 때만 적는다)
function mark(id,x){const g=G();if(!g)return;(g.seen||(g.seen={}))[id]=1;const mp=M()[id];const c=mp?.side?Math.max(0,Math.floor(x/CELL())):0;const E=g.explore||(g.explore={}),a=E[id]||(E[id]=[]);if(!a.includes(c))a.push(c);}
function svg(){const g=G(),pos=layout(),ids=Object.keys(pos);if(!ids.length)return '<p class="mm-empty">아직 지도에 그릴 곳이 없어요.</p>';
 const xs=ids.flatMap(i=>[pos[i].x,pos[i].x+pos[i].w]),ys=ids.flatMap(i=>[pos[i].y,pos[i].y+pos[i].h]),x0=Math.min(...xs)-1,y0=Math.min(...ys)-1,W=Math.max(...xs)-x0+1,H=Math.max(...ys)-y0+1,U=10;
 const R=CFG().regions||{},P=window.POWERS||{},out=[];
 for(const id of ids){const mp=M()[id],p=pos[id],seen=!!g.seen?.[id],x=(p.x-x0)*U,y=(p.y-y0)*U,w=p.w*U,h=p.h*U,col=R[mp.mini?.region]?.color||'#4fd8ff';
  if(!seen){out.push(`<rect class="mm-unk" x="${x+1}" y="${y+1}" width="${w-2}" height="${h-2}"/><text class="mm-q" x="${x+w/2}" y="${y+h/2+2}">?</text>`);continue;}
  out.push(`<g class="mm-room${p.fixed?'':' tmp'}${id===g.map?' here':''}" style="--c:${col}"><rect x="${x+1}" y="${y+1}" width="${w-2}" height="${h-2}"/>`);
  const ex=g.explore?.[id]||[],cw=mp.side?w/Math.max(1,Math.ceil(mp.w/CELL())):w;for(const c of ex)out.push(`<rect class="mm-fill" x="${x+1+c*cw}" y="${y+1}" width="${Math.min(cw,w-2-c*cw)}" height="${h-2}"/>`);
  const fx=v=>x+1+(mp.side?Math.min(1,Math.max(0,v/mp.w)):.5)*(w-2),mid=y+h/2;
  for(const e of mp.events||[]){if(!RPG.test(e.cond))continue;if(e.kind==='save')out.push(`<text class="mm-ic save" x="${fx(e.x)}" y="${mid+2}">◆</text>`);
   else if(e.kind==='portal'){const on=!!g.portals?.[id+':'+e.id];out.push(`<circle class="mm-portal${on?' on':''}" cx="${fx(e.x)}" cy="${mid}" r="2.2"/>`);}}
  for(const l of links(id))if(l.door&&M()[l.to]&&!pos[l.to])out.push(`<rect class="mm-door${g.seen?.[l.to]?' seen':''}" x="${fx(l.x)-1.4}" y="${y+h-4}" width="2.8" height="2.8"/>`);
  for(const gt of mp.gates||[]){if(g.opened?.[id+':'+gt.id]||!RPG.test(gt.show))continue;const own=typeof Powers!=='undefined'&&Powers.has(gt.need);out.push(`<text class="mm-ic gate${own?' own':''}" x="${fx(gt.x)}" y="${y+5}">${own?(P[gt.need]?.icon||'✦'):'?'}</text>`);}
  for(const l of links(id))if(l.side){const lx=l.side==='left'?x:x+w,locked=l.lock&&!RPG.test(l.lock[0]),unseen=!g.seen?.[l.to];if(locked)out.push(`<text class="mm-ic lock" x="${lx}" y="${mid+2}">⊘</text>`);else if(unseen)out.push(`<path class="mm-stub" d="M${lx} ${mid} l${l.side==='left'?-4:4} 0"/>`);}
  if(id===g.map){const px=fx(g.x??0);out.push(`<circle class="mm-me" cx="${px}" cy="${mid}" r="2.4"/>`);}
  out.push(`<text class="mm-name" x="${x+w/2}" y="${y-1.5}">${esc(mp.mini?.label||mp.name||id)}</text></g>`);}
 return `<svg class="mm-svg" viewBox="0 0 ${W*U} ${H*U}" style="width:min(100%,${W*U*4.5}px)" preserveAspectRatio="xMidYMid meet">${out.join('')}</svg>`;}
function legend(){return `<div class="mm-legend"><span><i class="me"></i>지금 자리</span><span><b>◆</b>세이브</span><span><i class="pt"></i>포탈</span><span><i class="dr"></i>실내 문</span><span><b>?</b>막힌 길</span><span><b>⊘</b>잠긴 출구</span><span><i class="stub"></i>안 가 본 길</span><span><i class="tmp"></i>자리 미정</span></div>`;}
function html(){return `<h2>지도 <small>${esc(M()[G().map]?.name||'')}</small></h2><div class="mm">${svg()}</div>${legend()}`;}
// 필드에서 M으로 여는 화면(Esc·M으로 닫음)
function open(){return new Promise(ok=>{const prev=RPG.handler,box=RPG.layer();box.innerHTML=`<div class="mm-pop">${html()}<p class="mm-keys">M · Esc 닫기</p></div>`;
 RPG.handler=e=>{if(RPG.isCancel(e)||e.key==='m'||e.key==='M'||RPG.isOk(e)){e.preventDefault();if(e.repeat)return;box.innerHTML='';RPG.handler=prev;ok();}};});}
return {layout,links,mark,html,open};
})();

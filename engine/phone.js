'use strict';
// 상철의 스마트폰 — 메뉴(필드·월드맵·던전에서 Esc)를 폰으로(2026.12.04 주인님: 「폰을 들고 떨어졌는데 쓰는 게 없다 — 메뉴를 폰으로, 저장도 폰으로, 톡도」).
//  홈 화면(세로) → 앱을 누르면 폰을 가로로 돌려 그 앱(내용은 engine/menu.js의 탭 그대로 — PauseMenu.panel)
//  세로 앱: 톡(engine/talk.js) · 저장(어디서나 — 쓰러지면 가장 최근 저장으로) · 타이틀로
//  RPG.menu(app?)가 부른다 — app을 주면 그 앱부터(톡 알림을 눌렀을 때 등). 닫을 때 톡에서 모인 명령(do·after)을 실행한다.
const Phone=(()=>{
// [id, 이름, 글자 아이콘, 색, 세로 앱이면 1]
const APPS={status:['상태','狀','#4fd8ff'],party:['파티','隊','#7affb0'],quest:['의뢰','依','#ffcf6a'],deck:['덱·유물','札','#ff9a6a'],book:['마도서','書','#b48cff'],bench:['작업대','工','#ffb84f'],
 dex:['도감','鑑','#6ae0ff'],know:['지식','識','#9fd0ff'],life:['생활','日','#ff8ac8'],study:['학습 기록','學','#7ad8a8'],title:['타이틀로','題','#8a9bb8',1],
 talk:['톡','話','#5fe08a',1],map:['지도','圖','#6aa8ff'],save:['저장','記','#ffd36a',1],cfg:['설정','設','#a8b4c8']};
const GRID_ALL=['status','party','quest','deck','book','bench','dex','know','life','study','title'],DOCK=['talk','map','save','cfg'],COLS=4;
const appOn=id=>typeof RPG==='undefined'||!RPG.unlocked?true:id==='deck'?RPG.unlocked('tactics'):id==='bench'?RPG.unlocked('bench'):true;
const gridOf=()=>GRID_ALL.filter(appOn),orderOf=()=>[...gridOf(),...DOCK];
const pos=i=>{const G0=gridOf();return i<G0.length?[Math.floor(i/COLS),i%COLS]:[Math.ceil(G0.length/COLS),i-G0.length];};
let box=null,view='home',sel=0,roomSel=0,room=null,ctl=null,ask=null,land=false;
const fmt=t=>new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});

function open(start){return new Promise(ok=>{const prev=RPG.handler;box=RPG.layer();view='home';ask=null;room=null;land=null;
 const close=async()=>{ctl?.stop();ctl=null;box.innerHTML='';RPG.handler=prev;const cmds=Talk.flush();if(cmds.length)await RPG.run(cmds);Talk.badge();ok();};
 const go=v=>{ctl?.stop();ctl=null;ask=null;view=v;if(v==='home')sel=Math.max(0,orderOf().indexOf(lastApp));draw();};
 let lastApp=null;
 const openApp=id=>{lastApp=id;if(id==='talk'){room=null;roomSel=0;}SFX.play('select');go(id);};
 // 폰 틀: 세로/가로가 바뀔 때만 새로 짓고(돌리는 연출), 그 밖에는 화면 안만 바꾼다
 function frame(wantLand){if(land===wantLand&&box.querySelector('.ph'))return box.querySelector('.ph-body');
  const turn=land==null?'up':wantLand?'turn-land':'turn-port';land=wantLand;
  box.innerHTML=`<div class="ph-wrap"><div class="ph${land?' land':''} ${turn}"><div class="ph-scr"><div class="ph-stat"></div><div class="ph-body"></div><div class="ph-home-bar" data-home title="홈"></div></div><i class="ph-cam"></i></div></div>`;
  box.querySelector('[data-home]').onclick=()=>view==='home'?close():go('home');
  box.querySelector('.ph-wrap').onclick=e=>{if(e.target.classList.contains('ph-wrap'))close();};
  return box.querySelector('.ph-body');}
 function stat(){const g=RPG.state(),el=box.querySelector('.ph-stat');if(!el)return;
  el.innerHTML=`<b>${esc(g.day?`${g.day.n}일째 ${g.day.slot}`:'')}</b><span class="ph-sig"><i></i><i></i><i></i><i></i></span><span class="ph-bat"><i></i></span>`;}
 const appbar=(t,sub,extra='')=>`<div class="ph-appbar"><button data-back aria-label="뒤로">‹</button><b>${esc(t)}</b>${sub?`<small>${esc(sub)}</small>`:''}${extra}</div>`;
 const wireBack=el=>el.querySelector('[data-back]')?.addEventListener('click',()=>back());
 const back=()=>{if(Talk.viewerOpen?.()){Talk.closeViewer();return;}if(view==='album'){view='talk';draw();return;}if(view==='talk'&&room){ctl?.stop();ctl=null;room=null;draw();return;}go('home');};
 function draw(){
  const isLand=view!=='home'&&view!=='album'&&!APPS[view]?.[3];const el=frame(isLand);stat();
  if(view==='home'){const g=RPG.state(),r=RPG.rank(),un=Talk.unread(),G0=gridOf();
   const btn=(id,i)=>`<button class="ph-app${i===sel?' cur':''}" data-app="${id}"><i style="--ac:${APPS[id][2]}">${APPS[id][1]}</i><span>${esc(APPS[id][0])}</span>${id==='talk'&&un?`<em>${un}</em>`:''}</button>`;
   el.innerHTML=`<div class="ph-home"><div class="ph-clock"><b>${esc(g.day?.slot||'')}</b><small>${esc(`${g.day?.n||1}일째 · ${(window.MAPS||{})[g.map]?.name||(window.WORLD||{}).name||''}`)}</small></div>
    <div class="ph-widget"><div><small>모험가 랭크</small><b>${esc(r.name)}</b></div><div><small>은화</small><b>${g.money||0}</b></div><div><small>${esc(PauseMenu.playTime(g.playTime))}</small></div></div>
    <div class="ph-apps">${G0.map((id,i)=>btn(id,i)).join('')}</div><div class="ph-dock">${DOCK.map((id,i)=>btn(id,G0.length+i)).join('')}</div></div>`;
   el.querySelectorAll('[data-app]').forEach(b=>b.onclick=()=>openApp(b.dataset.app));return;}
  if(view==='album'){
   el.innerHTML=appbar('은밀 사진첩')+`<div class="ph-pane">${Talk.albumHtml()}</div>`;wireBack(el);Talk.wireAlbum(el,draw);return;}
  if(view==='talk'){
   if(!room){const pc=Talk.photoCount?.()||{got:0,open:0,total:0};
    const abtn=pc.total?`<button type="button" class="ph-pill${pc.got>pc.open?' new':''}" data-album>📸 사진첩 ${pc.got}/${pc.total}</button>`:'';
    el.innerHTML=appbar('톡','',abtn)+`<div class="ph-pane">${Talk.listHtml(roomSel)}</div>`;wireBack(el);
    el.querySelector('[data-album]')?.addEventListener('click',()=>{SFX.play('select');view='album';draw();});
    el.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>{room=b.dataset.room;draw();});return;}
   el.innerHTML=appbar(Talk.roomName(room),Talk.roomVia(room))+`<div class="ph-pane tk-host"></div>`;wireBack(el);
   ctl=Talk.open(room,el.querySelector('.tk-host'),()=>{});return;}
  if(view==='save'){el.innerHTML=appbar('저장')+`<div class="ph-pane">${saveHtml()}</div>`;wireBack(el);wireSave(el);return;}
  if(view==='title'){el.innerHTML=appbar('타이틀로')+`<div class="ph-pane"><div class="ph-ask"><p>타이틀로 갈까요?<br><small>저장하지 않은 진행은 사라져요.</small></p><button class="go" data-yes>타이틀로</button><button data-no>취소</button></div></div>`;wireBack(el);
   el.querySelector('[data-yes]').onclick=async()=>{await close();RPG.toTitle();};el.querySelector('[data-no]').onclick=()=>go('home');return;}
  // 가로 앱: 메뉴 탭 그대로
  el.innerHTML=appbar(APPS[view][0])+`<div class="ph-pane pm ph-pm"><main class="pm-body"></main></div>`;wireBack(el);
  const main=el.querySelector('.pm-body'),redraw=()=>{const y=main.scrollTop;PauseMenu.panel(view,main,redraw);main.scrollTop=y;};PauseMenu.panel(view,main,redraw);}
 // 저장 앱: 최근 저장(빠른 저장) + 슬롯 1~3 — 어디서나(2026.12.04 주인님 지정)
 function saveHtml(){const g=RPG.state();
  if(g.training)return `<p class="ph-note">훈련장에서는 저장하지 않아요.</p>`;
  return `<p class="ph-note">어디서나 저장할 수 있어요. 쓰러지면 가장 최근 저장으로 돌아가요(풀이 기록·도감은 그대로).</p>${RPG.saves().map(({id,snap})=>{const nm=id==='point'?'최근 저장':`슬롯 ${id}`;
   return `<div class="ph-slot"><div><b>${nm}</b><small>${snap?`${fmt(snap.time)} · ${esc(snap.label||'')} · 랭크 ${esc(snap.rank||'')}`:'비어 있음'}</small></div><span><button data-save="${id}">${id==='point'?'빠른 저장':'저장'}</button><button data-load="${id}"${snap?'':' disabled'}>불러오기</button></span>${ask===id?`<div class="ph-ask in"><p>지금 진행을 두고 이 기록을 불러올까요?</p><button class="go" data-yes>불러오기</button><button data-no>취소</button></div>`:''}</div>`;}).join('')}`;}
 function wireSave(el){
  el.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{const id=b.dataset.save;if(id==='point'){RPG.savePoint();SFX.play('save');}else RPG.saveSlot(id);toast(id==='point'?'저장했어요':`슬롯 ${id}에 저장했어요`);draw();
   if(typeof TransFX!=='undefined'&&TransFX.saveRing)TransFX.saveRing(box.querySelector('.ph-scr'));});   // 저장 고리(연출 에셋 설계 §4 G)
  el.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{ask=b.dataset.load;draw();});
  el.querySelector('[data-yes]')?.addEventListener('click',async()=>{const id=ask;ask=null;await close();RPG.loadSlot(id);});
  el.querySelector('[data-no]')?.addEventListener('click',()=>{ask=null;draw();});}
 // 홈 화면 방향키: 격자 4칸 + 아래 독
 function move(dr,dc){const ORD=orderOf(),[r,c]=pos(sel);if(dc){const n=sel+dc;if(n>=0&&n<ORD.length&&pos(n)[0]===r)sel=n;return;}
  const tr=r+dr,cand=ORD.map((_,i)=>i).filter(i=>pos(i)[0]===tr);if(!cand.length)return;sel=cand.reduce((a,b)=>Math.abs(pos(b)[1]-c)<Math.abs(pos(a)[1]-c)?b:a);}
 const handler=e=>{
  if(Talk.viewerOpen?.()&&(RPG.isCancel(e)||RPG.isOk(e))){e.preventDefault();Talk.closeViewer();return;}
  if(view==='talk'&&room&&ctl?.key(e)){e.preventDefault();return;}
  if(RPG.isCancel(e)){e.preventDefault();if(e.repeat)return;if(view==='home')close();else back();return;}
  if(view==='home'){const ORD=orderOf();if(sel>=ORD.length)sel=0;const k={ArrowUp:[-1,0],w:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],a:[0,-1],ArrowRight:[0,1],d:[0,1],s:[1,0]}[e.key];
   if(k){e.preventDefault();move(...k);draw();}else if(RPG.isOk(e)&&!e.repeat){e.preventDefault();openApp(ORD[sel]);}RPG.held.clear();return;}
  if(view==='talk'&&!room){const n=Talk.rooms().length;if(!n)return;if(e.key==='ArrowDown'||e.key==='s'){e.preventDefault();roomSel=(roomSel+1)%n;draw();}else if(e.key==='ArrowUp'||e.key==='w'){e.preventDefault();roomSel=(roomSel+n-1)%n;draw();}else if(RPG.isOk(e)&&!e.repeat){e.preventDefault();room=Talk.rooms()[roomSel]?.k;draw();}RPG.held.clear();return;}
  RPG.held.clear();};
 handler.phone=true;RPG.handler=handler;
 if(start&&APPS[start]){lastApp=start;view=start;}draw();
 if(start==='talk'&&!room){const R=Talk.rooms(),i=R.findIndex(r=>r.un);if(i>=0&&R.filter(r=>r.un).length===1){room=R[i].k;draw();}}});}
return {open,APPS};
})();

'use strict';
// 필드 — 타일 탑뷰 맵. 칸 단위로 걷고(부드럽게 이어 그림), NPC·표지판·세이브 포인트·문·보물, 보이는 심볼 몬스터.
//  맵 데이터: data/maps/*.js의 window.MAPS[id] = {name, tiles:[문자열…], legend?, bgm?, events:[…], monsters:[…]} (docs/엔진-설계.md §2)
//  그림은 뼈대가 선 뒤에 만든다(주인님 지정) — 지금은 도형·색으로만 그린다. 타일 그림이 생기면 TILES의 draw만 바꾼다.
const Field=(()=>{
const T=48;                       // 칸 크기(px)
const STEP_MS=150, RUN_MS=95;     // 한 칸 걷는 시간(Shift = 달리기)
// 타일 종류: 글자 → {이름, 색, 막힘}. 맵마다 legend로 더하거나 바꿀 수 있다.
const TILES={
 '.':{n:'흙길',c:'#cdbd94'}, ',':{n:'풀밭',c:'#86b060',dot:'#6f9a4b'}, ';':{n:'긴 풀',c:'#6f9e4c',dot:'#4f7f35'},
 '_':{n:'돌길',c:'#b8a98a',line:'#a39377'}, 'w':{n:'마루',c:'#b58a5a',line:'#9a7146'}, 's':{n:'돌바닥',c:'#a9a59c',line:'#929086'},
 '=':{n:'다리',c:'#9b7a4c',line:'#7d5f36'}, 'D':{n:'문',c:'#5b3b22'},
 '#':{n:'벽',c:'#55565e',solid:1,brick:1}, 'H':{n:'집 벽',c:'#d9cfb8',solid:1,brick:1}, 'R':{n:'지붕',c:'#9a4a3a',solid:1,roof:1},
 'T':{n:'나무',c:'#86b060',solid:1,tree:1}, '~':{n:'물',c:'#4f86b8',solid:1,water:1}, 'F':{n:'울타리',c:'#86b060',solid:1,fence:1},
 'K':{n:'책장',c:'#6b4a2e',solid:1,shelf:1}, 'O':{n:'바위',c:'#86b060',solid:1,rock:1},
};
let map=null,cv=null,ctx=null,raf=0,last=0,busy=false,mons=[],evs=[],P=null,fade=0,blink=0,dpr=1;

const tileAt=(x,y)=>{if(!map||y<0||x<0||y>=map.tiles.length||x>=map.tiles[y].length)return TILES['#'];const ch=map.tiles[y][x];return (map.legend||{})[ch]||TILES[ch]||TILES['.'];};
const G=()=>RPG.state();
const evAt=(x,y)=>evs.find(e=>e.x===x&&e.y===y);
const monAt=(x,y,except)=>mons.find(m=>m!==except&&!m.dead&&m.x===x&&m.y===y);
const solidAt=(x,y)=>tileAt(x,y).solid||evs.some(e=>e.x===x&&e.y===y&&e.solid);
const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};

function enter(){
 const g=G();map=(window.MAPS||{})[g.map];if(!map){toast('맵이 없어요: '+g.map);return World.enter();}
 RPG.scene='field';busy=false;cancelAnimationFrame(raf);
 document.body.classList.add('vn-mode');
 $('#main').innerHTML=`<section class="rpg" aria-label="필드"><canvas id="rpgCv"></canvas><div class="rpg-hud" id="rpgHud"></div><div class="rpg-keys">방향키 이동 · Shift 달리기 · Enter/Z 조사·대화 · Esc 메뉴</div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 cv=$('#rpgCv');ctx=cv.getContext('2d');resize();
 // 이벤트: 조건(cond)이 맞고 한 번만(once) 이벤트로 이미 쓴 것이 아니면 놓는다
 evs=(map.events||[]).filter(e=>RPG.test(e.cond)&&!g.gone.includes(map.id+':'+e.id)).map(e=>({...e,solid:e.kind!=='door'&&e.kind!=='trigger'}));
 // 종족 풀 몬스터(pool)는 쓰러뜨려도 다시 나온다(맵에 다시 들어오면) — 그림·이름표는 풀의 대표 틀로
 mons=(map.monsters||[]).map(m=>m.pool?{...m,q:Encounter.face(m.pool),sealed:Encounter.sealed(m.pool)}:m).filter(m=>m.q&&(m.pool||!g.defeated[m.q])&&RPG.test(m.cond)).map(m=>({...m,hx:m.x,hy:m.y,px:m.x*T,py:m.y*T,t:500+Math.random()*900,mv:null,stun:0,dir:'down'}));
 P={px:g.x*T,py:g.y*T,mv:null};fade=1;
 BGM.play(map.bgm||'bgm_outing');hud();
 RPG.handler=keys;last=performance.now();raf=requestAnimationFrame(loop);
 if(map.onEnter&&!g.gone.includes(map.id+':enter'))later(async()=>{busy=true;await RPG.run(map.onEnter,{id:map.id+':enter'});busy=false;});
}
function later(f){setTimeout(f,60);}
function stop(){cancelAnimationFrame(raf);raf=0;}
function resize(){if(!cv)return;dpr=Math.min(2,window.devicePixelRatio||1);const r=cv.getBoundingClientRect();cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);}
window.addEventListener('resize',()=>{if(RPG.scene==='field')resize();});

function hud(){const h=$('#rpgHud');if(!h)return;const g=G(),r=RPG.rank(),pct=Math.max(0,g.hp/g.hpMax*100);
 h.innerHTML=`<div class="rpg-place">${esc(map.name)}</div><div class="rpg-hp"><span>집중력</span><i><b style="width:${pct}%" class="${pct<30?'low':''}"></b></i><em>${g.hp}/${g.hpMax}</em></div><div class="rpg-rank">모험가 랭크 <b>${r.name}</b> <small>${r.pts}점</small></div>`;}

// ── 입력
function keys(e){
 if(busy)return;
 if(RPG.isOk(e)){e.preventDefault();if(!e.repeat)interact();}
 else if(RPG.isCancel(e)){e.preventDefault();busy=true;RPG.menu().then(()=>{busy=false;hud();});}
}
async function interact(){
 const g=G(),[dx,dy]=D[g.dir],tx=g.x+dx,ty=g.y+dy;
 const m=monAt(tx,ty);if(m)return m.sealed?nest(m):encounter(m,true);
 const e=evAt(tx,ty);if(e&&e.kind!=='door'&&e.kind!=='trigger')return fire(e);
}
// 봉인된 둥지(학습-장치-설계 ③): 그 종족 카드를 각인하면 열린다
async function nest(m){busy=true;
 await Seal.show({kind:'nest',title:'봉인된 둥지',lore:'룬으로 봉한 둥지 깊은 곳에서 무언가 꿈틀거린다. 아직 이름을 모르는 것은 사냥할 수 없다.',keys:m.sealed.map(c=>RPG.keyInfo('engraved:'+c)),
  say:'이 종족의 술식을 각인대에서 새기면 봉인이 풀려요. 알고 나서 싸워야죠, 주인님.'});busy=false;}
async function fire(e){
 busy=true;
 // 말을 걸면 NPC가 이쪽을 본다
 if(e.kind==='npc'){const g=G();e.face=g.dir==='up'?'down':g.dir==='down'?'up':g.dir==='left'?'right':'left';}
 // 각인대(rune): 판서를 곁에 두고 카드를 새긴다 · 던전 문(gate): 열쇠(need)와 보스 개념 각인이 다 켜져야 run
 const cmds=e.kind==='gate'?[['gate',e.need||'',e.boss||'',e.run||[],e.locked||[]]]:e.kind==='rune'&&!e.run?[['engrave',e.concept]]
  :e.run||(e.kind==='save'?[['save']]:e.text?[['msg',e.name||'',e.text]]:[]);
 const r=await RPG.run(e.once?[...cmds,['gone']]:cmds,{id:map.id+':'+e.id});
 if(r==='moved'||r==='over')return;
 if(e.once){evs=evs.filter(x=>x!==e);}
 busy=false;hud();
}

// ── 움직임
function tryMove(dir){
 const g=G();g.dir=dir;const [dx,dy]=D[dir],tx=g.x+dx,ty=g.y+dy;
 const m=monAt(tx,ty);if(m&&!m.sealed)return encounter(m,true);
 if(solidAt(tx,ty)||monAt(tx,ty))return;
 g.x=tx;g.y=ty;P.mv={fx:P.px,fy:P.py,tx:tx*T,ty:ty*T,t:0,d:RPG.held.has('run')?RUN_MS:(shift?RUN_MS:STEP_MS)};
}
let shift=false;document.addEventListener('keydown',e=>{if(e.key==='Shift')shift=true;});document.addEventListener('keyup',e=>{if(e.key==='Shift')shift=false;});
function arrived(){
 const g=G(),e=evAt(g.x,g.y);
 if(e&&(e.kind==='door'||e.kind==='trigger'))return fire(e);
 const m=mons.find(m=>!m.dead&&Math.abs(m.x-g.x)+Math.abs(m.y-g.y)===0);if(m)encounter(m,false);
}
function monsterTick(m,dt){
 if(m.mv||m.dead||m.sealed)return;m.t-=dt;if(m.t>0)return;m.t=m.move==='chase'?520:900+Math.random()*1300;
 if(m.move==='still'||performance.now()<m.stun||busy)return;
 const g=G(),dist=Math.abs(g.x-m.x)+Math.abs(g.y-m.y);let dir;
 if(m.move==='chase'&&dist<=(m.r||4)){const ax=g.x-m.x,ay=g.y-m.y;dir=Math.abs(ax)>Math.abs(ay)?(ax>0?'right':'left'):(ay>0?'down':'up');}
 else{if(Math.random()<.35)return;dir=['up','down','left','right'][Math.floor(Math.random()*4)];}
 const [dx,dy]=D[dir],tx=m.x+dx,ty=m.y+dy;m.dir=dir;
 if(tx===g.x&&ty===g.y)return encounter(m,false);
 if(solidAt(tx,ty)||monAt(tx,ty,m)||evAt(tx,ty))return;
 if(m.move!=='chase'&&(Math.abs(tx-m.hx)>(m.r||2)||Math.abs(ty-m.hy)>(m.r||2)))return;
 m.x=tx;m.y=ty;m.mv={fx:m.px,fy:m.py,tx:tx*T,ty:ty*T,t:0,d:320};
}
async function encounter(m,mine){
 if(busy)return;busy=true;P.mv=null;SFX.play('vb_start');blink=1;
 await new Promise(ok=>setTimeout(ok,380));
 stop();let r;
 let ks=[];
 if(m.pool){ks=Encounter.pick(m.pool);r=ks.length?await Battle.start(ks[0],{first:mine,group:ks.slice(1),random:true}):'flee';}
 else r=await Battle.start(m.q,{first:mine});
 if(r==='win')for(const k of m.pool?ks:[m.q])RPG.hunted(QBY[k]?.unit||(window.QMAP||{})[k]);   // 문 조건 hunt:개념>=n
 if(r==='lose')return;            // 게임 오버 화면은 Battle이 띄운다
 enter();                          // 전투 화면에서 돌아오면 필드를 다시 그린다
 if(r==='flee'){const mm=mons.find(x=>x.id===m.id);if(mm)mm.stun=performance.now()+4000;}
 if(r==='win'&&m.pool)mons=mons.filter(x=>x.id!==m.id);   // 풀 몬스터는 이번 방문 동안만 사라진다
}

// ── 그리기
function loop(now){
 const dt=Math.min(50,now-last);last=now;G().playTime+=dt;
 if(!busy&&!P.mv){const order=['up','down','left','right'];const d=[...RPG.held].filter(x=>order.includes(x)).pop();if(d)tryMove(d);}
 if(P.mv){P.mv.t+=dt;const k=Math.min(1,P.mv.t/P.mv.d);P.px=P.mv.fx+(P.mv.tx-P.mv.fx)*k;P.py=P.mv.fy+(P.mv.ty-P.mv.fy)*k;if(k>=1){P.mv=null;arrived();}}
 for(const m of mons){monsterTick(m,dt);if(m.mv){m.mv.t+=dt;const k=Math.min(1,m.mv.t/m.mv.d);m.px=m.mv.fx+(m.mv.tx-m.mv.fx)*k;m.py=m.mv.fy+(m.mv.ty-m.mv.fy)*k;if(k>=1)m.mv=null;}}
 draw(now);if(raf)raf=requestAnimationFrame(loop);
}
function draw(now){
 const W=cv.width/dpr,H=cv.height/dpr,mw=map.tiles[0].length*T,mh=map.tiles.length*T;
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#111';ctx.fillRect(0,0,W,H);
 let cx=P.px+T/2-W/2,cy=P.py+T/2-H/2;cx=mw<=W?(mw-W)/2:Math.max(0,Math.min(mw-W,cx));cy=mh<=H?(mh-H)/2:Math.max(0,Math.min(mh-H,cy));
 ctx.translate(-Math.round(cx),-Math.round(cy));
 const x0=Math.max(0,Math.floor(cx/T)),y0=Math.max(0,Math.floor(cy/T)),x1=Math.min(map.tiles[0].length-1,Math.ceil((cx+W)/T)),y1=Math.min(map.tiles.length-1,Math.ceil((cy+H)/T));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)drawTile(tileAt(x,y),x*T,y*T,now,x,y);
 // 깊이 순서(아래쪽이 앞)로 이벤트·몬스터·주인공
 const ents=[...evs.filter(e=>e.kind!=='trigger').map(e=>({y:e.y*T,f:()=>drawEvent(e,now)})),...mons.filter(m=>!m.dead).map(m=>({y:m.py,f:()=>drawMon(m,now)})),{y:P.py,f:()=>drawHero(now)}].sort((a,b)=>a.y-b.y);
 for(const e of ents)e.f();
 for(const m of mons)if(!m.dead)drawTag(m);
 ctx.setTransform(dpr,0,0,dpr,0,0);
 if(fade>0){ctx.fillStyle=`rgba(0,0,0,${fade})`;ctx.fillRect(0,0,W,H);fade=Math.max(0,fade-.06);}
 if(blink>0){ctx.fillStyle=`rgba(255,255,255,${Math.abs(Math.sin(blink*9))*.7})`;ctx.fillRect(0,0,W,H);blink=Math.max(0,blink-.03);}
}
function drawTile(t,x,y,now,gx,gy){
 ctx.fillStyle=t.c;ctx.fillRect(x,y,T,T);
 const h=(gx*73856093^gy*19349663)>>>0;
 if(t.dot){ctx.fillStyle=t.dot;for(let i=0;i<4;i++){const a=(h>>(i*5))&31,b=(h>>(i*5+3))&31;ctx.fillRect(x+4+a%40,y+4+b%40,2,4);}}
 if(t.line){ctx.strokeStyle=t.line;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,T-1,T-1);}
 if(t.brick){ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=1;for(let r=0;r<4;r++){ctx.beginPath();ctx.moveTo(x,y+r*12+.5);ctx.lineTo(x+T,y+r*12+.5);ctx.stroke();const o=r%2?12:0;for(let c=o;c<T;c+=24){ctx.beginPath();ctx.moveTo(x+c+.5,y+r*12);ctx.lineTo(x+c+.5,y+r*12+12);ctx.stroke();}}}
 if(t.roof){ctx.fillStyle='rgba(0,0,0,.15)';for(let r=0;r<T;r+=8)ctx.fillRect(x,y+r,T,3);}
 if(t.water){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;const ph=now/600+gx*.7+gy*.3;ctx.beginPath();for(let i=0;i<=T;i+=6)ctx.lineTo(x+i,y+T/2+Math.sin(ph+i/8)*3);ctx.stroke();}
 if(t.tree){ctx.fillStyle='#5a3d22';ctx.fillRect(x+20,y+28,8,16);ctx.fillStyle='#3f7a35';ctx.beginPath();ctx.arc(x+24,y+20,17,0,7);ctx.fill();ctx.fillStyle='#4f9142';ctx.beginPath();ctx.arc(x+19,y+15,8,0,7);ctx.fill();}
 if(t.rock){ctx.fillStyle='#8d8a82';ctx.beginPath();ctx.ellipse(x+24,y+28,18,14,0,0,7);ctx.fill();ctx.fillStyle='#a9a69d';ctx.beginPath();ctx.ellipse(x+19,y+23,7,5,0,0,7);ctx.fill();}
 if(t.fence){ctx.fillStyle='#8a6a42';ctx.fillRect(x,y+18,T,5);ctx.fillRect(x,y+30,T,5);ctx.fillRect(x+6,y+10,6,30);ctx.fillRect(x+36,y+10,6,30);}
 if(t.shelf){ctx.fillStyle='#4e341e';for(let r=0;r<3;r++)ctx.fillRect(x+3,y+6+r*14,T-6,3);ctx.fillStyle='#b5503c';ctx.fillRect(x+6,y+9,6,10);ctx.fillStyle='#3c6e9e';ctx.fillRect(x+14,y+9,5,10);ctx.fillStyle='#c9a53d';ctx.fillRect(x+30,y+23,7,10);}
 if(t===TILES.D){ctx.fillStyle='#3a2414';ctx.fillRect(x+8,y+4,T-16,T-4);ctx.fillStyle='#d6b25a';ctx.fillRect(x+T-16,y+26,4,4);}
}
function person(x,y,color,face,label,now,bob){
 const b=bob?Math.sin(now/180)*1.5:0;
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x+24,y+42,14,5,0,0,7);ctx.fill();
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+24,y+26+b,15,0,7);ctx.fill();
 ctx.fillStyle='#f3dcc0';ctx.beginPath();ctx.arc(x+24,y+13+b,10,0,7);ctx.fill();
 const [fx,fy]=D[face||'down'];ctx.fillStyle='#222';
 if(face!=='up'){ctx.fillRect(x+24+fx*4-4,y+12+b+fy,2,3);ctx.fillRect(x+24+fx*4+2,y+12+b+fy,2,3);}
 if(label){ctx.fillStyle='#fff';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText(label,x+24,y+31+b);}
}
function drawHero(now){person(P.px,P.py,'#d0603a',G().dir,'',now,!!P.mv);}
// ── 학습 장치 그림(봉인된 둥지 = 격리 구역 · 각인대 = 룬 프레스 · 던전 문 = 금고형 철문) — 캔버스로 그린다
const glow=(c,b)=>{ctx.shadowColor=c;ctx.shadowBlur=b;};
const noGlow=()=>{ctx.shadowBlur=0;};
function motes(cx,cy,w,h,n,now,col){for(let i=0;i<n;i++){const t=((now/1600+i/n)%1),x=cx+Math.sin(i*2.4+now/700)*w*(.4+.6*((i*37)%10)/10),y=cy-t*h;ctx.globalAlpha=(1-t)*.9;ctx.fillStyle=col;ctx.fillRect(x-1,y-1,2,2);}ctx.globalAlpha=1;}
// 봉인된 둥지 = 격리 구역: 쇠창살 덮인 구덩이 + 노랑·검정 경고 말뚝 + 깜박이는 경고등. 창살 아래서 보라 눈이 가끔 뜬다
function hazard(x,y,w,h){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#ffd23a';ctx.fillRect(x,y,w,h);ctx.fillStyle='#1a1a1a';for(let i=-h;i<w;i+=6){ctx.beginPath();ctx.moveTo(x+i,y+h);ctx.lineTo(x+i+3,y+h);ctx.lineTo(x+i+3+h,y);ctx.lineTo(x+i+h,y);ctx.closePath();ctx.fill();}ctx.restore();}
function drawNest(m,now){const x=m.px,y=m.py,cx=x+24,cy=y+32,blink=Math.floor(now/450)%2;
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(cx,cy+6,24,8,0,0,7);ctx.fill();
 // 구덩이(어둠) + 테두리 돌
 const g=ctx.createRadialGradient(cx,cy,2,cx,cy,18);g.addColorStop(0,'#000');g.addColorStop(1,'#1c1426');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(cx,cy,19,8,0,0,7);ctx.fill();
 ctx.strokeStyle='#5a5048';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(cx,cy,19,8,0,0,7);ctx.stroke();
 if(Math.sin(now/900+m.hx*1.7)>.3){glow('#b45cff',8);ctx.fillStyle='#d07aff';ctx.fillRect(cx-6,cy-1,3,2);ctx.fillRect(cx+3,cy-1,3,2);noGlow();}
 // 쇠창살(원근 격자)
 ctx.strokeStyle='#8a94a4';ctx.lineWidth=1.6;for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(cx+i*5.5,cy-7.5+Math.abs(i)*.6);ctx.lineTo(cx+i*5.5,cy+7.5-Math.abs(i)*.6);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(cx-18,cy);ctx.lineTo(cx+18,cy);ctx.stroke();
 // 경고 말뚝 두 개 + 사이 사슬
 [[x+3,y+16],[x+41,y+16]].forEach(([px,py])=>{ctx.fillStyle='#2a2a2a';ctx.fillRect(px-1,py,6,24);hazard(px,py+2,4,18);});
 ctx.strokeStyle='#6a7486';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+5,y+19);ctx.quadraticCurveTo(cx,y+27,x+43,y+19);ctx.stroke();
 // 경고등(말뚝 위) + 경고판
 [[x+5,y+14],[x+43,y+14]].forEach(([lx,ly],i)=>{const on=(blink+i)%2;if(on)glow('#ff3a3a',10);ctx.fillStyle=on?'#ff4a4a':'#5a1010';ctx.beginPath();ctx.arc(lx,ly,2.6,0,7);ctx.fill();noGlow();});
 ctx.fillStyle='#ffd23a';ctx.beginPath();ctx.moveTo(cx,y+4);ctx.lineTo(cx+8,y+17);ctx.lineTo(cx-8,y+17);ctx.closePath();ctx.fill();ctx.strokeStyle='#1a1a1a';ctx.lineWidth=1.2;ctx.stroke();
 ctx.fillStyle='#1a1a1a';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillText('!',cx,y+15.5);}
// 각인대 = 작은 룬 프레스: 두 기둥 + 유압 머리 + 황동판, 압력등
function drawRune(e,now){const x=e.x*T,y=e.y*T,cx=x+24,b=Math.max(0,Math.sin(now/700))*3,on=Math.floor(now/600)%2;
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(cx,y+43,21,6,0,0,7);ctx.fill();
 ctx.fillStyle='#232933';ctx.fillRect(x+6,y+32,36,12);ctx.fillStyle='#3a4250';ctx.fillRect(x+6,y+32,36,2);
 ctx.fillStyle='#c9a25a';ctx.fillRect(x+12,y+28,24,5);ctx.fillStyle='#8a6a2e';ctx.fillRect(x+12,y+32,24,1);
 const pg=ctx.createLinearGradient(x,0,x+6,0);pg.addColorStop(0,'#5d6878');pg.addColorStop(.5,'#e8eef5');pg.addColorStop(1,'#5d6878');ctx.fillStyle=pg;ctx.fillRect(x+9,y-2,4,34);ctx.fillRect(x+35,y-2,4,34);
 ctx.fillStyle='#2a313c';ctx.fillRect(x+6,y+12+b,36,10);ctx.fillStyle='#4a5464';ctx.fillRect(x+6,y+12+b,36,2);hazard(x+16,y+19+b,16,3);
 ctx.fillStyle='#1c222b';ctx.fillRect(x+5,y-4,38,6);
 if(on)glow('#4fd8ff',8);ctx.fillStyle=on?'#4fd8ff':'#1a4a5a';ctx.beginPath();ctx.arc(x+40,y+36,2,0,7);ctx.fill();noGlow();}
// 던전 문 = 금고형 철문: 열쇠마다 가로 빗장 하나(풀리면 빠지고 등이 초록), 다 풀리면 문짝이 열리고 빛이 샌다
function drawGate(e,now){const x=e.x*T,y=e.y*T,cx=x+24,ks=RPG.gateNeed(e.need,e.boss),ok=ks.map(k=>RPG.test(k)),open=ok.every(Boolean),top=y-30,blink=Math.floor(now/500)%2;
 if(open){const g=ctx.createLinearGradient(0,y+46,0,y+92);g.addColorStop(0,'rgba(255,214,120,.45)');g.addColorStop(1,'rgba(255,214,120,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x+8,y+46);ctx.lineTo(x+40,y+46);ctx.lineTo(x+52,y+92);ctx.lineTo(x-4,y+92);ctx.closePath();ctx.fill();}
 // 문틀(두꺼운 강철)
 ctx.fillStyle='#1c222b';ctx.fillRect(x,top,48,y+46-top);ctx.fillStyle='#3a4250';ctx.fillRect(x,top,48,3);ctx.fillRect(x,top,3,y+46-top);ctx.fillRect(x+45,top,3,y+46-top);
 const ix=x+5,iy=top+5,iw=38,ih=y+46-iy;
 if(open){const g=ctx.createRadialGradient(cx,y+8,2,cx,y+8,30);g.addColorStop(0,'#fff6d8');g.addColorStop(.45,'#ffd678');g.addColorStop(1,'#5a3a10');ctx.fillStyle=g;ctx.fillRect(ix,iy,iw,ih);
  ctx.fillStyle='#3a4250';ctx.fillRect(ix,iy,5,ih);ctx.fillRect(ix+iw-5,iy,5,ih);motes(cx,y+40,12,60,6,now,'#fff2c0');}
 else{const lg=ctx.createLinearGradient(0,iy,0,iy+ih);lg.addColorStop(0,'#4a5464');lg.addColorStop(1,'#262c36');ctx.fillStyle=lg;ctx.fillRect(ix,iy,iw,ih);
  ctx.fillStyle='#11151b';ctx.fillRect(cx-.5,iy,1.5,ih);
  ctx.fillStyle='rgba(154,166,180,.55)';for(let r=iy+4;r<iy+ih;r+=8){ctx.fillRect(ix+3,r,1.5,1.5);ctx.fillRect(ix+iw-4.5,r,1.5,1.5);}
  // 빗장(열쇠 수만큼, 풀린 것은 왼쪽으로 빠짐)
  const n=ks.length,gap=ih/(n+1);ok.forEach((v,i)=>{const by=iy+gap*(i+1)-3,off=v?-12:0;
   ctx.fillStyle='#3a2a10';ctx.fillRect(ix+5,by-2,5,10);ctx.fillRect(ix+iw-10,by-2,5,10);
   const bg=ctx.createLinearGradient(0,by,0,by+6);bg.addColorStop(0,'#f2f6fa');bg.addColorStop(1,'#5d6878');ctx.fillStyle=bg;ctx.fillRect(ix+2+off,by,iw-4,6);
   const on=v||blink;if(on)glow(v?'#3aff9a':'#ff3a3a',8);ctx.fillStyle=v?'#3aff9a':on?'#ff4a4a':'#5a1010';ctx.beginPath();ctx.arc(x+2.5,by+3,1.8,0,7);ctx.fill();noGlow();});}
 // 위 명판
 ctx.fillStyle='#c9a25a';ctx.fillRect(cx-12,top-6,24,8);ctx.fillStyle='#3a2a10';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText(open?'OPEN':'SEALED',cx,top);}
function drawEvent(e,now){
 const x=e.x*T,y=e.y*T;
 if(e.kind==='rune')return drawRune(e,now);
 if(e.kind==='gate')return drawGate(e,now);
 if(e.kind==='npc')return person(x,y,e.color||'#4a6fa5',e.face||'down',(e.name||'?')[0],now,false);
 if(e.kind==='save'){const b=Math.sin(now/300)*3;ctx.fillStyle='rgba(80,200,255,.25)';ctx.beginPath();ctx.ellipse(x+24,y+40,15,5,0,0,7);ctx.fill();ctx.fillStyle='#5fd0ff';ctx.beginPath();ctx.moveTo(x+24,y+6+b);ctx.lineTo(x+36,y+22+b);ctx.lineTo(x+24,y+38+b);ctx.lineTo(x+12,y+22+b);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillRect(x+21,y+14+b,4,10);return;}
 if(e.kind==='sign'){ctx.fillStyle='#7a5532';ctx.fillRect(x+21,y+22,6,22);ctx.fillStyle='#b48a56';ctx.fillRect(x+8,y+8,32,18);ctx.fillStyle='#5a3d22';ctx.fillRect(x+12,y+13,24,2);ctx.fillRect(x+12,y+18,18,2);return;}
 if(e.kind==='chest'){ctx.fillStyle='#8a5a2a';ctx.fillRect(x+8,y+16,32,24);ctx.fillStyle='#d6b25a';ctx.fillRect(x+8,y+24,32,3);ctx.fillRect(x+21,y+22,6,8);return;}
 if(e.kind==='door'){ctx.fillStyle='rgba(255,230,150,.12)';ctx.fillRect(x+6,y+6,T-12,T-12);return;}
}
// 심볼 몬스터: 그림이 생기기 전까지는 덩어리 + 종족(개념) 첫 글자. 등급(보스·네임드)은 모양으로 구분
// 심볼 몬스터: 전투와 같은 생성 그림(engine/monster-art.js)을 SVG → 이미지로 한 번 만들어 둔다
const ART={};
function art(q){if(ART[q])return ART[q];const i=Battle.info(q),img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(MonsterArt.svg(q,{subj:i.subj,elem:i.elem,tier:i.tier,glyph:Battle.glyph(q)}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" '));return ART[q]=img;}
function drawMon(m,now){
 if(m.sealed)return drawNest(m,now);
 const x=m.px,y=m.py,info=Battle.info(m.q),b=Math.sin(now/220+m.hx)*2,big=info.tier==='boss';
 const im=art(m.q);if(im.complete&&im.naturalWidth){const s=big?T*2:info.tier==='named'?T*1.6:T*1.35;ctx.drawImage(im,x+T/2-s/2,y+T-s*.92+b,s,s);if(performance.now()<m.stun){ctx.fillStyle='#ffe066';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText('✦ ✦',x+24,y-s*.5);}return;}
 ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x+24,y+42,big?20:14,5,0,0,7);ctx.fill();
 ctx.fillStyle=lvColor(info.lv);ctx.beginPath();
 if(big){ctx.moveTo(x+4,y+40);ctx.lineTo(x+10,y+6+b);ctx.lineTo(x+24,y+16+b);ctx.lineTo(x+38,y+6+b);ctx.lineTo(x+44,y+40);ctx.closePath();}
 else if(info.tier==='named'){ctx.moveTo(x+24,y+4+b);ctx.lineTo(x+42,y+40);ctx.lineTo(x+6,y+40);ctx.closePath();}
 else ctx.ellipse(x+24,y+30+b*.5,16,13-b*.3,0,0,7);
 ctx.fill();ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+18,y+26+b,4,0,7);ctx.arc(x+30,y+26+b,4,0,7);ctx.fill();
 ctx.fillStyle='#111';const [fx,fy]=D[m.dir];ctx.beginPath();ctx.arc(x+18+fx*1.5,y+26+b+fy*1.5,2,0,7);ctx.arc(x+30+fx*1.5,y+26+b+fy*1.5,2,0,7);ctx.fill();
 if(performance.now()<m.stun){ctx.fillStyle='#ffe066';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText('✦ ✦',x+24,y+4);}
}
function drawTag(m){
 if(m.sealed){const x=m.px+24,y=m.py-16;ctx.font='bold 11px sans-serif';ctx.textAlign='center';const w=ctx.measureText('격리 · 각인 필요').width+12;ctx.fillStyle='rgba(4,12,24,.85)';ctx.fillRect(x-w/2,y-12,w,15);ctx.strokeStyle='rgba(79,216,255,.6)';ctx.strokeRect(x-w/2+.5,y-11.5,w-1,14);ctx.fillStyle='#9ee9ff';ctx.fillText('격리 · 각인 필요',x,y);return;}
 const info=Battle.info(m.q),x=m.px+24,y=m.py-6,t=`Lv${info.lv}${info.locked?' 🔒':''}`;
 ctx.font='bold 12px sans-serif';ctx.textAlign='center';const w=ctx.measureText(t).width+10;
 ctx.fillStyle='rgba(20,16,12,.78)';ctx.fillRect(x-w/2,y-13,w,16);ctx.fillStyle=lvColor(info.lv);ctx.fillText(t,x,y-1);
}
function lvColor(lv){return lv<=20?'#7bd389':lv<=40?'#e8d35a':lv<=60?'#f0a04b':lv<=80?'#e8665a':'#c86bd6';}

// 다른 맵으로(문·출구). 같은 맵이면 자리만 옮긴다.
function go(id,x,y,dir){const g=G();g.map=id;g.x=x;g.y=y;if(dir)g.dir=dir;SFX.play('select');enter();}

return {enter,stop,go,hud,TILES,T,get map(){return map;}};
})();

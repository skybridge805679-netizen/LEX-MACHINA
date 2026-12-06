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
 if(map.side&&typeof Side!=='undefined'){cancelAnimationFrame(raf);raf=0;return Side.enter(map);}   // 횡스크롤 맵(engine/side.js)
 RPG.scene='field';busy=false;cancelAnimationFrame(raf);if(typeof Minimap!=='undefined')Minimap.mark(map.id,0);
 document.body.classList.add('vn-mode');
 $('#main').innerHTML=`<section class="rpg" aria-label="필드"><canvas id="rpgCv"></canvas><div class="rpg-hud" id="rpgHud"></div><div class="rpg-keys">방향키 이동 · Shift 달리기 · Enter/Z 조사·대화 · M 지도 · Esc 폰</div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 cv=$('#rpgCv');ctx=cv.getContext('2d');resize();
 // 이벤트: 조건(cond)이 맞고 한 번만(once) 이벤트로 이미 쓴 것이 아니면 놓는다
 evs=(map.events||[]).filter(e=>RPG.test(e.cond)&&!g.gone.includes(map.id+':'+e.id)).map(e=>({...e,solid:e.kind!=='door'&&e.kind!=='trigger'}));
 // 종족 풀 몬스터(pool)는 쓰러뜨려도 다시 나온다(맵에 다시 들어오면) — 그림·이름표는 풀의 대표 틀로
 mons=(map.monsters||[]).map(m=>m.pool?{...m,q:Encounter.candidates(m.pool)[0]||null}:m).filter(m=>m.q&&(m.pool||!g.defeated[m.q])&&RPG.test(m.cond)).map(m=>({...m,hx:m.x,hy:m.y,px:m.x*T,py:m.y*T,t:500+Math.random()*900,mv:null,stun:0,dir:'down'}));
 P={px:g.x*T,py:g.y*T,mv:null};fade=1;
 BGM.play(map.bgm||'bgm_outing');hud();
 RPG.handler=keys;last=performance.now();raf=requestAnimationFrame(loop);
 if(map.onEnter&&!g.gone.includes(map.id+':enter'))later(async()=>{busy=true;await RPG.run(map.onEnter,{id:map.id+':enter'});busy=false;});
}
function later(f){setTimeout(f,60);}
function stop(){cancelAnimationFrame(raf);raf=0;if(typeof Side!=='undefined')Side.stop();}
function resize(){if(!cv)return;dpr=Math.min(2,window.devicePixelRatio||1);const r=cv.getBoundingClientRect();cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);}
window.addEventListener('resize',()=>{if(RPG.scene==='field')resize();});

// 이야기 「다음 목적지」 한 줄(MAPS._storyGoals: [[조건 글, 말]…] 위에서부터 처음 맞는 것, 말이 비면 숨김)
function goalHtml(){if(!G()?.storyMode)return '';const t=((window.MAPS||{})._storyGoals||[]).find(([c])=>RPG.test(c))?.[1];return t?`<div class="rpg-goal"><b>▶ 다음</b><span>${esc(t)}</span></div>`:'';}
function hud(){const h=$('#rpgHud');if(!h)return;const g=G(),r=RPG.rank(),pct=Math.max(0,g.hp/g.hpMax*100);
 h.innerHTML=`<div class="rpg-place">${esc(map.name)}</div><div class="rpg-hp"><span>집중력</span><i><b style="width:${pct}%" class="${pct<30?'low':''}"></b></i><em>${g.hp}/${g.hpMax}</em></div><div class="rpg-rank">모험가 랭크 <b>${r.name}</b> <small>${r.pts}점</small></div>${typeof Life!=='undefined'?`<div class="rpg-day">${esc(Life.Day.label())}</div>`:''}${goalHtml()}${typeof Quest!=='undefined'?Quest.hudHtml():''}`;
 if(typeof Quest!=='undefined')Quest.check();if(typeof Talk!=='undefined')Talk.check();}

// ── 입력
function keys(e){
 if(busy)return;
 if(RPG.isOk(e)){e.preventDefault();if(!e.repeat)interact();}
 else if(RPG.isCancel(e)){e.preventDefault();busy=true;RPG.menu().then(()=>{busy=false;hud();});}
 else if((e.key==='m'||e.key==='M')&&!e.repeat&&typeof Minimap!=='undefined'){e.preventDefault();busy=true;Minimap.open().then(()=>{busy=false;});}
}
async function interact(){
 const g=G(),[dx,dy]=D[g.dir],tx=g.x+dx,ty=g.y+dy;
 const m=monAt(tx,ty);if(m)return encounter(m,true);
 const e=evAt(tx,ty);if(e&&e.kind!=='door'&&e.kind!=='trigger')return fire(e);
}
async function fire(e){
 busy=true;
 // 말을 걸면 NPC가 이쪽을 본다
 if(e.kind==='npc'){const g=G();e.face=g.dir==='up'?'down':g.dir==='down'?'up':g.dir==='left'?'right':'left';}
 // 각인대(rune): 판서를 곁에 두고 카드를 새긴다
 const cmds=e.kind==='rune'&&!e.run?[['engrave',e.concept]]:e.kind==='lab'&&!e.run?[['lab',e.concept]]:e.kind==='observe'&&!e.run?[['observe',e.concept]]
  :e.run||(e.kind==='save'?[['save']]:e.text?[['msg',e.name||'',e.text]]:[]);
 const r=await RPG.run(e.once?[...cmds,['gone']]:cmds,{id:map.id+':'+e.id});
 if(r==='moved'||r==='over')return;
 if(e.once){evs=evs.filter(x=>x!==e);}
 busy=false;hud();
}

// ── 움직임
function tryMove(dir){
 const g=G();g.dir=dir;const [dx,dy]=D[dir],tx=g.x+dx,ty=g.y+dy;
 const m=monAt(tx,ty);if(m)return encounter(m,true);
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
 if(m.mv||m.dead)return;m.t-=dt;if(m.t>0)return;m.t=m.move==='chase'?520:900+Math.random()*1300;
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
// 도트 스프라이트(assets/px_*.webp): 있으면 최근접(무보간)으로 또렷하게 그리고, 아직 없으면 기존 도형으로 폴백
const PX={};
function pxImg(id){if(!id)return null;if(PX[id]!==undefined)return PX[id];const im=new Image();im.onload=()=>{PX[id]=im;};im.onerror=()=>{PX[id]=null;};PX[id]=false;im.src=`assets/px_${id}.webp`;return null;}
function drawPx(im,x,y,w,h,bob=0){ctx.save();ctx.imageSmoothingEnabled=false;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x+T/2,y+43,14,5,0,0,7);ctx.fill();ctx.drawImage(im,Math.round(x+(T-w)/2),Math.round(y+T-h+bob),w,h);ctx.restore();}
const NPC_PX={'만물상 아저씨':'merchant','성채 대장장이':'npc_worker','경비병':'npc_guard','길드 접수원':'lina','리나':'lina','밀리':'milly','메이리':'meiri','레오나':'leona','샤를로트':'charlotte','엘레나':'elena','세레스티아':'celestia','아리아나':'ariana','실피아':'sylphia','빅토리아':'victoria','비비안':'vivian','클라우디아':'claudia','사쿠라코':'sakurako','레이':'rei','브룬':'brun','벨라':'bella','이리스':'iris','노아':'noa','루나':'luna','솔라':'sola','이졸데':'isolde','베로니카':'veronica','세라피나':'seraphina','닉스':'nyx','오르페이아':'orpheia_body','테사':'tessa','응력의 테사':'tessa','토르카':'torca','비틀림의 토르카':'torca','필리아':'philia','굽힘의 필리아':'philia','칼로리':'calorie','엔트로':'entro','베스파':'vespa','메르':'mer','베르나':'berna','카비타':'cavita','마르텐':'marten','파스카':'pasca','멜티':'melty','미크라':'micra','자이라':'zaira','레조나':'rezona','샤프티':'shafty','기어리':'geary','넘버 픽시':'npixie','미믹 페어리':'mimic','아이언 슬라임걸':'islime','샐러맨더 걸':'salamander','살라만더 걸':'salamander','운디네 슬라임':'undine','운디네 슬라임걸':'undine','크리스탈 아라크네':'arachne','태엽 오토마타걸':'automata','태엽 오토마타 걸':'automata','스톰 하피걸':'harpy','라이주 걸':'raiju','썬더 라이주걸':'raiju','리빙아머 걸':'m_larmor','마그마 임프걸':'m_imp','파이어 임프걸':'m_imp','오일 알라우네':'m_alraune','오일 알라우네걸':'m_alraune','실프 페어리':'m_sylph','실프 픽시':'m_sylph','아이언 미노타우로스':'b_minotaur','미노타우로스 걸':'b_minotaur','헬하운드 케르베로스':'b_cerberus','케르베로스 걸':'b_cerberus','심해 스킬라':'b_scylla','스킬라 걸':'b_scylla','크리스탈 바실리스크':'b_basilisk','바실리스크 라미아':'b_basilisk','흑철 오니 히메':'b_oni','용광로 오니걸':'b_oni','질풍 켄타우로스':'b_centaur','기갑 센타우로스 걸':'b_centaur','뇌전 만티코어':'b_manticore','맨티코어 걸':'b_manticore','황금 스핑크스':'b_sphinx','스핑크스 걸':'b_sphinx'};

function drawHero(now){const im=pxImg('sangcheol'),b=P.mv?Math.sin(now/120)*2:0;if(im)return drawPx(im,P.px,P.py,48,64,b);person(P.px,P.py,'#d0603a',G().dir,'',now,!!P.mv);}
// ── 학습 장치 그림(각인대) — 도트가 있으면 도트, 없으면 캔버스로 그린다
const glow=(c,b)=>{ctx.shadowColor=c;ctx.shadowBlur=b;};
const noGlow=()=>{ctx.shadowBlur=0;};
function motes(cx,cy,w,h,n,now,col){for(let i=0;i<n;i++){const t=((now/1600+i/n)%1),x=cx+Math.sin(i*2.4+now/700)*w*(.4+.6*((i*37)%10)/10),y=cy-t*h;ctx.globalAlpha=(1-t)*.9;ctx.fillStyle=col;ctx.fillRect(x-1,y-1,2,2);}ctx.globalAlpha=1;}
// 노랑·검정 경고 줄무늬
function hazard(x,y,w,h){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#ffd23a';ctx.fillRect(x,y,w,h);ctx.fillStyle='#1a1a1a';for(let i=-h;i<w;i+=6){ctx.beginPath();ctx.moveTo(x+i,y+h);ctx.lineTo(x+i+3,y+h);ctx.lineTo(x+i+3+h,y);ctx.lineTo(x+i+h,y);ctx.closePath();ctx.fill();}ctx.restore();}
// 관찰 지점: 바닥에서 반짝이는 점(아직 안 본 곳만 반짝, 본 곳은 작은 발자국 표시만)
function drawObserve(e,now){const x=e.x*T+24,y=e.y*T+30,seen=records.observe?.[e.concept];
 if(seen){ctx.fillStyle='rgba(214,234,255,.35)';ctx.fillRect(x-6,y-1,4,3);ctx.fillRect(x+2,y-4,4,3);return;}
 const p=(Math.sin(now/260+e.x)+1)/2;ctx.fillStyle=`rgba(255,226,140,${.35+.5*p})`;ctx.beginPath();ctx.moveTo(x,y-10-p*3);ctx.lineTo(x+3,y-1);ctx.lineTo(x+12+p*2,y);ctx.lineTo(x+3,y+3);ctx.lineTo(x,y+11+p*2);ctx.lineTo(x-3,y+3);ctx.lineTo(x-12-p*2,y);ctx.lineTo(x-3,y-1);ctx.closePath();ctx.fill();}
// 현장 장치(LAB) = 작업대 위 장치 — 도트가 있으면 도트, 없으면 캔버스
function drawLab(e,now){const x=e.x*T,y=e.y*T,cx=x+24,k=(window.LAB_GOALS||{})[e.concept]?.lab,done=records.lab?.[e.concept]?.done,im=pxImg(e.sprite||'lab_lever');
 if(im){drawPx(im,x,y,48,48,0);if(!done){const b=Math.sin(now/300)*2;ctx.fillStyle='#ffb547';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText('?',cx,y-2+b);}return;}
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(cx,y+43,21,6,0,0,7);ctx.fill();
 ctx.fillStyle='#5a4028';ctx.fillRect(x+5,y+28,38,6);ctx.fillStyle='#3a2a18';ctx.fillRect(x+8,y+34,4,10);ctx.fillRect(x+36,y+34,4,10);
 ctx.strokeStyle='#d6eaff';ctx.fillStyle='#d6eaff';ctx.lineWidth=1.6;
 if(k==='scale'){ctx.fillRect(x+12,y+2,24,2);ctx.beginPath();ctx.moveTo(cx,y+4);for(let i=0;i<6;i++)ctx.lineTo(cx+(i%2?3:-3),y+6+i*2);ctx.stroke();ctx.strokeRect(cx-5,y+16,10,10);}
 else if(k==='lever'){const a=Math.sin(now/700)*.15;ctx.save();ctx.translate(cx,y+20);ctx.rotate(a);ctx.fillRect(-16,-1,32,2);ctx.fillRect(-14,1,5,4);ctx.fillRect(10,1,4,3);ctx.restore();ctx.beginPath();ctx.moveTo(cx,y+20);ctx.lineTo(cx-4,y+28);ctx.lineTo(cx+4,y+28);ctx.closePath();ctx.fill();}
 else if(k==='vector'){ctx.strokeRect(x+10,y+18,14,9);ctx.beginPath();ctx.moveTo(x+24,y+20);ctx.lineTo(x+38,y+8);ctx.stroke();ctx.beginPath();ctx.moveTo(x+38,y+8);ctx.lineTo(x+33,y+9);ctx.lineTo(x+36,y+13);ctx.closePath();ctx.fill();}
 else if(k==='graph'){ctx.beginPath();ctx.moveTo(x+12,y+4);ctx.lineTo(x+12,y+26);ctx.lineTo(x+38,y+26);ctx.stroke();ctx.strokeStyle='#ffb547';ctx.beginPath();ctx.moveTo(x+12,y+26);ctx.lineTo(x+36,y+8);ctx.stroke();}
 else if(k==='bar'){ctx.strokeRect(x+12,y+2,24,5);ctx.strokeRect(x+12,y+22,24,5);ctx.strokeStyle='#ffb547';ctx.strokeRect(cx-2,y+7,4,15);}
 else if(k==='beam'){ctx.fillRect(x+8,y+18,32,3);ctx.beginPath();ctx.moveTo(x+10,y+21);ctx.lineTo(x+7,y+27);ctx.lineTo(x+13,y+27);ctx.closePath();ctx.moveTo(x+38,y+21);ctx.lineTo(x+35,y+27);ctx.lineTo(x+41,y+27);ctx.closePath();ctx.fill();ctx.strokeStyle='#ffb547';ctx.beginPath();ctx.moveTo(x+22,y+6);ctx.lineTo(x+22,y+16);ctx.stroke();}
 if(!done){const b=Math.sin(now/300)*2;ctx.fillStyle='#ffb547';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText('?',cx,y-2+b);}}
// 각인대 = 작은 룬 프레스
function drawRune(e,now){const x=e.x*T,y=e.y*T,im=pxImg(e.sprite||'rune_desk');if(im)return drawPx(im,x,y,48,48,0);
 const cx=x+24,b=Math.max(0,Math.sin(now/700))*3,on=Math.floor(now/600)%2;
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(cx,y+43,21,6,0,0,7);ctx.fill();
 ctx.fillStyle='#232933';ctx.fillRect(x+6,y+32,36,12);ctx.fillStyle='#3a4250';ctx.fillRect(x+6,y+32,36,2);
 ctx.fillStyle='#c9a25a';ctx.fillRect(x+12,y+28,24,5);ctx.fillStyle='#8a6a2e';ctx.fillRect(x+12,y+32,24,1);
 const pg=ctx.createLinearGradient(x,0,x+6,0);pg.addColorStop(0,'#5d6878');pg.addColorStop(.5,'#e8eef5');pg.addColorStop(1,'#5d6878');ctx.fillStyle=pg;ctx.fillRect(x+9,y-2,4,34);ctx.fillRect(x+35,y-2,4,34);
 ctx.fillStyle='#2a313c';ctx.fillRect(x+6,y+12+b,36,10);ctx.fillStyle='#4a5464';ctx.fillRect(x+6,y+12+b,36,2);hazard(x+16,y+19+b,16,3);
 ctx.fillStyle='#1c222b';ctx.fillRect(x+5,y-4,38,6);
 if(on)glow('#4fd8ff',8);ctx.fillStyle=on?'#4fd8ff':'#1a4a5a';ctx.beginPath();ctx.arc(x+40,y+36,2,0,7);ctx.fill();noGlow();}
function drawEvent(e,now){
 const x=e.x*T,y=e.y*T;
 if(e.kind==='rune')return drawRune(e,now);
 if(e.kind==='lab')return drawLab(e,now);
 if(e.kind==='observe')return drawObserve(e,now);
 if(e.kind==='npc'){const im=pxImg(e.sprite||NPC_PX[e.name]);if(im)return drawPx(im,x,y,48,64,0);return person(x,y,e.color||'#4a6fa5',e.face||'down',(e.name||'?')[0],now,false);}
 if(e.kind==='save'){const b=Math.sin(now/300)*3,im=pxImg('save_crystal');if(im)return drawPx(im,x,y,48,64,b);ctx.fillStyle='rgba(80,200,255,.25)';ctx.beginPath();ctx.ellipse(x+24,y+40,15,5,0,0,7);ctx.fill();ctx.fillStyle='#5fd0ff';ctx.beginPath();ctx.moveTo(x+24,y+6+b);ctx.lineTo(x+36,y+22+b);ctx.lineTo(x+24,y+38+b);ctx.lineTo(x+12,y+22+b);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillRect(x+21,y+14+b,4,10);return;}
 if(e.kind==='sign'){ctx.fillStyle='#7a5532';ctx.fillRect(x+21,y+22,6,22);ctx.fillStyle='#b48a56';ctx.fillRect(x+8,y+8,32,18);ctx.fillStyle='#5a3d22';ctx.fillRect(x+12,y+13,24,2);ctx.fillRect(x+12,y+18,18,2);return;}
 if(e.kind==='chest'){ctx.fillStyle='#8a5a2a';ctx.fillRect(x+8,y+16,32,24);ctx.fillStyle='#d6b25a';ctx.fillRect(x+8,y+24,32,3);ctx.fillRect(x+21,y+22,6,8);return;}
 if(e.kind==='door'){ctx.fillStyle='rgba(255,230,150,.12)';ctx.fillRect(x+6,y+6,T-12,T-12);return;}
}
// 심볼 몬스터: 종족별 도트 스프라이트(px_<종족>.webp, 아직 생성 전이면 px_npixie.webp 폴백)로 그린다
function drawMon(m,now){
 const x=m.px,y=m.py,info=Battle.info(m.q),b=Math.sin(now/220+m.hx)*2,big=info.tier==='boss';
 const pim=pxImg(m.sprite||info.px)||pxImg('npixie');
 if(pim){const w=big?60:48,h=big?80:64;drawPx(pim,x,y,w,h,b);if(performance.now()<m.stun){ctx.fillStyle='#ffe066';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText('✦ ✦',x+24,y-18);}return;}
 ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(x+24,y+42,big?20:14,5,0,0,7);ctx.fill();
 ctx.fillStyle=lvColor(info.lv);ctx.beginPath();
 if(big){ctx.moveTo(x+4,y+40);ctx.lineTo(x+10,y+6+b);ctx.lineTo(x+24,y+16+b);ctx.lineTo(x+38,y+6+b);ctx.lineTo(x+44,y+40);ctx.closePath();}
 else if(info.tier==='named'){ctx.moveTo(x+24,y+4+b);ctx.lineTo(x+42,y+40);ctx.lineTo(x+6,y+40);ctx.closePath();}
 else ctx.ellipse(x+24,y+30+b*.5,16,13-b*.3,0,0,7);
 ctx.fill();ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=2;ctx.stroke();
 if(performance.now()<m.stun){ctx.fillStyle='#ffe066';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText('✦ ✦',x+24,y+4);}
}
function drawTag(m){
 const info=Battle.info(m.q),x=m.px+24,y=m.py-6,t=`Lv${info.lv}${info.locked?' 🔒':''}`;
 ctx.font='bold 12px sans-serif';ctx.textAlign='center';const w=ctx.measureText(t).width+10;
 ctx.fillStyle='rgba(20,16,12,.78)';ctx.fillRect(x-w/2,y-13,w,16);ctx.fillStyle=lvColor(info.lv);ctx.fillText(t,x,y-1);
}
function lvColor(lv){return lv<=20?'#7bd389':lv<=40?'#e8d35a':lv<=60?'#f0a04b':lv<=80?'#e8665a':'#c86bd6';}

// 다른 맵으로(문·출구). 같은 맵이면 자리만 옮긴다.
function go(id,x,y,dir){const g=G();g.map=id;g.x=x;g.y=y;if(dir)g.dir=dir;SFX.play('select');enter();}

return {enter,stop,go,hud,TILES,T,get map(){return map;}};
})();

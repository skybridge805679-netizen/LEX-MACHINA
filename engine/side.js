'use strict';
// 횡스크롤 필드(2026.12.02 주인님 지정 「한번 해보자」) — 맵에 side:true가 붙으면 Field.enter가 이리로 넘긴다(탑뷰 맵은 그대로 field.js).
//  필드는 실시간(걷기·점프·사다리), 전투는 지금 턴제 그대로 — 몬스터에 닿으면 전투 화면으로. 시간 제한은 필드 이동에만 있고 풀이에는 없다.
//  · 공구로 몬스터를 먼저 치고 들어가면 선제(first) — 놓쳐도 풀이에는 불이익이 없는 덤. 그냥 닿으면 보통 시작.
//  · 무리: 같은 풀의 몬스터가 가까이 모여 있으면 선으로 이어 보이고, 이기면 이어진 무리가 함께 사라진다.
//  · 문(door)은 ↑로 들어가고, 맵 양 끝(exits)으로 걸어 나가면 옆 맵으로 이어진다. 탐험 열쇠는 이벤트 조건(engraved:·lab:·hunt:…)으로.
//  맵 형식(docs/엔진-설계.md §11):
//   MAPS[id] = {side:true, name, bgm?, w:가로 칸, h:세로 칸, ground:바닥 윗면 y, bg:['bg_…'(먼 층부터)], look?:{sky,floor,trim},
//     plats?:[[x,y,w]](위에서만 올라서는 발판), blocks?:[[x,y,w,h]](막힌 덩어리), ladders?:[[x,위 y,아래 y]], stairs?:[[아래 x,아래 y,위 x,위 y]](계단 — 아래 끝에서 ↑, 위 끝에서 ↓로 올라타고 ← → ↑ ↓로 비스듬히 걷는다, 그림은 props로),
//     exits?:{left:[맵,x,y,방향], right:[…]}, onEnter?, floor?:'바닥 띠 그림(px 그림, 가로로 이어 붙임)',
//     props?:[[그림, x(가운데), y?(발 위치), {front?, flip?}]](도트 건물·소품 — 원본 48px = 한 칸으로 그린다), events:[{id,kind,x,y?(발 위치, 없으면 바닥),w?(trigger 너비),…}],
//     monsters:[{id, pool|q, x, y?, move:'patrol'|'fly'|'hang'|'chase'|'still', r?, cond?}]}
//   한 칸 = 48px(그림 기준). 화면은 맵 높이(h칸)가 꽉 차게 늘인다. 진행 상태 g.x·g.y는 칸 단위 소수(발 가운데).
const Side=(()=>{
const U=48, GRAV=40, WALK=5.4, RUN=8.4, JUMP=13.2, CLIMB=4.2, HW=.34, HH=1.25, DASH=17, GLIDE=2.4, SWIM=4.2;
//  율령의 힘(engine/powers.js · data/powers.js, 엔진-설계 §12): gates(방해물 — 힘으로 치움) · water(깊은 물 — 부력) · secret(숨은 발판·사다리 — 눈금 투시)
//   gates?:[{id, x(왼쪽), y?(위 — 없으면 바닥에서 h), w?:1.6, h?:2.6(몸 높이), top?(막는 위 끝), need:힘 id, look?, note?, say?, run?, cond?}] — 몸은 바닥에 서고 막는 칸은 천장(위 덩어리·발판 밑면, 없으면 맵 위 너머)까지: 짧은 막대처럼 보여 뛰어넘을 수 있을 것 같지 않게(2026.12.04) · water?:[[x,y,w,h]] · secret?:{plats:[[x,y,w]], ladders:[[x,위,아래]]}
let gates=[],gcache=new Map(),parts=[],hintT=0,spaceHeld=false,lastS=1;
const pw=id=>typeof Powers!=='undefined'&&Powers.has(id);
let swingT=0,map=null,cv=null,ctx=null,raf=0,last=0,busy=false,P=null,evs=[],mons=[],cam=0,camY=0,sc=1,dpr=1,fade=0,blink=0,swing=0,near=null,on=false;
const IMG={};
function img(id){if(!id)return null;if(IMG[id]!==undefined)return IMG[id]||null;const im=new Image();im.onload=()=>{IMG[id]=im;};im.onerror=()=>{IMG[id]=null;};IMG[id]=false;im.src=asset(id+'.webp');return null;}
const px=id=>id?img('px_'+id):null;
const ATK_N=7,ATK_T=.5;   // 필드 공격: px_sangcheol_attack1~7(뒤로 빼기 → 치켜들기 → 호 둘 → 내려찍기 불꽃 → 거두기 → 돌아오기), 0.5초
const G=()=>RPG.state();
const NPC_PX={'만물상 아저씨':'merchant','성채 대장장이':'npc_worker','경비병':'npc_guard','길드 접수원':'lina','리나':'lina','밀리':'milly','메이리':'meiri','레오나':'leona','샤를로트':'charlotte','엘레나':'elena','세레스티아':'celestia','아리아나':'ariana','실피아':'sylphia','빅토리아':'victoria','비비안':'vivian','클라우디아':'claudia','사쿠라코':'sakurako','레이':'rei','브룬':'brun','벨라':'bella','이리스':'iris','노아':'noa','루나':'luna','솔라':'sola','이졸데':'isolde','베로니카':'veronica','세라피나':'seraphina','닉스':'nyx','오르페이아':'orpheia_body','테사':'tessa','응력의 테사':'tessa','토르카':'torca','비틀림의 토르카':'torca','필리아':'philia','굽힘의 필리아':'philia','칼로리':'calorie','엔트로':'entro','베스파':'vespa','메르':'mer','베르나':'berna','카비타':'cavita','마르텐':'marten','파스카':'pasca','멜티':'melty','미크라':'micra','자이라':'zaira','레조나':'rezona','샤프티':'shafty','기어리':'geary','넘버 픽시':'npixie','미믹 페어리':'mimic','아이언 슬라임걸':'islime','샐러맨더 걸':'salamander','살라만더 걸':'salamander','운디네 슬라임':'undine','운디네 슬라임걸':'undine','크리스탈 아라크네':'arachne','태엽 오토마타걸':'automata','태엽 오토마타 걸':'automata','스톰 하피걸':'harpy','라이주 걸':'raiju','썬더 라이주걸':'raiju','리빙아머 걸':'m_larmor','마그마 임프걸':'m_imp','파이어 임프걸':'m_imp','오일 알라우네':'m_alraune','오일 알라우네걸':'m_alraune','실프 페어리':'m_sylph','실프 픽시':'m_sylph','아이언 미노타우로스':'b_minotaur','미노타우로스 걸':'b_minotaur','헬하운드 케르베로스':'b_cerberus','케르베로스 걸':'b_cerberus','심해 스킬라':'b_scylla','스킬라 걸':'b_scylla','크리스탈 바실리스크':'b_basilisk','바실리스크 라미아':'b_basilisk','흑철 오니 히메':'b_oni','용광로 오니걸':'b_oni','질풍 켄타우로스':'b_centaur','기갑 센타우로스 걸':'b_centaur','뇌전 만티코어':'b_manticore','맨티코어 걸':'b_manticore','황금 스핑크스':'b_sphinx','스핑크스 걸':'b_sphinx'};
const groundY=()=>map.ground??(map.h-1);
// 빛 나는 소품: [가로 위치 비율, 위에서부터 높이 비율, 색, 반지름(원본 px)]
const GLOW={pxb_lamp:[.5,.1,'#7fe9ff',70],pxf_walllamp:[.5,.35,'#ffcf7a',56],pxf_fireplace:[.5,.82,'#ff9a3c',80],pxf_window:[.5,.5,'#ffe2a0',30],pxb_inn:[.5,.62,'#ffc870',90],pxb_shop:[.5,.7,'#ffd890',70]};
const isDusk=()=>!map.noDusk&&typeof Life!=='undefined'&&RPG.state()&&Life.Day.now().slot==='저녁';
const feetOf=e=>e.y??groundY();

function enter(m){
 map=m;gcache=new Map();const g=G();gates=(map.gates||[]).filter(x=>RPG.test(x.show)&&!(typeof Powers!=='undefined'&&Powers.opened(map.id,x)));parts=[];on=true;RPG.scene='field';busy=false;cancelAnimationFrame(raf);
 document.body.classList.add('vn-mode');
 $('#main').innerHTML=`<section class="rpg side" aria-label="필드"><canvas id="rpgCv"></canvas><div class="rpg-hud" id="rpgHud"></div><div class="rpg-keys">← → 이동 · Shift 달리기 · Space 점프 · ↑ 문·사다리·계단 · Z 조사/공구로 치기${pw('jet')?' · X 돌진':''} · M 지도 · Esc 폰</div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 cv=$('#rpgCv');ctx=cv.getContext('2d');resize();
 evs=(map.events||[]).filter(e=>RPG.test(e.cond)&&!g.gone.includes(map.id+':'+e.id)).map(e=>({...e}));
 mons=(map.monsters||[]).map(m=>m.pool?{...m,q:Encounter.candidates(m.pool)[0]||null}:{...m}).filter(m=>m.q&&(m.pool||!g.defeated[m.q])&&RPG.test(m.cond))
  .map(m=>{const y=m.y??groundY();return {...m,hx:m.x,x:m.x,y,hy:y,vx:0,vy:0,dir:Math.random()<.5?-1:1,t:Math.random()*2,stun:0,hang:m.move==='hang',ph:Math.random()*6};});
 const y0=Math.min(g.y??groundY(),groundY());
 P={x:Math.max(.6,Math.min(map.w-.6,g.x??1)),y:y0,vx:0,vy:0,face:g.dir==='left'?-1:1,ground:true,climb:false,run:0,aj:0,dash:0,dashCd:0,swim:false,gx:null,gy:null};
 fade=1;BGM.play(map.bgm||'bgm_outing');Field.hud();
 RPG.handler=keys;last=performance.now();raf=requestAnimationFrame(loop);
 if(map.onEnter&&!g.gone.includes(map.id+':enter'))setTimeout(async()=>{busy=true;await RPG.run(map.onEnter,{id:map.id+':enter'});busy=false;},60);
}
function stop(){cancelAnimationFrame(raf);raf=0;on=false;}
function resize(){if(!cv)return;dpr=Math.min(2,window.devicePixelRatio||1);const r=cv.getBoundingClientRect();cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);}
window.addEventListener('resize',()=>{if(on)resize();});

// ── 충돌: 바닥·막힌 덩어리·발판(위에서만)
const GATE_W=1.6,GATE_H=2.6,gateBot=x=>x.y!=null?x.y+(x.h??GATE_H):groundY();
// 방해물이 막는 칸 = 몸 위 끝에서 처음 만나는 덩어리·발판 밑면까지, 없으면 맵 위 너머(-4) — 활공·상승 기류로도 넘지 못한다
function gateCalc(x){const w=x.w??GATE_W,b=gateBot(x),min=b-(x.h??GATE_H);let t=-4;
 for(const [bx,by,bw,bh] of map.blocks||[])if(bx<x.x+w&&bx+bw>x.x&&by+bh<=min+.01&&by+bh>t)t=by+bh;
 for(const [px,py,pw_] of map.plats||[])if(px<x.x+w&&px+pw_>x.x&&py<=min+.01&&py>t)t=py;
 t=x.top??t;return [x.x,t,w,b-t];}
const gateRect=x=>{let r=gcache.get(x);if(!r){r=gateCalc(x);gcache.set(x,r);}return r;};
const gateBody=x=>{const b=gateBot(x),h=x.h??GATE_H;return [x.x,b-h,x.w??GATE_W,h];};
const blocks=()=>gates.length?[...(map.blocks||[]),...gates.map(gateRect)]:map.blocks||[];
const plats=()=>map.secret?.plats&&pw('gauge')?[...(map.plats||[]),...map.secret.plats]:map.plats||[];
const ladders=()=>map.secret?.ladders&&pw('gauge')?[...(map.ladders||[]),...map.secret.ladders]:map.ladders||[];
const inWater=(x,y)=>(map.water||[]).some(([wx,wy,ww,wh])=>x>wx&&x<wx+ww&&y>wy+.3&&y<=wy+wh+.01);
function solidAt(x,y){if(y>=groundY())return true;if(x<0||x>map.w)return true;return blocks().some(([bx,by,bw,bh])=>x>bx&&x<bx+bw&&y>by&&y<by+bh);}
const stairs=()=>map.stairs||[];
const stairY=(s,x)=>s[1]+(s[3]-s[1])*(x-s[0])/(s[2]-s[0]);
// 올라탈 수 있는 계단: 아래 끝 근처에서 ↑, 위 끝 근처에서 ↓ 또는 내려가는 쪽으로 걸어 들어갈 때(땅이나 발판에 서 있을 때) — 아래 끝은 그냥 지나칠 수 있게 ↑만
function stairBoard(up,dn,hx=0){if(!P.ground||P.climb||P.stair)return null;return stairs().find(s=>up&&Math.abs(P.y-s[1])<.2&&Math.abs(P.x-s[0])<.6||Math.abs(P.y-s[3])<.2&&(dn&&Math.abs(P.x-s[2])<.6||hx&&hx===Math.sign(s[0]-s[2])&&Math.abs(P.x-s[2])<.15))||null;}
function ladderAt(x,y){return ladders().find(([lx,t,b])=>Math.abs(x-lx)<.45&&y>=t-.05&&y<=b+.05);}
function physics(o,dt,isHero){
 // 가로
 let nx=o.x+o.vx*dt;const hw=o.hw??HW;
 if(solidAt(nx+hw*Math.sign(o.vx||1),o.y-.1)||solidAt(nx+hw*Math.sign(o.vx||1),o.y-(o.hh??HH)+.1)){nx=o.x;o.vx=0;o.bump=true;}else o.bump=false;
 o.x=Math.max(hw,Math.min(map.w-hw,nx));
 if(o.climb||o.nograv)return;
 // 세로
 o.vy=Math.min(24,o.vy+GRAV*dt);let ny=o.y+o.vy*dt;o.ground=false;
 if(o.vy>=0){
  if(ny>=groundY()){ny=groundY();o.vy=0;o.ground=true;}
  for(const [bx,by,bw] of blocks())if(o.x+hw>bx&&o.x-hw<bx+bw&&o.y<=by+.01&&ny>=by){ny=by;o.vy=0;o.ground=true;}
  if(!(isHero&&RPG.held.has('down')&&o.dropOk))for(const [px_,py,pw] of plats())if(o.x>px_-.1&&o.x<px_+pw+.1&&o.y<=py+.01&&ny>=py){ny=py;o.vy=0;o.ground=true;}
 }else{for(const [bx,by,bw,bh] of blocks())if(o.x+hw>bx&&o.x-hw<bx+bw&&ny-(o.hh??HH)<by+bh&&o.y-(o.hh??HH)>=by+bh-.01){ny=by+bh+(o.hh??HH);o.vy=0;}}
 o.y=ny;
}

// ── 입력
function keys(e){
 if(busy)return;
 if(e.key===' '||e.key==='c'||e.key==='C'){e.preventDefault();spaceHeld=true;if(!e.repeat)jump();return;}
 if((e.key==='x'||e.key==='X')&&!e.repeat&&pw('jet')){e.preventDefault();if(P.dashCd<=0&&!P.climb){P.dash=.2;P.dashCd=.55;P.vy=0;SFX.play('select');}return;}
 if(RPG.isOk(e)){e.preventDefault();if(!e.repeat)interact();return;}
 if(RPG.isCancel(e)){e.preventDefault();busy=true;RPG.menu().then(()=>{busy=false;Field.hud();});return;}
 if((e.key==='m'||e.key==='M')&&!e.repeat&&typeof Minimap!=='undefined'){e.preventDefault();busy=true;RPG.held.clear();Minimap.open().then(()=>{busy=false;});return;}
 if((e.key==='ArrowUp'||e.key==='w'||e.key==='W')&&!e.repeat){const d=evs.find(x=>x.kind==='door'&&Math.abs(x.x-P.x)<.8&&Math.abs(feetOf(x)-P.y)<1.2),st=stairBoard(true,false);if(d&&!(st&&Math.abs(st[0]-P.x)<Math.abs(d.x-P.x))&&!P.stair){e.preventDefault();fire(d);}}
}
const jumpV=()=>JUMP*(pw('leap')?1.32:1);
function jump(){if(P.swim){P.vy=-jumpV()*.7;return;}if(P.stair){P.stair=null;P.ground=true;}if(P.climb){P.climb=false;P.grabCd=.3;P.vy=-JUMP*.6;const L=RPG.held.has('left'),R=RPG.held.has('right');if(L||R)P.face=R?1:-1;return;}if(P.ground){P.vy=-jumpV();P.ground=false;P.aj=0;SFX.play('select');}
 else if(pw('updraft')&&P.aj<1){P.aj++;P.vy=-jumpV()*.85;SFX.play('select');puff(P.x,P.y,'#ffb36b');}}
document.addEventListener('keyup',e=>{if(e.key===' '||e.key==='c'||e.key==='C')spaceHeld=false;});
// 가까운(앞) 방해물
const gateNear=()=>gates.find(x=>{const [gx,gy,gw,gh]=gateRect(x);return P.y>gy-.2&&P.y-HH<gy+gh&&(P.face>0?Math.abs(gx-(P.x+HW))<.75:Math.abs(gx+gw-(P.x-HW))<.75);});
function puff(x,y,col,n=8){for(let i=0;i<n;i++)parts.push({x,y:y-.3,vx:(Math.random()-.5)*4,vy:-Math.random()*3,t:.6,col,s:.08+Math.random()*.08});}
const front=(o,r=1.3)=>(o.x-P.x)*P.face>-.2&&Math.abs(o.x-P.x)<r&&Math.abs(o.y-P.y)<1.4;
function interact(){
 const m=mons.find(m=>!m.dead&&front(m,1.5));
 if(m){swing=1;swingT=1;SFX.play('vb_hit');return setTimeout(()=>encounter(m,true),ATK_T*1000);}
 const gt=gateNear();if(gt)return gateAct(gt);
 if(!near||near.kind==='door'||near.kind==='trigger'){swingT=1;SFX.play('select');return;}   // 허공에 휘두르기(동작만) — 문은 ↑로 연다
 const e=near;if(e&&e.kind!=='door'&&e.kind!=='trigger')fire(e);
}
// 맵 좌표 칸 → 화면(뷰포트) 좌표 — 연출 층(TransFX)이 필드 위 그 자리에 얹을 때
function toScreen(x,y,w,h){const r=cv?.getBoundingClientRect();if(!r)return null;const k=r.width/(cv.width/dpr);return {left:r.left+(x-cam)*lastS*k,top:r.top+(y-camY)*lastS*k,width:w*lastS*k,height:h*lastS*k};}
async function gateAct(gt){busy=true;P.vx=0;swingT=1;
 const [gx,gy,gw,gh]=gateBody(gt),col=gt.look==='ice'||Powers.lookOf(gt)==='ice'?'#bfefff':Powers.lookOf(gt)==='valve'?'#c9a24e':'#9aa8bd';
 const burst=()=>{for(let i=0;i<26;i++)parts.push({x:gx+Math.random()*gw,y:gy+Math.random()*gh,vx:(Math.random()-.5)*6,vy:-Math.random()*6,t:.9,col,s:.1+Math.random()*.14,g:1});gates=gates.filter(x=>x!==gt);};
 // 빛 균열이 번진 뒤 방해물이 부서진다(연출 에셋 설계 §4 F) — 연출 층이 없으면 바로 부서짐
 const ok=await Powers.tryGate(map.id,gt,async p=>{if(typeof TransFX!=='undefined'&&TransFX.gateBreak){await TransFX.gateBreak(toScreen(gx,gy,gw,gh),{el:p?.from?Party.def(p.from)?.elem:null});}burst();});
 if(ok&&gates.includes(gt))burst();
 busy=false;Field.hud();}
async function fire(e){
 busy=true;P.vx=0;
 const cmds=e.kind==='portal'&&!e.run?[['portal']]:e.kind==='rune'&&!e.run?[['engrave',e.concept]]:e.kind==='lab'&&!e.run?[['lab',e.concept]]:e.kind==='observe'&&!e.run?[['observe',e.concept]]
  :e.run||(e.kind==='save'?[['save']]:e.text?[['msg',e.name||'',e.text]]:[]);
 const r=await RPG.run(e.once?[...cmds,['gone']]:cmds,{id:map.id+':'+e.id,ev:e});
 if(r==='moved'||r==='over')return;
 if(e.once)evs=evs.filter(x=>x!==e);
 busy=false;Field.hud();
}
async function encounter(m,mine){
 if(busy||m.dead)return;busy=true;P.vx=0;SFX.play('vb_start');blink=1;
 const linked=link(m);
 await new Promise(ok=>setTimeout(ok,380));
 stop();let r,ks=[];
 if(m.pool){ks=Encounter.pick(m.pool);r=ks.length?await Battle.start(ks[0],{first:mine,group:ks.slice(1),random:true}):'flee';}
 else r=await Battle.start(m.q,{first:mine});
 if(r==='win')for(const k of m.pool?ks:[m.q])RPG.hunted(QBY[k]?.unit||(window.QMAP||{})[k]);
 if(r==='lose')return;
 const g=G();g.x=P.x;g.y=P.y;g.dir=P.face<0?'left':'right';
 const gone=r==='win'?new Set([m.id,...(m.pool?linked.map(x=>x.id):[])]):new Set();
 Field.enter();
 // Field.enter가 새로 만든 목록에 결과를 옮긴다
 if(r==='win'&&m.pool)mons=mons.filter(x=>!gone.has(x.id));
 if(r==='flee'){const mm=mons.find(x=>x.id===m.id);if(mm)mm.stun=performance.now()+4000;}
}
// 같은 풀·가까운 녀석들 = 무리
function link(m){if(!m.pool)return [];const key=JSON.stringify(m.pool);return mons.filter(x=>x!==m&&!x.dead&&x.pool&&JSON.stringify(x.pool)===key&&Math.hypot(x.x-m.x,x.y-m.y)<3.2);}

// ── 몬스터 움직임
function monTick(m,dt,now){
 if(m.dead)return;m.ph+=dt;
 const stunned=now<m.stun,dx=P.x-m.x,dist=Math.abs(dx);
 if(m.move==='still'||stunned||busy){m.vx=0;}
 else if(m.move==='fly'){m.t-=dt;if(m.t<0){m.t=1.5+Math.random()*2;m.dir=-m.dir;}m.x+=m.dir*1.4*dt;if(Math.abs(m.x-m.hx)>(m.r||3)){m.dir=Math.sign(m.hx-m.x);}m.y=m.hy+Math.sin(m.ph*1.8)*.45;}
 else if(m.hang){if(dist<1.6&&P.y>m.y){m.hang=false;m.vy=0;}}
 else{
  const chase=m.move==='chase'&&dist<(m.r||5)&&Math.abs(P.y-m.y)<2.5;
  if(chase)m.dir=Math.sign(dx)||m.dir;
  else{m.t-=dt;if(m.t<0){m.t=1.2+Math.random()*2.2;m.dir=Math.random()<.25?0:(Math.random()<.5?-1:1);}if(Math.abs(m.x-m.hx)>(m.r||2.5))m.dir=Math.sign(m.hx-m.x);}
  m.vx=(chase?2.6:1.2)*m.dir;m.hw=.36;m.hh=1;physics(m,dt,false);if(m.bump)m.dir=-m.dir;
  if(m.dir)m.face=m.dir;
 }
 if(m.move==='fly'&&m.dir)m.face=m.dir;
 // 닿으면 전투(등 뒤에서 닿아도 보통 시작)
 if(!busy&&!stunned&&Math.abs(m.x-P.x)<.6&&P.y>m.y-1.1&&P.y-HH<m.y)encounter(m,false);
}

// ── 한 프레임
function loop(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;G().playTime+=dt*1000;
 if(typeof Minimap!=='undefined')Minimap.mark(map.id,P.x);
 if(!busy)hero(dt);
 for(const m of mons)monTick(m,dt,now);
 near=busy?null:evs.find(e=>e.kind!=='trigger'&&Math.abs(e.x-P.x)<.9&&Math.abs(feetOf(e)-P.y)<1.3)||null;
 // trigger(가로 너비 w)·출구
 if(!busy){for(const e of evs)if(e.kind==='trigger'&&P.x>=e.x&&P.x<=e.x+(e.w||1)&&Math.abs(feetOf(e)-P.y)<2){fire(e);break;}
  const ex=map.exits||{},side_=P.x<=HW+.15&&ex.left&&RPG.held.has('left')?'left':P.x>=map.w-HW-.15&&ex.right&&RPG.held.has('right')?'right':null;
  if(side_){const lk=(map.exitLock||{})[side_];if(lk&&!RPG.test(lk[0])){busy=true;RPG.held.clear();P.x+=side_==='left'?.6:-.6;RPG.msg('',lk[1]).then(()=>{busy=false;});}else{busy=true;return Field.go(...ex[side_]);}}}
 for(const q of parts){q.t-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.g)q.vy+=GRAV*.5*dt;}parts=parts.filter(q=>q.t>0);
 swing=Math.max(0,swing-dt*4);swingT=Math.max(0,swingT-dt/ATK_T);
 draw(now);if(raf)raf=requestAnimationFrame(loop);
}
function hero(dt){
 const L=RPG.held.has('left'),R=RPG.held.has('right'),Up=RPG.held.has('up'),Dn=RPG.held.has('down'),run=window._shift;
 const lad=ladderAt(P.x,P.y-.1)||ladderAt(P.x,P.y+.3);
 P.grabCd=Math.max(0,(P.grabCd||0)-dt);
 // 매달리기: 땅에서든 공중에서든 사다리 앞에서 ↑(아래 끝이 아니면 ↓) — 뛰어내린 직후 잠깐은 다시 붙지 않는다
 if(!P.climb&&lad&&P.grabCd<=0&&(Up&&P.y>lad[1]+.05||Dn&&P.y<lad[2]-.05)){P.climb=true;P.ground=false;P.x=lad[0];P.vx=0;P.vy=0;P.dash=0;P.climbT=0;}
 if(P.climb){const l=ladderAt(P.x,P.y)||lad;if(!l){P.climb=false;}else{P.vy=(Up?-CLIMB:Dn?CLIMB:0);P.y=Math.max(l[1],Math.min(l[2],P.y+P.vy*dt));if((L||R)&&!Up&&!Dn){P.climb=false;}if(P.y>=l[2]-.01&&Dn)P.climb=false;if(P.y<=l[1]+.01&&Up){P.climb=false;P.vy=0;}}
  if(P.climb){P.climbT+=dt*(Up||Dn?1:0);const g=G();g.x=P.x;g.y=P.y;return;}}
 // 계단: 올라타면 중력 없이 계단 선을 따라 걷는다 — ← →(그 방향으로) 또는 ↑(위 끝 쪽)·↓(아래 끝 쪽), 끝을 지나면 내린다
 if(!P.stair){const b=stairBoard(Up,Dn,(R?1:0)-(L?1:0));if(b){P.stair=b;P.dash=0;P.vy=0;}}
 if(P.stair){const s=P.stair,sd=Math.sign(s[2]-s[0]),dx=(R?1:0)-(L?1:0)||(Up?sd:Dn?-sd:0),sp=(run?RUN:WALK)*.8;
  P.vx=dx*sp;if(dx)P.face=dx;P.x+=P.vx*dt;const t=(P.x-s[0])/(s[2]-s[0]);P.ground=true;P.vy=0;
  if(t<=0){P.y=s[1];P.stair=null;}else if(t>=1){P.y=s[3];P.stair=null;}else P.y=stairY(s,P.x);
  if(P.vx)P.run+=dt*(run?1.6:1);const g=G();g.x=P.x;g.y=P.y;g.dir=P.face<0?'left':'right';return;}
 const sp=run?RUN:WALK;P.vx=(R?sp:0)-(L?sp:0);if(P.vx)P.face=Math.sign(P.vx);
 P.dashCd=Math.max(0,P.dashCd-dt);
 if(P.dash>0){P.dash-=dt;P.vx=P.face*DASH;P.vy=0;if(Math.random()<.6)parts.push({x:P.x-P.face*.3,y:P.y-.6,vx:-P.face*2,vy:0,t:.3,col:'#9ff0ff',s:.1});}
 // 깊은 물: 부력이 있으면 헤엄, 없으면 마지막으로 디딘 땅으로 돌아온다
 const wet=inWater(P.x,P.y);
 if(wet&&pw('buoy')){P.swim=true;P.nograv=true;P.vx=(R?SWIM:0)-(L?SWIM:0);if(P.vx)P.face=Math.sign(P.vx);P.vy=Up?-SWIM*.8:Dn?SWIM*.8:.6;
  P.hw=HW;P.hh=HH;physics(P,dt,true);const ny=P.y+P.vy*dt;if(!solidAt(P.x,ny)&&!solidAt(P.x,ny-HH))P.y=Math.min(groundY(),ny);P.ground=false;P.run+=dt*(P.vx||P.vy?.7:0);
  const g=G();g.x=P.x;g.y=P.y;g.dir=P.face<0?'left':'right';return;}
 if(P.swim){P.swim=false;if(Up)P.vy=-jumpV()*.75;}
 P.nograv=false;P.dropOk=true;P.hw=HW;P.hh=HH;physics(P,dt,true);if(P.vx&&P.ground)P.run+=dt*(run?1.6:1);
 if(P.dash>0)P.vy=0;
 if(!P.ground&&P.vy>GLIDE&&spaceHeld&&pw('glide')){P.vy=GLIDE;P.gliding=true;}else P.gliding=false;
 if(P.ground){P.aj=0;if(!inWater(P.x,P.y)){P.gx=P.x;P.gy=P.y;}}
 if(inWater(P.x,P.y)&&!pw('buoy')){P.x=P.gx??1;P.y=P.gy??groundY();P.vx=P.vy=0;puff(P.x,P.y,'#9ff0ff',6);
  if(performance.now()>hintT){hintT=performance.now()+4000;busy=true;RPG.held.clear();RPG.msg('',Powers.note({look:'water'})).then(()=>{busy=false;});}}
 const g=G();g.x=P.x;g.y=P.y;g.dir=P.face<0?'left':'right';
}
let _sh=false;document.addEventListener('keydown',e=>{if(e.key==='Shift')window._shift=true;});document.addEventListener('keyup',e=>{if(e.key==='Shift')window._shift=false;});

// ── 그리기
function draw(now){
 const W=cv.width/dpr,H=cv.height/dpr,VIEW=map.view||336;sc=H/VIEW;const S=U*sc,viewW=W/S,viewH=H/S;   // 도트 기준: 원본 VIEW px 높이가 화면 높이(인물 64px ≈ 화면의 19%)
 cam=map.w<=viewW?(map.w-viewW)/2:Math.max(0,Math.min(map.w-viewW,P.x-viewW/2));
 camY=map.h<=viewH?map.h-viewH:Math.max(0,Math.min(map.h-viewH,P.y-viewH*.72));
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const lk=map.look||{};
 // 배경 층: 그림 한 장을 화면 높이에 맞추고, 맵 끝에서 끝까지 걸으면 그림 끝에서 끝까지 흐르게(먼 층은 덜 움직인다)
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,lk.sky||'#0b1a33');sky.addColorStop(1,'#050b16');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 ctx.imageSmoothingEnabled=!map.pixel;
 const dusk=isDusk(),bgs=dusk&&map.bgNight?map.bgNight:map.bg||[];
 bgs.forEach((id,i,a)=>{const im=img(id);if(!im)return;const r=im.width/im.height,base=(groundY()-camY)*S+S*.1;let ih=base,iw=ih*r;
  if(iw<W*1.3){iw=W*1.3;ih=iw/r;}const top=base-ih;   // 바닥선에 그림 아래쪽을 맞추고, 화면보다 넉넉히(30%) 넓혀 걸을 때 흐를 여백을 둔다
  const k=map.w<=viewW?.5:cam/(map.w-viewW),depth=a.length>1?(i+1)/a.length:1,ox=-(iw-W)*k*depth;
  ctx.globalAlpha=i===0?1:.9;ctx.drawImage(im,ox,top,iw,ih);ctx.globalAlpha=1;});
 // 먼 배경은 대기 안개로 뒤로 물린다(haze, 도트 맵 기본 .32)
 {const hz=(map.haze??(map.pixel&&map.bg?.length?.32:0))*(dusk?.35:1);if(hz){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgba(196,214,236,${hz*.6})`);g.addColorStop(1,`rgba(214,226,240,${hz})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}}
 // 바닥 쪽으로 어둡게(인물이 잘 보이게)
 const sh=ctx.createLinearGradient(0,H*.45,0,H);sh.addColorStop(0,'rgba(5,11,22,0)');sh.addColorStop(1,'rgba(5,11,22,.55)');ctx.fillStyle=sh;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(-cam*S,-camY*S);
 const X=v=>v*S,Y=v=>v*S;lastS=S;
 // 뒤쪽 건물·소품(도트: 원본 48px = 한 칸) · 실내 벽(wall, wallSink = 벽 그림 아래쪽에 그려진 바닥 두께, 원본 px)
 const PS=S/48;ctx.imageSmoothingEnabled=false;
 const wim=map.wall&&img(map.wall);if(wim){const tw=wim.width*PS,th=wim.height*PS,top=Y(groundY())+(map.wallSink||0)*PS-th;for(let x=Math.floor(cam*S/tw)*tw;x<X(cam+viewW)+tw;x+=tw)ctx.drawImage(wim,x,top,tw,th);if(top>camY*S){ctx.fillStyle=lk.ceil||'#2a1a10';ctx.fillRect(X(cam)-2,camY*S,W+4,top-camY*S);}}
 const prop=(pr)=>{const [id,x,y,o={}]=pr,im=img(id);if(!im)return;const w=im.width*PS*(o.scale||1),h=im.height*PS*(o.scale||1),fx=X(x),fy=Y(y??groundY())+(o.sink||0)*S;if(fx+w/2<X(cam)-10||fx-w/2>X(cam+viewW)+10)return;
  ctx.save();ctx.translate(fx,fy);if(o.flip)ctx.scale(-1,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore();};
 for(const pr of map.props||[])if(!pr[3]?.front)prop(pr);
 // 바닥
 const gy=Y(groundY())+(map.wallSink||0)*PS,fim=map.floor&&img(map.floor);
 if(fim){const tw=fim.width*PS,th=fim.height*PS;for(let x=Math.floor(cam*S/tw)*tw;x<X(cam+viewW)+tw;x+=tw)ctx.drawImage(fim,x,gy,tw,th);const bot=camY*S+H;if(gy+th<bot){ctx.fillStyle=lk.under||'#1a120c';ctx.fillRect(X(cam)-2,gy+th,W+4,bot-gy-th);}}
 else{const bot=camY*S+H,fl=ctx.createLinearGradient(0,gy,0,bot);fl.addColorStop(0,lk.floor||'#2a3346');fl.addColorStop(1,'#0c1220');ctx.fillStyle=fl;ctx.fillRect(X(cam)-2,gy,W+4,bot-gy);
  ctx.fillStyle=lk.trim||'#c9a24e';ctx.fillRect(X(cam)-2,gy,W+4,Math.max(2,S*.06));ctx.fillStyle='rgba(255,255,255,.06)';for(let x=Math.floor(cam);x<cam+viewW+1;x++)ctx.fillRect(X(x),gy+S*.12,1,H);}
 // 막힌 덩어리·발판·사다리
 const bim=img('pxm_block'),pim=img('pxm_plat'),lim=img('pxm_ladder');
 if(bim)for(const [bx,by,bw,bh] of map.blocks||[]){ctx.save();ctx.beginPath();ctx.rect(X(bx),Y(by),X(bw),Y(bh));ctx.clip();const tw=S*2,th=tw*bim.height/bim.width;for(let yy=Y(by);yy<Y(by+bh);yy+=th)for(let xx=X(bx);xx<X(bx+bw);xx+=tw)ctx.drawImage(bim,xx,yy,tw,th);ctx.restore();}
 else for(const [bx,by,bw,bh] of map.blocks||[]){ctx.fillStyle='#364055';ctx.fillRect(X(bx),Y(by),X(bw),Y(bh));ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=1;for(let yy=by;yy<by+bh;yy+=.5){ctx.beginPath();ctx.moveTo(X(bx),Y(yy));ctx.lineTo(X(bx+bw),Y(yy));ctx.stroke();}ctx.fillStyle=lk.trim||'#c9a24e';ctx.fillRect(X(bx),Y(by),X(bw),Math.max(2,S*.05));}
 if(pim)for(const [px_,py,pw_] of map.plats||[])htile(pim,X(px_),Y(py),X(pw_),PS);
 else for(const [px_,py,pw] of map.plats||[]){ctx.fillStyle='#4a3a22';ctx.fillRect(X(px_),Y(py),X(pw),S*.18);ctx.fillStyle=lk.trim||'#c9a24e';ctx.fillRect(X(px_),Y(py),X(pw),Math.max(2,S*.05));ctx.fillStyle='#e8c070';for(let x=px_+.25;x<px_+pw;x+=.5)ctx.fillRect(X(x)-1.5,Y(py)+S*.09,3,3);ctx.strokeStyle='rgba(0,0,0,.4)';ctx.beginPath();for(let x=px_;x<px_+pw;x+=.5){ctx.moveTo(X(x),Y(py)+S*.18);ctx.lineTo(X(x+.25),Y(py)+S*.4);ctx.lineTo(X(x+.5),Y(py)+S*.18);}ctx.stroke();}
 if(lim)for(const [lx,t,b,hid] of map.ladders||[])if(!hid)vtile(lim,X(lx),Y(t)-S*.25,Y(b),PS);
 drawSecret(now,S,X,Y);
 for(const [lx,t,b,hid] of lim?[]:ladders()){if(hid)continue;ctx.strokeStyle='#b8893e';ctx.lineWidth=Math.max(2,S*.06);ctx.beginPath();ctx.moveTo(X(lx-.3),Y(t)-S*.2);ctx.lineTo(X(lx-.3),Y(b));ctx.moveTo(X(lx+.3),Y(t)-S*.2);ctx.lineTo(X(lx+.3),Y(b));ctx.stroke();ctx.lineWidth=Math.max(1.5,S*.04);for(let y=t;y<b;y+=.4){ctx.beginPath();ctx.moveTo(X(lx-.3),Y(y));ctx.lineTo(X(lx+.3),Y(y));ctx.stroke();}}
 // 무리 잇는 선
 ctx.setLineDash([S*.12,S*.1]);ctx.strokeStyle='rgba(79,216,255,.45)';ctx.lineWidth=1.5;
 for(const m of mons)if(!m.dead&&m.pool)for(const o of link(m))if(o.id>m.id){ctx.beginPath();ctx.moveTo(X(m.x),Y(m.y-.5));ctx.lineTo(X(o.x),Y(o.y-.5));ctx.stroke();}
 ctx.setLineDash([]);
 // 이벤트
 for(const e of evs)if(e.kind!=='trigger')drawEvent(e,now,S,X,Y);
 // 몬스터·주인공
 for(const m of mons)if(!m.dead)drawMon(m,now,S,X,Y);
 drawHero(now,S,X,Y);
 for(const gt of gates)drawGate(gt,now,S,X,Y);
 drawWater(now,S,X,Y);
 for(const q of parts){ctx.globalAlpha=Math.max(0,Math.min(1,q.t*2));ctx.fillStyle=q.col;ctx.fillRect(X(q.x)-S*q.s/2,Y(q.y)-S*q.s/2,S*q.s,S*q.s);}ctx.globalAlpha=1;
 ctx.imageSmoothingEnabled=false;for(const pr of map.props||[])if(pr[3]?.front)prop(pr);
 // 저녁 빛(곱하기로 물들이고) + 등불·벽난로·창 빛(더하기) — 실내(wall)는 늘 등불을 켠다
 if(dusk||map.wall){ctx.save();ctx.globalCompositeOperation='multiply';ctx.fillStyle=map.wall?(dusk?'rgb(232,196,170)':'rgb(246,228,210)'):'rgb(150,128,190)';ctx.fillRect(X(cam)-2,camY*S-2,W+4,H+4);
  ctx.globalCompositeOperation='lighter';for(const pr of map.props||[]){const gl=GLOW[pr[0]];if(!gl)continue;const im=img(pr[0]);if(!im)continue;const w=im.width*PS,h=im.height*PS,gx=X(pr[1])+(gl[0]-.5)*w*(pr[3]?.flip?-1:1),gy2=Y(pr[2]??groundY())-h*(1-gl[1]),r=gl[3]*PS*(dusk?1:.7);
   const g=ctx.createRadialGradient(gx,gy2,0,gx,gy2,r);g.addColorStop(0,gl[2]+(dusk?'aa':'66'));g.addColorStop(1,gl[2]+'00');ctx.fillStyle=g;ctx.fillRect(gx-r,gy2-r,r*2,r*2);}
  ctx.restore();}
 // 알림 말풍선
 const mm=mons.find(m=>!m.dead&&front(m,1.5));if(mm&&!busy)bubble('Z 공구로 치기(선제)',X(mm.x),Y(mm.y)-S*1.75,S,'#ffb547');
 else if(!busy&&gateNear()){const gt=gateNear(),[gx,gy,gw]=gateBody(gt),p=(window.POWERS||{})[gt.need],ok=pw(gt.need);bubble(ok?`Z ${p?.icon||''} ${p?.name||'치우기'}`:'Z 살펴보기',X(gx+gw/2),Y(gy)-S*.25,S,ok?'#ffb547':'#bff3ff');}
 else if(near&&!busy){const t=near.kind==='portal'?'Z 포탈':near.kind==='door'?`↑ ${near.name||'들어가기'}`:near.kind==='npc'?'Z 말 걸기':near.kind==='save'?'Z 기록하기':'Z 살펴보기';bubble(t,X(near.x),Y(feetOf(near))-S*1.75,S);}

 ctx.restore();
 if(fade>0){ctx.fillStyle=`rgba(0,0,0,${fade})`;ctx.fillRect(0,0,W,H);fade=Math.max(0,fade-.06);}
 if(blink>0){ctx.fillStyle=`rgba(255,255,255,${Math.abs(Math.sin(blink*9))*.7})`;ctx.fillRect(0,0,W,H);blink=Math.max(0,blink-.03);}
}
function bubble(t,x,y,S,col='#bff3ff'){ctx.font=`600 ${Math.max(12,S*.28)}px "IBM Plex Sans KR",sans-serif`;ctx.textAlign='center';const w=ctx.measureText(t).width+16,h=Math.max(20,S*.46);
 ctx.fillStyle='rgba(6,14,28,.85)';ctx.strokeStyle=col;ctx.lineWidth=1;ctx.beginPath();ctx.roundRect?ctx.roundRect(x-w/2,y-h,w,h,6):ctx.rect(x-w/2,y-h,w,h);ctx.fill();ctx.stroke();ctx.fillStyle=col;ctx.fillText(t,x,y-h*.3);}
function sprite(im,x,y,w,h,face,bob=0){ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y+bob);if(face<0)ctx.scale(-1,1);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore();}
function shadow(x,y,S,r=.42){ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(x,y,S*r,S*.1,0,0,7);ctx.fill();}
// 상철 동작 프레임(px_sangcheol_<동작><n>, 규격은 엔진-설계 §11-2): 서기 · 걷기 · 달리기 · 공중 · 공구 휘두르기 3장
//  HERO_ANIM: 동작마다 [장 수, 초당 장 수] — 그림을 더 받으면 장 수만 바꾼다. 공중은 달리기 AIR번 장.
//  climb: 사다리 [장 수, 초당 장 수] — px_sangcheol_climb<n>(뒷모습), 멈춰 매달리면 그 자리 장에서 멈춘다. 그림이 없으면 옆모습을 번갈아 뒤집어 흔든다.
const HERO_ANIM={walk:[8,12],run:[8,16],air:4,climb:[2,6]};
const climbN=()=>Math.floor((P.climbT||0)*HERO_ANIM.climb[1])%HERO_ANIM.climb[0];
function heroFrame(){if(P.climb)return 'sangcheol_climb'+(climbN()+1);if(swingT>0){const k=Math.min(ATK_N-1,Math.floor((1-swingT)*ATK_N));return 'sangcheol_attack'+(k+1);}
 if(!P.ground&&!P.climb&&!P.swim)return 'sangcheol_run'+HERO_ANIM.air;
 if((P.ground||P.swim)&&P.vx){const run=Math.abs(P.vx)>WALK+.1,[n,fps]=HERO_ANIM[run?'run':'walk'];return `sangcheol_${run?'run':'walk'}${Math.floor(P.run*fps/(run?1.6:1))%n+1}`;}return 'sangcheol_side';}
function drawHero(now,S,X,Y){const x=X(P.x),y=Y(P.y),fr=heroFrame(),own=px(fr),im=own||px('sangcheol_side')||px('sangcheol');
 // 사다리 그림이 아직 없을 때: 한 칸 오를 때마다 좌우로 뒤집고 살짝 들썩인다(자리 표시)
 const cl=P.climb&&!own,k=climbN(),bob=cl?-(k%2)*S*.06:0,face=cl?(k%2?1:-1):P.climb?1:P.face;
 if(!P.climb)shadow(x,Y(P.ground?P.y:groundY()),S);
 if(im)sprite(im,x,y,S*im.width/48,S*im.height/48,face,bob);else{ctx.fillStyle='#d0603a';ctx.fillRect(x-S*.3,y-S*1.1+bob,S*.6,S*.8);ctx.fillStyle='#f3dcc0';ctx.beginPath();ctx.arc(x,y-S*1.2+bob,S*.24,0,7);ctx.fill();}
 if(swing>0&&!px('sangcheol_attack2')){ctx.strokeStyle=`rgba(255,220,140,${swing})`;ctx.lineWidth=S*.08;ctx.beginPath();const a0=P.face>0?-1.2:Math.PI+1.2,a1=P.face>0?.6:Math.PI-.6;ctx.arc(x+P.face*S*.3,y-S*.7,S*.75,Math.min(a0,a1)+(1-swing)*.4,Math.max(a0,a1));ctx.stroke();}}
function drawMon(m,now,S,X,Y){const info=Battle.info(m.q),x=X(m.x),y=Y(m.y),big=info.tier==='boss',im=px(m.sprite||info.px)||px('npixie');
 if(m.move!=='fly'&&!m.hang)shadow(x,y,S,big?.6:.4);else shadow(x,Y(groundY()),S,.3);
 const bob=m.move==='fly'?0:Math.sin(now/220+m.hx)*S*.03,k=big?1.4:1,w=im?S*im.width/48*k:S,h=im?S*im.height/48*k:S*1.3;
 if(m.hang){ctx.strokeStyle='rgba(200,200,200,.5)';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,y-h);ctx.stroke();}
 if(im)sprite(im,x,y,w,h,m.face||1,bob);else{ctx.fillStyle=lvColor(info.lv);ctx.beginPath();ctx.ellipse(x,y-S*.4,S*.4,S*.35,0,0,7);ctx.fill();}
 if(performance.now()<m.stun){ctx.fillStyle='#ffe066';ctx.font=`${S*.3}px sans-serif`;ctx.textAlign='center';ctx.fillText('✦ ✦',x,y-h-S*.1);}
 const t=`Lv${info.lv}${info.locked?' 🔒':''}`;ctx.font=`bold ${Math.max(11,S*.24)}px sans-serif`;ctx.textAlign='center';const tw=ctx.measureText(t).width+10;
 ctx.fillStyle='rgba(20,16,12,.78)';ctx.fillRect(x-tw/2,y-h-S*.42,tw,S*.32);ctx.fillStyle=lvColor(info.lv);ctx.fillText(t,x,y-h-S*.18);}
function lvColor(lv){return lv<=20?'#7bd389':lv<=40?'#e8d35a':lv<=60?'#f0a04b':lv<=80?'#e8665a':'#c86bd6';}
// 맵 장치 그림(NAI 도트 pxm_*, 원본 48px = 한 칸) — 가로로 잇기(발판·물 표면: 양 끝 + 가운데 반복) · 세로로 잇기(사다리: 위 끝 + 가운데 반복)
function htile(im,x,y,w,PS,ends=.14){ctx.save();ctx.imageSmoothingEnabled=false;const h=im.height*PS,e=Math.round(im.width*ends),ew=e*PS,mw=(im.width-2*e)*PS;
 if(w<=2*ew){ctx.drawImage(im,x,y,w,h);ctx.restore();return;}
 ctx.drawImage(im,0,0,e,im.height,x,y,ew,h);ctx.drawImage(im,im.width-e,0,e,im.height,x+w-ew,y,ew,h);
 ctx.beginPath();ctx.rect(x+ew,y,w-2*ew,h);ctx.clip();for(let xx=x+ew;xx<x+w-ew;xx+=mw)ctx.drawImage(im,e,0,im.width-2*e,im.height,xx,y,mw,h);ctx.restore();}
function vtile(im,cx,top,bot,PS){ctx.save();ctx.imageSmoothingEnabled=false;const w=im.width*PS,t=Math.round(im.height*.12),th=t*PS,m0=t,m1=Math.round(im.height*.5),mh=(m1-m0)*PS,x=cx-w/2;
 ctx.drawImage(im,0,0,im.width,t,x,top,w,th);ctx.beginPath();ctx.rect(x,top+th,w,bot-top-th);ctx.clip();for(let yy=top+th;yy<bot;yy+=mh)ctx.drawImage(im,0,m0,im.width,m1-m0,x,yy,w,mh);ctx.restore();}
// 바닥 맞춤으로 세우기(높이 h px에 맞추고 너비는 그림 비율)
function stand(im,cx,bot,h){ctx.save();ctx.imageSmoothingEnabled=false;const w=h*im.width/im.height;ctx.drawImage(im,cx-w/2,bot-h,w,h);ctx.restore();}
const GATE_IMG={crack:'pxm_gate_crack',valve:'pxm_gate_valve',ice:'pxm_gate_ice',seal:'pxm_gate_seal',heat:'pxm_gate_heat',press:'pxm_gate_press',gear:'pxm_gate_gear',bell:'pxm_gate_bell',arc:'pxm_gate_arc'};
// 몸 위로 천장까지 잇는 기둥 — 띠(그림 제 몸의 [위,아래] 비율 띠를 위아래 뒤집어 가며 이어 이음매가 없게) · 없으면 벽돌(pxm_block, 테두리 장식은 떼고 벽돌 면만)을 쌓아 문이 벽에 박힌 모양
const GATE_BAND={crack:[.2,.62],ice:[.32,.72],press:[.3,.62],arc:[.3,.72]};
function drawGate(gt,now,S,X,Y){const [gx,gy,gw,gh]=gateRect(gt),look=Powers.lookOf(gt),x=X(gx),y=Y(gy),w=X(gw),h=Y(gh);
 const gim=img(gt.img||GATE_IMG[look]);
 if(gim){const bot=y+h,bh=w*gim.height/gim.width,btop=bot-bh,band=GATE_BAND[look];ctx.save();ctx.imageSmoothingEnabled=false;
  if(band){const s0=Math.round(gim.height*band[0]),s1=Math.round(gim.height*band[1]),sh=(s1-s0)*w/gim.width,seam=btop+bh*band[0];
   ctx.save();ctx.beginPath();ctx.rect(x,y,w,Math.max(0,seam-y));ctx.clip();
   for(let yy=seam,k=0;yy>y-1;yy-=sh,k++){if(k%2===0){ctx.save();ctx.translate(0,yy);ctx.scale(1,-1);ctx.drawImage(gim,0,s0,gim.width,s1-s0,x,0,w,sh);ctx.restore();}else ctx.drawImage(gim,0,s0,gim.width,s1-s0,x,yy-sh,w,sh);}
   ctx.restore();ctx.beginPath();ctx.rect(x,Math.max(y,seam),w,bot-Math.max(y,seam));ctx.clip();}
  else{const bim=img('pxm_block'),seam=btop+bh*.35;if(bim&&seam>y){const sx=Math.round(bim.width*.09),sy=Math.round(bim.height*.09),iw=bim.width-2*sx,ih=bim.height-2*sy,th=w*ih/iw;ctx.save();ctx.beginPath();ctx.rect(x,y,w,seam-y);ctx.clip();for(let yy=seam;yy>y-th;yy-=th)ctx.drawImage(bim,sx,sy,iw,ih,x,yy-th,w,th);ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(x,y,w,seam-y);ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(x,y,Math.max(2,w*.05),seam-y);ctx.fillRect(x+w-Math.max(2,w*.05),y,Math.max(2,w*.05),seam-y);ctx.restore();}
   ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();}
  ctx.drawImage(gim,x,btop,w,bh);ctx.restore();
  if(look==='crack'){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.22+.18*Math.sin(now/350);const cy=btop+bh/2,g=ctx.createRadialGradient(x+w/2,cy,0,x+w/2,cy,bh*.6);g.addColorStop(0,'#ff9a3c');g.addColorStop(1,'#ff9a3c00');ctx.fillStyle=g;ctx.fillRect(x-bh,cy-bh*.6,w+2*bh,bh*1.2);ctx.restore();}
  return;}
 ctx.save();
 if(look==='crack'){ctx.fillStyle='#4a4f5c';ctx.fillRect(x,y,w,h);ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=1;for(let yy=0;yy<gh;yy+=.5){ctx.beginPath();ctx.moveTo(x,y+Y(yy));ctx.lineTo(x+w,y+Y(yy));ctx.stroke();}
  ctx.strokeStyle='#ffd58a';ctx.lineWidth=Math.max(1.5,S*.05);ctx.globalAlpha=.55+.35*Math.sin(now/350);ctx.beginPath();ctx.moveTo(x+w*.5,y+h*.08);ctx.lineTo(x+w*.35,y+h*.3);ctx.lineTo(x+w*.6,y+h*.45);ctx.lineTo(x+w*.4,y+h*.68);ctx.lineTo(x+w*.55,y+h*.9);ctx.moveTo(x+w*.6,y+h*.45);ctx.lineTo(x+w*.85,y+h*.52);ctx.stroke();}
 else if(look==='valve'){ctx.fillStyle='#3a3f48';ctx.fillRect(x,y,w,h);ctx.fillStyle='#5a4a32';for(let yy=0;yy<gh;yy+=.6)ctx.fillRect(x,y+Y(yy),w,S*.08);const cx=x+w/2,cy=y+h*.5,r=Math.min(w,S)*.38;ctx.strokeStyle='#b8893e';ctx.lineWidth=S*.07;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.stroke();
  for(let k=0;k<4;k++){const a=k*Math.PI/2+.4;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.stroke();}ctx.fillStyle='#7a4a2a';ctx.beginPath();ctx.arc(cx,cy,S*.08,0,7);ctx.fill();}
 else if(look==='ice'){const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'rgba(200,240,255,.85)');g.addColorStop(1,'rgba(110,180,230,.75)');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+w*.2,y+h*.15);ctx.lineTo(x+w*.45,y+h*.4);ctx.moveTo(x+w*.7,y+h*.55);ctx.lineTo(x+w*.85,y+h*.8);ctx.stroke();}
 else{ctx.fillStyle='rgba(30,20,60,.8)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#b07aff';ctx.globalAlpha=.6+.3*Math.sin(now/300);ctx.lineWidth=2;ctx.strokeRect(x+2,y+2,w-4,h-4);ctx.font=`${S*.5}px serif`;ctx.textAlign='center';ctx.fillStyle='#e8c8ff';ctx.fillText('✧',x+w/2,y+h/2+S*.18);}
 ctx.restore();}
function drawWater(now,S,X,Y){const wim=img('pxm_water'),PS=S/48;for(const [wx,wy,ww,wh] of map.water||[]){const x=X(wx),y=Y(wy),w=X(ww),h=Y(wh);
 if(wim){const sh=wim.height*PS,off=Math.sin(now/600)*PS*2;ctx.save();const wg=ctx.createLinearGradient(0,y,0,y+h);wg.addColorStop(0,'rgba(40,110,200,.42)');wg.addColorStop(1,'rgba(10,30,100,.68)');ctx.fillStyle=wg;ctx.fillRect(x,y+sh*.5,w,h-sh*.5);ctx.globalAlpha=.85;htile(wim,x+off,y-sh*.25,w,PS,.04);ctx.restore();continue;}
 ctx.save();const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(60,170,230,.45)');g.addColorStop(1,'rgba(10,50,110,.75)');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
 ctx.strokeStyle='rgba(190,240,255,.8)';ctx.lineWidth=Math.max(1.5,S*.04);ctx.beginPath();for(let k=0;k<=ww*4;k++){const xx=x+k*S/4,yy=y+Math.sin(now/400+k*.9)*S*.04;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}ctx.stroke();ctx.restore();}}
// 숨은 발판·사다리: 눈금 투시가 있으면 눈금선으로 빛나며 디딜 수 있고, 없으면 아주 옅은 아지랑이만
function drawSecret(now,S,X,Y){const sc_=map.secret;if(!sc_)return;const on=pw('gauge'),rim=img('pxm_plat_rune'),PS=S/48;ctx.save();
 for(const [px_,py,pw_] of sc_.plats||[]){if(on&&rim){ctx.globalAlpha=.75+.2*Math.sin(now/400+px_);htile(rim,X(px_),Y(py),X(pw_),PS);ctx.globalAlpha=1;}
  else if(on){ctx.fillStyle='rgba(79,216,255,.28)';ctx.fillRect(X(px_),Y(py),X(pw_),S*.16);ctx.strokeStyle='#4fd8ff';ctx.lineWidth=1.5;ctx.strokeRect(X(px_),Y(py),X(pw_),S*.16);ctx.fillStyle='#bff4ff';for(let x=px_;x<=px_+pw_+.01;x+=.25)ctx.fillRect(X(x)-.5,Y(py)-(Math.round(x*4)%4?S*.05:S*.1),1,Math.round(x*4)%4?S*.05:S*.1);}
  else{ctx.fillStyle=`rgba(191,244,255,${.04+.04*Math.sin(now/500+px_)})`;ctx.fillRect(X(px_),Y(py),X(pw_),S*.12);}}
 const lim=img('pxm_ladder');if(on&&lim){ctx.globalAlpha=.8;ctx.filter='sepia(1) hue-rotate(150deg) saturate(3) brightness(1.3)';for(const [lx,t,b] of sc_.ladders||[])vtile(lim,X(lx),Y(t)-S*.25,Y(b),PS);ctx.filter='none';ctx.globalAlpha=1;}
 else if(on)for(const [lx,t,b] of sc_.ladders||[]){ctx.strokeStyle='rgba(79,216,255,.8)';ctx.lineWidth=Math.max(2,S*.05);ctx.setLineDash([S*.1,S*.06]);ctx.beginPath();ctx.moveTo(X(lx-.3),Y(t));ctx.lineTo(X(lx-.3),Y(b));ctx.moveTo(X(lx+.3),Y(t));ctx.lineTo(X(lx+.3),Y(b));ctx.stroke();ctx.setLineDash([]);for(let y=t;y<b;y+=.4){ctx.beginPath();ctx.moveTo(X(lx-.3),Y(y));ctx.lineTo(X(lx+.3),Y(y));ctx.stroke();}}
 ctx.restore();}
function drawPortal(e,now,S,X,Y){const x=X(e.x),y=Y(feetOf(e)),on=!!G().portals?.[map.id+':'+e.id],r=S*.85,cy=y-S*1.05;
 const pim=img('pxm_portal');if(pim){const h=S*2.5,ry=y-h*.6;ctx.save();if(!on)ctx.filter='grayscale(.75) brightness(.7)';stand(pim,x,y,h);ctx.filter='none';
  if(on){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35+.15*Math.sin(now/300);const g=ctx.createRadialGradient(x,ry,0,x,ry,h*.4);g.addColorStop(0,'#7fe9ff');g.addColorStop(1,'#7fe9ff00');ctx.fillStyle=g;ctx.fillRect(x-h,ry-h,2*h,2*h);}ctx.restore();
  if(e.name){ctx.font=`600 ${Math.max(11,S*.24)}px "IBM Plex Sans KR",sans-serif`;ctx.textAlign='center';ctx.fillStyle=on?'#bff4ff':'#9aa8bd';ctx.fillText(e.name,x,y-h-S*.12);}return;}
 ctx.save();
 ctx.fillStyle='#2a3346';ctx.fillRect(x-S*.7,y-S*.14,S*1.4,S*.14);ctx.fillStyle=(map.look||{}).trim||'#c9a24e';ctx.fillRect(x-S*.7,y-S*.16,S*1.4,Math.max(2,S*.04));
 const g=ctx.createRadialGradient(x,cy,0,x,cy,r);g.addColorStop(0,on?'rgba(160,240,255,.75)':'rgba(120,150,190,.35)');g.addColorStop(.7,on?'rgba(79,216,255,.25)':'rgba(80,100,140,.15)');g.addColorStop(1,'rgba(79,216,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,cy,r*.62,r,0,0,7);ctx.fill();
 ctx.strokeStyle=on?'#4fd8ff':'#7a8aa8';ctx.lineWidth=Math.max(2,S*.06);ctx.beginPath();ctx.ellipse(x,cy,r*.62,r,0,0,7);ctx.stroke();
 ctx.translate(x,cy);ctx.rotate(now/(on?900:2400));ctx.strokeStyle=on?'rgba(191,244,255,.8)':'rgba(150,170,200,.5)';ctx.lineWidth=1.5;for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(r*.25,0);ctx.lineTo(r*.45,0);ctx.stroke();}
 ctx.restore();if(e.name){ctx.font=`600 ${Math.max(11,S*.24)}px "IBM Plex Sans KR",sans-serif`;ctx.textAlign='center';ctx.fillStyle=on?'#bff4ff':'#9aa8bd';ctx.fillText(e.name,x,y-S*2.05);}}
function drawEvent(e,now,S,X,Y){const x=X(e.x),y=Y(feetOf(e));
 if(e.kind==='portal')return drawPortal(e,now,S,X,Y);
 if(e.hide)return;   // 가구·소품 그림이 대신하는 조사 지점
 if(e.kind==='door'&&!e.arch)return;   // 문은 건물·문 그림의 문을 그대로 쓴다(가까이 가면 말풍선만)
 if(e.kind==='door'){const w=S*.95,h=S*1.7;ctx.fillStyle='rgba(10,18,34,.75)';ctx.beginPath();ctx.moveTo(x-w/2,y);ctx.lineTo(x-w/2,y-h+w/2);ctx.arc(x,y-h+w/2,w/2,Math.PI,0);ctx.lineTo(x+w/2,y);ctx.closePath();ctx.fill();
  ctx.strokeStyle=(map.look||{}).trim||'#c9a24e';ctx.lineWidth=Math.max(2,S*.06);ctx.stroke();const p=(Math.sin(now/400)+1)/2;ctx.fillStyle=`rgba(255,220,140,${.08+.12*p})`;ctx.fill();
  if(e.name){ctx.font=`600 ${Math.max(11,S*.24)}px "IBM Plex Sans KR",sans-serif`;ctx.textAlign='center';ctx.fillStyle='#f0d68a';ctx.fillText(e.name,x,y-h-S*.12);}return;}
 if(e.kind==='npc'){shadow(x,y,S);const im=px(e.sprite||NPC_PX[e.name]);if(im)return sprite(im,x,y,S*im.width/48,S*im.height/48,e.x<P.x?1:-1);ctx.fillStyle=e.color||'#4a6fa5';ctx.fillRect(x-S*.3,y-S*1.1,S*.6,S*.8);ctx.fillStyle='#f3dcc0';ctx.beginPath();ctx.arc(x,y-S*1.2,S*.24,0,7);ctx.fill();return;}
 if(e.kind==='save'){const b=Math.sin(now/300)*S*.06,im=px('save_crystal');shadow(x,y,S,.3);if(im)return sprite(im,x,y,S*1,S*1.35,1,b);ctx.fillStyle='#5fd0ff';ctx.beginPath();ctx.moveTo(x,y-S*1.3+b);ctx.lineTo(x+S*.3,y-S*.8+b);ctx.lineTo(x,y-S*.3+b);ctx.lineTo(x-S*.3,y-S*.8+b);ctx.closePath();ctx.fill();return;}
 if(e.img){const im=img(e.img);if(im){const PS=S/48;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x-im.width*PS/2,y-im.height*PS,im.width*PS,im.height*PS);ctx.restore();return;}}
 if(e.kind==='sign'){ctx.fillStyle='#7a5532';ctx.fillRect(x-S*.06,y-S*.9,S*.12,S*.9);ctx.fillStyle='#b48a56';ctx.fillRect(x-S*.4,y-S*1.25,S*.8,S*.45);ctx.fillStyle='#5a3d22';ctx.fillRect(x-S*.3,y-S*1.12,S*.6,S*.05);ctx.fillRect(x-S*.3,y-S*1,S*.45,S*.05);return;}
 if(e.kind==='chest'){ctx.fillStyle='#8a5a2a';ctx.fillRect(x-S*.35,y-S*.55,S*.7,S*.55);ctx.fillStyle='#d6b25a';ctx.fillRect(x-S*.35,y-S*.38,S*.7,S*.06);return;}
 if(e.kind==='rune'||e.kind==='lab'){const im=px(e.sprite||(e.kind==='rune'?'rune_desk':'lab_lever'));shadow(x,y,S,.45);if(im)sprite(im,x,y,S*1.1,S*1.1,1);else{ctx.fillStyle='#3a4250';ctx.fillRect(x-S*.45,y-S*.5,S*.9,S*.5);ctx.fillStyle='#4fd8ff';ctx.fillRect(x-S*.3,y-S*.62,S*.6,S*.1);}
  const done=e.kind==='lab'?records.lab?.[e.concept]?.done:(typeof Engrave!=='undefined'&&Engrave.done(e.concept));if(!done){ctx.fillStyle='#ffb547';ctx.font=`bold ${S*.3}px sans-serif`;ctx.textAlign='center';ctx.fillText('?',x,y-S*1.25+Math.sin(now/300)*S*.05);}return;}
 if(e.kind==='observe'){if(records.observe?.[e.concept])return;const p=(Math.sin(now/260+e.x)+1)/2;ctx.fillStyle=`rgba(255,226,140,${.35+.5*p})`;ctx.beginPath();const cy=y-S*.4;ctx.moveTo(x,cy-S*.25);ctx.lineTo(x+S*.07,cy);ctx.lineTo(x+S*.25,cy);ctx.lineTo(x+S*.07,cy+S*.07);ctx.lineTo(x,cy+S*.25);ctx.lineTo(x-S*.07,cy+S*.07);ctx.lineTo(x-S*.25,cy);ctx.lineTo(x-S*.07,cy);ctx.closePath();ctx.fill();}
}
return {enter,stop,toScreen,get on(){return on;},get map(){return map;},_p:()=>P,_m:()=>mons,_busy:()=>busy,_e:()=>evs,_g:()=>gates};
})();

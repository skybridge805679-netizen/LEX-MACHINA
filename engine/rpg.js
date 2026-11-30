'use strict';
// RPG 엔진 핵심 — 진행 상태·세이브 포인트·장면 전환·입력·메시지 창·이벤트 실행기. 설계: docs/엔진-설계.md
//  장면: field(타일 탑뷰, engine/field.js) · world(월드맵, engine/world.js) · battle(턴제 전투, engine/battle.js) · vn(비주얼 노벨, vn.js의 VN.scene)
//  진행 상태 G는 세이브 포인트에서만 저장하고, 게임 오버 때 마지막 세이브 포인트로 되돌린다.
//  학습 기록(records.quiz — 풀이 기록·첫 시도, records.dex — 도감 목격·처치)은 core.js의 records에 따로 남아 되돌리지 않는다(docs/배틀-설계.md 원칙 3).
const RPG=(()=>{
const SAVE_KEY='orpheia-mech-rpg-v1', HP_MAX=100, SLOTS=['1','2','3'];
let meta={point:null,slots:{}};
try{const raw=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(raw&&typeof raw==='object')meta={...meta,...raw};}catch{}
const persist=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(meta));}catch{toast('이 브라우저에서는 세이브가 제한됩니다.');}};

let G=null;                 // 진행 상태
let scene=null;             // 지금 장면 이름
let handler=null;           // 지금 키 입력을 받는 함수(메시지 창·메뉴가 잠시 가로챈다)
const held=new Set();       // 누르고 있는 방향키(필드가 매 프레임 읽는다)

// ── 상태
function fresh(){const s=(window.MAPS||{})._start||{};
 return {map:s.map,x:s.x,y:s.y,dir:s.dir||'down',node:s.node||null,hp:HP_MAX,hpMax:HP_MAX,flags:{},defeated:{},cards:[...(s.cards||[])],gone:[],playTime:0,started:Date.now()};}
const state=()=>G;
function flag(k){return G?.flags[k]||0;}
function setFlag(k,v){G.flags[k]=v;}
// 조건 글: 'flag', 'flag>=2', '!flag', 'card:sp-hoop', 'beat:2024-1-1' — 공백으로 이으면 모두 참이어야 한다
function test(cond){if(!cond)return true;return String(cond).trim().split(/\s+/).every(c=>{
 if(c[0]==='!')return !test(c.slice(1));
 if(c.startsWith('card:'))return G.cards.includes(c.slice(5));
 if(c.startsWith('beat:'))return !!G.defeated[c.slice(5)];
 const m=c.match(/^(\w+)(>=|<=|==|>|<)?(-?\d+)?$/);if(!m)return false;const v=flag(m[1]),n=m[3]==null?1:+m[3];
 return {'>=':v>=n,'<=':v<=n,'==':v===n,'>':v>n,'<':v<n}[m[2]||'>=']; });}

// ── 모험가 랭크(docs/배틀-설계.md §2-3): 처음 쓰러뜨린 개체 레벨 합, 첫 시도면 ×1.5
function level(key){return (window.LEVELS?.q||{})[key]||1;}
function points(){return Math.round(Object.entries(G?.defeated||{}).reduce((s,[k,first])=>s+level(k)*(first?1.5:1),0));}
function rank(p=points()){const rs=window.LEVELS?.ranks||[['F',0]];let r=rs[0];for(const x of rs)if(p>=x[1])r=x;const i=rs.indexOf(r),nx=rs[i+1];return {name:r[0],pts:p,next:nx?nx[1]:null,nextName:nx?nx[0]:null,floor:r[1]};}
// 마도서: G.cards는 카드 id 목록. '*'는 모든 카드(시험장용)
function hasCard(id){return G.cards.includes('*')||G.cards.includes(id);}
function cards(){const all=window.CARDS||[];return G.cards.includes('*')?all:all.filter(c=>G.cards.includes(c.id));}
function giveCard(id){if(id==='*'){if(!G.cards.includes('*'))G.cards.push('*');return;}if(!G.cards.includes(id))G.cards.push(id);}
// 도감(학습 기록 — 되돌리지 않음)
function dex(key,what){const d=records.dex||(records.dex={});const r=d[key]||(d[key]={seen:0,beat:0});r[what]=(r[what]||0)+1;save();}

// ── 세이브 포인트(그 밖에서는 저장하지 않는다 — 퀵 세이브로 게임 오버를 피해 가지 못하게)
function snap(label){return {g:JSON.parse(JSON.stringify(G)),time:Date.now(),label:label||mapName(),rank:rank().name};}
function mapName(){return (window.MAPS||{})[G?.map]?.name||'';}
function savePoint(label){meta.point=snap(label);persist();}
function saveSlot(slot){meta.slots[slot]=snap();meta.point=meta.slots[slot];persist();SFX.play('save');}
function loadSnap(s){if(!s)return toast('불러올 기록이 없어요.');G=JSON.parse(JSON.stringify(s.g));G.hp=Math.max(1,G.hp);enterPlace();}
function enterPlace(){if(G.map)Field.enter();else World.enter();}

// ── 시작·이어하기·게임 오버
function newGame(){G=fresh();savePoint('처음');enterPlace();}
function hasSave(){return !!meta.point||SLOTS.some(s=>meta.slots[s]);}
function continueGame(){const all=[meta.point,...SLOTS.map(s=>meta.slots[s])].filter(Boolean).sort((a,b)=>b.time-a.time);loadSnap(all[0]);}
function gameOver(){
 scene='over';stopAll();BGM.play('');document.body.classList.add('vn-mode');
 $('#main').innerHTML=`<section class="rpg-over"><div><small>GAME OVER</small><h2>집중력이 바닥났어요</h2>
  <p>마지막 세이브 포인트(${esc(meta.point?.label||'처음')})로 돌아가요.<br>맵의 위치·HP·그 뒤에 쓰러뜨린 몬스터는 되돌아가지만, <b>풀이 기록과 도감은 그대로 남아요.</b></p>
  <div class="rpg-over-btns"><button class="primary" data-r>세이브 포인트에서 다시</button><button class="quiet" data-t>타이틀로</button></div></div></section>`;
 $('[data-r]').onclick=()=>loadSnap(meta.point||{g:fresh()});$('[data-t]').onclick=()=>VN.title();
 handler=e=>{if(e.key==='Enter'||e.key===' ')$('[data-r]').click();};}
function stopAll(){Field.stop?.();handler=null;held.clear();}

// ── 입력: 키를 지금 장면(또는 가로챈 창)에 넘긴다. 방향키는 held에 모아 필드가 읽는다.
const DIRS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
document.addEventListener('keydown',e=>{if(!scene||scene==='vn'||document.querySelector('dialog[open]'))return;
 if(e.target.closest?.('input,textarea'))return;
 if(DIRS[e.key]){held.add(DIRS[e.key]);if(['field','world'].includes(scene)||handler)e.preventDefault();}
 if(handler){handler(e);}});
document.addEventListener('keyup',e=>{if(DIRS[e.key])held.delete(DIRS[e.key]);});
window.addEventListener('blur',()=>held.clear());
const isOk=e=>e.key==='Enter'||e.key===' '||e.key==='z'||e.key==='Z';
const isCancel=e=>e.key==='Escape'||e.key==='x'||e.key==='X';

// ── 메시지 창(필드 위 짧은 대사 — 긴 장면은 VN으로 넘긴다)
function msg(who,text){return new Promise(ok=>{const box=layer();const prev=handler;
 box.innerHTML=`<div class="rpg-msg">${who?`<b>${esc(who)}</b>`:''}<p>${esc(text)}</p><span class="rpg-caret">▼</span></div>`;
 const done=()=>{box.innerHTML='';handler=prev;ok();};
 box.querySelector('.rpg-msg').onclick=done;handler=e=>{if(isOk(e)||isCancel(e)){e.preventDefault();if(!e.repeat)done();}};});}
// 선택지: opts = 글 목록 → 고른 번호(취소면 -1)
function choice(opts,who,text){return new Promise(ok=>{const box=layer();const prev=handler;let i=0;
 const draw=()=>{box.innerHTML=`<div class="rpg-msg rpg-choice">${who?`<b>${esc(who)}</b>`:''}${text?`<p>${esc(text)}</p>`:''}<div class="rpg-opts">${opts.map((o,k)=>`<button class="${k===i?'on':''}" data-k="${k}">${k===i?'▶ ':''}${esc(o)}</button>`).join('')}</div></div>`;
  box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>done(+b.dataset.k));};
 const done=k=>{box.innerHTML='';handler=prev;ok(k);};
 handler=e=>{e.preventDefault();if(e.key==='ArrowUp'||e.key==='w')i=(i+opts.length-1)%opts.length;else if(e.key==='ArrowDown'||e.key==='s')i=(i+1)%opts.length;else if(isOk(e)&&!e.repeat)return done(i);else if(isCancel(e))return done(-1);else if(/^[1-9]$/.test(e.key)&&+e.key<=opts.length)return done(+e.key-1);held.clear();draw();};
 draw();});}
function layer(){let l=$('#rpgLayer');if(!l){l=document.createElement('div');l.id='rpgLayer';l.className='rpg-layer';($('.rpg')||$('#main')).appendChild(l);}return l;}

// ── 이벤트 실행기. 명령은 배열: ['msg','이름','대사'] … (docs/엔진-설계.md §4)
async function run(cmds,ctx={}){
 for(const c of cmds||[]){const [op,...a]=c;
  switch(op){
   case 'msg':await msg(a[0],fill(a[1]));break;
   case 'choice':{const k=await choice(a[0].map(x=>x[0]),a[1],a[2]);if(k>=0)await run(a[0][k][1],ctx);break;}
   case 'if':await run(test(a[0])?a[1]:a[2],ctx);break;
   case 'set':setFlag(a[0],a[1]??1);break;
   case 'add':setFlag(a[0],flag(a[0])+(a[1]??1));break;
   case 'card':{giveCard(a[0]);const c=(window.CARDS||[]).find(x=>x.id===a[0]);SFX.play('card');await msg('',a[0]==='*'?'마도서에 모든 영창 카드가 새겨졌다.':`영창 카드 「${c?.name||a[0]}」를 얻었다.`);break;}
   case 'heal':G.hp=G.hpMax;Field.hud?.();break;
   case 'save':await savePrompt();break;
   case 'go':Field.go(a[0],a[1],a[2],a[3]);return 'moved';
   case 'world':G.map=null;G.node=a[0]||G.node;World.enter();return 'moved';
   case 'vn':await vn(a[0],a[1]);break;
   case 'battle':{const r=await Battle.start(a[0],{boss:!!a[1]});if(r==='lose')return 'over';if(r==='flee')return 'flee';break;}
   case 'gone':if(ctx.id&&!G.gone.includes(ctx.id))G.gone.push(ctx.id);break;
   case 'wait':await new Promise(ok=>setTimeout(ok,a[0]||400));break;
   case 'sfx':SFX.play(a[0]);break;
   default:console.warn('모르는 이벤트 명령',op);
  }
  if(scene==='over')return 'over';
 }
}
const fill=t=>String(t||'').replace(/\{(\w+)\}/g,(_,k)=>k==='rank'?rank().name:k==='hp'?G.hp:flag(k));

// 세이브 포인트: HP를 채우고 슬롯을 고르게 한다(고르지 않아도 「마지막 세이브 포인트」는 기록된다)
async function savePrompt(){G.hp=G.hpMax;Field.hud?.();savePoint();SFX.play('clear');
 const name=s=>meta.slots[s]?`슬롯 ${s} · ${new Date(meta.slots[s].time).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · ${meta.slots[s].label} · ${meta.slots[s].rank}`:`슬롯 ${s} · 비어 있음`;
 const k=await choice([...SLOTS.map(name),'저장하지 않음'],'세이브 포인트','집중력이 가득 찼다. 여기를 마지막 세이브 포인트로 기억했다. 슬롯에도 남길까요?');
 if(k>=0&&k<SLOTS.length){saveSlot(SLOTS[k]);toast(`슬롯 ${SLOTS[k]}에 저장했어요`);}}

// ── VN 장면으로 넘어갔다 돌아오기. VN은 #main을 통째로 쓰므로 돌아오면 지금 장소를 다시 그린다.
function vn(id,label){return new Promise(ok=>{const back=scene;scene='vn';Field.stop?.();held.clear();
 VN.scene(id,label,G.flags,flags=>{G.flags={...G.flags,...flags};scene=back;if(back==='world')World.enter();else Field.enter();ok();});});}

// ── 메뉴(필드·월드맵에서 Esc/X): 상태·마도서·도감·타이틀
function menu(){return new Promise(ok=>{const prev=handler;const box=layer();let tab='status';
 const r=rank();
 const panes={
  status:()=>`<h3>상철</h3><div class="rpg-stat"><span>집중력(HP)</span><b>${G.hp} / ${G.hpMax}</b></div><div class="rpg-stat"><span>MP</span><b>0 <small>(마력 없음 — 공학으로 싸운다)</small></b></div>
   <div class="rpg-stat"><span>모험가 랭크</span><b>${r.name} <small>${r.pts}점${r.next?` · ${r.nextName}까지 ${r.next-r.pts}`:''}</small></b></div>
   <div class="rpg-stat"><span>쓰러뜨린 몬스터</span><b>${Object.keys(G.defeated).length} <small>(첫 시도 ${Object.values(G.defeated).filter(Boolean).length})</small></b></div>
   <div class="rpg-stat"><span>마지막 세이브 포인트</span><b>${esc(meta.point?.label||'—')}</b></div>`,
  cards:()=>{const cs=cards(),by={};for(const c of cs)(by[c.type]||(by[c.type]=[])).push(c);const T={spell:'술식',convert:'변환',truename:'진명',support:'보조',ability:'능력'};
   return cs.length?Object.entries(by).map(([t,l])=>`<h4>${T[t]||t} ${l.length}</h4><div class="rpg-cardlist">${l.slice(0,60).map(c=>`<span title="${esc(c.note||'')}">${esc(c.name)}${c.lhs?` <code>${esc(Battle.front(c))}</code>`:''}</span>`).join('')}${l.length>60?`<span>…외 ${l.length-60}</span>`:''}</div>`).join(''):'<p>아직 새긴 영창 카드가 없어요.</p>';},
  dex:()=>{const d=records.dex||{},ks=Object.keys(d);return ks.length?`<p>만난 몬스터 ${ks.length} · 쓰러뜨린 적 있는 몬스터 ${ks.filter(k=>d[k].beat).length} <small>(도감은 게임 오버에도 남아요)</small></p><div class="rpg-cardlist">${ks.slice(-80).map(k=>`<span>${esc(Battle.title(k))} <small>Lv${level(k)}</small>${d[k].beat?' ✓':''}</span>`).join('')}</div>`:'<p>아직 만난 몬스터가 없어요.</p>';},
 };
 const draw=()=>{box.innerHTML=`<div class="rpg-menu"><nav>${[['status','상태'],['cards','마도서'],['dex','도감']].map(([k,v])=>`<button class="${tab===k?'on':''}" data-tab="${k}">${v}</button>`).join('')}<button data-title>타이틀로</button><button data-close>닫기 ✕</button></nav><div class="rpg-menu-body">${panes[tab]()}</div><p class="rpg-hint">←/→ 탭 · Esc 닫기 · 저장은 맵의 세이브 포인트(◆)에서</p></div>`;
  box.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;draw();});
  box.querySelector('[data-close]').onclick=done;box.querySelector('[data-title]').onclick=()=>{if(confirm('타이틀로 갈까요? 마지막 세이브 포인트 뒤의 진행은 사라져요.')){done();stopAll();scene=null;VN.title();}};};
 const done=()=>{box.innerHTML='';handler=prev;ok();};
 handler=e=>{e.preventDefault();const t=['status','cards','dex'];if(isCancel(e))return done();if(e.key==='ArrowRight')tab=t[(t.indexOf(tab)+1)%3];else if(e.key==='ArrowLeft')tab=t[(t.indexOf(tab)+2)%3];else return;held.clear();draw();};
 draw();});}

return {state,flag,setFlag,test,level,points,rank,hasCard,cards,giveCard,dex,run,msg,choice,menu,vn,newGame,continueGame,hasSave,gameOver,savePoint,
 get scene(){return scene;},set scene(v){scene=v;},get handler(){return handler;},set handler(v){handler=v;},held,isOk,isCancel,layer,HP_MAX,fill};
})();

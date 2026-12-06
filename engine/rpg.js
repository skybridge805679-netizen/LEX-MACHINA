'use strict';
// RPG 엔진 핵심 — 진행 상태·세이브 포인트·장면 전환·입력·메시지 창·이벤트 실행기. 설계: docs/엔진-설계.md
//  장면: field(타일 탑뷰, engine/field.js) · world(월드맵, engine/world.js) · battle(턴제 전투, engine/battle.js) · vn(비주얼 노벨, vn.js의 VN.scene)
//  진행 상태 G는 폰의 「저장」 앱(어디서나 — 2026.12.04 주인님 지정)과 세이브 포인트(◆ — 회복 + 그 자리 저장)에서 저장하고, 게임 오버 때 가장 최근 저장으로 되돌린다.
//  학습 기록(records.quiz — 풀이 기록·첫 시도, records.dex — 도감 목격·처치)은 core.js의 records에 따로 남아 되돌리지 않는다(docs/배틀-설계.md 원칙 3).
const RPG=(()=>{
const SAVE_KEY='orpheia-mech-rpg-v2', HP_MAX=100, SLOTS=['1','2','3'];   // v2(2026.11.30): 파티·덱·커뮤·하루 칸 — v1 세이브는 버림(출시 전)
let meta={point:null,slots:{}};
try{const raw=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(raw&&typeof raw==='object')meta={...meta,...raw};}catch{}
const persist=()=>{try{localStorage.setItem(SAVE_KEY,JSON.stringify(meta));}catch{toast('이 브라우저에서는 세이브가 제한됩니다.');}};

let G=null;                 // 진행 상태
let scene=null;             // 지금 장면 이름
let handler=null;           // 지금 키 입력을 받는 함수(메시지 창·메뉴가 잠시 가로챈다)
const held=new Set();       // 누르고 있는 방향키(필드가 매 프레임 읽는다)

// ── 상태
function fresh(story=false){const s=(story?(window.MAPS||{})._storyStart:null)||(window.MAPS||{})._start||{};
 const g={map:s.map,x:s.x,y:s.y,dir:s.dir||'down',node:s.node||null,hp:HP_MAX,hpMax:HP_MAX,flags:{},defeated:{},cards:[...(s.cards||[])],gone:[],playTime:0,started:Date.now(),
  ...(story?{storyMode:1}:{}),
  // v2: 파티(docs/파티-설계.md) — 상철 + 첫 율령(율)은 처음부터
  party:{members:{},front:[],bench:[]},money:s.money||0,items:{...(s.items||{})},materials:{},
  deck:[...(window.TACTICS_START||[])],relics:[],cardUse:{},   // 전술 덱·공학 유물·공식 숙달(재미-설계 ③, 2단계)
  bonds:{},                                // 커뮤 {대상:{rank,pts}}(학습-장치 ④-2, 6단계)
  day:{n:1,slot:s?.slot||'낮'},town:{},             // 하루 시간 칸·마을 발전(6단계)
  stats:{calc:0,prec:0,nerve:0,craft:0,talk:0},   // 상철 다섯 능력치: 계산력·정밀함·배짱·손재주·말솜씨(3단계)
  hunt:{},quests:{},qs:{},qtrack:null,hints:{},   // qs·qtrack: 의뢰 진행·추적(engine/quest.js)
  talk:{got:{},seq:0}};                   // 폰 톡(engine/talk.js): 도착한 대화·읽음·기록
 // 시험장: _start.engrave = 처음부터 각인해 둔 개념·마디(그 개념의 새길 카드를 마도서에 직접 넣는다)
 for(const k of s.engrave||[])for(const c of (window.CONCEPTS||[]).filter(c=>c.id===k||c.part===k))if(typeof Engrave!=='undefined')for(const x of Engrave.core(c.id))if(!g.cards.includes(x.id))g.cards.push(x.id);
 if(typeof Party!=='undefined'){for(const id of (s.party||['sangcheol','rul01']))Party.join(g,id);if(s.lv)for(const m of Object.values(g.party.members)){m.lv=s.lv;m.hp=Party.stats(m).hp;}}
 return g;}
const state=()=>G;
function flag(k){return G?.flags[k]||0;}
function setFlag(k,v){G.flags[k]=v;}
// 조건 글: 'flag', 'flag>=2', '!flag', 'card:sp-hoop', 'beat:2024-1-1' — 공백으로 이으면 모두 참이어야 한다
// 학습 장치(학습-장치-설계 ③ 문 조건): 'engraved:개념'(그 개념의 새길 카드를 각인) 'hunt:개념>=n'(그 종족 잡몹을 n마리) 'lab:개념'(LAB 목표 달성) 'seen:개념'(현장 관찰)
//  'quest:id'(의뢰 완료) 'qactive:id'(의뢰 하는 중) 'qready:id'(보고만 남음) 'item:id'(가방에 있음) · 「하나라도」는 |로 잇는다: 'hunt:stress>=3|item:key'
function test(cond){if(!cond)return true;return String(cond).trim().split(/\s+/).every(c=>{
 if(c.includes('|'))return c.split('|').some(x=>test(x));
 if(c[0]==='!')return !test(c.slice(1));
 if(c.startsWith('engraved:'))return typeof Engrave!=='undefined'&&Engrave.done(c.slice(9));
 if(c.startsWith('hunt:')){const m=c.slice(5).match(/^([\w-]+)(?:>=(\d+))?$/);return !!m&&(G.hunt?.[m[1]]||0)>=+(m[2]||1);}
 if(c.startsWith('lab:'))return !!records.lab?.[c.slice(4)]?.done;
 if(c.startsWith('seen:'))return !!records.observe?.[c.slice(5)];
 if(c.startsWith('quest:'))return !!G.quests?.[c.slice(6)];
 if(c.startsWith('qactive:'))return typeof Quest!=='undefined'&&Quest.st(c.slice(8))==='active';
 if(c.startsWith('qready:'))return typeof Quest!=='undefined'&&Quest.ready(c.slice(7));
 if(c.startsWith('item:'))return (G.items?.[c.slice(5)]||0)>0;
 if(c.startsWith('card:'))return G.cards.includes(c.slice(5));
 if(c.startsWith('power:'))return typeof Powers!=='undefined'&&Powers.has(c.slice(6));
 if(c.startsWith('slot:'))return (G.day?.slot||'낮')===c.slice(5);
 if(c.startsWith('day:'))return (G.day?.n||1)>=+c.slice(4);
 if(c.startsWith('bond:')||c.startsWith('town:')){const m=c.slice(5).match(/^([\w-]+)(?:>=(\d+))?$/);if(!m)return false;const v=c[0]==='b'?(G.bonds?.[m[1]]?.rank||0):(G.town?.[m[1]]||0);return v>=+(m[2]||1);}
 if(c.startsWith('beat:'))return !!G.defeated[c.slice(5)];
 if(c.startsWith('stat:')){const m=c.slice(5).match(/^(\w+)(>=|>|==)(\d+)$/);if(!m)return false;const v=statLv(m[1]);return m[2]==='>='?v>=+m[3]:m[2]==='>'?v>+m[3]:v===+m[3];}
 const m=c.match(/^(\w+)(>=|<=|==|>|<)?(-?\d+)?$/);if(!m)return false;const v=flag(m[1]),n=m[3]==null?1:+m[3];
 return {'>=':v>=n,'<=':v<=n,'==':v===n,'>':v>n,'<':v<n}[m[2]||'>=']; });}

// 상철 다섯 능력치(계산력 calc·정밀함 prec·배짱 nerve·손재주 craft·말솜씨 talk): 점수 5마다 1단계(재미-설계 ⑤-1)
const STAT_NAMES={calc:'계산력',prec:'정밀함',nerve:'배짱',craft:'손재주',talk:'말솜씨'};
function statLv(k){return Math.min(5,Math.floor((G?.stats?.[k]||0)/5));}
// 선택지·답장용 조건 판정: 일반 조건이 거짓이면 숨기고(hide), stat: 조건은 잠금 배지(🔒) 또는 해금 배지(✦)로 보여 준다
function condMeta(cond){if(!cond)return {hide:false,locked:false,tag:''};
 const toks=String(cond).trim().split(/\s+/).filter(Boolean),stats=[],others=[];
 for(const t of toks)(t.replace(/^!/,'').startsWith('stat:')?stats:others).push(t);
 if(others.some(t=>!test(t)))return {hide:true,locked:false,tag:''};
 if(!stats.length)return {hide:false,locked:false,tag:''};
 const need=[],ok=[];
 for(const t of stats){const m=t.match(/^stat:(\w+)(>=|>|==)(\d+)$/);const nm=m?(STAT_NAMES[m[1]]||m[1]):'능력치',lv=m?(m[2]==='>'?+m[3]+1:+m[3]):1,cur=m?statLv(m[1]):0;
  if(test(t))ok.push(`${nm} ${lv}`);else need.push({nm,lv,cur});}
 if(need.length)return {hide:false,locked:true,tag:`🔒 [${need.map(x=>`${x.nm} ${x.lv} 필요`).join(' · ')}]`,reason:`상철의 ${need.map(x=>`${x.nm} Lv ${x.lv} 이상(현재 Lv ${x.cur})`).join(', ')}이 필요해요.`};
 return {hide:false,locked:false,tag:`✦ [${ok.join(' · ')}]`};}
// ── 모험가 랭크(docs/배틀-설계.md §2-3): 처음 쓰러뜨린 개체 레벨 합, 첫 시도면 ×1.5
function level(key){return (window.LEVELS?.q||{})[key]||1;}
// defeated[키] = 점수 배율(첫 시도 ×1.5 × 경로 압축 최대 ×2). 옛 기록(true/false)도 읽는다
const mult=v=>typeof v==='number'?v:(v?1.5:1);
function points(){return Math.round(Object.entries(G?.defeated||{}).reduce((s,[k,v])=>s+level(k)*mult(v),0));}
function rank(p=points()){const rs=window.LEVELS?.ranks||[['F',0]];let r=rs[0];for(const x of rs)if(p>=x[1])r=x;const i=rs.indexOf(r),nx=rs[i+1];return {name:r[0],pts:p,next:nx?nx[1]:null,nextName:nx?nx[0]:null,floor:r[1]};}
// 마도서: G.cards는 카드 id 목록. '*'는 모든 카드(시험장용)
function hasCard(id){return G.cards.includes('*')||G.cards.includes(id);}
// 마도서 = 얻은 카드 + 새긴 합성 술식(학습 기록 records.forged — 게임 오버에도 남는다, engine/forge.js)
function cards(){const all=window.CARDS||[];return [...(G.cards.includes('*')?all:all.filter(c=>G.cards.includes(c.id))),...(typeof Forge!=='undefined'?Forge.cards():[])];}
function giveCard(id){if(id==='*'){if(!G.cards.includes('*'))G.cards.push('*');return;}if(!G.cards.includes(id))G.cards.push(id);}
// 도감(학습 기록 — 되돌리지 않음)
function dex(key,what){const d=records.dex||(records.dex={});const r=d[key]||(d[key]={seen:0,beat:0});r[what]=(r[what]||0)+1;save();}

// ── 초상화(스탠딩 상반신 스마트 크롭 — 추가 Anlas 0, 표정·반파·전라 차분 자동 연동)
const PORT_Y={tessa:'10%',salamander:'10%',raiju:'10%',npixie:'9%',mimic:'9%',meiri:'9%',charlotte:'9%',celestia:'6%',ariana:'7%'};
function portrait(who,expr='smile'){
 if(!who||typeof VN==='undefined'||!VN.castInfo)return null;
 const [raw,ex]=String(who).split('|'),key=((window.PARTY_DEFS||{})[raw.trim()]?.face)||raw.trim();
 const info=VN.castInfo(key,ex||expr);if(!info)return null;
 return {...info,phone:info.phone&&!G?.flags?.orpheiaBody,py:PORT_Y[info.id]||'7%'};
}
function portraitHtml(who,expr='smile',cls=''){
 const p=portrait(who,expr);if(!p)return '';
 const onerr=p.fb?`if(this.dataset.fb){this.src=this.dataset.fb;delete this.dataset.fb}else this.parentElement.remove()`:`this.parentElement.remove()`;
 return `<span class="rpg-port${cls?' '+cls:''}${p.phone?' phone':''}" style="--py:${p.py}"><img src="${esc(p.src)}"${p.fb?` data-fb="${esc(p.fb)}"`:''} onerror="${onerr}" alt=""></span>`;
}

// ── 저장: meta.point = 가장 최근 저장(폰 「빠른 저장」·세이브 포인트·슬롯 저장 모두 여기를 갱신 — 게임 오버는 여기로) · 슬롯 1~3
function snap(label){return {g:JSON.parse(JSON.stringify(G)),time:Date.now(),label:label||mapName(),rank:rank().name};}
function mapName(){return (window.MAPS||{})[G?.map]?.name||'';}
function savePoint(label){if(G?.training)return;meta.point=snap(label);persist();}
function saveSlot(slot){meta.slots[slot]=snap();meta.point=meta.slots[slot];persist();SFX.play('save');}
function loadSnap(s){if(!s)return toast('불러올 기록이 없어요.');G=JSON.parse(JSON.stringify(s.g));G.hp=Math.max(1,G.hp);enterPlace();}
function enterPlace(){if(G.dungeon&&typeof Dungeon!=='undefined'&&Dungeon.resume())return;if(G.map)Field.enter();else World.enter();}   // 던전 쉼터에서 남긴 세이브면 그 지도로

// ── 시작·이어하기·게임 오버
function newGame(){G=fresh(false);savePoint('처음');enterPlace();}   // 엔진 시험장(맵)에서 시작 — 타이틀 「엔진 시험장」·연기 시험
// 새 모험: 본편 RPG 진행 상태를 새로 만들고 서장(ch00) 오프닝 뒤 왕도 제1구역 타일 맵으로 진입한다
function newStory(){G=fresh(true);stopAll();scene='vn';VN.start();}
// 이야기 진행에 따른 게임 장치 개방(§6 — 이야기 모드 밖 시험장·훈련장에서는 모두 열림)
function unlocked(kind){
 if(!G||!G.storyMode||G.training)return true;
 const f=G.flags||{},c1=!!(f.unlCombat||f.chMid_ch01||f.chDone_ch01||f.chDone_ch02||f.chDone_ch03||f.chDone_ch04);
 if(kind==='chant')return !!(f.unlChant||c1);
 if(kind==='analyzer')return !!(f.unlAnalyzer||c1);
 if(kind==='knockdown')return !!(f.unlKnockdown||c1);
 if(kind==='musul'||kind==='combat')return !!(f.unlMusul||c1);
 if(kind==='tactics')return !!(f.unlTactics||f.chMid_ch02||f.chDone_ch02||f.chDone_ch03||f.chDone_ch04);
 if(kind==='bench')return !!(f.unlMastery||f.chMid_ch03||f.chDone_ch03||f.chDone_ch04);
 if(kind==='powers')return !!(f.unlPowers||f.chDone_ch03||f.chMid_ch04||f.chDone_ch04);
 return true;
}
function enterStoryMap(map,x,y,dir,flags,slot){
 if(!G)G=fresh(true);
 // 이번에 막 끝낸 장(chDone_ 새로 붙은 것): 그 장이 끝나는 시각으로 · 맵 쪽에 남길 결과(MAPS._chapterAfter)는 맵에 들어간 뒤 실행
 const M_=window.MAPS||{},newly=Object.keys(flags||{}).filter(k=>/^chDone_/.test(k)&&flags[k]&&!G.flags?.[k]).map(k=>k.slice(7));
 if(flags)G.flags={...G.flags,...flags};
 for(const k of Object.keys(G.flags||{}))if(/^chDone_/.test(k)&&G.flags[k])delete G.flags['chMid_'+k.slice(7)];
 for(const id of newly){if(G.day)G.day.slot=(M_._chapterSlot||{})[id]||'저녁';}
 if(slot&&G.day)G.day.slot=slot;
 const after=newly.flatMap(id=>(M_._chapterAfter||{})[id]||[]);
 G.map=map||'arcadia-inn';if(x!=null)G.x=x;if(y!=null)G.y=y;if(dir)G.dir=dir;
 if((window.MAPS||{})._storyStart?.node)G.node=window.MAPS._storyStart.node;
 stopAll();scene='field';savePoint(mapName()||'왕도 아르카디아');Field.enter();
 if(after.length)run(after,{id:'chapter-after'}).then(()=>{Field.hud?.();savePoint(mapName()||'왕도 아르카디아');});
}
function hasSave(){return !!meta.point||SLOTS.some(s=>meta.slots[s]);}
function continueGame(){const all=[meta.point,...SLOTS.map(s=>meta.slots[s])].filter(Boolean).sort((a,b)=>b.time-a.time);loadSnap(all[0]);}
function gameOver(){
 scene='over';stopAll();BGM.play('bgm_gameover');document.body.classList.add('vn-mode');
 $('#main').innerHTML=`<section class="rpg-over"><div><small>GAME OVER</small><h2>집중력이 바닥났어요</h2>
  <p>마지막 저장(${esc(meta.point?.label||'처음')})으로 돌아가요.<br>맵의 위치·HP·그 뒤에 쓰러뜨린 몬스터는 되돌아가지만, <b>풀이 기록과 도감은 그대로 남아요.</b></p>
  <div class="rpg-over-btns"><button class="primary" data-r>마지막 저장에서 다시</button><button class="quiet" data-t>타이틀로</button></div></div></section>`;
 $('[data-r]').onclick=()=>loadSnap(meta.point||{g:fresh(false)});$('[data-t]').onclick=()=>Title.show();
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

// ── 메시지 창(필드 위 짧은 대사 — 초상화 자동 연동, '리나|shy'처럼 표정 지정 가능)
function msg(who,text){return new Promise(ok=>{const box=layer();const prev=handler;
 const [wName,wExpr]=String(who||'').split('|'),ph=portraitHtml(wName,wExpr||'smile');
 box.innerHTML=`<div class="rpg-msg${ph?' has-port':''}">${ph}${wName?`<b>${esc(wName)}</b>`:''}<p>${esc(text)}</p><span class="rpg-caret">▼</span></div>`;
 const done=()=>{box.innerHTML='';handler=prev;ok();};
 box.querySelector('.rpg-msg').onclick=done;handler=e=>{if(isOk(e)||isCancel(e)){e.preventDefault();if(!e.repeat)done();}};});}
// 선택지: opts = 글 또는 {label,tag,locked,reason} 목록 → 고른 번호(취소면 -1, 잠긴 항목은 안내만)
function choice(opts,who,text){return new Promise(ok=>{const box=layer();const prev=handler;
 const items=opts.map(o=>typeof o==='string'?{label:o}:o);let i=Math.max(0,items.findIndex(x=>!x.locked));
 const [wName,wExpr]=String(who||'').split('|'),ph=portraitHtml(wName,wExpr||'smile');
 const pick=k=>{if(k<0)return done(-1);const it=items[k];if(it?.locked){SFX.play('thud');toast(it.reason||'능력치가 부족해 고를 수 없어요.');return;}done(k);};
 const draw=()=>{box.innerHTML=`<div class="rpg-msg rpg-choice${ph?' has-port':''}">${ph}${wName?`<b>${esc(wName)}</b>`:''}${text?`<p>${esc(text)}</p>`:''}<div class="rpg-opts">${items.map((o,k)=>`<button class="${k===i?'on':''}${o.locked?' locked':''}" data-k="${k}">${k===i?'▶ ':''}${o.tag?`<em class="rpg-opt-tag${o.locked?' lock':''}">${esc(o.tag)}</em> `:''}${esc(o.label)}</button>`).join('')}</div></div>`;
  box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>pick(+b.dataset.k));};
 const done=k=>{box.innerHTML='';handler=prev;ok(k);};
 handler=e=>{e.preventDefault();if(e.key==='ArrowUp'||e.key==='w')i=(i+items.length-1)%items.length;else if(e.key==='ArrowDown'||e.key==='s')i=(i+1)%items.length;else if(isOk(e)&&!e.repeat)return pick(i);else if(isCancel(e))return done(-1);else if(/^[1-9]$/.test(e.key)&&+e.key<=items.length)return pick(+e.key-1);held.clear();draw();};
 draw();});}
function layer(){let l=$('#rpgLayer');if(!l){l=document.createElement('div');l.id='rpgLayer';l.className='rpg-layer';($('.rpg')||$('#main')).appendChild(l);}return l;}

// ── 이벤트 실행기. 명령은 배열: ['msg','이름','대사'] … (docs/엔진-설계.md §4)
async function run(cmds,ctx={}){
 for(const c of cmds||[]){const [op,...a]=c;
  switch(op){
   case 'msg':await msg(a[0],fill(a[1]));break;
   case 'choice':{const vis=(a[0]||[]).map(o=>({o,m:condMeta(o[2])})).filter(x=>!x.m.hide);if(!vis.length)break;
    const k=await choice(vis.map(({o,m})=>m.tag?{label:o[0],tag:m.tag,locked:m.locked,reason:m.reason}:o[0]),a[1],a[2]);
    if(k>=0)await run(vis[k].o[1],ctx);break;}
   case 'if':await run(test(a[0])?a[1]:a[2],ctx);break;
   case 'set':setFlag(a[0],a[1]??1);break;
   case 'add':setFlag(a[0],flag(a[0])+(a[1]??1));break;
   case 'card':{giveCard(a[0]);const c=(window.CARDS||[]).find(x=>x.id===a[0]);SFX.play('card');await msg('',a[0]==='*'?'마도서에 모든 영창 카드가 새겨졌다.':`영창 카드 「${c?.name||a[0]}」를 얻었다.`);break;}
   case 'join':{if(typeof Party!=='undefined'&&(window.PARTY_DEFS||{})[a[0]]&&!G.party?.members?.[a[0]]){Party.join(G,a[0]);SFX.play('clear');const d=Party.def(a[0]);await msg(d.name,`「${d.name}」(${d.title})이(가) 파티에 합류했다!`);if(typeof Powers!=='undefined')await Powers.announce(a[0]);}break;}
   case 'portal':{if(typeof Powers==='undefined')break;const r=await Powers.portal(ctx.ev||(a[0]?{id:a[0],name:a[1]}:null));if(r==='moved')return 'moved';break;}
   case 'nextch':{const mid=typeof VN!=='undefined'&&VN.midChapter?.(G.flags);if(mid){await msg('오르페이아|explain','숨을 고르고 새 아침을 맞았어요! 아직 마무리하지 못한 현장 조율 목표(▶ 다음)부터 끝내러 가요, 주인님!');break;}const id=typeof VN!=='undefined'&&VN.nextChapter(G.flags);if(!id){await msg('','눈을 감자 금세 잠이 들었다.');break;}stopAll();scene='vn';VN.playChapter(id,G.flags);return 'moved';}
   case 'chresume':{const [cid,lbl]=a;if(typeof VN==='undefined'||!VN.resumeChapter)break;stopAll();scene='vn';VN.resumeChapter(cid,lbl||'after_map',G.flags);return 'moved';}
   case 'heal':G.hp=G.hpMax;Party.healAll(G);Field.hud?.();break;
   case 'save':await savePrompt();break;
   case 'go':Field.go(a[0],a[1],a[2],a[3]);return 'moved';
   case 'world':G.map=null;G.node=a[0]||G.node;World.enter();return 'moved';
   case 'vn':await vn(a[0],a[1]);break;
   case 'battle':{const r=await Battle.start(a[0],{boss:!!a[1],lv:a[2]});if(r==='lose')return 'over';back();if(r==='flee')return 'flee';break;}
   case 'duel':{const r=await Duel.start(a[0]);if(r==='lose')return 'over';if(r!=='locked')back();if(r==='win')await run(a[1],ctx);else await run(a[2],ctx);break;}
   case 'gone':if(ctx.id&&!G.gone.includes(ctx.id))G.gone.push(ctx.id);break;
   case 'wait':await new Promise(ok=>setTimeout(ok,a[0]||400));break;
   case 'sfx':SFX.play(a[0]);break;
   case 'shop':await Shop.open(a[0]);break;
   case 'stat':{const S=G.stats||(G.stats={});S[a[0]]=(S[a[0]]||0)+(a[1]??1);break;}
   case 'note':await Board.open(a[0]);break;
   case 'observe':{const r=await Observe.open(a[0]);if(r==='done'){const x=await run(a[1],ctx);if(x)return x;}break;}
   case 'lab':{const r=await Lab.open(a[0]);if(r==='done'){const x=await run(a[1],ctx);if(x)return x;}break;}
   case 'engrave':{const r=await Engrave.open(a[0]);if(r==='done'){const x=await run(a[1],ctx);if(x)return x;}break;}
   case 'quest':{(G.quests||(G.quests={}))[a[0]]=1;break;}
   case 'offer':{const r=await Quest.offer(a[0]);if(r==='over'||r==='moved')return r;break;}
   case 'report':{const r=await Quest.report(a[0]);if(r==='over'||r==='moved')return r;break;}
   case 'qboard':{const r=await Quest.board(a[0]);if(r==='over'||r==='moved')return r;break;}
   case 'loot':await loot(a[0]);break;
   // 생활(6단계, engine/life.js)
   case 'time':await Life.Day.pass(a[0]??1);break;
   case 'sleep':await Life.Day.sleep();break;
   case 'review':{const r=await Life.Review.open();if(r==='over')return 'over';break;}
   case 'hangout':await Life.Bonds.hangout(a[0]);if(scene==='over')return 'over';break;
   case 'build':await Life.Town.build(a[0]);break;
   case 'craft':await Life.Craft.open(a[0]);break;
   case 'dungeon':{const r=await Dungeon.run(a[0]);if(r==='over'||scene==='over')return 'over';return 'moved';}
   // 던전 사건·의뢰에서 쓰는 작은 명령(7단계): 돈 · 전술 카드 · 유물 · 파티 HP 비율 회복/피해
   case 'money':{G.money=Math.max(0,(G.money||0)+(a[0]||0));SFX.play('card');if(a[0])await msg('',a[0]>0?`은화 ${a[0]}닢을 얻었다.`:`은화 ${-a[0]}닢을 잃었다.`);break;}
   case 'tactic':{if((window.TACTICS||{})[a[0]]){G.deck.push(a[0]);SFX.play('card');await msg('',`전술 카드 「${TACTICS[a[0]].name}」을(를) 덱에 넣었다.`);}break;}
   case 'relic':{if((window.RELICS||{})[a[0]]&&!(G.relics||[]).includes(a[0])){G.relics=[...(G.relics||[]),a[0]];SFX.play('clear');await msg('',`공학 유물 「${RELICS[a[0]].name}」 — ${RELICS[a[0]].note}`);}break;}
   case 'hp':{const p=a[0]||0;for(const m of Object.values(G.party?.members||{})){const mx=Party.stats(m).hp;m.hp=Math.max(1,Math.min(mx,(m.hp??mx)+Math.round(mx*p)));}if(p<0){SFX.play('wrong');await msg('',`파티가 다쳤다(최대 HP의 ${Math.round(-p*100)}%).`);}else if(p>0)await msg('',`파티 HP가 ${Math.round(p*100)}% 회복되었다.`);break;}
   // 폰(engine/phone.js·talk.js): 톡 보내기(두 번째가 참이면 바로 폰을 열어 읽게) · 폰 열기 · 커뮤 점수
   case 'talk':{if(typeof Talk==='undefined')break;Talk.deliver(a[0]);if(a[1])await menu('talk');break;}
   case 'phone':await menu(a[0]);break;
   case 'bond':if(typeof Life!=='undefined')await Life.Bonds.add(a[0],a[1]??1);break;
   case 'item':{G.items[a[0]]=(G.items[a[0]]||0)+(a[1]??1);SFX.play('card');await msg('',`「${(window.EQUIP||{})[a[0]]?.name||a[0]}」를 얻었다.`);break;}
   default:console.warn('모르는 이벤트 명령',op);
  }
  if(scene==='over')return 'over';
 }
}
// 잡몹 사냥 수(hunt: 조건) — 진행 상태(게임 오버면 세이브 포인트 때로 돌아간다)
function hunted(concept,n=1){if(!concept||!G)return;const h=G.hunt||(G.hunt={});h[concept]=(h[concept]||0)+n;}
// 던전 보스 전리품: 그 개념에서 각인대로 새기지 않는 카드(학습-장치-설계 ② 「나머지는 전리품」)
async function loot(concept){const got=(window.CARDS||[]).filter(c=>c.concept===concept&&!Engrave.isCore(c)&&!G.cards.includes(c.id));
 for(const c of got)G.cards.push(c.id);if(got.length){SFX.play('card');await msg('',`전리품 — 영창 카드 ${got.map(c=>`「${c.name}」`).join(' ')}을(를) 마도서에 넣었다.`);}}

// 전투·결전 화면에서 돌아오면 지금 장소를 다시 그린다
function back(){scene=G.map?'field':'world';if(G.map)Field.enter();else World.enter();}
const fill=t=>String(t||'').replace(/\{(\w+)\}/g,(_,k)=>k==='rank'?rank().name:k==='hp'?G.hp:flag(k));

// 세이브 포인트: HP를 채우고 슬롯을 고르게 한다(고르지 않아도 「마지막 세이브 포인트」는 기록된다)
async function savePrompt(){G.hp=G.hpMax;Party.healAll(G);Field.hud?.();savePoint();SFX.play('clear');
 const name=s=>meta.slots[s]?`슬롯 ${s} · ${new Date(meta.slots[s].time).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · ${meta.slots[s].label} · ${meta.slots[s].rank}`:`슬롯 ${s} · 비어 있음`;
 const k=await choice([...SLOTS.map(name),'저장하지 않음'],'세이브 포인트','집중력이 가득 찼다. 여기를 마지막 세이브 포인트로 기억했다. 슬롯에도 남길까요?');
 if(k>=0&&k<SLOTS.length){saveSlot(SLOTS[k]);toast(`슬롯 ${SLOTS[k]}에 저장했어요`);}}

// ── VN 장면으로 넘어갔다 돌아오기. VN은 #main을 통째로 쓰므로 돌아오면 지금 장소를 다시 그린다.
function vn(id,label){return new Promise(ok=>{const back=scene;scene='vn';Field.stop?.();held.clear();
 VN.scene(id,label,G.flags,flags=>{G.flags={...G.flags,...flags};scene=back;if(back==='world')World.enter();else Field.enter();ok();});});}

// ── 메뉴(필드·월드맵에서 Esc/X): 상철의 스마트폰(engine/phone.js — 앱 내용은 engine/menu.js의 탭) · app을 주면 그 앱부터
function menu(app){if(G&&!G.talk)G.talk={got:{},seq:0};return typeof Phone!=='undefined'?Phone.open(app):PauseMenu.open();}
function toTitle(){stopAll();scene=null;Title.show();}
// 훈련장: 저장하지 않는 진행 상태(모든 카드)
function training(){G={...fresh(false),cards:['*'],training:true};}
function saves(){return [{id:'point',snap:meta.point},...SLOTS.map(s=>({id:s,snap:meta.slots[s]||null}))];}
function loadSlot(id){loadSnap(id==='point'?meta.point:meta.slots[id]);}
function lastSave(){return [meta.point,...SLOTS.map(s=>meta.slots[s])].filter(Boolean).sort((a,b)=>b.time-a.time)[0]||null;}
function lastPoint(){return meta.point?.label||'';}

// ── 오르페이아 생체의체 모듈 선택 장착 슬롯제(P-1b: 초반 2칸 → 설계도 4종 이상 해금 시 3칸)
function orpUnlocked(){if(!G)return [];return (window.CHAPTERS||[]).filter(c=>c.body&&(c.id==='c01'?(G.flags?.chDone_ch01||!G.storyMode||G.training):(G.flags?.['duel_'+c.id]||records.duel?.[c.id]?.done)));}
function orpMaxSlots(){return orpUnlocked().length>=4?3:2;}
function orpSync(){
 if(!G)return [];const u=orpUnlocked(),ids=new Set(u.map(c=>c.id)),mx=orpMaxSlots();
 if(!Array.isArray(G.orpModules)){G.orpModules=u.slice(0,mx).map(c=>c.id);G._orpSeen=u.map(c=>c.id);return G.orpModules;}
 G.orpModules=G.orpModules.filter(id=>ids.has(id)).slice(0,mx);
 const seen=new Set(G._orpSeen||[]);
 for(const c of u)if(!seen.has(c.id)){seen.add(c.id);if(G.orpModules.length<mx&&!G.orpModules.includes(c.id))G.orpModules.push(c.id);}
 G._orpSeen=[...seen];return G.orpModules;}
function hasOrpMod(cid){return !!G&&orpSync().includes(cid);}
function toggleOrpMod(cid){
 if(!G)return {ok:false};const u=orpUnlocked();if(!u.some(c=>c.id===cid))return {ok:false};
 const cur=orpSync(),mx=orpMaxSlots(),i=cur.indexOf(cid);
 if(i>=0){cur.splice(i,1);return {ok:true,on:false,max:mx};}
 if(cur.length>=mx)return {ok:false,full:true,max:mx};
 cur.push(cid);return {ok:true,on:true,max:mx};}

return {saveSlot,newStory,enterStoryMap,unlocked,portrait,portraitHtml,hunted,loot,STAT_NAMES,statLv,condMeta,orpUnlocked,orpMaxSlots,orpSync,hasOrpMod,toggleOrpMod,mult,toTitle,training,saves,loadSlot,lastSave,lastPoint,state,flag,setFlag,test,level,points,rank,hasCard,cards,giveCard,dex,run,msg,choice,menu,vn,newGame,continueGame,hasSave,gameOver,savePoint,
 get scene(){return scene;},set scene(v){scene=v;},get handler(){return handler;},set handler(v){handler=v;},held,isOk,isCancel,layer,HP_MAX,fill};
})();

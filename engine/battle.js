'use strict';
// 파티 전투 — 문제 = 몬스터, 풀이 = 공격을 「쏘는」 것, 세기 = 레벨·장비·속성(docs/파티-설계.md v0.3, docs/재미-설계.md v1.0).
//  W(전투 전체): 아군(상철 + 율령, 최대 4) · 적(1~3) · 행동 순서 타임라인(속도·행동 무게) · SYNC · 연쇄.
//  B(겨눈 적의 문제 상태): 장벽(페이즈)·깬 장벽·값 조각·술식진 — 옛 단일 전투의 풀이 동작을 그대로 쓴다(engine/judge.js가 장벽을 만든다).
//  한 차례: 아군이 적 하나를 겨누고 그 문제의 한 걸음을 푼다 → 맞으면 데미지(위력 = 깬 단계 수) → WEAK(쏜 이 속성 = 장벽 속성 + 첫 시도)면
//   넉다운(보스는 흔들림 게이지)·추가 행동 → 끝나면 타임라인의 다음 차례. 틀리면 즉시 반격(함정 기술)과 차례 끝.
//  적 차례: 예고(인텐트)대로 — 공격·강타·방어·장벽 재생·단위 위장. 넉다운된 적은 차례를 쉬고 일어난다. 모든 적이 넉다운 → 총공격.
//  문제를 끝까지 풀어도 HP가 남으면 재영창(숫자를 바꾼 변주, Judge.build vary). 보스는 결정타 전엔 HP 1에서 멈춘다.
//  상철 HP 0 = 게임 오버(훈련장은 훈련 종료). 율령 HP 0 = 기절. 시간 제한 없음.
const Battle=(()=>{
const N='①②③④⑤';
// 전투 연출 속도(설정: 보통 1 · 빠름 .6 · 아주 빠름 .3) — 이 안의 모든 대기 시간에 곱한다
const setTimeout=(f,ms)=>window.setTimeout(f,(ms||0)*(records.battleSpeed??1));
let B=null, W=null;
const EX=k=>(QBY[k]?.exp)||(window.QUESTION_EXPLANATIONS||{})[k]||{};
const conceptOf=k=>(window.QMAP||{})[k]||QBY[k]?.unit||'';
const CON=()=>Object.fromEntries((window.CONCEPTS||[]).map(c=>[c.id,c]));
// 판정 함수는 engine/judge.js(Judge)
const {fmt,close,bossOf,cardBy,build,choiceNum,directAns,unitChoices,parseNum,trapName,trapNote}=Judge;
const chainAt=env=>Judge.chainAt(B.k,env);
const symCheck=(expr,truth)=>Judge.symCheck(B.k,expr,truth,symVars());
const TIER={mob:'잡몹',boss:'보스',named:'네임드'};
// ── 몬스터 정보(필드 이름표·도감에도 쓴다)
function tier(k){return bossOf(k)?'boss':QBY[k]?.r==='연습'?'mob':'named';}
function info(k){const q=QBY[k],c=CON()[conceptOf(k)],t=tier(k),cid=c?.id||'',el=Elements.of(cid),sp=typeof MonsterArt!=='undefined'&&MonsterArt.speciesOf?MonsterArt.speciesOf(k,{elem:el,concept:cid,tier:t}):null;
 return {lv:RPG.level(k),tier:t,concept:cid,cname:c?.name||q?.t||k,mname:sp?.name||'',px:sp?.px||'npixie',subj:c?.subj||q?.subj||'기초',elem:el,form:bossOf(k)?.test?'symbol':bossOf(k)?.phases?.some(p=>p.card||p.expr!=null)?'spell':(c?.kind==='concept'||q?.kind==='concept'||t==='boss'&&!bossOf(k)?.phases?.some(p=>p.card||p.expr!=null))?'truename':'spell',locked:missing(k).length>0};}
function title(k){const i=info(k);return `${i.mname?i.mname+' · ':''}${i.cname}`;}
function missing(k){const b=bossOf(k);if(!b||!RPG.state())return [];return [...new Set((b.phases||[]).filter(p=>p.card).map(p=>p.card))].filter(id=>!RPG.hasCard(id));}
function labels(c){return Object.fromEntries(Object.entries(c?.sym||{}).map(([k,v])=>[k,v.label]));}
// 식을 책 모양으로(engine/mathtype.js) — 못 그리면 한 줄 글자
function eqH(c,lab){const h=window.MathType&&MathType.eq(c.lhs,c.rhs,lab);if(h)return h;try{return esc(`${lab[c.lhs]} = ${Spell.pretty(c.rhs,lab)}`);}catch{return esc(front(c));}}
// 율령 결전: 겨눈 적(부위)의 결전 정보 — 한 전투 결전(multi)이면 부위마다, 아니면 W.duel
function DU(f){return (f||W?.foes?.[W?.target])?.duel||W?.duel||null;}
function front(c){if(!c?.lhs)return c?.name||'';const L=labels(c);try{return `${L[c.lhs]||c.lhs} = ${Spell.pretty(c.rhs,L)}`;}catch{return c.name;}}
// 가슴 룬: 그 개념 첫 술식 카드의 좌변 기호(없으면 개념 이름 첫 글자)
function glyph(k){const cid=conceptOf(k),c=(window.CARDS||[]).find(x=>x.concept===cid&&x.lhs);return c?(labels(c)[c.lhs]||c.lhs).slice(0,3):(CON()[cid]?.name||'?')[0];}

// 페이즈 만들기·문자 보스 판정은 engine/judge.js. 여기선 지금 전투의 쓸 수 있는 기호(문제의 문자 + 깬 장벽의 결과 이름)만
function symVars(){const t=Object.keys(bossOf(B.k).test||{}),r=[...B.broken].map(i=>B.phases[i]).filter(p=>p.type==='spell').map(p=>p.as);return [...t,...r];}
const isSym=()=>!!bossOf(B.k)?.test;
function symKeys(){const t=bossOf(B.k).test||{};return `<div class="bx-keys sym">${Object.keys(t).map(k=>`<button type="button" data-key="${esc(k)}"><b>${esc(k)}</b><small>문제의 문자</small></button>`).join('')}${[...B.broken].map(i=>B.phases[i]).filter(p=>p.type==='spell').map(p=>`<button type="button" data-key="${esc(p.as)}"><b>${esc(p.as)}</b><small>깬 장벽 · ${esc(cardBy(p.card)?.sym?.[p.target]?.label||'')}</small></button>`).join('')}</div>`;}

// ── 수치(파티-설계 §8 — 돌려 보며 맞춘다)
const K={pow:30,reso:1.4,weak:1.5,crit:1.25,chain:.1,ehit:2.0,edef:.9,down:600,turn:1000};
// 몬스터 능력치: 레벨 L에서. HP는 「같은 레벨 파티가 기본 경로로 풀면 결정타에서 쓰러지는」 크기
function foeStats(k,pb){const L=pb.info.lv,atk=6+1.2*L,def=6+.9*L,spd=9+.35*L,ref=(12+1.5*(L-1))/def;
 const steps=pb.phases.length,hp=Math.round(K.pow*ref*(pb.info.tier==='boss'?steps:steps*.85));return {atk,def,spd,hp:Math.max(8,hp)};}
// 무게: 행동이 무거울수록 다음 차례가 늦게 온다
const WEIGHT={attack:1,cast:1,strike:1,judge:1,call:1,mind:.9,noch:1.4,write:1.3,guard:.6,swap:.5,allout:1.2,item:.8};
// 공학 반응: 앞 속성 → 뒤 속성(재미-설계 ②-2-2)
const REACT={'fire>water':['열충격','급랭으로 생긴 균열 — 방어가 크게 깎였어요','def',.7],'fire>steel':['열응력','늘어나지 못한 만큼이 응력이 돼요','dmg',1.5],
 'wind>steel':['공진','고유 진동수에 맞춘 흔들림 — 흔들림 게이지가 두 칸','gauge',2],'water>steel':['부식','물과 금속이 만나 녹 — 방어가 서서히','def',.85],
 'thunder>wind':['동력 전달','넘겨받은 동력으로 다음 차례가 빨라져요','speed',.6],'crystal>fire':['담금질','급랭한 조직은 단단해요 — 다음 공격 크리티컬','crit',1],
 'forge>crystal':['가공 경화','두드릴수록 단단해져요 — 아군 방어 ↑','guardup',1.15]};
const RUL_REACT=['차원 정렬','단위가 맞춰졌어요 — 다음 공격 위력 ↑','pow',1.25];
// 단위 위장(적의 함정 술식): 같은 크기의 다른 접두어로
const DISG={MPa:[['kPa',1e3],['GPa',1e-3]],kPa:[['MPa',1e-3],['Pa',1e3]],Pa:[['kPa',1e-3]],GPa:[['MPa',1e3]],N:[['kN',1e-3]],kN:[['N',1e3]],MN:[['kN',1e3]],
 mm:[['m',1e-3],['cm',.1]],m:[['mm',1e3],['cm',100]],cm:[['mm',10],['m',.01]],W:[['kW',1e-3]],kW:[['W',1e3]],MW:[['kW',1e3]],J:[['kJ',1e-3]],kJ:[['J',1e3]],'N·mm':[['N·m',1e-3]],'N·m':[['N·mm',1e3]],'mm²':[['cm²',.01],['m²',1e-6]],'m²':[['mm²',1e6]]};
// 함정 술식(적의 위장, 7단계 2026.12.01): 값 조각(문제에서 읽은 값)을 다른 꼴로 바꿔 놓는다 — 끼울 때 원래 값으로 되돌려 적어야 들어간다.
//  test(조각) = 이 위장을 걸 수 있나(조각의 단위 u · 기호 이름 name으로), make(조각) = {v, u, tag(덧붙는 이름표)}, hint = 되돌리는 요령(틀리면 이 말)
//  문항마다 따로 적지 않고 조각의 단위·이름에서 「비틀 자리」를 찾는다 — 새 위장은 여기에 한 줄 더하면 모든 보스가 쓸 수 있다.
const pickOne=a=>a[Math.floor(Math.random()*a.length)];
const TRAPS=[
 {id:'unit',name:'단위 위장',test:c=>!!DISG[c.u],make:c=>{const o=pickOne(DISG[c.u]);return {v:c.v*o[1],u:o[0]};},hint:'접두어를 되돌려요 — 한 칸에 1000배(넓이는 제곱, 부피는 세제곱).'},
 {id:'dia',name:'지름 바꿔치기',test:c=>/지름/.test(c.name||'')&&/^(mm|cm|m)$/.test(c.u),make:c=>/반지름/.test(c.name)?{v:c.v*2,u:c.u,tag:'지름'}:{v:c.v/2,u:c.u,tag:'반지름'},hint:'반지름은 지름의 절반 — 그 장벽이 묻는 쪽으로 되돌려요.'},
 {id:'temp',name:'온도 눈금 위장',test:c=>c.u==='K'||c.u==='℃',make:c=>c.u==='K'?{v:c.v-273,u:'℃'}:{v:c.v+273,u:'K'},hint:'K = ℃ + 273. 장벽의 눈금으로 되돌려요.'},
 {id:'rot',name:'회전 단위 위장',test:c=>c.u==='rpm'||c.u==='rad/s',make:c=>c.u==='rpm'?{v:c.v*2*Math.PI/60,u:'rad/s'}:{v:c.v*60/(2*Math.PI),u:'rpm'},hint:'ω = 2πN/60 — rpm과 rad/s를 오가요.'},
 {id:'grav',name:'중력 단위 위장',test:c=>c.u==='N'&&/무게|하중|힘/.test(c.name||''),make:c=>({v:c.v/9.8,u:'kgf'}),hint:'1 kgf = 9.8 N — 다시 9.8을 곱해요.'},
 {id:'abs',name:'절대압 위장',test:c=>(c.u==='kPa'||c.u==='MPa')&&/압/.test(c.name||'')&&!/절대/.test(c.name||''),make:c=>({v:c.v+(c.u==='kPa'?101.3:.1013),u:c.u,tag:'절대압'}),hint:'절대압 = 게이지압 + 대기압(101.3 kPa) — 대기압을 빼서 되돌려요.'},
];
const trapsFor=c=>c.from==='scan'&&!c.disg?TRAPS.filter(t=>t.test(c)):[];

// ── 문제 상태(B) 하나: 적 하나의 장벽·값 조각·술식진
function problem(k,opts={},vary=false){const q=QBY[k],inf=info(k),phases=build(k,{vary});
 const pb=Object.create(W);
 Object.assign(pb,{k,q,ex:(q?.expT&&phases[0]?.vvals&&window.FILL_EXP)?{...window.FILL_EXP(q.expT,phases[0].vvals),wrong:{}}:EX(k),info:inf,phases,i:0,cur:null,broken:new Set(),turns:0,noch:false,challenge:false,stage:Mastery.stage(inf.concept),mistakes:0,phaseMiss:0,
  state:'cmd',sel:0,hand:null,card:null,fill:{},chipSel:null,elim:new Set(),tried:new Set(),chips:[],variant:vary,vtext:phases.find(p=>p.vtext)?.vtext||null});
 const bb=B;B=pb;seedChips();B=bb;return pb;}
function mkFoe(k,opts){const pb=problem(k,opts,!!opts.random&&!!QBY[k]?.vary);if(opts.lv)pb.info={...pb.info,lv:opts.lv};const s=foeStats(k,pb);if(opts.elite){s.hp=Math.round(s.hp*1.6);s.atk*=1.2;}const f={k,pb,info:pb.info,...s,maxHp:s.hp,ct:0,down:false,dead:false,gauge:0,gaugeMax:0,defMul:1,guard:false,lastElem:null,intent:null,solvedOnce:false,weakN:0,_tear:0};
 f.gaugeMax=f.gauge=pb.info.tier==='boss'?Math.max(2,Math.min(4,pb.phases.length-1)):1;pb.foe=f;if(opts.duelParts?.[k])f.duel=opts.duelParts[k];return f;}
function mkAlly(m,arenaLv){const lv=arenaLv||m.lv,st={...Party.stats({...m,lv})},d=Party.def(m.id),bf=typeof Bonds!=='undefined'&&!arenaLv?Bonds.fx(m.id):null;
 const fx={...Party.fx(m)};if(bf){st.atk=Math.round(st.atk*bf.atk);st.def=Math.round(st.def*bf.def);fx.guardHeal=(fx.guardHeal||0)+(bf.guardHeal||0);if(bf.resistBurn)fx.resistBurn=1;if(bf.resistWeak)fx.resistWeak=1;if(bf.resistSlow)fx.resistSlow=1;}
 return {id:m.id,m,name:d.name,elem:d.elem||null,lv,...st,maxHp:st.hp,hp:arenaLv?st.hp:Math.min(st.hp,m.hp||st.hp),ct:0,guard:false,ko:false,fx,bf:bf||{},first:true};}

const hasAlly=id=>!!W?.allies?.some(x=>x.id===id&&!x.ko);
const hasBody=cid=>!W?.arena&&(typeof RPG!=='undefined'&&RPG.hasOrpMod?RPG.hasOrpMod(cid):!!(RPG.state()?.flags?.['duel_'+cid]||records.duel?.[cid]?.done));
const hasFusion=(a,b)=>!!W?.fusions?.some(f=>f.pair.includes(a)&&f.pair.includes(b));
// ── 시작 → Promise('win'|'lose'|'flee')
//  opts: vn(VN 대본의 @quiz에서 — 져도 게임 오버 없이 'lose'를 돌려준다) · arena(훈련장) · duel(율령 결전 부위) · group:[다른 문항 키…](잡몹 무리) · first(필드에서 먼저 닿음)
function start(k,opts={}){return new Promise(done=>{
 const qks=[k,...(opts.group||[])].filter(x=>QBY[x]);if(!qks.length){console.warn('Battle.start: 없는 문항 키',k);toast('……기척이 사라졌다.');return done('flee');}
 Field.stop?.();RPG.scene='battle';const G=RPG.state();
 W={done,opts,rank0:RPG.rank().name,pts0:RPG.rank().pts,bg:opts.bg||null,inDg:RPG.scene==='dungeon',vn:!!opts.vn,arena:!!opts.arena,duel:opts.duel||null,sync:G.sync||0,reso:0,log:[],intel:true,chain:0,more:false,nextPow:1,nextCrit:false,guardUp:1,foes:[],allies:[],fusions:[],t:0,actor:null,target:0,round:0,exp:0,money:0,events:[],forged:null};
 W.foes=qks.map(x=>{RPG.dex(x,'seen');return mkFoe(x,opts);});
 const arenaLv=W.arena?Math.max(1,Math.round(W.foes.reduce((s,f)=>s+f.info.lv,0)/W.foes.length)):0;
 W.allies=Party.members(G).map(m=>mkAlly(m,arenaLv));
 if(!W.allies.length)W.allies=[mkAlly(Party.fresh('sangcheol'),arenaLv||1)];
 W.fusions=!W.arena&&typeof Bonds!=='undefined'&&Bonds.fusions?Bonds.fusions(W.allies.map(a=>a.id)):[];
 for(const u of [...W.allies,...W.foes])u.ct=K.turn/u.spd*(.4+Math.random()*.6);
 if(hasAlly('c11'))W.allies.forEach(a=>{a.ct*=.85;});          // 베르나 [베르누이 가속]: 아군 초동 단축
 if(hasAlly('c20'))W.foes.forEach(f=>{f.ct+=K.turn/f.spd*.25;}); // 기어리 [감속비 지배]: 적 전체 초동 지연
 const sg=Math.max(1,...W.allies.map(a=>a.bf?.startGuard||1));if(sg>1)W.guardUp=sg;
 if(!W.arena&&typeof Bonds!=='undefined')W.sync=Math.min(100,W.sync+W.allies.reduce((s,a)=>s+Bonds.fx(a.id).sync,0));
 if(opts.first){const fs=Math.max(0,...W.allies.map(a=>a.bf?.firstSpd||0));W.foes.forEach(f=>f.ct+=K.turn/f.spd);if(fs>0)W.allies.forEach(a=>a.ct*=(1-fs));}       // 필드에서 먼저 닿으면 적이 늦게 시작
 W.foes.forEach(f=>f.intent=pickIntent(f));
 tacInit(G);
 B=W.foes[0].pb;
 const inf=B.info;document.body.classList.add('vn-mode');const _de=W.duel?.elem||inf.elem,_duelTrack=W.duel?(BGM.ready?.has('bgm_duel_'+_de)?'bgm_duel_'+_de:'bgm_duel'):null;const _isNight=W.inDg||['저녁','밤'].includes(RPG.state?.()?.day?.slot);BGM.play(_duelTrack||(W.foes.some(f=>f.info.tier==='boss')?'bgm_boss':opts.first?'bgm_battle_first':_isNight?'bgm_battle2':'bgm_battle'));
 // 전투 진입 연출(engine/transfx.js): 필드를 속성 균열로 깨뜨려 흩날리고, 그 밑에서 전투 화면이 드러난다
 const tz=typeof TransFX!=='undefined'?TransFX.shatter(inf.elem,{boss:inf.tier==='boss'})||0:0;
 layout();SFX.play('vb_start');B.state='intro';
 const title=W.duel?`${W.duel.name} — ${DU().part} · Lv ${inf.lv}`:W.foes.length>1?`${W.foes.map(f=>f.info.cname).join(' · ')}`:`${inf.cname} ${TIER[inf.tier]} · Lv ${inf.lv}`;
 const ban=()=>banner(W.duel?(DU().core?'律靈 · 核':'律靈 · 部位'):inf.tier==='boss'?'BOSS BATTLE':W.foes.length>1?`ENCOUNTER ×${W.foes.length}`:inf.tier==='named'?'NAMED':'ENCOUNTER',title,1300);
 const bossIntro=!W.duel&&inf.tier==='boss'&&typeof TransFX!=='undefined';
 // 율령 결전은 적 쪽 눈매 컷인(cut_foe_*)이 오른쪽 띠로 먼저 — 그림이 없으면 배너만(연출-에셋-설계 C)
 const foeFace=W.duel&&typeof EyeCutin!=='undefined'&&(window.PARTY_DEFS?.[W.duel.id]?.face);if(typeof TransFX!=='undefined'){TransFX.preloadWin?.();if(W.duel)TransFX.preloadDuel?.();}
 const duelIntro=()=>foeFace?EyeCutin.play(foeFace,{foe:true,badge:'律靈 決戰',name:W.duel.name,host:$('#bxFx'),ms:Math.round(1700*(records.battleSpeed??1))}).then(ok=>ok?new Promise(r=>setTimeout(r,1500)):0):Promise.resolve();   // 보스는 이름판이 열리며 등장
 window.setTimeout(()=>{if(!W)return;duelIntro().then(()=>W&&(bossIntro?TransFX.bossPlate(document.body,{name:inf.mname||inf.cname,sub:`BOSS BATTLE · LV ${inf.lv}`,el:inf.elem}).then(ok=>ok||ban()):ban()).then(()=>{if(W)nextTurn(opening());}));},tz);
 RPG.handler=keys;
});}
// 설명은 같은 종류마다 처음 TIP_N번만 길게 — 그 뒤엔 짧은 한 줄(기록 records.tips, 2026.12.03)
const TIP_N=3;
function tip(kind,full,short){const R=records.tips||(records.tips={}),n=R[kind]||0;if(W.arena)return full;R[kind]=n+1;save();return n<TIP_N?full:short;}
function opening(){const t=B.info.tier,a=W.allies[0],g=RPG.state?.();
 if(B.info.locked)return `술식 장벽이 너무 단단해요. 마도서에 장벽을 깰 카드가 없어요 (${missing(B.k).map(id=>cardBy(id)?.name||id).join(', ')}). 그 개념을 배운 뒤에 다시 와요.`;
 if(g?.storyMode&&!W.arena&&!W.duel&&t==='mob'&&!(g.flags?.tutChantMusul)){g.flags.tutChantMusul=1;return '첫 실전 조율이에요! 새긴 공식 카드로 차근차근 식을 조립하려면 【✦ 영창】, 계산기로 답을 바로 꽂으려면 주인님의 【✧ 무술(無術)】을 쓰세요!';}
 if(g?.storyMode&&!W.arena&&!W.duel&&t==='mob'&&tacOn()&&!(g.flags?.tutTactics)){g.flags.tutTactics=1;return '브룬 어르신이 주신 『전술 카드』가 화면 아래에 펼쳐졌어요! 매 차례 『집중』 3칸 안에서 차례 소모 없이 방어·회복·약점 보조를 곁들일 수 있어요!';}
 if(W.duel?.multi)return tip('duelm',`율령의 부위 ${W.foes.length}곳에 술식이 둘려 있어요. ← →로 겨눌 부위를 바꿔요 — 부위를 깨면 다음 술식이 다시 둘리고, 전부 깨면 핵이 드러나요.`,'부위를 골라 겨눠요!');
 if(W.foes.length>1)return tip('group',`${W.foes.length}마리 무리예요! 같은 속성 율령으로 첫 시도에 맞히면 WEAK — 쓰러뜨리고 한 번 더. 전부 쓰러뜨리면 총공격이에요.`,`${W.foes.length}마리 무리예요!`);
 if(t==='boss'){const n=B.phases.filter(x=>x.type==='spell'||x.type==='ox'||x.step).length,sp=B.phases.some(x=>x.type==='spell'),st=B.phases.filter(x=>x.step).length;
  if(!sp&&st)return `보스 「${B.info.cname}」! 값 장벽 ${st}겹 — 단계마다 계산기로 값을 구해 【공격】으로 깨요. 결정타(답)가 들어가야 쓰러져요.`;
  if(!sp)return `보스 「${B.info.cname}」! 진위 장벽 ${n}겹 — 진술을 하나씩 판별해요.`;
  if(isSym())return `문자로 된 보스예요(답이 식). 숫자 대신 기호식으로 영창해요. 장벽 ${n}겹.`;
  return tip('boss',`보스 「${B.info.cname}」! 술식 장벽 ${n}겹. 장벽마다 속성이 있어요 — 같은 속성 율령으로 첫 시도에 깨면 WEAK, 흔들림 게이지가 깎여요. 결정타(답)가 들어가야 쓰러져요.`,`보스 「${B.info.cname}」! 술식 장벽 ${n}겹이에요.`);}
 if(W.duel&&B.phases[0]?.type==='input')return `${DU().core?'핵':DU().part} — 실전 술식. 계산기로 구한 값을 【공격】으로 넣어요. 반격 기술은 「${(DU().traps||[]).slice(0,2).join('」·「')||'—'}」예요.`;
 if(W.duel)return `${DU().core?'핵':DU().part} — 실전 술식. 약점을 【일격】${B.phases[0]?.ans?', 아니면 계산한 값으로 【무술】':''}. 반격 기술은 「${(DU().traps||[]).slice(0,2).join('」·「')||'—'}」예요.`;
 if(B.phases[0]?.type==='free')return tip('free',`${W.duel?`${DU().core?'핵':DU().part} — `:''}실전 계산 문제예요. 【영창】으로 공식 카드를 골라 값을 넣어 조립하고, 계산기로 발동해요. 중간값은 조각으로 남고, 답이 나오면 결정타! 다 아는 식이면 【무술】으로 답만 적어도 돼요.`,'실전 계산 문제예요. 【영창】 또는 【무술】.');
 if(t==='mob')return tip('mob',B.phases[0]?.drill&&drillCards(B.phases[0]).all.length?'잡몹이에요. 푸는 길은 둘 — 식부터 세우려면 【영창】으로 공식 카드를 골라 값을 넣어 조립하고, 답이 바로 보이면 술식 없이 한방에 — 상철의 【무술】. 무술이 들어가면 공명 충전이 쌓여, 율령 차례에 필살기 【술식공명】을 한 번 쏠 수 있어요. 계산은 현실의 계산기로!':'잡몹이에요. 계산기로 값을 구해 상철의 【무술】로 — 숫자와 단위를 같이 맞혀야 들어가요. 무술이 들어가면 율령이 필살기 【술식공명】을 쏠 공명 충전이 쌓여요.',`「${B.info.cname}」 — 숫자와 단위를 같이.`);
 return `네임드예요. 약점 ${B.q.ch.length}곳 중 진짜를 【일격】으로 찔러요${B.phases[0]?.ans?' — 술식 없이 계산한 값으로 바로 【무술】을 써도 돼요':''}.`;}
// 값 조각: 문제에서 스캔한 값(영창 페이즈의 숫자 입력) — 앞 영창이 끝나면 그 결과가 조각으로 더해진다
function seedChips(){const seen=new Set();for(const p of B.phases)if(p.type==='free')for(const c of p.chips||[])B.chips.push({...c});
 for(const p of B.phases)if(p.type==='spell'){const c=cardBy(p.card);for(const [s,v] of Object.entries(p.known))if(p.src[s]==='given'){const u=c.sym?.[s]?.unit||'';const id=fmt(v)+'|'+u;if(!seen.has(id)){seen.add(id);B.chips.push({v,u,from:'scan',name:c.sym?.[s]?.name||s});}}}}

// ── 타임라인: 다음에 움직일 쪽
const alive=()=>[...W.allies.filter(a=>!a.ko),...W.foes.filter(f=>!f.dead)];
function peek(n=7){const sim=alive().map(u=>({u,ct:u.ct}));const out=[];for(let i=0;i<n&&sim.length;i++){sim.sort((a,b)=>a.ct-b.ct||((b.u.elem!==undefined)-(a.u.elem!==undefined)));const x=sim[0];out.push(x.u);x.ct+=K.turn/x.u.spd*(x.u.down?1.6:1);}return out;}
function nextTurn(msg){if(!W)return;
 const us=alive().sort((a,b)=>a.ct-b.ct||(W.allies.includes(b)-W.allies.includes(a)));const u=us[0];if(!u)return;
 if(W.allies.includes(u)){W.actor=u;u.guard=false;W.more=false;W.chain=0;allyStatusTick(u);tacTurn(u);
  if(W.foes[W.target]?.dead)W.target=W.foes.findIndex(f=>!f.dead);B=W.foes[W.target].pb;B.state='cmd';B.sel=0;draw();
  say(msg||`${u.name}의 차례예요. ${u.elem?`(${Elements.get(u.elem).hanja} 속성 — 같은 속성 장벽에 WEAK)`:'(무속성 — 정밀한 계산으로)'}`);return;}
 enemyTurn(u);}
// 아군 행동이 끝났다: 추가 행동(WEAK)이면 같은 아군이 한 번 더, 아니면 시간을 흘려 다음 차례
// 한 전투 율령 결전(opts.duel.multi): 쓰러진 부위는 기록하고, 그 부위에 남은 술식이 있으면 같은 자리에 다시 두르고,
//  부위가 모두 깨지면 핵이 드러난다. 결전 쪽(engine/duel.js)의 onKill(k)이 {next, broke, core}를 알려 준다.
function duelAdvance(){const M=W.duel?.multi;if(!M)return;let changed=false;const now=Math.min(...W.allies.map(a=>a.ct));
 W.foes.forEach((f,i)=>{if(!f.dead||!f.duel||f.duelDone)return;f.duelDone=true;const r=M.onKill(f.k)||{};changed=true;
  if(r.next){const n=mkFoe(r.next,{...W.opts,duelParts:{[r.next]:r.nextInfo}});n.ct=now+K.turn/n.spd*.8;n.intent=pickIntent(n);W.foes[i]=n;RPG.dex(r.next,'seen');
   banner('재무장',`${f.duel.part} — 다음 술식`,900);W.log.push({t:`${f.duel.part}: 술식이 한 겹 더 남았다`,c:'bad'});}
  else if(r.broke){banner('BREAK',`${f.duel.part} 파괴!`,1100);if(typeof TransFX!=='undefined'){const q=foeXY(f);if(q)TransFX.armor(q.fx,q.x,q.y,{el:f.info.elem,size:Math.max(220,q.w*2.2)});}SFX.play('vb_break');LawArt.face($('#bxMon'),'hurt',1600);W.log.push({t:`${f.duel.part} 파괴!`,c:'ok'});
   const nt=r.core?3:Math.max(1,duelArt()?.tear||1);if(nt>(W._duelTear||0)){W._duelTear=nt;fxLawStrip(W.duel.id,nt,f.duel.part);}}
  if(r.core&&!W.foes.some(x=>x.duel?.core)){const c=mkFoe(r.core,{...W.opts,duelParts:{[r.core]:r.coreInfo}});c.ct=now+K.turn/c.spd;c.intent=pickIntent(c);W.foes.push(c);RPG.dex(r.core,'seen');
   setTimeout(()=>{if(!W)return;banner('律靈 · 核','핵이 드러났다 — 마지막 실전 술식',1300);if(typeof TransFX!=='undefined'){const q=foeXY(c);if(q)TransFX.pillar(q.fx,q.x,q.y+q.w*.4,{el:c.info.elem,h:Math.max(420,q.fx.clientHeight*.9)});}},r.broke?1150:0);}});
 if(!changed)return;if(!W.foes[W.target]||W.foes[W.target].dead){const i=W.foes.findIndex(x=>!x.dead);if(i>=0){W.target=i;B=W.foes[i].pb;}}foesDraw();}
function endAction(kind,o={}){if(!W)return;const a=W.actor;
 duelAdvance();
 if(W.foes.every(f=>f.dead))return victory();
 if(o.more&&!a.ko){W.more=true;W.chain++;if(hasRelic('r_capacitor'))W.focus=(W.focus||0)+1;const f=W.foes[W.target];if(f.dead)W.target=W.foes.findIndex(x=>!x.dead);B=W.foes[W.target].pb;B.state='cmd';B.sel=0;draw();
  const g=RPG.state?.();if(g?.storyMode&&!W.arena&&!(g.flags?.tutKnockdown)){g.flags.tutKnockdown=1;return say(`WEAK 적중으로 마물의 마력 고리가 풀려 『넉다운』됐어요! ${a.name}이(가) 한 번 더 행동하고, 적 전원이 쓰러지면 【✦ 총공격】을 터뜨릴 수 있어요!`,'hit');}
  return say(`추가 행동! ${W.chain>1?`CHAIN ${W.chain} — `:''}${a.name}, 한 번 더요${allDown()?' — 전부 쓰러졌어요, 【총공격】!':''}`,'hit');}
 a.ct+=K.turn/a.spd*(WEIGHT[kind]||1)*(W.speedUp||1)*(1-(a.hasteNext||0));a.hasteNext=0;W.speedUp=1;W.more=false;W.chain=0;B.state='busy';draw();setTimeout(()=>nextTurn(),350);}
const allDown=()=>W.foes.filter(f=>!f.dead).every(f=>f.down);

// ── 적 차례
// 적의 예고: 속성별 행동 표(data/patterns.js)에서 무게로 뽑는다. 모으기(charge) 다음엔 그 결과 행동(then)이 꼭 나온다.
//  지금 쓸 수 없는 행동(깬 장벽이 없는데 장벽 재생 · 위장할 조각이 없는데 단위 위장 · 다친 데가 없는데 회복 · 버프 두 번 넘게)은 빠진다.
function pickIntent(f){const pb=f.pb,boss=f.info.tier==='boss';
 if(f.charged){const t=f.charged;f.charged=null;return {...t,fromCharge:1};}
 const brokenSp=[...pb.broken].filter(i=>pb.phases[i].type==='spell'&&i!==finalOf(pb)),canDisg=pb.chips.some(c=>trapsFor(c).length);
 const P=(window.PATTERNS||{})[f.info.elem]||(window.PATTERNS||{}).rul,list=(boss?P?.boss:P?.mob)||[{k:'atk',name:'공격',icon:'⚔',mult:1,w:1}];
 const ok=it=>it.k==='regen'?brokenSp.length>0:it.k==='disg'?canDisg:it.k==='heal'?f.hp<f.maxHp*.8:it.k==='buff'?(f.buffs||0)<2:true;
 const c=list.filter(ok),tot=c.reduce((a,x)=>a+(x.w||1),0);let r=Math.random()*tot,it=c[0];for(const x of c){r-=x.w||1;if(r<=0){it=x;break;}}
 if(it?.k==='disg'){const ids=[...new Set(pb.chips.flatMap(ch=>trapsFor(ch).map(t=>t.id)))],want=pickOne(ids),t=TRAPS.find(x=>x.id===want);
  const warn=!W.arena&&typeof Bonds!=='undefined'&&Bonds.partyFx?.().trapWarn;
  if(t)return {...it,trap:t.id,name:warn?`함정 간파: ${t.name}`:'함정 술식 준비'};}
 return it||{k:'atk',name:'공격',icon:'⚔',mult:1};}
// 아군 상태 이상(화상·침식): 그 아군 차례가 올 때 줄고, 화상은 피해
function allyStatusTick(a){const st=a.st||(a.st={});
 if(st.burn>0){const d=Math.max(1,Math.round(a.maxHp*.06*(hasRelic('r_heatsink')?.5:1)));a.hp=Math.max(1,a.hp-d);st.burn--;W.log.push({t:`${a.name}: 화상 −${d}`,c:'bad'});floatParty(a,'🔥-'+d);}
 if(st.weak>0)st.weak--;}
function finalOf(pb){let f=-1;pb.phases.forEach((p,i)=>{if(p.type==='spell')f=i;});return f;}
function enemyTurn(f){B.state='busy';W.actor=null;draw();
 const later=()=>{f.ct+=K.turn/f.spd;f.intent=pickIntent(f);draw();setTimeout(()=>{if(W)nextTurn();},420);};
 if(f.down){f.down=false;f.gauge=f.gaugeMax;W.log.push({t:`${f.info.cname}가 일어섰다`});draw();return setTimeout(later,500);}
 if(f.stun){f.stun=false;W.log.push({t:`${f.info.cname}: 제동 — 행동이 끊겼다`});floatAt(f,'STUN','block');return setTimeout(later,500);}
 f.guard=false;const it=f.intent||{k:'atk',mult:1};
 if(it.k==='guard'){f.guard=true;W.log.push({t:`${f.info.cname}: 웅크리기(방어 ↑)`});floatAt(f,'GUARD','block');return setTimeout(later,600);}
 if(it.k==='regen'){const pb=f.pb,cand=[...pb.broken].filter(i=>pb.phases[i].type==='spell'&&i!==finalOf(pb)&&!pb.phases.some((p,j)=>pb.broken.has(j)&&(p.deps||[]).includes(i)));
  if(cand.length){const i=cand[Math.floor(Math.random()*cand.length)];pb.broken.delete(i);pb.i=pb.phases.findIndex((_,x)=>!pb.broken.has(x));SFX.play('thud');
   banner('장벽 재생',pb.phases[i].say||'',900);W.log.push({t:`${f.info.cname}: 장벽 재생 — ${pb.phases[i].say}`,c:'bad'});}
  return setTimeout(later,1000);}
 if(it.k==='disg'){const pb=f.pb,T=TRAPS.find(x=>x.id===it.trap)||TRAPS[0],cs=pb.chips.filter(c=>trapsFor(c).includes(T));
  for(const c of cs)c.disg={...T.make(c),trap:T.id};
  SFX.play('wrong');banner('함정 술식',T.name,1000);W.log.push({t:`${f.info.cname}: ${T.name} — 값 조각 ${cs.length}개가 바뀌었다`,c:'bad'});say(`값 조각이 「${T.name}」에 걸렸어요! 끼울 때 원래 값으로 되돌려 적어야 들어가요. ${T.hint}`,'hurt');
  return setTimeout(later,1100);}
 const tg=W.allies.filter(a=>!a.ko);const pick=tg.length>1&&Math.random()<.6?tg.filter(a=>a.id!=='sangcheol'):tg;const one=()=>pick[Math.floor(Math.random()*pick.length)]||tg[0];
 const who=it.aoe?tg:[one()];
 if(it.k==='charge'){f.charged=it.then||{k:'atk',name:'강타',icon:'💥',mult:2};W.log.push({t:`${f.info.cname}: ${it.name} — 다음 차례에 ${f.charged.name}!`,c:'bad'});floatAt(f,'CHARGE','block');SFX.play('hum');say(`${f.info.cname}가 ${it.name}… 다음 차례에 「${f.charged.name}」이 와요 — 가드하거나 먼저 넉다운시켜요!`,'hurt');return setTimeout(later,800);}
 if(it.k==='heal'){const h=Math.round(f.maxHp*(it.pct||.12));f.hp=Math.min(f.maxHp,f.hp+h);W.log.push({t:`${f.info.cname}: ${it.name} +${h}`});floatAt(f,'+'+h,'block');return setTimeout(later,700);}
 if(it.k==='buff'){f.buffs=(f.buffs||0)+1;f.atk*=1.15;W.log.push({t:`${f.info.cname}: ${it.name} — 공격력 ↑`,c:'bad'});floatAt(f,'ATK ▲','block');return setTimeout(later,700);}
 if(it.k==='burn'||it.k==='weak'){for(const a of who){if(it.k==='burn'?a.fx?.resistBurn:(a.fx?.resistWeak||hasRelic('r_anode'))){floatParty(a,'무효');continue;}
  if(!W.skinCleansed&&hasBody('c13')){W.skinCleansed=1;floatParty(a,'✚ 탄성피부 정화');W.log.push({t:`오르페이아 [탄성 피부] — ${a.name} 상태 이상 자동 정화!`,c:'ok'});continue;}
  const st=a.st||(a.st={});st[it.k]=Math.max(st[it.k]||0,it.turns||2);floatParty(a,it.k==='burn'?'🔥 화상':'≈ 방어 ↓');}
  W.log.push({t:`${f.info.cname}: ${it.name} → ${who.map(a=>a.name).join('·')} ${it.k==='burn'?'화상':'방어 ↓'}`,c:'bad'});SFX.play('wrong');return setTimeout(later,800);}
 if(it.k==='slow'){const hit=[];for(const a of who){if(a.fx?.resistSlow||hasRelic('r_damper')||a.id==='c19'||(hasAlly('c19')&&Math.random()<.5)){floatParty(a,'무효');continue;}a.ct+=K.turn/a.spd*.5;floatParty(a,'⏳ 늦춤');hit.push(a.name);}W.log.push({t:`${f.info.cname}: ${it.name} → ${hit.length?hit.join('·')+' 차례가 밀렸다':'모두 버텼다'}`,c:hit.length?'bad':''});SFX.play('thud');return setTimeout(later,800);}
 // 공격(연타 hits · 전체 aoe): 살아 있는 아군(상철은 덜 노린다)
 fxClass(monSel(f),'lunge');SFX.play('el_wind');setTimeout(()=>hurtFx((it.mult||1)*(it.aoe?1.3:1)>1.2?1.4:.8),200);
 const parts=[];for(let h=0;h<(it.hits||1);h++)for(const a of (it.hits?[one()]:who)){if(a.ko)continue;const dmg=allyHit(a,f.atk*(it.mult||1)*((it.mult||1)>=1.6&&hasRelic('r_gusset')?.8:1));parts.push(`${a.name} −${dmg}`);const gd=a.guard;setTimeout(()=>{floatParty(a,'-'+dmg);fxClass('.bx','hurt');SFX.play(gd?'el_steel':dmg>=a.maxHp*.25?'hit3':'hit2');},220+h*180);}
 W.log.push({t:`${f.info.cname}의 ${it.name||'공격'} → ${parts.join(', ')}`,c:'bad'});
 if(checkLose())return;setTimeout(later,700+((it.hits||1)-1)*180);}
function hurtFx(k=1){const st=$('.bx-stage');if(st){st.style.setProperty('--shk',(3+k*7)+'px');st.classList.remove('shake');void st.offsetWidth;st.classList.add('shake');}const fx=$('#bxFx');if(fx){const fl=document.createElement('div');fl.className='bx-flashhurt';fx.appendChild(fl);setTimeout(()=>fl.remove(),380);}}
// 아군이 맞는다: 공격력 × 배율 − 방어. 가드면 절반
function allyHit(a,power){let d=Math.max(1,Math.round(power*K.ehit-a.def*(a.st?.weak>0?.7:1)*K.edef*(W.guardUp||1)));if(hasAlly('c04'))d=Math.max(1,Math.round(d*.88));if(a.guard)d=Math.ceil(d/2);if(hasRelic('r_safety')&&a.hp<a.maxHp/2)d=Math.ceil(d*.75);a.hp=Math.max(0,a.hp-d);
 if(a.hp<=0){
  const gd=a.id==='sangcheol'&&!W.coopEndured?W.allies.find(x=>x.id!=='sangcheol'&&!x.ko&&x.bf?.endure):null;
  if(gd){W.coopEndured=1;a.ko=false;a.hp=1;fxCutin(gd.id,'CO-OP GUARD · 호위 방패',`${gd.name}: 「내 계약자는 내가 지킨다!」`,gd.elem||'steel','serious',900);setTimeout(()=>{floatParty(gd,'🛡 호위!');floatParty(a,'HP 1 버팀!');},140);W.log.push({t:`코옵 【호위 방패】 — ${gd.name}이(가) 상철의 치명상을 대신 막아냈다!`,c:'ok'});}
  else if(a.id!=='sangcheol'&&!W.muscleRevived&&hasBody('c14')){W.muscleRevived=1;a.ko=false;a.hp=Math.max(1,Math.round(a.maxHp*.5));setTimeout(()=>floatParty(a,'⚡ 유압 재기동!'),160);W.log.push({t:`오르페이아 [유압 근육] — ${a.name} HP 50% 긴급 재기동!`,c:'ok'});}
  else{a.ko=true;W.log.push({t:`${a.name} 기절!`,c:'bad'});}}draw();return d;}
function checkLose(){const sc=W.allies.find(a=>a.id==='sangcheol')||W.allies[0];if(!sc.ko)return false;
 B.state='busy';setTimeout(()=>{if(!W)return;for(const f of W.foes)if(f.solvedOnce===false&&f.pb.mistakes)logAnswer(f.k,false,true);
  if(!W.arena)W.foes.forEach(f=>Mastery.lose(f.info.concept));if(W.arena)return arenaOut();syncField();const d=W.done,vn=W.vn;last={r:'lose',first:0,total:W.foes.length};W=B=null;RPG.handler=null;d('lose');if(!vn)RPG.gameOver();},900);return true;}

// ── 화면 뼈대
function calcTear(f){const brk=f.pb?.broken?.size||0,tot=Math.max(1,f.pb?.phases?.length||1);
 return (f.dead||f.down||f.hp<=f.maxHp*.35||brk>=tot)?2:(brk>0||f.hp<f.maxHp*.75)?1:0;}
function duelArt(){const a=W.duel.art;return typeof a==='function'?a():a;}
function foeArt(f,i){const inf=f.info,tear=calcTear(f);
 return W.duel&&typeof LawArt!=='undefined'?LawArt.html(W.duel.id,{...duelArt(),cls:'aim-'+DU().slot}):MonsterArt.svg(f.k,{subj:inf.subj,elem:inf.elem,concept:inf.concept,tier:inf.tier,glyph:glyph(f.k),tear});}
// 전투 배경 그림(assets/bbg_*.webp, CLAUDE.md 그림·소리) — 고르는 순서: 전투를 부른 쪽이 준 bg → 율령 결전장 → 지금 맵의 battleBg → 던전 → 맵 지역(MINIMAP.regions[].battleBg) → 몬스터 속성(잡몹 첫 장 · 보스 둘째 장)
const BBG={rul:['rul_meadow','rul_border'],steel:['steel_mine','steel_yard'],fire:['fire_city','fire_boiler'],water:['water_canal','water_dam'],wind:['wind_plateau','wind_deck'],thunder:['thunder_tower','thunder_roof'],crystal:['crystal_forest','crystal_cave'],forge:['forge_street','forge_hall']};
function bgOf(){if(W.bg)return W.bg;if(W.duel)return 'duel_arena';const g=RPG.state?.(),mp=g&&(window.MAPS||{})[g.map];if(mp?.battleBg)return mp.battleBg;const rg=mp?.mini?.region&&(window.MINIMAP?.regions||{})[mp.mini.region];if(W.inDg)return (window.DUNGEONS||{})[g?.dungeon?.id]?.battleBg||'dungeon_ruin';if(rg?.battleBg)return rg.battleBg;
 const l=BBG[B.info.elem]||BBG.rul;return l[B.info.tier==='mob'?0:1];}
// 전투 화면은 1600×900 설계판 — 창 크기에 맞춰 통째로 확대·축소(battle.css v4, 2026.12.02)
// 좌우·위아래 남는 자리까지 배경이 덮도록 창 크기를 설계판 좌표로도 넘긴다(--bxvw·--bxvh)
function fitStage(){const s=Math.min(innerWidth/1600,innerHeight/900),r=document.documentElement.style;r.setProperty('--bxs',s.toFixed(4));r.setProperty('--bxvw',(innerWidth/s).toFixed(1)+'px');r.setProperty('--bxvh',(innerHeight/s).toFixed(1)+'px');}
addEventListener('resize',fitStage);
function layout(){fitStage();
 $('#main').innerHTML=`<section class="bx party ${B.info.tier}${W.arena?' arena':''} el-${B.info.elem}" style="${Elements.vars(B.info.elem)}" data-st="intro" aria-label="전투">
  <div class="bx-stage"><div class="bx-sky"></div>${bgOf()?`<div class="bx-bgimg" style="background-image:url('assets/bbg_${bgOf()}.webp')"></div>`:''}<div class="bx-floor"></div><div class="bx-aura"></div>
   <div class="bx-foes n${W.foes.length}" id="bxFoes"></div>
   <div class="bx-fx" id="bxFx"></div><div class="bx-banner" id="bxBanner"></div></div>
  <div class="bx-plate" id="bxPlate"></div>
  <div class="bx-tl" id="bxTL"></div>
  <div class="bx-party" id="bxParty"></div>
  <aside class="bx-intel${W.intel===false?' shut':''}" id="bxIntel"></aside>
  <nav class="bx-cmd" id="bxCmd" aria-label="명령"></nav><div class="bx-next" id="bxNext"></div>
  <div class="bx-pop" id="bxWork"></div>
  <div class="bx-say" id="bxSay"></div><div class="bx-log" id="bxLog"></div>
  <div class="bx-tac" id="bxTac"></div><div class="bx-quick" id="bxQuick" hidden></div><div class="bx-hand" id="bxHand" hidden></div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 foesDraw();draw();
}
function fplate(f){return `<div class="bx-fplate"><b>${esc(f.duel?(f.duel.core?'핵':f.duel.part):f.info.mname?`${f.info.mname} · ${f.info.cname}`:f.info.cname)}</b><em>Lv ${f.info.lv}</em><span class="bx-fel">${knownElem(f)?elIco(f.info.elem):'?'}</span>
   <div class="bx-fhp"><b class="trail" style="width:${Math.max(0,f.hp/f.maxHp*100)}%"></b><i style="width:${Math.max(0,f.hp/f.maxHp*100)}%"></i></div><div class="bx-gauge">${[...Array(f.gaugeMax)].map((_,j)=>`<i class="${j<f.gauge?'on':''}"></i>`).join('')}</div>
   ${f.dead?'':`<div class="bx-intent ${f.intent?.k||''}" title="다음 행동">${f.down?`${stIco('down')||'💫'} 탈진 · 무방비`:`${stIco(f.intent?.k)||f.intent?.icon||''} ${esc(f.intent?.name||'')}${f.intent?.mult?` <small>${Math.round(f.atk*(f.intent.mult)*K.ehit)}${f.intent.hits?` ×${f.intent.hits}`:''}${f.intent.aoe?' 전체':''}</small>`:f.intent?.aoe?' <small>전체</small>':''}`}</div>`}</div>`;}
function foesDraw(){const el=$('#bxFoes');if(!el)return;
 if(W.duel?.multi){const art=duelArt(),T=W.foes[W.target];el.classList.add('duelm');
  el.innerHTML=`<div class="bx-lawwrap"><div class="bx-mon law" id="bxMon">${LawArt.html(W.duel.id,{...art,cls:'aim-'+(T?.duel?.slot||'')})}</div>${W.foes.map((f,i)=>{const [x,y]=LawArt.hot(W.duel.id,f.duel?.core?'core':f.duel?.slot||'core');
   return `<div class="bx-foe dpart${i===W.target?' on':''}${f.dead?' dead':''}${f.down?' down':''}${f.duel?.core?' core':''}" data-f="${i}" style="left:${x}%;top:${y}%;${Elements.vars(f.info.elem)}"><div class="bx-mon dmark">${i===W.target?'<div class="bx-weak" id="bxWeak"></div>':''}<i>${f.dead?'破':f.duel?.core?'核':'◎'}</i></div>${fplate(f)}</div>`;}).join('')}</div>`;}
 else el.innerHTML=W.foes.map((f,i)=>`<div class="bx-foe${i===W.target?' on':''}${f.dead?' dead':''}${f.down?' down':''}" data-f="${i}" style="${Elements.vars(f.info.elem)}">
  ${fplate(f)}
  <div class="bx-mon${W.duel?' law':''}" ${i===W.target?'id="bxMon"':''}>${foeArt(f,i)}${i===W.target?'<div class="bx-weak" id="bxWeak"></div>':''}</div></div>`).join('');
 el.querySelectorAll('[data-f]').forEach(d=>d.onclick=()=>{const i=+d.dataset.f;if(i!==W.target&&!W.foes[i].dead&&B.state==='cmd')retarget(i);});}
// 약점 속성은 도감에 남는다 — 분석했거나 한 번 WEAK를 낸 종족만 이름표에 보인다(제2설계도 [강철 골격] 완성 시 도감 등록 적 상시 표시)
function knownElem(f){return !!(records.dex?.[f.k]?.weak)||(hasBody('c04')&&!!records.dex?.[f.k])||f.weakN>0||f.scanned||W.arena;}
function retarget(i){closeHand();W.target=i;B=W.foes[i].pb;B.state='cmd';B.sel=0;SFX.play('select');foesDraw();draw();say(`${W.foes[i].info.cname}을(를) 겨눠요.`);}
function plateHtml(){const f=W.foes[W.target],inf=B.info,st=Mastery.stage(inf.concept);
 return `<div class="bx-plate-top"><span class="bx-badge ${inf.tier}${W.duel?' duel':''}">${W.duel?'율령 · '+esc(DU().part):TIER[inf.tier]}</span><b>${esc(inf.mname?`${inf.mname} · ${inf.cname}`:inf.cname)}</b><em>Lv ${inf.lv}</em><span class="bx-stage-badge s${st}" title="이 종족에 대한 주인님의 숙련도">${Mastery.NAMES[st]}</span></div>
  <div class="bx-plate-el">${knownElem(f)?Elements.badge(inf.elem):'<span class="el-badge unknown"><i>?</i>속성 모름</span>'}<span class="bx-form">${esc((window.ATTACK_FORMS||{})[inf.form]?.name||'')}</span>${B.variant?'<span class="bx-variant-tag">재영창 — 숫자가 바뀌었다</span>':''}<small>HP ${Math.max(0,Math.round(f.hp))} / ${f.maxHp}</small></div>
  <div class="bx-hpbar"><b class="trail" style="width:${Math.max(0,f.hp/f.maxHp*100)}%"></b><i style="width:${Math.max(0,f.hp/f.maxHp*100)}%"></i></div><div class="bx-pips">${B.phases.map((p,i)=>{const el=phaseElem(f,p);return `<i class="${p.type}${B.broken.has(i)?' gone':(i===B.i||(p.type==='spell'&&ready(i)))?' now':''}" style="${Elements.vars(el)}" title="${p.type==='spell'?'술식 장벽':p.type==='ox'?'진위 장벽':p.type==='input'?'몸통':'약점'} · ${Elements.get(el).name}"><b>${knownElem(f)||p.type==='spell'?Elements.get(el).hanja:''}</b></i>`;}).join('')}</div>`;}
function intelHtml(){const q=B.q,fig=(window.QUESTION_FIGURES||{})[B.k];
 const vals=B.variant?B.chips.filter(c=>c.from==='scan').map(c=>`<li><b>${esc(c.name||'')}</b> ${esc(fmt(c.v))} ${esc(c.u||'')}</li>`).join(''):'';
 return `<button class="bx-intel-tab" data-intel title="Q">적 정보 <kbd>Q</kbd></button>
  <div class="bx-intel-body"><div class="bx-q${q.qh?' qz-qh':''}">${B.vtext?esc(B.vtext):q.qh||esc(q.q)}</div>${B.variant&&vals&&!B.vtext?`<div class="bx-variant"><b>재영창 — 이번 값</b><ul>${vals}</ul><small>문제의 숫자 대신 이 값으로 풀어요.</small></div>`:''}${fig?.src?`<button class="bx-fig" data-zoom><img src="${esc(fig.src)}" alt="${esc(fig.alt||'')}"><span>그림 크게 ⤢</span></button>`:''}</div>`;}
const unl=k=>typeof RPG==='undefined'||!RPG.unlocked||RPG.unlocked(k);
function partyHtml(){
 const port=(id,ex)=>typeof RPG!=='undefined'&&RPG.portraitHtml?RPG.portraitHtml(id,ex,'bx-ally-port'):'';
 return `<header><b>${esc(Elements.job().name)}</b> 파티 <em>MP 0</em></header>${W.allies.map(a=>{const ph=port(a.id,a.ko||a.hp<=a.maxHp*.35?'dmg':'smile');return `<div class="bx-ally${a===W.actor?' on':''}${a.ko?' ko':''}${ph?' has-port':''}" data-ally="${esc(a.id)}" style="${a.elem?Elements.vars(a.elem):''}"><span class="bx-ally-el">${ph||`${a.elem?Elements.get(a.elem).hanja:'無'}`}</span><b>${esc(a.name)}</b><em>${a.elem?Elements.get(a.elem).hanja+' · ':''}Lv ${a.lv}</em>
   <div class="bx-bar hp"><i style="width:${Math.max(0,a.hp/a.maxHp*100)}%" class="${a.hp/a.maxHp<.3?'low':''}"></i></div><small>${a.hp}/${a.maxHp}${a.guard?` · ${stIco('guard')||'🛡'}`:''}${a.st?.burn>0?` · ${stIco('burn')||'🔥'}${a.st.burn}`:''}${a.st?.weak>0?` · ${stIco('weak')||'≈'}${a.st.weak}`:''}${a.ko?' · 기절':''}${unl('musul')&&a.id==='sangcheol'&&W.reso?' · <b class="bx-reso" title="공명 충전 — 율령 차례에 술식공명">共鳴</b>':''}</small></div>`;}).join('')}
  ${unl('musul')?`<div class="bx-ally sync${W.sync>=100?' full':''} has-port"><span class="bx-ally-el">${port('orpheia',W.sync>=100?'excited':'smile')||'▣'}</span><b>SYNC</b><em>오르페이아</em><div class="bx-bar sync"><i style="width:${W.sync}%"></i></div><small>${W.sync>=100?'BURST!':W.sync+'%'}</small></div>`:''}`;}
function tlHtml(){return `<small>순서</small>${peek(8).map((u,i)=>{const ally=W.allies.includes(u);return `<span class="${ally?'ally':'foe'}${i===0?' now':''}" style="${(ally?u.elem:u.elem===null?'':u.info.elem)?Elements.vars(ally?u.elem:u.info.elem):''}">${ally?esc(u.name.slice(0,2)):esc(u.info.cname.slice(0,3))}</span>`;}).join('')}`;}
function toggleIntel(){W.intel=!$('#bxIntel').classList.toggle('shut');SFX.play('select');}
function zoom(fig){const z=document.createElement('div');z.className='qz-zoom';z.innerHTML=`<img src="${esc(fig.src)}" alt=""><span>닫기 ✕</span>`;z.onclick=()=>z.remove();document.body.appendChild(z);}
// 장벽의 속성: 술식 장벽 = 그 카드 개념의 속성, 그 밖 = 몬스터 속성
function phaseElem(f,p){return p.type==='spell'?Elements.ofCard(cardBy(p.card)):f.info.elem;}
// 상태가 바뀔 때마다
function draw(){
 if(!W||!B)return;const sec=$('.bx');if(!sec)return;sec.dataset.st=B.state;
 sec.style.cssText=Elements.vars(B.info.elem);
 $('#bxPlate').innerHTML=plateHtml();$('#bxParty').innerHTML=partyHtml();$('#bxTL').innerHTML=tlHtml();
 const ib=$('#bxIntel');if(ib.dataset.k!==B.k+(B.variant?'v':'')){ib.dataset.k=B.k+(B.variant?'v':'');ib.innerHTML=intelHtml();ib.querySelector('[data-intel]').onclick=toggleIntel;const fig=(window.QUESTION_FIGURES||{})[B.k];ib.querySelector('[data-zoom]')?.addEventListener('click',()=>zoom(fig));}
 foesDraw();cmd();work();weak();next();logDraw();tacDraw();quickDraw();
}
// 내 차례에 무대 아래 가운데: 지금 깰 수 있는 장벽(룬 띠)
function next(){const el=$('#bxNext');if(!el)return;const ph=B.phases[B.i];
 if(B.state!=='cmd'||!ph||B.info.locked){el.innerHTML='';return;}
 const f=W.foes[W.target],ws=ph.type==='spell'?spellLeft().filter(ready).map(i=>[B.phases[i].say,phaseElem(f,B.phases[i])]):[[ph.type==='name'?(ph.ask==='pair'?'짝 장벽 — 이름과 설명':'진명 장벽 — 참 이름'):ph.type==='ox'?'진위 장벽 — 몬스터의 진술':ph.type==='free'?'자유 영창 — 공식을 골라 답까지':ph.type==='choice'?(ph.final?'마지막 일격 — 약점':'약점 찌르기'):(ph.final?'결정타 — 답 값':ph.say||'몸통 — 값과 단위'),f.info.elem]];
 el.innerHTML=`<small>${ph.type==='spell'?'깰 수 있는 장벽':'지금 노릴 곳'}</small>${ws.map(([w,e])=>`<span style="${Elements.vars(e)}"><i>${knownElem(f)||ph.type==='spell'?Elements.get(e).hanja:'?'}</i>${esc(w)}</span>`).join('')}`;}
function logDraw(){const el=$('#bxLog');if(!el)return;el.innerHTML=W.log.slice(-4).map((l,i,a)=>`<p class="${l.c||''}" style="opacity:${.45+.55*(i+1)/a.length}">${esc(l.t)}</p>`).join('');}
// ── 명령 창: 지금 아군이 겨눈 적의 페이즈에 맞는 풀이 + 파티 행동
// 술식 없이 답을 바로 꽂는 길(2026.12.03 주인님 지정): 상철 차례 = ✧ 무술(無術), 율령 차례 = ✧ 술식공명 — 상철의 무술(답)과 율령의 속성 술식이 공명해 피해가 커진다(K.reso)
// 술식공명은 필살기(2026.12.04 주인님 지정 — 「모든 공격이 필살기인 게임이 어디 있나, 매번 직접 풀어야 하니 난이도도 오른다」):
//  율령의 평소 공격은 ✦ 영창(카드 조립)뿐이고, 상철이 무술을 맞히면 「공명 충전」(W.reso, 최대 1)이 쌓여 율령 차례에 술식공명 한 번을 쏠 수 있다.
//  쏘면(맞히든 빗나가든 차례가 끝나면) 충전은 사라진다. 맞는 카드가 없는 잡몹이면 충전 없는 율령은 가드·전술 카드로 차례를 쓴다.
const resoTurn=()=>!!W?.actor&&W.actor.id!=='sangcheol';
const directOK=()=>!resoTurn()||(unl('musul')&&W.reso>0);
const directName=()=>!unl('musul')?'공격':resoTurn()?'술식공명':'무술';
const directDesc=t=>!unl('musul')?t:resoTurn()?`상철의 무술 × ${Elements.get(W.actor.elem).hanja} 술식 — ${t}, 공명 충전을 써서 피해 ↑`:`無術 — 술식 없이 ${t}`;
const RESO_WAIT=['reso','✧ 술식공명','공명 충전 없음 — 상철이 【무술】을 맞히면 쌓여요',1];
function phaseConcept(){const ph=B?.phases?.[B.i];return (ph?.card&&cardBy(ph.card)?.concept)||B?.info?.concept||null;}
function commands(){const ph=B.phases[B.i]||{},lock=B.info.locked,st=B.state,a=W.actor;
 const uChant=unl('chant'),uMusul=unl('musul'),uDown=unl('knockdown'),uAna=unl('analyzer'),benchOn=unl('bench');
 const main={free:['cast','✦ 영창','공식 카드에 값을 넣어 조립·발동'],input:ph.drill&&uMusul?['attack','✧ '+directName(),directDesc('답을 값과 단위로 바로 친다')]:['attack','⚔ 공격','값과 단위로 직접 친다'],spell:['cast','✦ 영창','카드를 골라 술식을 조립'],ox:['judge','⚖ 판별','진술의 참·거짓을 가린다'],name:['call','✧ 진명',ph.ask==='pair'?'설명에 맞는 이름을 짝지어 부른다':'참 이름을 불러 봉인한다'],choice:['strike','✸ 일격','약점 하나를 찌른다']}[ph.type]||['attack','⚔ 공격',''];
 const list=[];if(uDown&&allDown()&&W.foes.filter(f=>!f.dead).length)list.push(['allout','✦ 총공격','전부 쓰러졌다 — 다 함께 덮친다']);
 const dr=ph.type==='input'&&ph.drill,dok=directOK();
 if(!dr&&(uChant||main[0]!=='cast'))list.push(main);
 // 연습 문제 잡몹: 조립해서 풀기(✦ 영창 — 공식 카드에 값을 넣어 발동) / 술식 없이 풀기(✧ 무술(無術) — 답을 바로, 2026.12.03 주인님 지정 이름). 실전 기출의 자유 영창·무술과 같은 갈래
 //  율령 차례의 「답을 바로」는 공명 충전이 있을 때만(술식공명)
 if(dr){if(uChant&&drillCards(ph).all.length)list.push(['cast','✦ 영창','공식 카드를 골라 값을 넣어 조립·발동']);if(dok)list.push(main);else if(uMusul)list.push(RESO_WAIT);}
 if(ph.type==='spell'){if(benchOn&&Mastery.mental())list.push(['mind','✎ 암산','장벽 값을 머릿속으로 구해 적는다']);
  if(benchOn&&writable().length)list.push(['write','✍ 자작 영창','외운 식을 직접 적는다']);
  if(uMusul&&nochOK()&&!dok)list.push(RESO_WAIT);else if(uMusul&&nochOK())list.push(B.stage>=2||W.foes[W.target].down?['noch','✧ '+directName(),W.foes[W.target].down?'넉다운 중 — 빗나가도 반격 없음':'답을 바로 계산해 일격']:['noch','✧ '+directName()+' 도전','위험 ×2 · 성공하면 달인']);}
 if(uMusul&&(ph.type==='choice'||ph.type==='free')&&!ph.final&&ph.ans)list.push(directOK()?['noch','✧ '+directName(),directDesc('답을 바로 계산해 적는다')]:RESO_WAIT);
 // 기초 다지기 문(학습-장치-설계 ④): 보스의 같은 장벽에서 두 번 막히면 — 선수 개념 판서 + 연습 한 문제 뒤 그대로 복귀(차례 안 씀)
 if(B.info.tier==='boss'&&B.phaseMiss>=2&&typeof Basics!=='undefined'&&phaseConcept())list.push(['basics','⇄ 기초 다지기','막힌 장벽의 바탕을 다지고 돌아온다(차례 안 씀)']);
 // 애널라이저(engine/hints.js): 그 개념의 애널라이저를 가졌거나 이 전투에서 이미 분석했으면 — 쓰는 때는 플레이어 재량, 차례 안 씀, 쓰면 부서짐
 if(uAna&&typeof Hints!=='undefined'&&!W.arena&&(W.memo?.[B.k]||Hints.count(B.info.concept)>0))list.push(['memo',W.memo?.[B.k]?'⌬ 분석 결과':'⌬ 애널라이저',W.memo?.[B.k]?(Hints.isOpen()?'떠 있는 홀로그램을 접는다':'분석 홀로그램을 다시 띄운다'):`술식 구조를 분석한다 · 일회용(가진 것 ${Hints.count(B.info.concept)}개)`]);
 list.push(['guard','🛡 가드','이번 차례를 지켜 받는 피해 절반']);
 if(a&&a.id!=='sangcheol'&&!W.arena&&(RPG.state()?.party?.bench||[]).some(id=>(RPG.state()?.party?.members?.[id]?.hp||1)>0))list.push(['swap','⇄ 교대',hasBody('c17')?'대기 동료와 즉시 교대(차례 안 씀)':'대기 동료와 전열 교대']);
 if(a?.id==='sangcheol'||!W.allies.some(x=>x.id==='sangcheol'&&!x.ko)){list.push(['scan','◎ 분석','오르페이아가 적을 분석(차례 안 씀)']);if(uMusul&&W.sync>=100)list.push(['burst','✧ 버스트','오르페이아가 한 수 보여 준다']);list.push(['flee','↩ 후퇴','도망친다']);}
 if(uDown&&W.more&&W.allies.filter(x=>!x.ko&&x!==a).length)list.push(['pass','⇄ 인계','추가 행동을 다른 파티원에게']);
 return list.map(x=>({k:x[0],t:x[1],d:x[2],off:!!x[3]||(lock&&!['scan','flee','guard','basics','memo'].includes(x[0]))||st!=='cmd'}));}
function cmd(){const el=$('#bxCmd');if(!el)return;const cs=commands();B.sel=Math.min(B.sel,cs.length-1);
 if(cs[B.sel]?.k==='reso'){const j=cs.findIndex(c=>!c.off);if(j>=0)B.sel=j;}const a=W.actor;   // 꺼진 술식공명(충전 없음) 칸에 커서가 앉지 않게
 el.innerHTML=`<header>${B.info.locked?'LOCKED':a?`<span style="${a.elem?Elements.vars(a.elem):''}">${a.elem?Elements.get(a.elem).hanja:'無'}</span> ${esc(a.name)}${W.more?' · 추가 행동':''}`:'…'}</header>${cs.map((c,i)=>`<button data-cmd="${c.k}" style="--i:${i}" class="${i===B.sel&&B.state==='cmd'?'on':''}" ${c.off?'disabled':''}><b>${c.t}</b><small>${c.d}</small></button>`).join('')}${W.foes.filter(f=>!f.dead).length>1?'<p class="bx-cmd-tip">← → 겨눌 적 바꾸기</p>':''}`;
 el.querySelectorAll('[data-cmd]').forEach((b,i)=>{b.onclick=()=>{B.sel=i;act(b.dataset.cmd);};b.onmouseenter=()=>{if(B.state==='cmd'&&!b.disabled){B.sel=i;el.querySelectorAll('button').forEach((x,j)=>x.classList.toggle('on',j===i));}};});}
// ── 작업대: 지금 하는 일(입력·술식진·진위·약점 목록)
function work(){const el=$('#bxWork');if(!el)return;const ph=B.phases[B.i];
 if(B.state==='done')return;
 if(!ph||['cmd','busy','intro','hand','quick'].includes(B.state)){el.innerHTML='';el.className='bx-pop';return;}
 const box=(cls,title,body,back='← 명령으로')=>{el.className='bx-pop show '+cls;el.innerHTML=`<div class="bx-pop-in"><header><b>${title}</b><span>PHASE ${Math.min(B.i+1,B.phases.length)} / ${B.phases.length}</span><button class="bx-back" data-back>${back} <kbd>Esc</kbd></button></header>${body}</div>`;};
 if(B.state==='attack')box('p-attack',ph.drill?`✧ ${resoTurn()?'술식공명':'무술(無術)'} — 값과 단위`:'⚔ 공격 — 값과 단위',`${ph.say?`<blockquote class="bx-chant">${esc(ph.say)}</blockquote>`:''}<p class="bx-hint">계산기로 구한 값을 넣고, 단위를 골라 쳐요.</p><form class="bx-in big" data-in><input inputmode="decimal" autocomplete="off" placeholder="값" aria-label="값"><div class="bx-units">${(ph.units.length?ph.units:['—']).map(u=>`<button type="button" data-u="${esc(u)}" class="${B.unit===u?'on':''}">${esc(u)}</button>`).join('')}</div><button class="bx-go">${ph.drill?'✧ '+directName():'⚔ 공격'}</button></form>`);
 else if((B.state==='circle'||B.state==='charge')&&B.spec?.free){el.className='bx-pop show p-circle';el.innerHTML=freeHtml(B.spec);}
 else if(B.state==='circle'||B.state==='charge'){el.className='bx-pop show p-circle';el.innerHTML=circleHtml(B.spec);}
 else if(B.state==='write')box('p-write','✍ 자작 영창',writeHtml(),B.wt==null?'← 명령으로':'← 장벽 다시 고르기');
 else if(B.state==='mind'){const open=spellLeft().filter(i=>i!==answerWall());box('p-mind','✎ 암산 돌파',`<p class="bx-hint">남은 장벽 하나의 ${isSym()?'식':'값'}을 <b>카드 없이</b> 구해 적어요. 맞으면 그 장벽과, 그것만 받치던 앞 장벽이 한꺼번에 깨져요.</p><div class="bx-walls">${open.map(i=>`<span>${esc(B.phases[i].say||'')} <em>${esc(B.phases[i].unit||'')}</em></span>`).join('')}</div>${isSym()?symKeys():''}<form class="bx-in big" data-in ${isSym()?'data-sym':''}><input ${isSym()?'id="bxExpr" spellcheck="false"':'inputmode="decimal"'} autocomplete="off" placeholder="${isSym()?'장벽 하나의 식':'장벽 하나의 값'}" aria-label="암산"><button class="bx-go">✎ 돌파</button></form>`);}
 else if(B.state==='noch'&&ph.ans?.direct&&ph.type==='free')box('p-noch',resoTurn()?'✧ 술식공명':'✧ 무술(無術)',`<p class="bx-hint">조립을 건너뛰고 — 계산기로 구한 <b>답</b>을 바로 적어요. 빗나가면 반격 ×1.5.</p><form class="bx-in big" data-in><span class="bx-lbl">답 =</span><input inputmode="decimal" autocomplete="off" placeholder="계산한 값"><button class="bx-go rune">✧ 무술</button></form>`);
 else if(B.state==='noch'&&ph.ans?.direct)box('p-noch',resoTurn()?'✧ 술식공명':'✧ 무술(無術)',`<p class="bx-hint">보기를 보기 전에 — 계산기로 구한 값을 바로 적어요. 가장 가까운 약점이 진짜면 명중이에요(빗나가면 반격 ×1.5).${ph.ans.unit?'':' 단위는 문제가 묻는 단위로.'}</p><form class="bx-in big" data-in><span class="bx-lbl">약점 =</span><input inputmode="decimal" autocomplete="off" placeholder="계산한 값" aria-label="직격"><span class="bx-unit">${esc(ph.ans.unit||'')}</span><button class="bx-go rune">✧ 무술</button></form>`);
 else if(B.state==='noch'){const f=B.phases[B.phases.length-1].ans;box('p-noch',(resoTurn()?'✧ 술식공명':'✧ 무술(無術)')+(B.stage>=2?'':' 도전'),`<p class="bx-hint">${B.stage>=2?'달인의 일격 — ':'<b class="gold">도전</b> — 틀리면 반격이 두 배예요. 성공하면 이 종족은 바로 달인. '}장벽을 거치지 않고 <b>약점(답)</b>을 바로 ${isSym()?'식으로':'계산해'} 적어요.</p>${isSym()?symKeys():''}<form class="bx-in big" data-in ${isSym()?'data-sym':''}><span class="bx-lbl">약점 =</span><input ${isSym()?'id="bxExpr" spellcheck="false"':'inputmode="decimal"'} autocomplete="off" placeholder="${isSym()?'답(식)':'답'}" aria-label="무영창"><span class="bx-unit">${esc(f?.unit||'')}</span><button class="bx-go rune">✧ 무술</button></form>`);}
 else if(B.state==='judge')box('p-judge','⚖ 진위 공방',`<p class="bx-hint">몬스터가 술식을 외고 있다 — 이 진술은?</p><blockquote class="bx-chant">「${esc(ph.text)}」</blockquote><div class="bx-ox"><button data-ox="1"><b>공명</b><small>참이다 · O</small></button><button data-ox="0"><b>반박</b><small>거짓이다 · X</small></button></div>`);
 else if(B.state==='call'){const done=B.phases.slice(0,B.i).filter(p=>p.type==='name'&&p.ask==='pair');
  box('p-strike p-call',ph.ask==='pair'?'✧ 짝 맞추기':'✧ 진명 부르기',`<p class="bx-hint">${ph.ask==='pair'?'몬스터가 두른 설명 — 이 설명의 주인 이름을 불러요.':'몬스터의 몸에 새겨진 낱말 — 이 낱말이 가리키는 참 이름을 불러요.'}</p><blockquote class="bx-chant">「${esc(ph.prompt)}」</blockquote>${done.length?`<ul class="bx-paired">${done.map(p=>`<li><b>${esc(p.ch[p.a-1])}</b><span>${esc(p.prompt)}</span></li>`).join('')}</ul>`:''}<div class="bx-weaklist">${ph.ch.map((c,i)=>`<button data-nm="${i+1}" ${B.tried.has(i+1)||B.elim.has(i+1)?'disabled':''}><span>${N[i]}</span>${esc(c)}</button>`).join('')}</div>`);}
 else if(B.state==='strike'){const q=B.q;box('p-strike',ph.final?'✸ 마지막 일격':'✸ 약점 찌르기',`<p class="bx-hint">${ph.final?'장벽이 다 깨졌다! 원래 문제의 답 — ':''}몸에 뜬 약점을 골라 찔러요(1~${q.ch.length}).${ph.test?' 장벽에서 세운 식과 같은 보기를 찔러요.':''}</p><div class="bx-weaklist">${q.ch.map((c,i)=>`<button data-c="${i+1}" ${B.tried.has(i+1)||B.elim.has(i+1)?'disabled':''}><span>${N[i]}</span>${q.chh?q.chh[i]:esc(c)}</button>`).join('')}</div>`);}
 wireWork();
}
// 영창 명세: 카드 한 장(기본) 또는 합성 카드 → {card, socks:[{key,label,name,unit,val}], tkey, tLabel, unit, val, chain:[장벽 번호…], say}
function specOf(c,P,chain,socks){const ph=B.phases[P],S=c.sym||{};
 return {P,getVal:C=>C.val[P],card:c,socks,tkey:c.compound?'T':ph.target,tLabel:S[c.compound?'T':ph.target]?.label||ph.target,unit:ph.unit||'',val:ph.val,chain,say:c.compound?`${chain.length}겹 사슬 — ${chain.map(x=>B.phases[x].say).join(' → ')}`:ph.say,inverse:!c.compound&&ph.target!==c.lhs};}
function basicSpec(c,P){const ph=B.phases[P],S=c.sym||{};return specOf(c,P,[P],Object.entries(ph.known).map(([k,v])=>({key:k,label:S[k]?.label||k,name:S[k]?.name||'',unit:S[k]?.unit||'',val:v,get:C=>C.known[P][k]})));}
// ── 자유 영창(실전 계산 문제): 공식 카드를 고르고, 구할 것을 정하고, 기호 자리에 값(본문에서 읽은 조각 또는 직접 바꾼 값)을 넣어 조립 → 계산기로 발동
//  결과가 답이면 결정타, 아니면 중간값으로 값 조각에 남아 다음 식에 쓴다(작은 데미지). 계산이 어긋나면 반격
function freeHtml(sp){const c=sp.card,L=labels(c),S=c.sym||{},keys=Object.keys(S),others=keys.filter(k=>k!==sp.target);
 const lab={...L};for(const k of others)if(sp.known?.[k]!=null)lab[k]=`(${fmt(sp.known[k])})`;lab[sp.target]='?';const eq=eqH(c,lab);
 const chips=B.chips.map((ch,i)=>`<button type="button" class="bx-chip${ch.from==='calc'?' calc':''}" data-fchip="${i}">${esc(fmt(ch.v))}<small>${esc(ch.u||'')}</small></button>`).join('');
 const core=`<button type="button" class="bx-back float" data-back>← 카드 다시 고르기 <kbd>Esc</kbd></button><div class="bx-magic free${B.state==='charge'?' charged':''}"><svg class="bx-magic-ring" viewBox="0 0 400 400"><circle cx="200" cy="200" r="196"/><circle cx="200" cy="200" r="170"/><circle cx="200" cy="200" r="104"/><path d="M200 30 L347 285 L53 285Z"/><path d="M200 370 L53 115 L347 115Z"/></svg>
  <div class="bx-magic-core"><small>${esc(c.name)}</small><code class="bx-math">${eq}</code><p>구할 것 <b>${esc(S[sp.target]?.label||sp.target)}</b> <small>${esc(S[sp.target]?.name||'')}</small></p></div>`;
 if(B.state==='charge')return core+`</div><form class="bx-in big bx-charge" data-in><span class="bx-lbl">${esc(S[sp.target]?.label||sp.target)} =</span><input inputmode="decimal" autocomplete="off" placeholder="계산기로 구한 값"><span class="bx-unit">${esc(S[sp.target]?.unit||'')}</span><button class="bx-go rune">✦ 발동</button></form>`;
 return core+`</div><form data-fasm class="bx-fpanel"><div class="bx-ftarget"><span>구할 것</span>${keys.map(k=>`<button type="button" data-ft="${esc(k)}" class="${k===sp.target?'on':''}" title="${esc(S[k]?.name||'')}">${esc(L[k]||k)}</button>`).join('')}</div>
  <div class="bx-fsocks">${others.map(k=>`<label class="bx-fsock"><b>${esc(L[k]||k)}</b><input data-fs="${esc(k)}" inputmode="decimal" autocomplete="off" value="${sp.known?.[k]!=null?esc(String(+sp.known[k].toPrecision(6))):''}" placeholder="값"><small>${esc(S[k]?.name||'')}${S[k]?.unit?' · '+esc(S[k].unit):''}</small></label>`).join('')}</div>
  <div class="bx-chips"><header>값 조각 — 누르면 지금 칸에 들어가요(단위는 칸에 맞춰 바꿔 적어도 돼요)</header>${chips}</div><button class="bx-go">조립 ▶</button></form>`;}
function freeAssemble(){const sp=B.spec,c=sp.card,known={};
 for(const i of document.querySelectorAll('#bxWork [data-fs]')){const v=parseNum(i.value);if(v==null){toast(`${labels(c)[i.dataset.fs]||i.dataset.fs} 칸이 비었어요`);i.focus();return;}known[i.dataset.fs]=v;}
 let val;try{val=sp.target===c.lhs?Spell.evaluate(Spell.parse(c.rhs),known):Spell.solve(c,sp.target,known);}catch(e){val=NaN;}
 if(!isFinite(val)){toast('이 값들로는 풀리지 않아요 — 칸의 값을 다시 봐요');return;}
 sp.known=known;sp.val=val;B.state='charge';SFX.play('vb_combo');say('조립 완료! 계산기로 결과를 구해 발동해요.');work();}
function freeCast(v){const sp=B.spec,ph=B.phases[B.i],A=ph.ans,f=B.foe;
 if(!close(v,sp.val,.01)){const y=whyWrong(v,sp.val);return hurt(1,y.name,`조립한 식의 값은 ${fmt(v)}가 아니에요. ${y.note}`);}
 if(ph.type==="input"){if(close(v,ph.val,.01))return hit(`발동! ${fmt(v)} ${ph.unit}`,[B.i]);const y=whyWrong(sp.val,ph.val);return hurt(1,y.name,`조립은 맞게 계산했지만 ${fmt(sp.val)}는 이 몬스터의 답이 아니에요. 고른 카드·구할 것·칸에 넣은 값을 다시 봐요. ${y.note}`);}
 const near=A.vals.reduce((b,x,i)=>Math.abs(x-v)<Math.abs(A.vals[b]-v)?i:b,0);
 if(near===B.q.a-1&&Math.abs(v-A.val)<=Math.abs(A.val)*.06){B.noch=false;return hit(`결정타! ${fmt(v)} — 약점 ${N[near]}`,[B.i]);}
 // 중간값: 조각으로 남기고 작은 데미지(결정타 전엔 HP 1에서 멈춤)
 const u=sp.card.sym?.[sp.target]?.unit||'';B.chips.push({v:sp.val,u,from:'calc'});
 const a=W.actor,d=Math.max(1,Math.round(K.pow*.5*(a.atk/(f.def*f.defMul))*(.95+Math.random()*.1)));f.hp=Math.max(1,f.hp-d);
 W.log.push({t:`${a.name}: 중간값 ${sp.card.sym?.[sp.target]?.label||''} = ${fmt(sp.val)} ${u}`,c:'ok'});SFX.play('vb_break');impact(f,.5);setTimeout(()=>floatAt(f,String(d),'dmg'),100);
 B.spec=null;B.fill={};B.state='busy';draw();say(`중간값 ${fmt(sp.val)} ${u} — 값 조각으로 남겼어요. 이 값을 다음 식에 넣어 답까지 가요.`,'hit');
 setTimeout(()=>endAction('cast'),700);}
function circleHtml(sp){
 if(isSym())return circleSym(sp);
 const c=sp.card,L=labels(c),n=sp.socks.length,selCh=B.chipSel!=null?B.chips[B.chipSel]:null,cq=selCh&&uq((selCh.disg||selCh).u);
 const eq=(()=>{const lab={...L};for(const k of sp.socks.map(x=>x.key))if(B.fill[k]!=null)lab[k]=`(${fmt(B.fill[k].v)})`;lab[sp.tkey]='?';return eqH(c,lab);})();
 const socket=(x,i)=>{const f=B.fill[x.key],sq=c.sym?.[x.key]?.q||uq(x.unit),dimWarn=hasBody('c01')&&B.chipSel!=null&&!f&&cq&&sq&&cq!==sq;
  return `<button class="bx-sock${f?' set':''}${B.chipSel!=null&&!f?' ready':''}${dimWarn?' dim-warn':''}" style="--a:${-90+i*360/n}deg" data-sock="${esc(x.key)}"><b>${esc(x.label)}</b><span>${f?esc(fmt(f.v)+' '+(f.u||'')):'?'}</span><small>${esc(x.name)}${x.unit?' · '+esc(x.unit):''}</small>${dimWarn?'<em class="bx-dimtag">⚠ 차원 불일치</em>':''}</button>`;};
 const chips=B.chips.map((ch,i)=>{const d=ch.disg||ch;return `<button class="bx-chip${B.chipSel===i?' on':''}${ch.from==='calc'?' calc':''}${ch.disg?' disg':''}" data-chip="${i}" draggable="true" title="${ch.disg?(TRAPS.find(t=>t.id===ch.disg.trap)?.name||'위장')+' — 끼울 때 원래 값으로 되돌려 적어요':''}">${esc(fmt(d.v))}<small>${esc(d.u||'')}${ch.disg?.tag?' '+esc(ch.disg.tag):''}</small></button>`;}).join('');
 const cv=B.convert&&B.chips[B.convert.ci],cx=cv&&sp.socks.find(y=>y.key===B.convert.s);
 return `${circleCore(sp,eq,sp.socks.map(socket).join(''))}
  ${B.state==='charge'?`<form class="bx-in big bx-charge" data-in><span class="bx-lbl">${esc(sp.tLabel)} =</span><input inputmode="decimal" autocomplete="off" placeholder="계산기로 구한 값" aria-label="결과"><span class="bx-unit">${esc(sp.unit)}</span><button class="bx-go rune">✦ 발동</button></form>`
   :cv?`<form class="bx-in big bx-conv" data-conv><span class="bx-lbl">☠ ${esc(fmt(cv.disg.v))} ${esc(cv.disg.u)}${cv.disg.tag?' ('+esc(cv.disg.tag)+')':''} → ${esc(cx.label)} [${esc(cx.unit||cv.u)}] =</span><input inputmode="decimal" autocomplete="off" placeholder="${esc((TRAPS.find(t=>t.id===cv.disg.trap)||TRAPS[0]).name)} 되돌리기"><button class="bx-go">끼우기</button></form>`
   :`<div class="bx-chips"><header>값 조각 — 골라서(또는 끌어서) 술식진의 기호 자리에</header>${chips}</div>`}`;
}
// 둥근 술식진: 가운데 식, 둘레에 기호 자리
function circleCore(sp,eq,around){const c=sp.card;
 return `<button type="button" class="bx-back float" data-back>← 카드 다시 고르기 <kbd>Esc</kbd></button><div class="bx-magic${c.compound?' compound':''}${B.state==='charge'?' charged':''}">
  <svg class="bx-magic-ring" viewBox="0 0 400 400"><circle cx="200" cy="200" r="196"/><circle cx="200" cy="200" r="170"/><circle cx="200" cy="200" r="104"/><path d="M200 30 L347 285 L53 285Z"/><path d="M200 370 L53 115 L347 115Z"/>${[...Array(36)].map((_,i)=>`<line x1="200" y1="4" x2="200" y2="${i%3?14:22}" transform="rotate(${i*10} 200 200)"/>`).join('')}</svg>
  <div class="bx-magic-core"><small>${esc(c.name)}</small><code class="bx-math">${eq}</code><p>구할 것 <b>${esc(sp.tLabel)}</b>${sp.inverse?' · 역상(이 문자로 정리)':''}${c.compound?` · 합성 ${sp.chain.length}겹`:''}</p><em>${esc(sp.say||'')}</em></div>
  ${around}</div>`;}
// 문자 보스의 술식진: 기호 자리마다 식을 적고 「조립」 → 결과 식을 적어 발동
function circleSym(sp){const c=sp.card,L=labels(c),n=sp.socks.length;
 const eq=(()=>{const lab={...L};for(const x of sp.socks)if(B.fill[x.key]!=null)lab[x.key]=`(${B.fill[x.key]})`;lab[sp.tkey]='?';return eqH(c,lab);})();
 if(B.state==='charge')return circleCore(sp,eq,sp.socks.map((x,i)=>`<div class="bx-sock set" style="--a:${-90+i*360/n}deg"><b>${esc(x.label)}</b><span>${esc(B.fill[x.key]||'')}</span></div>`).join(''))+`${symKeys()}<form class="bx-in big bx-charge" data-in data-sym><span class="bx-lbl">${esc(sp.tLabel)} =</span><input id="bxExpr" autocomplete="off" spellcheck="false" placeholder="결과를 기호식으로 (예: b^2*h^2/4)"><button class="bx-go rune">✦ 발동</button></form>`;
 return `<form data-symsock>`+circleCore(sp,eq,sp.socks.map((x,i)=>`<label class="bx-sock sym" style="--a:${-90+i*360/n}deg"><b>${esc(x.label)}</b><input data-ss="${esc(x.key)}" autocomplete="off" spellcheck="false" value="${esc(B.fill[x.key]||'')}" placeholder="식"><small>${esc(x.name)}</small></label>`).join(''))+`${symKeys()}<div class="bx-symgo"><span>기호 자리마다 무엇이 들어가는지 식으로 — 문제의 문자·숫자·깬 장벽 이름</span><button class="bx-go">조립 ▶</button></div></form>`;}
function symAssemble(form){const sp=B.spec;
 for(const x of sp.socks){const v=form.querySelector(`[data-ss="${x.key}"]`).value.trim();if(!v){toast(`${x.label} 자리가 비었어요`);return;}B.fill[x.key]=v;}
 for(const x of sp.socks){const r=symCheck(B.fill[x.key],x.get);if(!r.ok){delete B.fill[x.key];return hurt(.4,'오배치',`${x.label}(${x.name}) 자리의 식이 맞지 않아요. ${r.why}`,true);}}
 B.state='charge';SFX.play('vb_combo');say('기호 조립 완료! 이제 결과를 식으로 적어 발동해요.');work();}
// ── 자작 영창: 장벽 고르기 → 그 사슬의 기호로 식 적기 → 판정 → 계산기로 발동
function chainFor(P){const ch=Forge.chainOf(B.phases,P,j=>!B.broken.has(j));const out=ch.every(x=>(B.phases[x].deps||[]).every(d=>ch.includes(d)||B.broken.has(d)));return out?ch:null;}
function writable(){return spellLeft().filter(P=>cardBy(B.phases[P].card)?.type==='spell'&&chainFor(P));}
function writeHtml(){
 if(B.wt==null)return `<p class="bx-hint">외워 둔 식으로 깰 장벽을 골라요. 그 장벽과, 그 장벽까지 이어진 술식 사슬 전체를 <b>한 식</b>으로 적으면 한꺼번에 깨져요.</p><div class="bx-wtlist">${writable().map(P=>{const ch=chainFor(P),y=cardBy(B.phases[P].card).sym[B.phases[P].target];return `<button data-wt="${P}"><b>${esc(y?.label||'')} <small>${esc(y?.name||'')} [${esc(B.phases[P].unit||'')}]</small></b><span>${ch.length}겹 — ${esc(ch.map(x=>B.phases[x].say).join(' → '))}</span></button>`;}).join('')}</div><button class="bx-back" data-back>← 명령으로</button>`;
 const r=B.wr;return `<p class="bx-hint">구할 것 <b>${esc(r.target.label)}</b> (${esc(r.target.name)}, ${esc(B.phases[B.wt].unit||r.target.unit||'')}) — 아래 기호로 식을 적어요. 맞으면 값이 대입되고, 계산기로 발동해요. <small>(곱하기 *, 거듭제곱 ^, sqrt( ), π = pi)</small></p>
  <div class="bx-keys">${r.free.map(f=>`<button type="button" data-key="${esc(f.key)}"><b>${esc(f.label)}</b><small>${esc(f.key)} · ${esc(f.name)} = ${esc(fmt(B.wbase[f.key]))} ${esc(f.unit||'')}</small></button>`).join('')}</div>
  ${hasBody('c01')&&!r.nodim?'<p class="bx-dim-live" id="bxDimLive">⌬ [표준 눈금] 가동 — 식을 적으면 좌우변 물리량 차원을 실시간 대조해요.</p>':''}
  <form class="bx-in" data-wform><span class="bx-lbl">${esc(r.target.label)} =</span><input id="bxExpr" autocomplete="off" spellcheck="false" placeholder="예: p*d*S/(2*su)" aria-label="식"><button class="bx-go rune">✍ 영창</button></form><button class="bx-back" data-back>← 장벽 다시 고르기</button>`;
}
function pickWrite(P){const ch=chainFor(P);if(!ch)return;B.wt=P;B.wchain=ch;B.wr=Forge.recipeOf(B.phases,ch);B.wbase=Forge.baseOf(B.phases,ch,B.wr);work();setTimeout(()=>$('#bxExpr')?.focus(),30);}
function writeSubmit(expr){
 const r=B.wr,v=Forge.verify(r,expr,B.wbase);
 if(!v.ok)return hurt(v.dim?.8:1,'술식 붕괴',v.why+' 막히면 카드로 한 장씩 깨는 기본 경로도 있어요.');
 const c={id:'write',type:'spell',compound:true,name:'자작 영창',lhs:'T',rhs:expr,sym:{T:{label:r.target.label,unit:r.target.unit,name:r.target.name},...Object.fromEntries(r.free.map(f=>[f.key,{label:f.label,unit:f.unit,name:f.name}]))}};
 B.spec=specOf(c,B.wt,B.wchain,r.free.map(f=>({key:f.key,label:f.label,name:f.name,unit:f.unit,val:B.wbase[f.key]})));B.spec.write={r,expr};
 B.spec.socks.forEach(x=>{const f=r.free.find(y=>y.key===x.key);x.get=C=>C.known[B.wchain[f.step]][f.sym];});
 B.fill=Object.fromEntries(B.spec.socks.map(x=>[x.key,isSym()?x.key:{v:x.val,u:x.unit}]));B.state='charge';SFX.play('vb_combo');
 say(isSym()?`공명! 식이 맞아요. 이제 그 식에 문제의 문자를 넣어 ${r.target.label}를 기호식으로 적어 발동해요.`:`공명! 식이 맞아요 — 값이 대입됐어요. 이제 계산기로 ${r.target.label}를 구해 발동해요.`,'hit');draw();
}
function wireWork(){const el=$('#bxWork');
 el.querySelector('[data-back]')?.addEventListener('click',back);
 const f=el.querySelector('[data-in]');if(f){f.onsubmit=e=>{e.preventDefault();f.hasAttribute('data-sym')?submitSym(f.querySelector('input').value.trim()):submit(f.querySelector('input').value);};setTimeout(()=>f.querySelector('input')?.focus(),30);}
 const ssf=el.querySelector('[data-symsock]');if(ssf){ssf.onsubmit=e=>{e.preventDefault();symAssemble(ssf);};ssf.querySelectorAll('input').forEach(i=>i.onfocus=()=>{B.focusIn=i;});setTimeout(()=>ssf.querySelector('input')?.focus(),30);}
 el.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{B.unit=b.dataset.u;el.querySelectorAll('[data-u]').forEach(x=>x.classList.toggle('on',x===b));});
 el.querySelectorAll('[data-ox]').forEach(b=>b.onclick=()=>judge(b.dataset.ox==='1'));
 el.querySelectorAll('[data-nm]').forEach(b=>b.onclick=()=>call(+b.dataset.nm));
 el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>strike(+b.dataset.c));
 el.querySelectorAll('[data-chip]').forEach(b=>{b.onclick=()=>{B.chipSel=B.chipSel===+b.dataset.chip?null:+b.dataset.chip;work();};b.ondragstart=e=>e.dataTransfer.setData('text/plain',b.dataset.chip);});
 el.querySelectorAll('#bxExpr').forEach(i=>i.onfocus=()=>{B.focusIn=i;});
 el.querySelectorAll('[data-wt]').forEach(b=>b.onclick=()=>pickWrite(+b.dataset.wt));
 el.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{const i=(B.focusIn&&document.body.contains(B.focusIn))?B.focusIn:$('#bxExpr');if(!i)return;const p=i.selectionStart??i.value.length;i.value=i.value.slice(0,p)+b.dataset.key+i.value.slice(p);i.dispatchEvent(new Event('input'));i.focus();});
 el.querySelectorAll('[data-fs]').forEach(i=>i.onfocus=()=>{B.focusIn=i;});if(B.spec?.free&&B.state==='circle')setTimeout(()=>el.querySelector('[data-fs]')?.focus(),30);
 el.querySelectorAll('[data-fchip]').forEach(b=>b.onclick=()=>{const i=(B.focusIn&&document.body.contains(B.focusIn))?B.focusIn:el.querySelector('[data-fs]');if(!i)return;i.value=String(+B.chips[+b.dataset.fchip].v.toPrecision(6));SFX.play('stamp');const ins=[...el.querySelectorAll('[data-fs]')],nx=ins[ins.indexOf(i)+1];(nx||i).focus();});
 el.querySelectorAll('[data-ft]').forEach(b=>b.onclick=()=>{B.spec.target=b.dataset.ft;B.spec.known={};work();});
 const fa=el.querySelector('[data-fasm]');if(fa)fa.onsubmit=e=>{e.preventDefault();freeAssemble();};
 const cf=el.querySelector('[data-conv]');if(cf){cf.onsubmit=e=>{e.preventDefault();convert(cf.querySelector('input').value);};setTimeout(()=>cf.querySelector('input')?.focus(),30);}
 const wf=el.querySelector('[data-wform]');if(wf){wf.onsubmit=e=>{e.preventDefault();writeSubmit($('#bxExpr').value.trim());};
  if(hasBody('c01')&&B.wr&&!B.wr.nodim){const ex=$('#bxExpr'),dl=$('#bxDimLive'),r=B.wr,want=Spell.Q?.[r.target.q],qmap=Object.fromEntries(r.free.map(x=>[x.key,x.q]));
   const chk=()=>{if(!ex||!dl)return;const s=ex.value.trim();if(!s){dl.className='bx-dim-live';dl.textContent='⌬ [표준 눈금] 가동 — 식을 적으면 좌우변 물리량 차원을 실시간 대조해요.';return;}
    let t;try{t=Spell.parse(s);}catch{dl.className='bx-dim-live';dl.textContent='⌬ [표준 눈금] 식 입력 중…';return;}
    try{const d=Spell.dim(t,qmap);
     if(!d){dl.className='bx-dim-live';dl.textContent='⌬ [표준 눈금] 차원 판독 중…';}
     else if(want&&String(d)!==String(want)){dl.className='bx-dim-live warn';dl.textContent=`⚠ 차원 불일치 — 구할 것 ${r.target.label}(${r.target.name})의 차원과 식의 차원이 달라요!`;}
     else{dl.className='bx-dim-live ok';dl.textContent=`✓ 차원 일치 — 좌변 ${r.target.label}(${r.target.name})과 차원이 들어맞아요.`;}}
    catch{dl.className='bx-dim-live warn';dl.textContent='⚠ 차원 불일치 — 더하기·빼기 양쪽의 물리량 차원이 서로 달라요!';}};
   ex?.addEventListener('input',chk);}}
 el.querySelectorAll('[data-sock]').forEach(b=>{b.onclick=()=>{if(B.state==='charge')return;if(B.fill[b.dataset.sock]){delete B.fill[b.dataset.sock];work();return;}if(B.chipSel!=null)place(b.dataset.sock,B.chipSel);};
  b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();place(b.dataset.sock,+e.dataTransfer.getData('text/plain'));};});
}
// 약점 표시(보기 고르기 페이즈): 몬스터 몸 위에 번호 표식
function weak(){const el=$('#bxWeak');if(!el)return;const ph=B.phases[B.i];
 if(ph?.type!=='choice'||B.info.locked){el.innerHTML='';return;}
 const pos=[[36,28],[64,28],[34,54],[66,54],[50,40]];
 el.innerHTML=B.q.ch.map((_,i)=>`<button style="left:${pos[i][0]}%;top:${pos[i][1]}%" data-wk="${i+1}" class="${B.tried.has(i+1)||B.elim.has(i+1)?'dead':''}" ${B.state!=='strike'?'tabindex="-1"':''}>${N[i]}</button>`).join('');
 el.querySelectorAll('[data-wk]').forEach(b=>b.onclick=()=>{if(B.state!=='strike'){B.state='strike';draw();return;}strike(+b.dataset.wk);});}


// 틀린 값이 어떤 실수에서 나왔나: 원문이면 문제가 아는 오답 보기 설명 → 실수 태그 함수(변주에도) → 자릿수·배수로 짐작
function whyWrong(v,w){
 // 문제 틀의 실수 식(q.traps): 원문이든 숫자를 바꾼 변주든 지금 숫자로 다시 계산해 「그 숫자가 나오는 실수」를 짚는다
 const ph=B.phases[B.i];if(B.q?.traps&&ph?.type==='input'){const vals=ph.vvals||B.q.def||{};
  for(const [e,why] of B.q.traps){let x;try{x=Function(...Object.keys(vals),'"use strict";return ('+e+')')(...Object.values(vals));}catch{continue;}
   if(isFinite(x)&&Math.abs(x-v)<=Math.max(Math.abs(x)*.01,1e-12)&&Math.abs(x-w)>Math.abs(w)*.01){const n=trapName(v,w);return {name:n==='계산 미끄러짐'?'함정 술식':n,note:why};}}}
 if(!B.variant){const wi=B.q.ch.findIndex((c,i)=>{const x=choiceNum(c);return i!==B.q.a-1&&x&&Math.abs(x.v-v)<=Math.abs(x.v)*.01;}),wn=wi>=0&&(B.ex.wrong||{})[wi+1];
  if(wn)return {name:DU()?.traps?.length?DU().traps[B.mistakes%DU().traps.length]:trapName(v,w),note:wn};}
 const m=Judge.matchMistake(B.info.concept,v,w);if(m)return {name:m.name,note:m.note};
 return {name:trapName(v,w),note:trapNote(v,w)};}
// ── 행동
function act(k){
 if(!W||!B||B.state!=='cmd')return;const ph=B.phases[B.i],a=W.actor;
 if(B.info.locked&&!['scan','flee','guard','basics','memo'].includes(k))return;
 SFX.play('select');
 if(k==='flee'){for(const f of W.foes)if(f.pb.mistakes&&!f.solvedOnce)logAnswer(f.k,false,false);return finish('flee');}
 if(k==='scan')return scan();
 if(k==='burst')return burst();
 if(k==='guard'){a.guard=true;if(a.id==='c06'){W.guardUp=Math.max(W.guardUp||1,1.15);W.log.push({t:'필리아 [오일러 기둥 버팀] — 전열 방어 상승!',c:'ok'});}if(a.fx.guardHeal){const h=Math.round(a.maxHp*a.fx.guardHeal);a.hp=Math.min(a.maxHp,a.hp+h);floatParty(a,'+'+h);}W.log.push({t:`${a.name}: 가드`});floatParty(a,'GUARD');return endAction('guard');}
 if(k==='swap')return swapAlly();
 if(k==='pass')return passTo();
 if(k==='memo'){const g=RPG.state(),c=B.info.concept,fresh=!W.memo?.[B.k];if(fresh){if(!(g.hints?.[c]>0))return;g.hints[c]--;(W.memo||(W.memo={}))[B.k]=1;const R=records.hintUsed||(records.hintUsed={});R[B.k]=(R[B.k]||0)+1;save();}
  const cards=[...new Set(B.phases.filter(p=>p.card).map(p=>p.card))].map(id=>cardBy(id)).filter(Boolean);B.state='busy';draw();
  if(!fresh){Hints.toggle();B.state='cmd';return draw();}
  return Hints.show(c,{ex:B.ex,cards,fresh,target:B.info,left:Hints.count(c)}).then(()=>{if(!W||!B)return;B.state='cmd';say('분석 끝 — 애널라이저는 타 버렸지만 보고서는 홀로그램으로 띄워 둘게요.','hit');draw();});}
 if(k==='basics'){B.state='busy';draw();return Basics.open(phaseConcept()).then(r=>{if(!W||!B)return;B.state='cmd';if(r==='done'){B.phaseMiss=0;say('바탕을 다지고 왔어요. 장벽은 그대로예요 — 다시 가 봐요!','hit');}draw();});}
 if(k==='allout')return allOut();
 if(k==='attack'){if(ph.type==='spell'){return bounce();}B.state='attack';B.unit=ph.units?.length===1?ph.units[0]:null;return draw();}
 if(k==='cast')return openHand();
 if(k==='mind'){B.state='mind';return draw();}
 if(k==='write'){B.state='write';B.wt=null;return draw();}
 if(k==='noch'){B.state='noch';B.challenge=B.info.tier==='boss'&&B.stage<2&&!W.foes[W.target].down;return draw();}
 if(k==='judge'){B.state='judge';return draw();}
 if(k==='call'){B.state='call';return draw();}
 if(k==='strike'){B.state='strike';return draw();}
}
// 원터치 고속 바통 터치(⇄ 인계) · 전열 교대(⇄ 교대) — RPG.choice 모달 없이 무대 위 인라인 카드로 즉시 발동(P-4a)
function openQuick(kind,list){if(!list.length)return;B.quick={kind,list,sel:0};B.state='quick';SFX.play('select');draw();
 say(kind==='pass'?'추가 행동을 넘길 동료를 바로 누르거나 [1~3] / ←→ Enter로 골라요!':'교대 투입할 대기 동료를 바로 누르거나 [1~9] / ←→ Enter로 골라요!');}
function closeQuick(){if(!B)return;B.quick=null;const q=$('#bxQuick');if(q){q.hidden=true;q.innerHTML='';}}
function quickDraw(){const q=$('#bxQuick');if(!q)return;
 if(B.state!=='quick'||!B.quick){q.hidden=true;q.innerHTML='';return;}
 const {kind,list,sel}=B.quick,port=id=>typeof RPG!=='undefined'&&RPG.portraitHtml?RPG.portraitHtml(id,'smile','bx-qport'):'';
 const foe=W.foes[W.target],foeEl=foe&&B?.phases?.[B.i]?phaseElem(foe,B.phases[B.i]):null,knownF=foe&&(knownElem(foe)||B?.phases?.[B.i]?.type==='spell');
 q.hidden=false;
 q.innerHTML=`<div class="bx-qbar ${kind}"><header><b>${kind==='pass'?'⇄ BATON TOUCH · 원터치 인계':'⇄ TACTICAL SWAP · 전열 교대'}</b><span>${kind==='pass'?`동료 카드 클릭 또는 1~${list.length} 즉시 인계`:hasBody('c17')?'[자이로 걸음] 차례 소모 없이 즉시 투입!':`대기 동료 선택 · 1~${list.length}`}</span><button type="button" class="bx-qback" data-qback>취소 <kbd>Esc</kbd></button></header>
  <div class="bx-qlist">${list.map((u,i)=>{const wk=knownF&&foeEl&&u.elem===foeEl,bp=kind==='pass'&&(W.actor?.bf?.batonPlus||u.bf?.batonPlus);
   return `<button type="button" class="bx-qcard${i===sel?' on':''}${wk?' wk':''}" data-qi="${i}" style="${u.elem?Elements.vars(u.elem):''}">
    <kbd>${i+1}</kbd><span class="bx-qface">${port(u.id)||`<i>${u.elem?Elements.get(u.elem).hanja:'無'}</i>`}</span>
    <span class="bx-qmeta"><b>${esc(u.name)}</b><small>${u.elem?Elements.get(u.elem).hanja+' · ':''}Lv ${u.lv} · HP ${u.hp}/${u.maxHp}</small>${wk?'<em class="wk">WEAK 적중!</em>':bp?'<em class="bp">바통 증폭 +15%</em>':''}</span></button>`;}).join('')}</div></div>`;
 q.querySelector('[data-qback]')?.addEventListener('click',()=>{closeQuick();B.state='cmd';SFX.play('select');draw();});
 q.querySelectorAll('[data-qi]').forEach(b=>{b.onclick=()=>quickPick(+b.dataset.qi);b.onmouseenter=()=>{if(!B?.quick)return;B.quick.sel=+b.dataset.qi;q.querySelectorAll('[data-qi]').forEach((x,j)=>x.classList.toggle('on',j===B.quick.sel));};});
 if(kind==='pass')document.querySelectorAll('#bxParty [data-ally]').forEach(el=>{const idx=list.findIndex(u=>u.id===el.dataset.ally);if(idx>=0){el.classList.add('qtarget');el.onclick=()=>quickPick(idx);}});}
function quickPick(i){if(!W||!B?.quick)return;const {kind,list}=B.quick,item=list[i];if(!item)return;closeQuick();
 if(kind==='pass'){const to=item.unit,bp=W.actor.bf?.batonPlus||to.bf?.batonPlus;W.log.push({t:`${W.actor.name} → ${to.name} 인계!`});
  if(bp){W.sync=Math.min(100,W.sync+10);W.nextPow=Math.max(W.nextPow||1,1.15);W.log.push({t:`코옵 【바통 증폭】 — ${to.name} 다음 위력 +15% · SYNC +10!`,c:'ok'});}
  W.actor=to;W.passBonus=true;B.state='cmd';B.sel=0;SFX.play('vb_combo');fxCutin(to.id,'BATON TOUCH',`${to.name}, 바통 이어받았어요!`,to.elem||'rul','smile',820);banner('BATON',`${to.name}에게`,700);draw();say(`${to.name}, 받아요! 같은 속성 장벽을 노려요.`,'hit');return;}
 const g=RPG.state(),P=g?.party,id=item.id,cur=W.actor,idx=W.allies.indexOf(cur);if(idx<0||!P){B.state='cmd';return draw();}
 P.members[cur.id].hp=cur.ko?1:cur.hp;const fi=P.front.indexOf(cur.id),bi=P.bench.indexOf(id);if(fi>=0&&bi>=0){P.front[fi]=id;P.bench[bi]=cur.id;}
 const neo=mkAlly(P.members[id],0);neo.ct=cur.ct;W.allies[idx]=neo;W.actor=neo;W.fusions=typeof Bonds!=='undefined'&&Bonds.fusions?Bonds.fusions(W.allies.map(x=>x.id)):[];
 B.state='cmd';B.sel=0;SFX.play('vb_combo');fxCutin(neo.id,'SWAP · 전열 교대',`${neo.name}, 교대 투입!`,neo.elem||'rul','smile',820);
 if(hasBody('c17')){W.log.push({t:`[자이로 걸음] ${cur.name} ⇄ ${neo.name} 무소모 교대!`,c:'ok'});draw();say(`${neo.name} 투입! 자이로 균형기로 차례 소모 없이 바로 행동해요!`,'hit');}
 else{W.log.push({t:`${cur.name} ⇄ ${neo.name} 교대`});endAction('swap');}}
// 대기 동료 교대 — 제8설계도 [자이로 걸음](duel_c17) 완성 시 차례를 소모하지 않는다
function swapAlly(){const g=RPG.state(),P=g?.party,bench=(P?.bench||[]).filter(id=>(P.members[id]?.hp||1)>0);if(!bench.length)return;
 openQuick('swap',bench.map(id=>{const d=Party.def(id),m=P.members[id],st=Party.stats(m);return {id,name:d.name,elem:d.elem,lv:m.lv,hp:m.hp||st.hp,maxHp:st.hp,bf:typeof Bonds!=='undefined'?Bonds.fx(id):{}};}));}
// 연계 인계: 추가 행동을 다른 파티원에게(넘겨받은 쪽 다음 공격 SYNC +10, 코옵 바통 증폭 시 추가 보너스)
function passTo(){const others=W.allies.filter(x=>!x.ko&&x!==W.actor);if(!others.length)return;
 openQuick('pass',others.map(x=>({id:x.id,unit:x,name:x.name,elem:x.elem,lv:x.lv,hp:x.hp,maxHp:x.maxHp,bf:x.bf||{}})));}
// 총공격(P-4b): 페르소나풍 3막 연출(engine/allout.js) → 처치 확정 시 승리 리본 생략 후 Result.show 사선 쓸기 직결
function allOut(){const tg=W.foes.filter(f=>!f.dead),liveA=W.allies.filter(a=>!a.ko),sum=liveA.reduce((s,a)=>s+a.atk,0),ini=W.actor||liveA[0];
 B.state='busy';draw();
 const plan=tg.map(f=>{const d=Math.max(1,Math.round(K.pow*2.2*sum/(f.def*f.defMul)*(.95+Math.random()*.1)));
  const solved=!f.pb.phases.some((_,i)=>!f.pb.broken.has(i));
  const nextHp=f.info.tier==='boss'&&!solved?Math.max(1,f.hp-d):f.hp-d;
  return {f,d,nextHp};});
 const totalDmg=plan.reduce((s,x)=>s+x.d,0),killAll=plan.every(x=>x.nextHp<=0)&&!W.duel?.multi;
 const applyHits=()=>{for(const {f,d,nextHp} of plan){f.hp=nextHp;f.down=false;floatAt(f,String(d),'crit');fxClass(monSel(f),'hit');impact(f,2.2+Math.min(1.2,d/f.maxHp*2));checkStrip(f);}
  W.sync=Math.min(100,W.sync+15);W.log.push({t:`총공격! 총합 ${totalDmg}`,c:'ok'});
  for(const {f} of plan)if(f.hp<=0)kill(f);};
 if(typeof AllOut!=='undefined'&&AllOut.play){
  AllOut.play({host:$('.bx'),allies:liveA,actor:ini,bg:bgOf(),totalDmg,killAll}).then(()=>{if(!W)return;
   applyHits();
   if(killAll&&W.foes.every(f=>f.dead))return AllOut.handoffResult(()=>victory({fromAllOut:true,mvpUnit:ini}));
   AllOut.clear();draw();endAction('allout');});
  return;}
 SFX.play('allout');fxAllOutCutin();banner('ALL-OUT ATTACK','총공격!',1100).then(()=>{if(!W)return;applyHits();setTimeout(()=>{if(!W)return;draw();endAction('allout');},700);});}

// ── 맞힘: list = 이번에 깨지는 장벽 번호들(기본은 지금 장벽 하나). 위력 = 깬 단계 수
function hit(t,list){
 const kind={charge:'cast',circle:'cast',mind:'mind',noch:'noch',strike:'strike',judge:'judge',attack:'attack',write:'write'}[B.state]||'cast';
 list=list||[B.state==='charge'?B.cur:B.i];const first=B.phaseMiss===0,f=B.foe,a=W.actor,isBoss=f.info.tier==='boss';
 const bel=list.map(i=>phaseElem(f,B.phases[i])),ce=a.elem,weak=unl('knockdown')&&!!ce&&first&&bel.includes(ce);
 const cid=B.spec?.card?.concept||B.info.concept,arte=Elements.arte(cid);
 for(const x of list)B.broken.add(x);B.turns++;
 const left=B.phases.findIndex((_,x)=>!B.broken.has(x)),last=left<0;
 const prevEl=f.lastElem;let react=null,rmul=1,trigFu=null;const pickFu=(x,y)=>{const fu=W?.fusions?.find(z=>z.pair.includes(x)&&z.pair.includes(y));if(fu)trigFu=fu;return !!fu;};
 if(ce){if(prevEl&&prevEl!==ce)react=prevEl==='rul'?RUL_REACT:REACT[prevEl+'>'+ce]||null;f.lastElem=ce;}
 if(react){W.lastReact=true;const [rname,,eff,v]=react;
  if(eff==='dmg')rmul=(rname==='열응력'&&pickFu('c04','c07'))?2.0:v;
  else if(eff==='def')f.defMul*=(rname==='열충격'&&pickFu('c07','c10'))?.55:v;
  else if(eff==='speed')W.speedUp=v;else if(eff==='crit')W.nextCrit=true;else if(eff==='guardup')W.guardUp=v;else if(eff==='pow')W.nextPow=v;
  if((rname==='담금질'||rname==='가공 경화')&&pickFu('c13','c15')){W.guardUp=Math.max(W.guardUp||1,1.2);a.buff={mul:1.15,turns:2};}
  if((ce==='fire'||ce==='water'||prevEl==='fire'||prevEl==='water')&&hasAlly('c09'))rmul*=1.25;
  const rs=W.allies.reduce((s,x)=>s+(!x.ko?x.bf?.reactSync||0:0),0);if(rs)W.sync=Math.min(100,W.sync+rs);
  const rd=records.reactions||(records.reactions={});rd[rname]=(rd[rname]||0)+1;save();}
 const crit=first||W.nextCrit;if(W.nextCrit)W.nextCrit=false;
 if(react&&W.reactMul){rmul*=W.reactMul;W.reactMul=0;}if(react&&hasRelic('r_catalyst'))rmul*=1.25;
 const direct=B.noch||(kind==='attack'&&!!B.phases[list[0]]?.drill),reso=unl('musul')&&direct&&a.id!=='sangcheol';if(reso){rmul*=K.reso;W.reso=0;}
 // 율령 고유 패시브 · 코옵 어빌리티 · 설계도 · 법칙 융합 보정
 if(a.id==='rul01'&&ce==='rul'){rmul*=1.08;if(!a._rulFocus){a._rulFocus=1;W.focus=(W.focus||0)+1;}}
 if(a.id==='c07'&&(react||prevEl==='fire'))rmul*=1.2;
 if(a.id==='c12')rmul*=1.12;
 if(a.id==='c15'||(hasAlly('c15')&&(ce==='forge'||ce==='fire')))rmul*=a.id==='c15'?1.15:1.08;
 if(a.id==='c16'&&first)rmul*=1.18;
 if(W.opts?.first&&!W._zairaUsed&&hasAlly('c17')){W._zairaUsed=1;rmul*=1.25;}
 if((direct||reso)&&pickFu('rul01','c16'))rmul*=1.15;
 if(kind==='write'&&hasBody('c15'))rmul*=1.1;
 if(B.spec?.card?.compound||kind==='write'){const fp=W.allies.reduce((s,x)=>s+(!x.ko?x.bf?.forgePow||0:0),0);if(fp)rmul*=1+fp;}
 if(weak){const fuA=W.allies.find(x=>x!==a&&!x.ko&&x.bf?.followUp);if(fuA){rmul*=1+fuA.bf.followUp;W.log.push({t:`코옵 추격 — ${fuA.name}!`,c:'ok'});}}
 // 상철의 무술이 들어가면 공명 충전(율령이 함께 있을 때) — 다음 율령 차례에 술식공명
 const charged=unl('musul')&&direct&&a.id==='sangcheol'&&!W.reso&&W.allies.some(x=>x.id!=='sangcheol'&&!x.ko)&&W.foes.some(x=>!x.dead&&(x!==f||!last||f.hp-1>0));if(charged){W.reso=1;W.log.push({t:'공명 충전 — 율령이 술식공명을 쏠 수 있다',c:'ok'});const g=RPG.state?.();if(g?.storyMode&&!W.arena&&!(g.flags?.tutReso)){g.flags.tutReso=1;t+=' — 주인님의 【무술】 파동으로 『공명(共鳴)』이 충전됐어요! 다음 동료 차례에 필살기 【✧ 술식공명】을 쏠 수 있어요!';}}
 const use=B.spec?.card?.id?cardUse(B.spec.card.id):1;   // 같은 공식을 많이 쓸수록 숙달(최대 +30%)
 const cb=W.allies.reduce((s,x)=>s+(!x.ko?x.bf?.critBonus||0:0),0),cp=W.allies.reduce((s,x)=>s+(!x.ko?x.bf?.chainPow||0:0),0);
 const critMul=crit?K.crit*(hasRelic('r_vernier')?1.15:1)*(hasAlly('c13')?1.1:1)*(1+cb)*(first&&/^(torsion|shaft|gear|belt-chain|power|friction-drive)$/.test(cid)&&pickFu('c05','c19')?1.2:1):1;
 const foeGuard=f.guard&&a.id!=='c12'?1.5:1;
 const pow=list.length*(B.noch?1.2:1),dmg=Math.max(1,Math.round(K.pow*pow*(a.atk*(a.buff?.mul||1)/(f.def*f.defMul*foeGuard))*(weak?K.weak:1)*critMul*(1+(K.chain+(hasRelic('r_flywheel')?.05:0)+cp)*W.chain)*rmul*(W.nextPow||1)*use*(a.fx?.elem&&a.fx.elem===ce?1.15:1)*(.95+Math.random()*.1)));
 W.nextPow=1;f.hp=isBoss&&!last?Math.max(1,f.hp-dmg):f.hp-dmg;
 if(weak&&a.id==='c05')f.defMul*=.9;   // 토르카 [전단 비틀림]: 약점 적중 시 방어 삭감
 if(weak&&a.bf?.weakDef)f.defMul*=1-a.bf.weakDef;   // 코옵 약점 방어 삭감
 if(ce==='wind'&&W.chain>=1&&pickFu('c17','c18'))f.ct+=K.turn/f.spd*.3;   // 자이라×레조나 [음속 공진 폭풍]
 // WEAK → 넉다운(잡몹·네임드) / 흔들림 게이지(보스)
 let downNow=false;
 if(weak){f.weakN++;const dx=records.dex?.[f.k];if(dx&&!dx.weak){dx.weak=1;save();}
  if(isBoss){const bg=!W._coopGauge&&W.allies.some(x=>!x.ko&&x.bf?.bossGauge)?(W._coopGauge=1):0;const gCut=(react?.[2]==='gauge'?react[3]:1)+(a.id==='c18'?1:0)+(reso&&ce==='water'&&pickFu('c11','c14')?1:0)+bg;f.gauge-=gCut;if(f.gauge<=0){f.gauge=0;f.down=true;downNow=true;}}else{f.down=true;downNow=true;}}
 else if(unl('knockdown')&&isBoss&&(react?.[2]==='gauge'||(reso&&ce==='water'&&pickFu('c11','c14')))){f.gauge=Math.max(0,f.gauge-1);if(!f.gauge){f.down=true;downNow=true;}}
 if(unl('musul')){if(first)W.sync=Math.min(100,W.sync+Math.round((weak?20:12)*list.length*(weak&&hasBody('c07')?1.25:1)));if(direct&&a.id==='sangcheol'){const ms=W.allies.reduce((s,x)=>s+(!x.ko?x.bf?.musulSync||0:0),0);if(ms)W.sync=Math.min(100,W.sync+ms);}if(W.passBonus){W.sync=Math.min(100,W.sync+10);W.passBonus=false;}}
 W.log.push({t:`${a.name}: ${t}`,c:'ok'});SFX.play(weak&&W.chain>=2?'vb_purify':list.length>1||weak?'vb_combo':'vb_break');
 const sp=B.phases[list[0]].type==='spell';fxBeam(sp);
 if(trigFu){W.log.push({t:`법칙 융합 발동 — 【${trigFu.name}】!`,c:'ok'});fxFusionShowtime(trigFu);}
 else if(reso)fxCutin(a.id,'RESONANCE · 술식공명',`상철의 무술 × ${Elements.get(ce).hanja} ${arte}!`,ce||f.info.elem,'serious',960,true);
 else if(B.noch)fxCutin(a.id,'NO-SPELL · 무술(無術)',`${arte} — 장벽째 꿰뚫는다!`,ce||f.info.elem,'serious',960,true);
 else if(weak||list.length>1)fxCutin(a.id,weak?(downNow?'WEAK · BREAK!':'WEAK HIT!'):`CHAIN ×${list.length}`,`${Elements.get(ce||f.info.elem).hanja} · ${arte}!`,ce||f.info.elem,'smile',860);
 if(W.duel)LawArt.face($('#bxMon'),last?'hurt':'angry',1400);
 setTimeout(()=>{if(!W)return;fxClass(monSel(f),'hit');impact(f,.5+Math.min(2.6,dmg/f.maxHp*3)+(weak?.4:0)+(crit?.2:0)+(list.length>1?.3:0)+(last?.3:0));floatAt(f,`${Elements.get(ce||f.info.elem).hanja} ${arte}`,'arte');
  const xe=ce||f.info.elem,G=Elements.get(xe).glow;SFX.play('el_'+xe);
  if(f.hp<0&&-f.hp>=f.maxHp*.3){SFX.play('overkill');setTimeout(()=>floatAt(f,'OVERKILL','weak'),380);}
  if(ce&&typeof TransFX!=='undefined'){const q=foeXY(f);if(q)TransFX.strike(q.fx,q.x,q.y,ce,{size:q.w,weak});}   // 속성 궤적 + 입자(engine/transfx.js), 이어서 터짐
  if(ce)fxArt(f,'fx_el_'+ce,{k:1.6,ms:700,op:.95,r1:6,delay:110});else fxArt(f,'fx_impact',{k:1.3,ms:520,cls:'pop',color:G});
  if(sp)fxArt(f,'fx_barrier_break',{k:1.4,ms:620,color:G,delay:90,op:.85});
  if(weak)fxArt(f,'fx_weak',{k:2,ms:620,cls:'pop',color:G,delay:150,r1:12});
  checkStrip(f);
  setTimeout(()=>floatAt(f,(list.length>1?`${list.length}연쇄 `:'')+dmg,crit||weak?'crit':'dmg'),120);
  if(weak)setTimeout(()=>{SFX.play('weak');floatAt(f,downNow?'WEAK! DOWN':'WEAK!','weak');},260);
  if(charged)setTimeout(()=>floatParty(a,'共鳴 充電'),300);
  if(react)setTimeout(()=>{floatAt(f,react[0],'reso');say(`${react[0]} — ${react[1]}`,'hit');},420);},sp?380:120);
 B.i=last?B.phases.length:left;B.cur=null;B.spec=null;B.wt=null;B.focusIn=null;B.phaseMiss=0;B.state='busy';B.fill={};B.card=null;B.tried=new Set();B.elim=new Set();B.convert=null;closeHand();
 if(last)solved(f,B);
 draw();
 setTimeout(()=>{if(!W)return;
  if(f.hp<=0)kill(f);
  else if(last){recast(f);}
  if(!react){const nx=B.foe===f&&!f.dead?spellLeft().filter(ready):[];say(t+(nx.length?` 다음 — ${nx.map(x=>B.phases[x].say).join(' · ')}`:''),'hit');}
  endAction(kind,{more:weak&&W.foes.some(x=>!x.dead)});},sp?1100:800);
}
// 문제를 처음(원문으로) 끝까지 풀었다: 학습 기록·숙련도·랭크(배틀-설계 §2-3·§4-7)
function solved(f,pb){if(f.solvedOnce||pb.variant)return;f.solvedOnce=true;const g=RPG.state(),first=pb.mistakes===0;
 const basic=pb.phases.length,turns=Math.max(1,pb.turns),comp=Math.min(2,basic/turns),mult=Math.round((first?1.5:1)*comp*100)/100;
 f.first=first;f.mult=mult;f.had=f.k in g.defeated;if(!f.had&&!W.arena)g.defeated[f.k]=mult;logAnswer(f.k,true,first);
 const d=(records.dex||{})[f.k];if(d){d.best=Math.min(d.best||99,turns);save();}
 W.events.push(...Mastery.win(f.info.concept,{first,mistakes:pb.mistakes,noch:pb.noch,challenge:pb.challenge}));
 if(first&&typeof Codex!=='undefined'){const o=Codex.overcome(f.info.concept);if(o.length)W.events.push({t:'skill',msg:`실수 극복 — 「${o.join('」「')}」를 이번엔 피했다`});}}
function kill(f){if(f.dead)return;f.dead=true;f.down=false;f.hp=0;RPG.dex(f.k,'beat');
 W.exp+=Math.round(f.info.lv*(f.first?1.5:1)*(1+.1*f.weakN)*1.6);W.money+=Math.round(f.info.lv*3);SFX.play('vb_ko');
 fxArt(f,'fx_finisher',{k:f.info.tier==='boss'?3:2.2,ms:780,cls:'pop',color:'#ffe6a8',r1:20});foesDraw();const el=document.querySelector(monSel(f));el?.classList.add('dead');W.log.push({t:`${f.info.mname||f.info.cname} 조율 완료!`,c:'ok'});
 if(!W.foes[W.target]||W.foes[W.target].dead){const i=W.foes.findIndex(x=>!x.dead);if(i>=0){W.target=i;B=W.foes[i].pb;}}}
// 재영창: 문제를 다 풀었는데 HP가 남았다 → 숫자를 바꾼 변주로 다시 두른다(바꿀 수 없으면 같은 술식)
function recast(f){const pb=problem(f.k,{},true);pb.foe=f;pb.stage=f.pb.stage;f.pb=pb;if(W.foes[W.target]===f)B=pb;
 banner('재영창',`${f.info.cname} — HP ${Math.round(f.hp)} 남음`,900);W.log.push({t:`${f.info.cname}: 재영창 — ${pb.phases.some(p=>p.type==='spell')||pb.vtext?'숫자를 바꿔':'같은 술식을'} 다시 둘렀다`,c:'bad'});}

function hurt(scale,name,t,minor){
 B.mistakes++;B.phaseMiss++;const f=B.foe,a=W.actor;
 if(typeof Codex!=='undefined')Codex.hit(name,B.info.concept,t);   // 실수 도감
 const safe=B.state==='noch'&&f.down;const dmg=safe?0:allyHit(a,f.atk*scale*.9);
 W.log.push({t:safe?`${name} — 넉다운 중이라 반격 없음`:`함정 기술 「${name}」 → ${a.name} −${dmg}`,c:'bad'});
 const prev=B.state;B.state='busy';SFX.play('wrong');if(W.duel)LawArt.face($('#bxMon'),'smug',1600);if(!safe)fxClass(monSel(f),'lunge');
 if(!safe)setTimeout(()=>{fxClass('.bx','hurt');hurtFx(scale);floatParty(a,'-'+dmg);},260);
 banner('함정 기술',name,1000).then(()=>{if(!W)return;
  if(checkLose())return;
  if(minor&&!a.ko){B.state=['circle','charge','attack','judge','strike','mind','noch','write'].includes(prev)?prev:'cmd';draw();return say(t,'hurt');}
  if(resoTurn()&&(prev==='noch'||(prev==='attack'&&B.phases[B.i]?.drill)))W.reso=0;   // 빗나간 술식공명도 충전을 쓴다
  B.state='cmd';say(t,'hurt');endAction(prev==='noch'?'noch':'cast');});
 draw();
}
function arenaOut(){B.state='done';$('.bx').dataset.st='done';$('#bxWork').className='bx-pop show p-win';$('#bxWork').innerHTML=`<div class="bx-win lose"><small>TRAINING OVER</small><h3>상철이 쓰러졌어요</h3><p>훈련장이라 잃는 건 없어요. 풀이 기록과 도감은 남아요.</p><button class="bx-go" data-back>돌아가기 ▶</button></div>`;$('#bxWork [data-back]').onclick=()=>finish('lose');}
function back(){if(B.state==='quick'){closeQuick();B.state='cmd';draw();return;}if(B.spec?.free&&B.state==='charge'){B.state='circle';return work();}if(B.spec?.free&&B.state==='circle'){B.spec=null;B.state='cmd';return openHand();}if(B.state==='write'&&B.wt!=null){B.wt=null;return work();}if(B.spec?.write&&(B.state==='charge')){B.spec=null;B.fill={};B.state='write';return work();}if(B.state==='circle'||B.state==='charge'){B.fill={};B.chipSel=null;B.card=null;B.state='cmd';return openHand();}B.state='cmd';closeHand();draw();}
function bounce(){SFX.play('thud');fxClass('#bxMon','barrier');floatText('BLOCKED','block');say('술식 장벽에 튕겨 나갔어요! 식을 세워야 하는 장벽이에요 — 【영창】으로 깨요.');}
// 패: 필요한 카드 + 헷갈리는 카드 + 같은 개념 카드 + 마도서 카드 = 5장
function openHand(){
 if(freeLike())return openFreeHand();
 const rd=spellLeft().filter(ready),ph=B.phases[rd[0]],need=cardBy(ph.card),own=RPG.cards().filter(c=>(c.type==='spell'||c.type==='convert')&&!c.compound);
 B.comp=compounds();
 const pool=new Set([...B.comp.slice(0,2).map(x=>x.card.id),...rd.slice(0,3).map(i=>B.phases[i].card)]);for(const d of need.decoy||[])if(RPG.hasCard(d)&&pool.size<4)pool.add(d);
 for(const c of own)if(pool.size<4&&c.concept===need.concept&&c.id!==need.id)pool.add(c.id);
 const rest=own.filter(c=>!pool.has(c.id));while(pool.size<5&&rest.length)pool.add(rest.splice(Math.floor(Math.random()*rest.length),1)[0].id);
 B.hand=[...pool].sort(()=>Math.random()-.5).map(id=>cardBy(id)||Forge.card(id));B.state='hand';draw();
 const h=$('#bxHand');h.hidden=false;SFX.play('card');
 h.innerHTML=`<p><b>마도서가 열렸다</b> — 깰 수 있는 장벽: ${esc(rd.map(i=>B.phases[i].say).join(' · '))} — 어느 술식으로? <small>1~${B.hand.length} · Esc 닫기</small></p><div class="bx-fan">${B.hand.map((c,i)=>`<button class="bx-card framed u tg g-${rankOf(c).toLowerCase()} cf-${frameKey(c)}${B.hint===c.id?' hint':''}${c.compound?' compound':''}" style="--i:${i};--n:${B.hand.length};${Elements.vars(Elements.ofCard(c))};--frame:${grFrame(c)}" data-h="${i}"><small>${i+1}</small>${spBody(c,esc(c.compound?'합성':c.type==='convert'?'변환':'술식'))}</button>`).join('')}</div>`;
 h.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>chooseCard(+b.dataset.h));
}
const freeLike=()=>{const ph=B.phases[B.i];return ph?.type==='free'||(ph?.type==='input'&&ph.drill);};
// 연습 문제 잡몹의 영창 카드: 문제의 값(이름·단위)과 답 단위로 맞는 공식 카드를 찾는다 — 구할 기호의 물리량 = 답 단위의 물리량,
//  나머지 기호마다 같은 물리량의 값 하나씩, 계산 결과 = 답. 마도서에 없더라도 문제 본문에 그 식이 적혀 있으면 「문제 속 술식」으로 빌려 쓴다
let UQ=null;const uq=u=>{if(!UQ){UQ={};for(const c of window.CARDS||[])for(const v of Object.values(c.sym||{}))if(v.unit&&v.q&&!UQ[v.unit])UQ[v.unit]=v.q;}return UQ[String(u||'').trim()]||null;};
function drillVals(ph){const vals=ph.vvals||{};return (B.ex?.given||[]).map(g=>{const t=String(g[1]||'').replace(/\{(\w+)\}/g,(m,n)=>n in vals?String(vals[n]):m),m=t.replace(/,/g,'').match(/^\s*(-?\d+(?:\.\d+)?)\s*(.*)$/);return m?{v:+m[1],q:uq(m[2])}:null;}).filter(x=>x&&x.q);}
function canMake(c,gv,val,unit){const S=c.sym||{},tq=uq(unit);if(!tq||!isFinite(val))return false;
 for(const t of Object.keys(S)){if(S[t].q!==tq)continue;const o=Object.keys(S).filter(x=>x!==t);if(o.length>gv.length||o.length>4)continue;
  const go=(i,used,kn)=>{if(i===o.length){let v;try{v=t===c.lhs?Spell.evaluate(Spell.parse(c.rhs),kn):Spell.solve(c,t,kn);}catch(e){return false;}return isFinite(v)&&close(v,val,.01);}
   for(let j=0;j<gv.length;j++)if(!used.has(j)&&gv[j].q===S[o[i]].q){used.add(j);const ok=go(i+1,used,{...kn,[o[i]]:gv[j].v});used.delete(j);if(ok)return true;}return false;};
  if(go(0,new Set(),{}))return true;}return false;}
function drillCards(ph){if(ph._dc)return ph._dc;const gv=drillVals(ph),own=RPG.cards().filter(c=>c.type==='spell'&&c.lhs&&!c.compound),ids=new Set(own.map(c=>c.id));
 const text=String(ph.vtext||B.q?.q||'').replace(/\s+/g,'');
 const mine=own.filter(c=>canMake(c,gv,ph.val,ph.unit));
 const lent=(window.CARDS||[]).filter(c=>c.type==='spell'&&c.lhs&&!c.compound&&!ids.has(c.id)&&text.includes((c.sym?.[c.lhs]?.label||c.lhs)+'=')&&canMake(c,gv,ph.val,ph.unit)).map(c=>({...c,lent:true}));
 return ph._dc={mine,lent,all:[...mine,...lent]};}
function openFreeHand(){const ph=B.phases[B.i],own=RPG.cards().filter(c=>c.type==='spell'&&c.lhs&&!c.compound);
 const mine=ph.drill?drillCards(ph).all:own.filter(c=>c.concept===ph.concept);
 const pre=(CON()[ph.concept]?.pre||[]),near=own.filter(c=>pre.includes(c.concept));
 const pool=[...new Set([...mine.slice(0,4),...near.slice(0,2)].map(c=>c.id))];const rest=own.filter(c=>!pool.includes(c.id));while(pool.length<5&&rest.length)pool.push(rest.splice(Math.floor(Math.random()*rest.length),1)[0].id);
 if(!mine.length){B.state='cmd';draw();return say('이 문제를 풀 공식 카드가 마도서에 없어요. 그 개념을 각인한 뒤에 와요 — 지금은 【무술】로 답을 바로 적을 수 있어요.');}
 B.hand=pool.sort(()=>Math.random()-.5).map(id=>mine.find(c=>c.id===id)||cardBy(id));B.state='hand';draw();
 const h=$('#bxHand');h.hidden=false;SFX.play('card');
 h.innerHTML=`<p><b>마도서가 열렸다</b> — 이 문제를 풀 공식은? 고른 뒤 값을 넣어 조립해요. <small>1~${B.hand.length} · Esc 닫기</small></p><div class="bx-fan">${B.hand.map((c,i)=>`<button class="bx-card framed u tg g-${rankOf(c).toLowerCase()} cf-${frameKey(c)}${B.hint===c.id?' hint':''}" style="--i:${i};--n:${B.hand.length};${Elements.vars(Elements.ofCard(c))};--frame:${grFrame(c)}" data-h="${i}"><small>${i+1}</small>${spBody(c,c.lent?'문제 속 술식':'술식')}</button>`).join('')}</div>`;
 h.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>chooseCard(+b.dataset.h));}
function closeHand(){const h=$('#bxHand');if(h){h.hidden=true;h.innerHTML='';}B.hand=null;}
function chooseCard(i){
 const c=B.hand[i];closeHand();B.hint=null;
 if(freeLike()){B.spec={free:true,card:c,target:c.lhs,known:{}};B.state='circle';SFX.play('vb_go');draw();return say(`「${c.name}」 — 구할 것을 정하고, 기호 칸에 값을 넣어 조립해요. 단위는 카드 칸에 맞춰요.`);}
 if(c.compound){const m=(B.comp||[]).find(x=>x.card.id===c.id);if(!m){B.state='cmd';draw();return say(`「${c.name}」로 접을 사슬이 지금은 열려 있지 않아요.`);}
  B.spec=m.spec;B.cur=m.spec.chain[m.spec.chain.length-1];B.fill={};B.chipSel=null;B.state='circle';SFX.play('vb_go');draw();return say(`합성 술식 「${c.name}」 — ${m.spec.chain.length}겹을 한 번에 깰 술식진이에요. 값 조각을 끼워요.`);}
 const j=spellLeft().find(x=>B.phases[x].card===c.id&&ready(x));
 if(j==null){B.state='cmd';if(spellLeft().some(x=>B.phases[x].card===c.id)){draw();return say(`「${c.name}」에 넣을 값이 아직 없어요. 그 값을 만드는 앞 장벽부터 깨요.`);}
  return hurt(.5,'불협화음',`「${c.name}」는 지금 깰 수 있는 장벽의 술식이 아니에요.`,true);}
 B.cur=j;B.card=c.id;B.spec=basicSpec(c,j);B.fill={};B.chipSel=null;B.state='circle';SFX.play('vb_go');draw();
 say(`「${c.name}」 술식진을 폈어요. 값 조각을 기호 자리에 끼워 영창을 완성해요.`);
}
// 값 조각을 기호 자리에: 맞는 값이면 끼워지고, 다 차면 충전 단계(계산기로 결과)
function place(s,ci){
 const sp=B.spec,x=sp.socks.find(y=>y.key===s),ch=B.chips[ci];if(!ch||!x)return;B.chipSel=null;
 if(ch.disg){B.convert={s,ci};return work();}
 if(!close(ch.v,x.val,1e-4)){work();return hurt(.4,'오배치',`${fmt(ch.v)} ${ch.u||''}는 ${x.label}(${x.name}) 자리가 아니에요. 단위와 접두어까지 맞는 조각을 골라요.`,true);}
 B.fill[s]=ch;SFX.play('stamp');
 if(sp.socks.every(y=>B.fill[y.key]!=null)){B.state='charge';SFX.play('vb_combo');say('영창 조립 완료! 이제 계산기로 결과를 구해 발동해요.');}
 work();
}
// 이 보스에서 쓸 수 있는 합성 카드: 사슬이 들어맞고(구조), 사슬 밖 재료가 갖춰졌고, 이 문제 값에서도 식이 맞는 것
function compounds(){const out=[];
 for(const c of Forge.cards()){const m=Forge.match(B.phases,c.recipe,x=>!B.broken.has(x));if(!m)continue;const chain=[...m.map];
  if(!chain.every(x=>(B.phases[x].deps||[]).every(d=>chain.includes(d)||B.broken.has(d))))continue;
  const base={};c.recipe.free.forEach(f=>base[f.key]=B.phases[m.map[f.step]].known[f.sym]);if(!Forge.verify(c.recipe,c.rhs,base).ok)continue;
  out.push({card:c,spec:specOf(c,m.P,chain,c.recipe.free.map(f=>({key:f.key,label:f.label,name:f.name,unit:f.unit,val:base[f.key],get:C=>C.known[m.map[f.step]][f.sym]})))});}
 return out;}
function submit(raw){
 const v=parseNum(raw);if(v==null){toast('숫자로 입력해 주세요 (예: 12.5, 3.2e3)');return;}
 if(B.state==='mind')return mind(v);
 if(B.state==='noch')return noch(v);
 if(B.state==='charge')return cast(v);
 const ph=B.phases[B.i];
 if(ph.type==='input'){
  if(ph.units.length>1&&!B.unit){toast('단위도 골라 주세요');return;}
  const okV=close(v,ph.val,.01),okU=!ph.units.length||B.unit===ph.unit;
  if(okV&&okU)return hit(`명중! ${fmt(ph.val)} ${ph.unit}`);
  if(okV&&!okU)return hurt(1,'접두어 착시',`숫자는 맞는데 단위가 ${B.unit}이에요. ${ph.unit}로 읽어야 해요.`);
 {const y=whyWrong(v,ph.val);return hurt(1,y.name,`${fmt(v)}는 아니에요. ${y.note}`);}}
 {const y=whyWrong(v,ph.val);return hurt(1,y.name,`${fmt(v)}는 아니에요. ${y.note}`);}
}
// 문자 보스의 입력(식): 발동·암산·무영창
function submitSym(expr){if(!expr){toast('식을 적어 주세요');return;}
 if(B.state==='charge'){const sp=B.spec,r=symCheck(expr,sp.getVal);if(!r.ok)return hurt(1,'계산 미끄러짐',r.why);
  let msg=`발동! ${sp.tLabel} = ${expr}`;
  if(sp.write&&sp.chain.length>=2&&!Forge.has(sp.write.r)&&!W.arena){const fc=Forge.forge({...sp.write.r,base:undefined},sp.write.expr,B.info.concept,'battle');msg+=` — 자작 영창 「${fc.name}」이(가) 마도서에 새겨졌어요!`;W.forged=fc.name;}
  return hit(msg,sp.chain);}
 if(B.state==='mind'){const fs=answerWall(),P=spellLeft().find(i=>i!==fs&&symCheck(expr,C=>C.val[i]).ok);
  if(P==null){if(symCheck(expr,C=>C.fin).ok)return say('그건 약점(답) 식 자체예요 — 【무술】(율령은 공명 충전이 있을 때 【술식공명】)로 쳐요.');return hurt(1.2,'오산','그 식은 남은 장벽 어느 것과도 맞지 않아요.');}
  return hit(`암산 돌파! ${B.phases[P].say} → ${expr}`,mindSet(P));}
 if(B.state==='noch'){const r=symCheck(expr,C=>C.fin);if(r.ok){B.noch=true;return hit(`${directName()}! 약점 = ${expr}`,B.phases.map((p,i)=>i).filter(i=>!B.broken.has(i)));}
  return hurt(B.stage>=2?1.5:2.5,'무술 역류',r.why+' 막히면 장벽을 하나씩 깨는 기본 경로로 돌아가도 돼요.');}
}
// 발동(술식진이 다 찼을 때): 값이 맞으면 사슬 전체를 깬다. 자작 영창이 두 장 이상을 접었으면 마도서에 새긴다
function cast(v){const sp=B.spec;
 if(sp?.free)return freeCast(v);
 if(!close(v,sp.val,.01)){const y=whyWrong(v,sp.val);return hurt(1,y.name,`${fmt(v)}는 아니에요. ${y.note}`);}
 B.chips.push({v:sp.val,u:sp.unit,from:'calc'});
 let msg=`발동! ${sp.tLabel} = ${fmt(sp.val)} ${sp.unit}`;
 if(sp.write&&sp.chain.length>=2&&!Forge.has(sp.write.r)&&!W.arena){const fc=Forge.forge({...sp.write.r,base:undefined},sp.write.expr,B.info.concept,'battle');msg+=` — 자작 영창 「${fc.name}」이(가) 마도서에 새겨졌어요!`;W.forged=fc.name;}
 return hit(msg,sp.chain);
}
// 진명 부르기(진명 틀 잡몹): 맞으면 봉인, 틀리면 그 이름이 무엇의 이름인지 짚는다
function call(n){const ph=B.phases[B.i];if(B.tried.has(n)||B.elim.has(n))return;if(n===ph.a)return hit(`진명 봉인! 「${ph.ch[n-1]}」${ph.note?' — '+ph.note:''}`);B.tried.add(n);return hurt(1,'거짓 이름',ph.why?.[n]||'그 이름이 아니에요.');}
function judge(o){const ph=B.phases[B.i];if(o===ph.truth)return hit(`${o?'공명':'반박'} 성공! ${ph.note||''}`);return hurt(1,'거짓 진술',`${ph.truth?'옳은':'틀린'} 진술이었어요. ${ph.note||''}`);}
function strike(n){if(B.tried.has(n)||B.elim.has(n))return;if(n===B.q.a)return hit('약점 명중!');B.tried.add(n);const w=(B.ex.wrong||{})[n];return hurt(1,DU()?.traps?.length?DU().traps[B.mistakes%DU().traps.length]:'가짜 약점',w||'그곳은 약점이 아니었어요. 【분석】으로 단서를 다시 봐요.');}
// 단위 위장된 조각을 끼울 때: 그 장벽 단위로 바꿔 적은 값이 진짜 값과 맞아야 끼워진다
function convert(raw){const v=parseNum(raw),cv=B.convert,ch=cv&&B.chips[cv.ci];if(v==null||!ch){toast('숫자로 적어 주세요');return;}
 if(close(v,ch.v,2e-3)){const s=cv.s;ch.disg=null;B.convert=null;SFX.play('stamp');if(hasRelic('r_ruler'))W.sync=Math.min(100,W.sync+15);say('위장을 벗겼어요!','hit');return place(s,cv.ci);}
 const T=TRAPS.find(t=>t.id===ch.disg.trap)||TRAPS[0];B.convert=null;work();return hurt(.5,T.name,`${fmt(v)}가 아니에요. ${fmt(ch.disg.v)} ${ch.disg.u}${ch.disg.tag?' ('+ch.disg.tag+')':''}를 원래 값으로 되돌려요. ${T.hint}`,true);}
// 경로 도우미: 남은 술식 장벽, 재료가 갖춰졌나, 약점(마지막 술식) 장벽
function spellLeft(){return B.phases.map((p,i)=>i).filter(i=>B.phases[i].type==='spell'&&!B.broken.has(i));}
function ready(i){return (B.phases[i].deps||[]).every(d=>B.broken.has(d));}
function finalSpell(){let f=-1;B.phases.forEach((p,i)=>{if(p.type==='spell')f=i;});return f;}
// 답이 곧 장벽 하나의 값이면 그 장벽(암산 대상에서 뺀다 — 그건 무영창). 답이 식(R1+R2, P/1000 …)이면 -1
function answerWall(){const A=B.phases[B.phases.length-1].ans;return A?B.phases.findIndex(p=>p.type==='spell'&&p.as===A.expr):-1;}
function nochOK(){const A=B.phases[B.phases.length-1].ans;return B.info.tier==='boss'&&finalSpell()>=0&&A&&isFinite(A.val)&&B.i<B.phases.length;}
// 암산: 값 하나로 장벽 P + 그것만 받치던 앞 장벽(다른 남은 장벽이 쓰지 않는 것)
function mind(v){
 const fs=answerWall(),P=spellLeft().find(i=>i!==fs&&close(v,B.phases[i].val,.005));
 if(P==null){const A=B.phases[B.phases.length-1].ans;if(A&&close(v,A.val,.01)){return say('그건 약점 값(답) 자체예요 — 【무술】(율령은 공명 충전이 있을 때 【술식공명】)로 쳐요.');}
  return hurt(1.2,'오산',`${fmt(v)}는 남은 장벽 어느 값과도 맞지 않아요. 단위는 그 장벽의 단위로 적어요.`);}
 B.chips.push({v:B.phases[P].val,u:B.phases[P].unit||'',from:'mind'});
 return hit(`암산 돌파! ${B.phases[P].say} → ${fmt(B.phases[P].val)} ${B.phases[P].unit||''}`,mindSet(P));
}
// 장벽 P와, P만 받치던(다른 남은 장벽이 쓰지 않는) 앞 장벽들
function mindSet(P){const brk=new Set([P]);let grew=true;
 while(grew){grew=false;for(const a of spellLeft()){if(brk.has(a))continue;const users=B.phases.map((p,i)=>i).filter(i=>(B.phases[i].deps||[]).includes(a));
  if(users.length&&users.every(u=>brk.has(u)||B.broken.has(u))&&[...brk].some(b=>anc(b).has(a))){brk.add(a);grew=true;}}}
 return [...brk];}
function anc(i,acc=new Set()){for(const d of B.phases[i].deps||[])if(!acc.has(d)){acc.add(d);anc(d,acc);}return acc;}
// 무영창: 약점 값(답) 바로 — 남은 장벽 전부(마지막 일격 포함)
function noch(v){
 const f=B.phases[B.phases.length-1].ans;
 if(f.direct){const near=f.vals.reduce((b,x,i)=>Math.abs(x-v)<Math.abs(f.vals[b]-v)?i:b,0);
  if(near===B.q.a-1&&Math.abs(v-f.val)<=Math.abs(f.val)*.03){B.noch=true;return hit(`${directName()}! ${fmt(v)} ${f.unit||''} — 약점 ${N[near]}`);}
  {const y=whyWrong(v,f.val);return hurt(1.5,DU()?.traps?.[B.mistakes%DU().traps.length]||y.name,`${fmt(v)}는 약점 값이 아니에요. ${y.note} 보기를 보며 【일격】으로 찔러도 돼요.`);}}
 if(close(v,f.val,.01)){B.noch=true;const all=B.phases.map((p,i)=>i).filter(i=>!B.broken.has(i));return hit(`${directName()}! 약점 = ${fmt(f.val)} ${f.unit||''}`,all);}
 const sc=B.stage>=2?1.5:2.5,y=whyWrong(v,f.val);return hurt(sc,'무술 역류',`${fmt(v)}는 약점 값이 아니에요. ${y.note} 막히면 장벽을 하나씩 깨는 기본 경로로 돌아가도 돼요.`);
}
// ── 분석(스캔) · 버스트
function scan(){const ex=B.ex,box=RPG.layer();const prev=RPG.handler;const f=W.foes[W.target];f.scanned=true;const dx=records.dex?.[f.k];if(dx&&!dx.weak){dx.weak=1;save();}draw();
 const ans=String(B.q.ch[B.q.a-1]||'');const leak=t=>ans.length>1&&String(t||'').includes(ans);
 box.innerHTML=`<div class="bx-scan"><header><span class="bx-scanline"></span><b>◎ 오르페이아 분석</b><small>${esc(B.info.cname)} · Lv ${B.info.lv} · 속성 ${esc(Elements.get(B.info.elem).fantasy)} · HP ${Math.round(f.hp)}/${f.maxHp}</small><button data-close>닫기 ✕</button></header><div class="bx-scan-body">
  ${ex.given?.length?`<section><h4>스캔한 값</h4><ul>${ex.given.map(g=>`<li><b>${esc(g[0])}</b><span>${esc(g[1]||'')}</span></li>`).join('')}</ul></section>`:''}
  ${ex.find&&!leak(ex.find)?`<section><h4>약점(구할 것)</h4><p>${esc(ex.find)}</p></section>`:''}${ex.key&&!leak(ex.key)?`<section><h4>공략</h4><p>${esc(ex.key)}</p></section>`:''}
  ${(ex.mistakes||[]).length?`<section><h4>이 종족의 함정 기술</h4><ul>${ex.mistakes.map(m=>`<li><b>${esc(m[0])}</b><span>${esc(m[1])}</span></li>`).join('')}</ul></section>`:''}</div></div>`;
 const done=()=>{box.innerHTML='';RPG.handler=prev;};box.querySelector('[data-close]').onclick=done;RPG.handler=e=>{if(RPG.isCancel(e)||RPG.isOk(e)){e.preventDefault();done();}};}
function burst(){const ph=B.phases[B.i];W.sync=0;SFX.play('vb_purify');fxCutin('orpheia','ORPHEIA BURST','술식 해석 완료 — 빈틈이 보여요, 주인님!','thunder','excited',1050,true);banner('ORPHEIA BURST','오르페이아가 한 수 보여 줘요',900);
 if(ph.type==='free'){const c=RPG.cards().find(c=>c.concept===ph.concept&&c.type==='spell'&&c.lhs);if(c){B.hint=c.id;say(`이 문제는 「${c.name}」부터예요. 빛나는 카드를 골라요!`,'hit');}}
 else if(ph.type==='spell'){const r=B.phases[spellLeft().filter(ready)[0]];B.hint=r.card;say(`「${r.say}」엔 「${cardBy(r.card).name}」이에요. 빛나는 카드를 골라요!`,'hit');}
 else if(ph.type==='choice'){const wrong=B.q.ch.map((_,i)=>i+1).filter(n=>n!==B.q.a&&!B.tried.has(n)&&!B.elim.has(n));wrong.sort(()=>Math.random()-.5).slice(0,Math.max(1,wrong.length-1)).forEach(n=>B.elim.add(n));say('가짜 약점을 지워 뒀어요. 남은 곳에서 골라요!','hit');}
 else if(ph.type==='name'){const wrong=ph.ch.map((_,i)=>i+1).filter(n=>n!==ph.a&&!B.tried.has(n)&&!B.elim.has(n));wrong.sort(()=>Math.random()-.5).slice(0,Math.max(1,wrong.length-1)).forEach(n=>B.elim.add(n));say('거짓 이름을 지워 뒀어요. 남은 이름에서 골라요!','hit');}
 else if(ph.type==='ox')say(`힌트: ${ph.hint||ph.note||'핵심 낱말을 다시 봐요.'}`,'hit');
 else say(B.ex.key?`공략: ${B.ex.key}`:'주어진 값의 단위부터 맞춰요.','hit');
 draw();}

// ── 연출(자막 초상화 + 비차단 전투 컷인 · 몬무스 탈의 파열 컷인)
const STRIP_LINES={
 npixie:     ['앗… 눈금 코르셋 잠금쇠가 풀렸어…!','히으읏…♥ 막혔던 마력이 전부 빠져나가서 알몸이…!'],
 mimic:      ['잠깐, 황동 상자 경첩까지 열리면 안 돼…!','으아앙♥ 열쇠구멍까지 훤히 다 드러나 버렸잖아…!'],
 m_sylph:    ['꺄악, 바람 리본이 빙글빙글 풀려 버렸어…!','하으응♥ 어지럼증이 가시니까 알몸으로 추락해 버려…!'],
 islime:     ['크윽, 강철 점액 외피에 균열이…!','하으읏…♥ 응력이 풀려서 몸이 따뜻하게 녹아내려…!'],
 m_larmor:   ['어, 어라…?! 흑철 흉갑 이음새가 떨어져 나가요…!','히야앗…♥ 빈 갑옷 속 반투명 알몸이 들켜 버렸어요…!'],
 salamander: ['앗 뜨거…! 화염 비늘 장식이 녹아내려!','하아앙♥ 열기가 한꺼번에 빠져서 다리에 힘이 안 들어가…!'],
 m_imp:      ['칫, 건방지게 소악마 코르셋을 찢어…?!','흐아앙♥ 자, 잘못했으니까 꼬리 뿌리 거긴 보지 마아…!'],
 undine:     ['출렁여서 수막 드레스가 흩어지잖아…!','흐으읏♥ 수압이 다 풀려서 실오라기 하나 안 남았어…!'],
 m_alraune:  ['어머… 압력이 빠져서 꽃잎 치마가 벌어지네…!','하으읏♥ 윤활 꽃꿀이 흘러넘쳐서 속살이 다 보여…!'],
 arachne:    ['크리스탈 거미줄 코르셋이 끊어졌어…!','히익…♥ 결정 갑피가 다 깨져서 맨살이…!'],
 automata:   ['기어 벨트가 풀렸습니다… 출력 저하…!','아으읏…♥ 외장 장갑 강제 퍼지… 감도 센서가 노출됩니다…!'],
 harpy:      ['깃털 케이프가 바람에 날아가 버렸잖아!','하으응♥ 날개 힘까지 풀려서 가슴을 못 가리겠어…!'],
 raiju:      ['찌릿…?! 뇌전 리본이 끊어졌어!','히으읏♥ 방전이 멈추질 않아서 온몸이 저릿저릿해…!'],
 b_sphinx:   ['호오… 내 황금 네메스 흉식을 깨뜨리다니…!','크흐읏…♥ 수수께끼까지 풀려 발톱도 못 세우겠구나…!'],
 b_minotaur: ['음메에?! 젖가슴을 누르던 사슬 브라가 터졌잖아…!','하으우웅♥ 참았던 모유까지 뿜어져 나와서 못 멈추겠어…!'],
 b_cerberus: ['크르르…! 감히 내 화염 목줄에 금을 내?!','깨갱…♥ 열기가 다 빠져서 배 뒤집고 꼬리가 절로 흔들려…!'],
 b_scylla:   ['후후, 수문 갑각을 깨뜨려 봤자 촉수는 아직…!','히으으응♥ 수압이 풀려서 촉수들이 멋대로 꼼지락거려…!'],
 b_basilisk: ['쉬잇…! 보석 비늘 숄을 깨뜨리다니 겁도 없구나!','하아앗…♥ 차가운 배 비늘까지 다 벗겨져서… 따뜻한 품이 필요해…!'],
 b_oni:      ['오호라, 내 호피 흉갑을 정면에서 박살 냈겠다?!','크하앗…♥ 힘줄이 다 풀려서… 오늘 밤 신부로 져주마…!'],
 b_manticore:['크윽, 난기류 가죽 하네스가 찢어졌잖아…!','하으읏…♥ 독침 꼬리까지 저려서 공중에 못 떠 있겠어…!'],
 b_centaur:  ['무례한…! 기병의 황동 마갑 끈을 끊다니!','히이잉…♥ 네 다리가 후들거려서… 등이랑 가슴이 다 드러나…!'],
 tessa:      ['건방진 무술사… 용린 흉갑에 금을 내다니!','크으읏…♥ 갑주가 전부 부서져서… 보지 마, 이 변태 조율사…!'],
};
function say(t,kind){const s=$('#bxSay');if(!s)return;const ph=typeof RPG!=='undefined'&&RPG.portraitHtml?RPG.portraitHtml('orpheia',kind==='hurt'?'worry':kind==='hit'?'excited':'explain','bx-say-port'):'';s.innerHTML=`${ph}<p class="${kind||''}">${esc(t)}</p>`;}
// eye: 눈매 컷인(engine/cutin.js, cut_ally_<얼굴>) — 그림이 없으면 아래 초상 컷인으로
function fxCutin(who,badge,quote,elem,expr='serious',ms=900,eye=false){
 const fx=$('#bxFx');if(!fx)return;fx.querySelectorAll('.bx-cutin:not(.allout)').forEach(x=>x.remove());
 const p=typeof RPG!=='undefined'&&RPG.portrait?RPG.portrait(who,expr):null,d=Party.def?.(who);
 const nm=p?.name||(d?.name!==who&&d?.name)||(who==='orpheia'?'오르페이아':'상철'),el=elem||d?.elem||'rul';
 if(eye&&typeof EyeCutin!=='undefined'){EyeCutin.play(d?.face||who,{badge,name:nm,quote,host:fx,ms:Math.max(ms,1350)}).then(ok=>{if(!ok)fxCutin(who,badge,quote,elem,expr,ms,false);});return;}
 const art=p?`<span class="bx-cutin-art${p.phone?' phone':''}" style="--py:${p.py}"><img src="${esc(p.src)}"${p.fb?` data-fb="${esc(p.fb)}"`:''} onerror="if(this.dataset.fb){this.src=this.dataset.fb;delete this.dataset.fb}else this.parentElement.remove()" alt=""></span>`:`<span class="bx-cutin-sigil">${who==='sangcheol'?'無':Elements.get(el).hanja}</span>`;
 const div=document.createElement('div');div.className='bx-cutin';div.style.cssText=Elements.vars(el);
 div.innerHTML=`${art}<div class="bx-cutin-txt"><small>${esc(badge)}</small><b>${esc(nm)}</b><em>${esc(quote)}</em></div>`;
 fx.appendChild(div);setTimeout(()=>div.remove(),ms);
}
function fxAllOutCutin(){
 const fx=$('#bxFx');if(!fx||!W)return;fx.querySelectorAll('.bx-cutin').forEach(x=>x.remove());
 const list=[...W.allies.filter(a=>!a.ko).map(a=>({id:a.id,name:a.name,elem:a.elem||'rul',ex:'smile'})),{id:'orpheia',name:'오르페이아',elem:'thunder',ex:'excited'}];
 const cards=list.map(u=>{const p=typeof RPG!=='undefined'&&RPG.portrait?RPG.portrait(u.id,u.ex):null;
  return `<span class="bx-ao-cell" style="${Elements.vars(u.elem)}">${p?`<img src="${esc(p.src)}" style="object-position:50% ${p.py}"${p.fb?` data-fb="${esc(p.fb)}"`:''} onerror="if(this.dataset.fb){this.src=this.dataset.fb;delete this.dataset.fb}" alt="">`:`<i>${u.id==='sangcheol'?'無':Elements.get(u.elem).hanja}</i>`}<b>${esc(u.name)}</b></span>`;}).join('');
 const div=document.createElement('div');div.className='bx-cutin allout';
 div.innerHTML=`${typeof UIArt!=='undefined'?`<img class="bx-ao-fx" src="${UIArt.P.fx}fx_allout.webp" alt="">`:''}<div class="bx-ao-row">${cards}</div><div class="bx-ao-tag"><small>ALL-OUT TUNING</small><b>전원 합동 조율!</b></div>`;
 fx.appendChild(div);setTimeout(()=>div.remove(),1080);
}
function checkStrip(f){if(!W||W.duel||!f)return;const nt=calcTear(f);if(nt>(f._tear||0)){f._tear=nt;fxStripCutin(f,nt);}}
function fxStripCutin(f,nt){
 const fx=$('#bxFx');if(!fx||typeof MonsterArt==='undefined'||!MonsterArt.speciesOf)return;
 fx.querySelectorAll('.bx-strip-cut').forEach(x=>x.remove());
 const sp=MonsterArt.speciesOf(f.k,{elem:f.info.elem,concept:f.info.concept,tier:f.info.tier});if(!sp)return;
 const cut=sp.cuts?.[nt>=2?1:0],want=cut||sp.stages[nt]||sp.stages[0];
 const fb=[sp.stages[nt],sp.stages[Math.min(1,nt)],sp.stages[0],'cut_strip_npixie_t1','st_npixie_tamed'].filter(x=>x&&x!==want).join('|');
 const src=typeof asset==='function'?asset(want+'.webp'):`assets/${want}.webp`;
 const lines=STRIP_LINES[sp.id]||['앗… 마력 장벽이 갈라졌어…!','히으읏…♥ 과부하가 풀려서 전부 드러나 버렸어…!'];
 const div=document.createElement('div');div.className=`bx-strip-cut t${nt}${cut?' wide':''}`;div.style.cssText=Elements.vars(f.info.elem);
 div.innerHTML=`<div class="bx-strip-art"><img class="${cut?'is-cut':'is-st'}" src="${esc(src)}" data-fb="${esc(fb)}" onerror="MonsterArt.fb(this)" alt=""></div><div class="bx-strip-txt"><small>${nt>=2?'FULL BREAK · 전라 조율!':'ARMOR CRACK · 의상 반파!'}</small><b>${esc(sp.name)}</b><em>「${esc(lines[nt>=2?1:0])}」</em></div>`;
 fx.appendChild(div);setTimeout(()=>div.remove(),nt>=2?1450:1150);
}
function fxLawStrip(id,nt,partName){
 const fx=$('#bxFx'),m=(window.NAMED_ART||{})[id];if(!fx||!m)return;
 fx.querySelectorAll('.bx-strip-cut').forEach(x=>x.remove());
 const stg=nt>=3?'nude':'dmg',src=`assets/st_${m.faceId}_${stg}.webp`,q=(typeof LawArt!=='undefined'&&LawArt.line?.(id,nt))||'갑주가 부서져 버렸어…!';
 const div=document.createElement('div');div.className=`bx-strip-cut t${nt>=3?2:1}`;div.style.cssText=Elements.vars(W.duel?.elem||'steel');
 div.innerHTML=`<div class="bx-strip-art"><img class="is-st" src="${esc(src)}" alt=""></div><div class="bx-strip-txt"><small>${nt>=3?'ALL ARMOR SHATTERED · 전라 개방!':`PART BREAK · ${esc(partName)} 파열!`}</small><b>${esc(m.name)}</b><em>「${esc(q)}」</em></div>`;
 fx.appendChild(div);say(`${m.name}: 「${q}」`,'hit');setTimeout(()=>div.remove(),nt>=3?1550:1250);
}
function fxFusionShowtime(fu){
 const fx=$('#bxFx');if(!fx||!fu)return;fx.querySelectorAll('.bx-cutin,.bx-fusion-show').forEach(x=>x.remove());
 const [idA,idB]=fu.pair,dA=Party.def(idA),dB=Party.def(idB),fA=dA?.face||idA,fB=dB?.face||idB;
 const div=document.createElement('div');div.className='bx-fusion-show';div.style.cssText=Elements.vars(dA?.elem||'fire');
 div.innerHTML=`<img class="bx-fu-bg" src="assets/cg_fusion_showtime_spark.webp" alt="" onerror="this.remove()">
  <div class="bx-fu-eyes"><img class="a" src="assets/cut_ally_${esc(fA)}.webp" alt="" onerror="this.remove()"><img class="b" src="assets/cut_ally_${esc(fB)}.webp" alt="" onerror="this.remove()"></div>
  <div class="bx-fu-tag"><small>LAW FUSION · ${esc(dA.name)} × ${esc(dB.name)}</small><b>【${esc(fu.name)}】</b><em>${esc(fu.note)}</em></div>`;
 fx.appendChild(div);banner('LAW FUSION',`【${fu.name}】`,1150);
 say(`굉장해요, 주인님! ${dA.name} 씨와 ${dB.name} 씨의 법칙이 공명해 【${fu.name}】이 터졌어요!`,'hit');
 setTimeout(()=>div.remove(),1500);
}
// 화면 그림(engine/uiart.js) — 없으면 글자·도형 그대로
const elIco=e=>typeof UIArt!=='undefined'?UIArt.el(e):Elements.get(e).hanja;
const stIco=k=>typeof UIArt!=='undefined'?UIArt.st(k):'';
// 마도서 카드 몸통(2026.12.03 얇은 틀 개편): 그림 · 이름 띠(속성 아이콘 + 이름) · 문구판(원래 이름 · 식 · 종류) · 랭크 보석
//  글자 칸은 CSS로 그리고 engine/tcgfit.js가 칸에 맞게 글자 크기를 줄인다(data-fit)
const spBody=(c,kind)=>{const t=(window.CARD_NAMES||{})[c.id],sub=t&&t!==c.name?`<span class="bx-card-sub">${esc(c.name)}</span>`:'';
 return `${spArt(c)}<div class="tg-name"><i class="bx-card-el">${elIco(Elements.ofCard(c))}</i><b data-fit="line">${esc(t||c.name)}</b></div><div class="tg-band" data-fit="box" data-grow="44">${sub}<code class="tg-math">${(window.MathType&&MathType.card(c))||esc(front(c))}</code></div><span class="bx-rank">${rankOf(c)}<em>${esc(kind)}</em></span>`;};
const cardTitle=c=>{const t=(window.CARD_NAMES||{})[c.id];return t&&t!==c.name?`<b class="tcg${t.length>11?' xlong':t.length>8?' long':''}">${esc(t)}</b><span class="bx-card-sub">${esc(c.name)}</span>`:`<b>${esc(c.name)}</b>`;};
const frameKey=c=>c.compound?'ability':c.lent?'support':c.type==='convert'?'convert':c.type==='truename'?'truename':'spell';
const frameOf=c=>typeof UIArt==='undefined'?'none':UIArt.card(({spell:'tac1',convert:'tac2',truename:'tac2',ability:'tac3',support:'tac3'})[frameKey(c)]);
// 마도서 카드 그림(2026.12.03): assets/ui-card/art/sg_<카드 id>.webp — 카드마다 한 장, 없으면 창만 비움
// 마도서 랭크(2026.12.03): data/card-ranks.js(자동, tools/card_ranks.js) · 합성 술식은 UR. 틀 = assets/ui-card/gr_<랭크>.webp
const rankOf=c=>c.compound?'UR':((window.CARD_RANKS||{})[c.id]||'R');
// 틀은 창을 오려 낸 _o 판(tools/card_frame_cut.py) — 그림을 틀 아래에 깔고 틀을 위에 얹는다
const grFrame=c=>`url('${new URL('assets/ui-card/gt_'+rankOf(c).toLowerCase()+'_o.webp',document.baseURI).href}')`;
const spArt=c=>`<span class="bx-sart"><img src="assets/ui-card/art/sg_${c.id}.webp" alt="" onerror="this.remove()"></span>`;
const tacBase=id=>String(id).replace(/^t_/,'').replace(/\+$/,'');
const tacFull=id=>(window.TAC_ART_FULL||[]).includes(tacBase(id))?' full':'';
const tacArt=id=>`<span class="bx-tart"><img src="assets/ui-card/art/tc_${tacBase(id)}.webp" alt="" onerror="this.parentElement.remove()"></span>`;
// 전술 카드 등급(2026.12.03): 마도서 랭크(R~UR)와 다른 별 체계 — ★ 기본기 · ★★ 숙련기 · ★★★ 비기(rare 1~3)
const tacRank=c=>{const r=Math.min(3,c.rare||1);return `<u class="bx-trank t${r}" title="${['기본기','숙련기','비기'][r-1]}">${'★'.repeat(r)}</u>`;};
// 전술 카드 몸통: 그림 · 이름 띠(속성 아이콘 + 이름 + 별 등급) · 문구판(효과문 · 키워드)
const tacBody=(id,c,n)=>`${tacArt(id)}<div class="tg-name">${c.elem?`<span class="bx-tel">${elIco(c.elem)}</span>`:''}<b data-fit="line">${esc(c.name)}${n>1?` ×${n}`:''}</b></div>${tacRank(c)}<div class="tg-band" data-fit="box"><small>${esc(c.note||'')}</small>${(c.kw||[]).length?`<em>${(c.kw||[]).map(k=>`【${({exhaust:'소멸',retain:'유지',chain:'연쇄',react:'반응'})[k]}】`).join('')}</em>`:''}</div>`;
const tacFrame=c=>`url('${new URL('assets/ui-card/tt_'+Math.min(3,c.rare||1)+'_o.webp',document.baseURI).href}')`;
function foeXY(f){const fx=$('#bxFx'),el=f&&document.querySelector(`.bx-foe[data-f="${W.foes.indexOf(f)}"]`);if(!fx||!el)return null;const r=el.getBoundingClientRect(),S=fx.getBoundingClientRect();return {fx,x:r.left+r.width/2-S.left,y:r.top+r.height*.55-S.top,w:r.width};}
function fxArt(f,name,o={}){if(typeof UIArt==='undefined')return;const p=foeXY(f);if(!p)return;const go=()=>UIArt.burst(p.fx,p.x+(o.dx||0),p.y+(o.dy||0),name,{size:Math.max(220,p.w*(o.k||1.5)),...o});o.delay?setTimeout(go,o.delay):go();}
function fxClass(sel,c){const e=$(sel);if(!e)return;e.classList.remove(c);void e.offsetWidth;e.classList.add(c);setTimeout(()=>e.classList.remove(c),700);}
function floatText(t,kind){if(W&&B?.foe)return floatAt(B.foe,t,kind);const f=$('#bxFx');if(!f)return;const d=document.createElement('div');d.className='bx-num '+kind;d.textContent=t;d.style.left=(45+Math.random()*12)+'%';f.appendChild(d);setTimeout(()=>d.remove(),1300);}
function fxBeam(spell){const f=$('#bxFx');if(!f)return;const d=document.createElement('div');d.className=spell?'bx-beam':'bx-slash';f.appendChild(d);setTimeout(()=>d.remove(),900);}
function banner(a,b,ms){return new Promise(ok=>{const el=$('#bxBanner');if(!el)return ok();el.innerHTML=`<div><small>${esc(a)}</small><b>${esc(b)}</b></div>`;el.className='bx-banner show';setTimeout(()=>{if(el)el.className='bx-banner';ok();},ms);});}


// ── 전술 덱(재미-설계 v1.0 ③-2, data/tactics.js): 아군 차례마다 손패 5·집중 3. 전술 카드는 차례를 끝내지 않는다. 풀이는 집중을 쓰지 않는다
const TD=()=>window.TACTICS||{};
const tacOn=()=>!W?.vn&&(W?.arena||typeof RPG==='undefined'||!RPG.unlocked||RPG.unlocked('tactics'));
const hasRelic=id=>tacOn()&&(RPG.state()?.relics||[]).includes(id);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function tacInit(G){if(!tacOn()){W.draw=[];W.disc=[];W.hand=null;W.exh=[];W.focus=0;W.firstTurn=false;W.reactMul=0;return;}
 const deck=(G.deck&&G.deck.length?G.deck:window.TACTICS_START||[]).filter(id=>TD()[id]);
 W.draw=shuffle([...deck]);W.disc=[];W.hand=[];W.exh=[];W.focus=0;W.firstTurn=true;W.reactMul=0;
 if(hasRelic('r_gear'))W.sync=Math.min(100,W.sync+20);
 if(hasRelic('r_seed'))W.nextCrit=true;
 W.sync=Math.min(100,W.sync+W.allies.reduce((s,a)=>s+(a.fx.sync||0),0));}
function drawN(n){for(let i=0;i<n;i++){if(!W.draw.length){if(!W.disc.length)return;W.draw=shuffle(W.disc);W.disc=[];}if(W.hand.length>=8)return;W.hand.push(W.draw.pop());}}
function tacTurn(u){u._rulFocus=0;if(u.buff&&--u.buff.turns<0)delete u.buff;if(!tacOn()){u.first=false;W.lastReact=false;return;}
 const keep=W.hand.filter(id=>(TD()[id]?.kw||[]).includes('retain'));W.disc.push(...W.hand.filter(id=>!keep.includes(id)));W.hand=keep;
 const coopDraw=W.firstTurn?W.allies.reduce((s,x)=>s+(!x.ko?x.bf?.extraDraw||0:0),0):0;
 drawN(5-keep.length+(hasRelic('r_blueprint')?1:0)+(W.firstTurn&&hasBody('c10')?1:0)+coopDraw);
 W.focus=3+(W.firstTurn&&hasRelic('r_feather')?1:0)+(u.first?(u.fx.focus||0)+(u.bf?.firstFocus||0):0)+(u.id==='c08'&&Math.random()<.4?1:0);W.firstTurn=false;u.first=false;W.lastReact=false;}
// 한 장 쓰기: i = 손패 번호
function tacPlay(i){if(!W||B.state!=='cmd')return;const id=W.hand[i],c=TD()[id],a=W.actor;if(!c||!a)return;
 const kw=c.kw||[],cost=kw.includes('react')&&W.lastReact?0:c.cost;if(cost>W.focus){SFX.play('thud');return say(`집중이 모자라요(필요 ${cost}).`,'hurt');}
 W.focus-=cost;W.hand.splice(i,1);(kw.includes('exhaust')?W.exh:W.disc).push(id);if(kw.includes('exhaust')&&hasRelic('r_anvil'))drawN(1);
 const k=(c.elem&&a.elem===c.elem?1.5:1)*(kw.includes('chain')&&W.more?2:1),pk=hasAlly('c14')?1.2:1,th=1+W.allies.reduce((s,x)=>s+(!x.ko?x.bf?.tacHeal||0:0),0),fx=c.fx||{},f=W.foes[W.target];
 const allies=W.allies.filter(x=>!x.ko),low=[...allies].sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp)[0];
 const tgA=c.to==='party'?allies:c.to==='ally'?[low]:[a],tgF=c.to==='foes'?W.foes.filter(x=>!x.dead):[f];
 if(fx.guard)tgA.forEach(x=>x.guard=true);
 if(fx.cleanse)tgA.forEach(x=>{if(x.st&&(x.st.burn>0||x.st.weak>0)){x.st.burn=0;x.st.weak=0;floatParty(x,'✚ 해제');}});
 if(fx.heal)tgA.forEach(x=>{const h=Math.round(x.maxHp*fx.heal*k*pk*th);x.hp=Math.min(x.maxHp,x.hp+h);floatParty(x,'+'+h);});
 if(fx.atk)a.buff={mul:1+(fx.atk-1)*k*pk,turns:fx.turns||1};
 if(fx.pow)W.nextPow=Math.max(W.nextPow||1,1+(fx.pow-1)*k*pk);
 if(fx.crit)W.nextCrit=true;if(fx.react)W.reactMul=1+(fx.react-1)*k;
 if(fx.sync)W.sync=Math.min(100,W.sync+Math.round(fx.sync*k));
 if(fx.haste)tgA.forEach(x=>x.hasteNext=Math.min(.9,(x.hasteNext||0)+fx.haste*k));
 if(fx.def)tgF.forEach(x=>x.defMul*=1-(1-fx.def)*k);
 if(fx.slow)tgF.forEach(x=>x.ct+=K.turn/x.spd*fx.slow*k);
 if(fx.stun)tgF.forEach(x=>{x.stun=true;x.intent={k:'stun',name:'제동됨',icon:'⛔'};});
 if(fx.gauge)tgF.forEach(x=>{if(x.info.tier!=='boss')return;x.gauge=Math.max(0,x.gauge-Math.round(fx.gauge*(kw.includes('chain')&&W.more?2:1)));if(!x.gauge&&!x.down){x.down=true;floatAt(x,'DOWN','weak');}});
 if(fx.reveal)tgF.forEach(x=>{x.scanned=true;const dx=records.dex?.[x.k];if(dx&&!dx.weak){dx.weak=1;save();}});
 if(fx.focus)W.focus+=fx.focus;if(fx.draw)drawN(fx.draw);
 SFX.play('card');W.log.push({t:`${a.name}: 전술 「${c.name}」`});say(`「${c.name}」 — ${c.note}${k>1?' (속성이 맞아 효과 ↑)':''}`,'hit');draw();}
function tacDraw(){const el=$('#bxTac');if(!el)return;if(!W.actor||B.state!=='cmd'||!W.hand){el.innerHTML='';return;}
 el.innerHTML=`<div class="bx-focus"><small>집중</small><span class="bx-fdia">${[...Array(Math.max(3,W.focus))].map((_,i)=>`<i class="${i<W.focus?'on':''}"></i>`).join('')}</span><em>덱 ${W.draw.length} · 버림 ${W.disc.length}</em></div>${W.hand.map((id,i)=>{const c=TD()[id],cost=(c.kw||[]).includes('react')&&W.lastReact?0:c.cost;
  return `<button class="bx-tcard framed tg${tacFull(id)} f${Math.min(3,c.rare||1)} r${c.rare||1}${cost>W.focus?' off':''}" data-t="${i}" style="${c.elem?Elements.vars(c.elem)+';':''}--frame:${tacFrame(c)}" title="${esc(c.note||'')}"><i>${cost}</i>${tacBody(id,c)}</button>`;}).join('')}`;
 el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>tacPlay(+b.dataset.t));}
// 승리 보상: 전술 카드 셋 중 하나(드묾·귀함은 낮은 확률) + 보스·결전이면 공학 유물 하나
function tacReward(){const g=RPG.state(),ids=Object.keys(TD()).filter(x=>!x.endsWith('+')),here=new Set(W.foes.map(f=>f.info.elem)),w=id=>[0,6,3,1][TD()[id].rare||1]*(TD()[id].region&&here.has(TD()[id].region)?3:1);const pick=[];   // 그 지역(싸운 몬스터 속성) 카드는 세 배
 for(let n=0;n<3;n++){const pool=ids.filter(x=>!pick.includes(x)),tot=pool.reduce((s,x)=>s+w(x),0);let r=Math.random()*tot;for(const x of pool){r-=w(x);if(r<=0){pick.push(x);break;}}}
 let relic=null;if(W.foes.some(f=>f.info.tier==='boss')||W.duel){const left=Object.keys(window.RELICS||{}).filter(x=>!(g.relics||[]).includes(x)),local=left.filter(x=>here.has(RELICS[x].region)),pool=local.length?local:left;if(pool.length){relic=pool[Math.floor(Math.random()*pool.length)];g.relics=[...(g.relics||[]),relic];}}
 const R=(window.RELICS||{})[relic],firstRelic=R&&g?.storyMode&&!(g.flags?.tutRelic)&&(g.flags.tutRelic=1);
 return {html:`<div class="bx-reward"><header>전술 카드 하나를 덱에 — <small>(덱 ${g.deck.length}장)</small></header><div>${pick.map(id=>{const c=TD()[id];return `<button class="bx-tcard framed tg${tacFull(id)} f${Math.min(3,c.rare||1)} r${c.rare||1}" data-rw="${id}" style="${c.elem?Elements.vars(c.elem)+';':''}--frame:${tacFrame(c)}"><i>${c.cost}</i>${tacBody(id,c)}</button>`;}).join('')}<button class="bx-skip" data-rw="">건너뛰기</button></div>${R?`<p class="bx-relic">공학 유물 「${esc(R.name)}」 — ${esc(R.note)}${firstRelic?' · <small>몸에 지니는 것만으로 매 전투 자동 발동해요!</small>':''}</p>`:''}</div>`,
  wire:()=>document.querySelectorAll('#bxWork [data-rw]').forEach(b=>b.onclick=()=>{const id=b.dataset.rw;if(id)g.deck.push(id);document.querySelectorAll('#bxWork [data-rw]').forEach(x=>{x.disabled=true;x.classList.toggle('chosen',x===b);});SFX.play(id?'card':'select');})};}
// 공식 숙달: 같은 카드를 맞게 쓸수록 위력 +1%씩(최대 +30%) — 진행 상태(G.cardUse)
function cardUse(id){const g=RPG.state(),u=g.cardUse||(g.cardUse={});u[id]=(u[id]||0)+1;return 1+Math.min(.3,(u[id]-1)*.01);}

// ── 손맛 연출(재미-설계 ②-2-4): 겨눈 적·아군 자리에 숫자, 맞는 순간 멈춤
function monSel(f){return `.bx-foe[data-f="${W.foes.indexOf(f)}"] .bx-mon`;}
function floatAt(f,t,kind){const fx=$('#bxFx'),el=document.querySelector(`.bx-foe[data-f="${W.foes.indexOf(f)}"]`);if(!fx)return;const d=document.createElement('div');d.className='bx-num '+kind;d.textContent=t;
 if(el){const r=el.getBoundingClientRect(),s=fx.getBoundingClientRect();d.style.left=((r.left+r.width/2-s.left)/s.width*100+(Math.random()-.5)*6)+'%';d.style.top=((r.top+r.height*.35-s.top)/s.height*100)+'%';}else d.style.left=(45+Math.random()*12)+'%';
 fx.appendChild(d);setTimeout(()=>d.remove(),1300);}
function floatParty(a,t){const i=W.allies.indexOf(a),row=document.querySelectorAll('#bxParty .bx-ally')[i];if(!row)return;row.classList.remove('hit');void row.offsetWidth;row.classList.add('hit');
 const d=document.createElement('span');d.className='bx-pnum';d.textContent=t;row.appendChild(d);setTimeout(()=>d.remove(),1100);}
// 타격감: 세기(0~2)에 따라 멈춤·흔들림·번쩍임·파편·적이 밀려나기(재미-설계 ②-2-4)
function impact(f,k=1){const st=$('.bx-stage'),fx=$('#bxFx'),el=document.querySelector(`.bx-foe[data-f="${W.foes.indexOf(f)}"]`);if(!st||!fx)return;
 SFX.play(k>=2.6?'hit4':k>=1.6?'hit3':k>=.9?'hit2':'hit1');
 st.style.setProperty('--shk',(3+k*7)+'px');st.classList.remove('shake','punch');void st.offsetWidth;st.classList.add('shake');if(k>=2)st.classList.add('punch');hitStop(50+k*60);
 const fl=document.createElement('div');fl.className='bx-flashhit';fl.style.opacity=Math.min(.75,.25+k*.25);fx.appendChild(fl);setTimeout(()=>fl.remove(),260);
 if(el){const r=el.getBoundingClientRect(),S=fx.getBoundingClientRect(),cx=(r.left+r.width/2-S.left),cy=(r.top+r.height*.62-S.top);
  for(let i=0;i<Math.round(8+k*10);i++){const p=document.createElement('i');p.className='bx-spark';p.style.left=cx+'px';p.style.top=cy+'px';const a=Math.random()*Math.PI*2,d=60+Math.random()*(120+k*120);p.style.setProperty('--dx',Math.cos(a)*d+'px');p.style.setProperty('--dy',Math.sin(a)*d+'px');fx.appendChild(p);setTimeout(()=>p.remove(),700);}
  const ring=document.createElement('i');ring.className='bx-ring';ring.style.left=cx+'px';ring.style.top=cy+'px';fx.appendChild(ring);setTimeout(()=>ring.remove(),500);
  const m=el.querySelector('.bx-mon');if(m){m.classList.remove('knock');void m.offsetWidth;m.classList.add('knock');setTimeout(()=>m.classList.remove('knock'),450);}}}
function hitStop(ms=90){const s=$('.bx-stage');if(!s)return;s.classList.add('stop');window.setTimeout(()=>s.classList.remove('stop'),ms);}

// ── 승리: 경험치·레벨업·돈 → 파티(진행 상태), 학습 기록은 solved()에서 이미
function victory(opts={}){
 const g=RPG.state(),lvUps=[],lvIds=[],memRes=[],fromAO=!!opts.fromAllOut;B.state='done';
 // 승리: 전투 곡을 줄여 끄고 → 승리 효과음(TransFX.victory의 victory) → 효과음이 끝날 무렵 결과 곡. 총공격 피니쉬 직결이면 바로 결과 곡으로.
 BGM.play('');{const w0=W;setTimeout(()=>{if(W===w0)BGM.play('bgm_result');},fromAO?450:4000);}draw();$('.bx').dataset.st='done';
 const pfx=!W.arena&&typeof Bonds!=='undefined'&&Bonds.partyFx?Bonds.partyFx():{benchExp:.5,moneyMul:0};
 const exp=Math.round(W.exp*(hasRelic('r_journal')?1.1:1)),money=Math.round(W.money*(hasRelic('r_ledger')?1.2:1)*(1+(pfx.moneyMul||0)));
 if(hasRelic('r_coolant'))for(const a of W.allies)if(!a.ko)a.hp=Math.min(a.maxHp,a.hp+Math.round(a.maxHp*.1));
 if(hasAlly('c10'))for(const a of W.allies)if(!a.ko)a.hp=Math.min(a.maxHp,a.hp+Math.round(a.maxHp*.08));   // 메르 [아르키메데스 포용]
 {const wh=W.allies.reduce((s,x)=>s+(!x.ko?x.bf?.winHeal||0:0),0);if(wh>0)for(const a of W.allies)if(!a.ko)a.hp=Math.min(a.maxHp,a.hp+Math.round(a.maxHp*wh));}
 const reward=W.arena||!tacOn()?null:tacReward();
 if(!W.arena){const S=g.stats||(g.stats={});const up=(k,n=1)=>S[k]=(S[k]||0)+n;if(W.foes.every(f=>f.first))up('calc');if(W.allies.every(a=>a.hp===a.maxHp))up('prec');if(W.foes.some(f=>f.info.tier==='boss')||W.duel)up('nerve');}
 // 애널라이저 재화: 잡몹(보스·결전 제외)마다 그 개념 조각 1개, 첫 시도면 1개 더
 const drops={};if(!W.arena&&!W.duel&&unl('analyzer')&&typeof Hints!=='undefined')for(const f of W.foes)if(f.info.tier!=='boss'&&f.info.tier!=='named'&&f.info.concept){const n=f.first?2:1;Hints.give(f.info.concept,n,g);drops[f.info.concept]=(drops[f.info.concept]||0)+n;}
 if(Object.keys(drops).length&&g?.storyMode&&!W.arena&&!(g.flags?.tutAnalyzer)){g.flags.tutAnalyzer=1;W.events.push({t:'skill',msg:'결정 조각 첫 획득 — 만물상에서 상대 술식 구조와 약점을 비추는 일회용 『⌬ 애널라이저』로 맞출 수 있어요.'});}
 if(g?.storyMode&&!W.arena&&unl('bench')&&!(g.flags?.tutMastery)){g.flags.tutMastery=1;W.events.push({t:'skill',msg:'길드 『숙련도·작업대』 개통 — 같은 법칙 마물을 거듭 제압해 숙련도가 오르면 메뉴 【작업대】에서 여러 단계 식을 한 장으로 벼리는 『합성 술식』을 만들 수 있어요.'});}
 if(!W.arena){g.money=(g.money||0)+money;
  for(const id of Object.keys(g.party.members)){const m=g.party.members[id],inBattle=W.allies.find(a=>a.id===id);
   if(inBattle)m.hp=inBattle.ko?1:inBattle.hp;const lv0=m.lv,exp0=m.exp,gx=inBattle&&!inBattle.ko?exp:Math.round(exp*(pfx.benchExp||.5)),up=Party.gain(m,gx);if(up){lvUps.push(`${Party.def(id).name} Lv ${m.lv}`);if(inBattle)lvIds.push(id);}
   if(inBattle)memRes.push({id,lv0,exp0,need0:Party.need(lv0),lv:m.lv,exp:m.exp,need:Party.need(m.lv),gain:gx,ko:inBattle.ko});}}
 const r=RPG.rank(),first=W.foes.every(f=>f.first),ev=W.events,gain=W.arena?0:W.foes.reduce((s,f)=>s+(f.had?0:Math.round(f.info.lv*(f.mult||1))),0);
 // 승리 리본·문장(연출 §4 E) — 총공격 3막 포스터 직결(fromAO)일 때는 승리 리본을 건너뛰고 바로 Result.show 사선 쓸기로 넘어간다(P-4b)
 const noch=W.foes.some(f=>f.pb.noch),vsub=W.foes.length>1?`${W.foes.length}마리 처치!`:`${W.foes[0].info.cname} 처치!`,rankUp=!W.arena&&r.name!==W.rank0;
 if(!fromAO){if(typeof TransFX!=='undefined'&&TransFX.victory)TransFX.victory(document.body,{title:noch?'NO-CHANT':'VICTORY',sub:vsub,noch,ms:1500});else banner(noch?'NO-CHANT':'VICTORY',vsub,1400);}
 const one=W.foes.length===1?W.foes[0]:null,st=one?EX(one.k).steps||[]:[],stg=one?Mastery.stage(one.info.concept):0;
 const faceOf=id=>Party.def(id)?.face||(id==='sangcheol'?'sangcheol':null),mvpA=(opts.mvpUnit&&!opts.mvpUnit.ko?opts.mvpUnit:null)||(W.actor&&!W.actor.ko?W.actor:null)||W.allies.find(a=>!a.ko)||W.allies[0],mvpD=Party.def(mvpA.id);
 $('#bxWork').className='bx-pop show p-win';
 Result.show($('#bxWork'),{immediate:fromAO,noch,perfect:first,foes:W.foes.map(f=>f.info.cname),turns:one?one.pb.phases.length:0,arena:W.arena,
  mvp:{name:mvpD.name,title:mvpD.title||'',face:faceOf(mvpA.id),elem:mvpD.elem},exp,money,
  drops:Object.entries(drops).map(([c,n])=>[Hints.matName(c),n]),
  members:memRes.map(m=>({...m,name:Party.def(m.id).name,face:faceOf(m.id),elem:Party.def(m.id).elem})),
  rank:{name:r.name,rank0:W.rank0,pts0:W.pts0,pts:r.pts,floor:r.floor,next:r.next,nextName:r.nextName,gain,first,up:rankUp},
  stage:one&&unl('bench')?{n:stg,name:Mastery.NAMES[stg]}:null,traps:W.foes.reduce((s,f)=>s+f.pb.mistakes,0),events:ev,forged:W.forged,reward,steps:st});
 if(W.duel?.multi)say('율령의 핵이 갈라졌어요…! 이제 말을 들어 줄 거예요.','hit');
 else if(W.duel)say(DU().core?'핵이 갈라졌어요…!':DU().left>1?'한 겹 깼어요! 이 부위엔 아직 술식이 남아 있어요.':`${DU().part}에 금이 갔어요 — 부위 파괴까지 한 걸음!`,'hit');
 else say(first?'완벽해요, 주인님! 한 번도 안 틀리고 이겼어요♪':'이겼어요! 맞은 함정 기술은 다음엔 피할 수 있어요.','hit');
 if(reward)reward.wire();
 const b=$('#bxWork [data-back]');b.onclick=()=>finish('win');setTimeout(()=>b.focus(),50);
}
// 필드로 돌아갈 때: 아군 HP를 진행 상태로(훈련장 제외), 상철 HP는 옛 칸(G.hp)에도
function syncField(){const g=RPG.state();if(!g||!W)return;g.sync=W.sync;if(W.arena)return;
 for(const a of W.allies){const m=g.party.members[a.id];if(m)m.hp=a.ko?1:a.hp;}
 const sc=g.party.members.sangcheol;if(sc){g.hpMax=Party.stats(sc).hp;g.hp=Math.max(1,sc.hp);}}
let last=null;   // 마지막 전투 결과 {r, first(첫 시도로 쓰러뜨린 수), total} — VN 다리(vn.js @quiz)가 정산 플래그에 쓴다
function finish(r){if(!W)return;if(typeof AllOut!=='undefined')AllOut.clear();if(typeof Result!=='undefined')Result.clear();if(typeof Hints!=='undefined')Hints.clear();syncField();last={r,first:W.foes.filter(f=>f.first).length,total:W.foes.length};const d=W.done;W=B=null;RPG.handler=null;d(r);}

// ── 키보드: 명령 창 ↑↓ Enter · ←→ 겨눌 적 / 패 1~5 / 약점 1~5 / 판별 O·X / Esc 뒤로
function keys(e){
 if(!W||!B)return;
 if(typeof AllOut!=='undefined'&&AllOut.busy?.()&&RPG.isOk(e)&&AllOut.skip()){e.preventDefault();return;}
 if(B.state==='quick'&&B.quick){const Q=B.quick;
  if(/^[1-9]$/.test(e.key)&&+e.key<=Q.list.length){e.preventDefault();quickPick(+e.key-1);}
  else if(e.key==='ArrowRight'||e.key==='ArrowDown'||e.key==='d'||e.key==='s'){e.preventDefault();Q.sel=(Q.sel+1)%Q.list.length;SFX.play('select');quickDraw();}
  else if(e.key==='ArrowLeft'||e.key==='ArrowUp'||e.key==='a'||e.key==='w'){e.preventDefault();Q.sel=(Q.sel+Q.list.length-1)%Q.list.length;SFX.play('select');quickDraw();}
  else if(RPG.isOk(e)){e.preventDefault();if(!e.repeat)quickPick(Q.sel);}
  else if(RPG.isCancel(e)){e.preventDefault();closeQuick();B.state='cmd';SFX.play('select');draw();}
  return;}
 if(B.hand){if(/^[1-9]$/.test(e.key)&&+e.key<=B.hand.length){e.preventDefault();chooseCard(+e.key-1);}else if(RPG.isCancel(e)){e.preventDefault();closeHand();B.state='cmd';draw();}return;}
 if(e.target.closest?.('input'))return;
 if(e.key==='q'||e.key==='Q'){e.preventDefault();toggleIntel();return;}
 if(B.state==='done'&&RPG.isOk(e)){e.preventDefault();if(typeof Result!=='undefined'&&Result.skip())return;$('#bxWork [data-back]')?.click();return;}
 if(B.state==='cmd'){const cs=commands();
  if(e.key==='ArrowDown'||e.key==='s'){e.preventDefault();do B.sel=(B.sel+1)%cs.length;while(cs[B.sel].k==='reso'&&cs.some(c=>c.k!=='reso'));cmd();}
  else if(e.key==='ArrowUp'||e.key==='w'){e.preventDefault();do B.sel=(B.sel+cs.length-1)%cs.length;while(cs[B.sel].k==='reso'&&cs.some(c=>c.k!=='reso'));cmd();}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='a'||e.key==='d'){e.preventDefault();const live=W.foes.map((f,i)=>i).filter(i=>!W.foes[i].dead);if(live.length>1){const j=live.indexOf(W.target),n=live[(j+(e.key==='ArrowRight'||e.key==='d'?1:live.length-1))%live.length];retarget(n);}}
  else if(RPG.isOk(e)){e.preventDefault();if(!e.repeat&&!cs[B.sel].off)act(cs[B.sel].k);}
  RPG.held.clear();return;}
 if(B.state==='strike'&&/^[1-5]$/.test(e.key)){e.preventDefault();strike(+e.key);return;}
 if(B.state==='judge'&&/^[oOxX]$/.test(e.key)){e.preventDefault();judge(/o/i.test(e.key));return;}
 if(B.state==='call'&&/^[1-5]$/.test(e.key)){e.preventDefault();call(+e.key);return;}
 if(RPG.isCancel(e)&&B.state!=='busy'){e.preventDefault();back();}
}
// 카드 앞면을 전투 밖(메뉴 등)에서 그대로 그리기 — 누를 수 없는 정적 카드
function cardFace(c){if(!c||c.type==='truename')return '';return `<div class="bx-card framed u tg static g-${rankOf(c).toLowerCase()} cf-${frameKey(c)}" style="${Elements.vars(Elements.ofCard(c))};--frame:${grFrame(c)}">${spBody(c,({spell:'술식',convert:'변환',ability:'능력',support:'보조'})[c.type]||'')}</div>`;}
function tacFace(id,n){const c=TD()[id];if(!c)return '';return `<div class="bx-tcard framed tg static${tacFull(id)} f${Math.min(3,c.rare||1)} r${c.rare||1}" style="${c.elem?Elements.vars(c.elem)+';':''}--frame:${tacFrame(c)}"><i>${c.cost}</i>${tacBody(id,c,n)}</div>`;}
return {start,get last(){return last;},info,cardFace,tacFace,rankOf,title,front,missing,build,glyph,_b:()=>B,_w:()=>W,_traps:TRAPS,_trapsFor:c=>trapsFor(c),_redraw:()=>{if(W&&B)draw();}};
})();

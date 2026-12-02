'use strict';
// 던전 — 갈림길 칸 지도(작업 계획 5단계, 재미-설계 ⑥ 「던전만 갈림길 칸 지도」). 장치만: 진짜 던전은 이야기 맵이 서면 data/dungeons.js에 더한다.
//  맵 명령 ['dungeon', id] → 지도를 펼치고, 칸을 골라 나아간다. 이 엔진은 던전의 모양을 정하지 않는다 — 모양은 모두 데이터가:
//   · 층(floors)마다 줄 수·폭·칸 종류 무게·몬스터 풀·사건 목록을 따로 · 손으로 박은 칸(fixed) · 끝 칸(end: boss·duel·scene·none) · 들어갈 때(enter)·다 깼을 때(exit) 명령
//  칸 종류: battle(잡몹 무리) · elite(서로 다른 개념 둘을 섞은 강화 무리) · rest(쉼터 = 세이브 포인트 겸: 쉼·단련·어울리기 중 하나)
//          event(사건 — DG_EVENTS의 선택지가 맵 명령을 부른다) · shop(공방 칸 = 상점) · treasure(보물) · end(끝 칸)
//  진행 상태 G.dungeon = {id, seed, at(지금 칸), done:[깬 칸]} — 쉼터에서 세이브 포인트를 남기므로 게임 오버·이어하기 뒤 그 자리에서 다시 펼친다.
//  도망치면 그 칸은 깨지 않은 채로 남고, 지도에서 다시 고를 수 있다. 「나가기」는 이번 탐색을 버린다.
const Dungeon=(()=>{
const G=()=>RPG.state();
const ICON={battle:['⚔','전투'],elite:['☠','엘리트'],rest:['◆','쉼터'],event:['?','사건'],shop:['⚒','공방'],treasure:['✦','보물'],end:['♛','끝']};
// 씨앗 난수(같은 씨앗이면 같은 지도 — 이어하기 때 지도가 바뀌지 않게)
function rng(seed){let a=seed>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
// ── 지도 만들기: 줄마다 칸 몇 개, 위 줄의 가까운 칸으로 잇는다(모든 칸이 들어오고 나가게). 마지막에 끝 칸 하나
function build(D,seed){const R=rng(seed),nodes=[],rows=[];let row=0;
 const pickKind=(w,r)=>{const e=Object.entries(w||{battle:1}).filter(([,v])=>v>0),t=e.reduce((s,[,v])=>s+v,0);let x=R()*t;for(const [k,v] of e){x-=v;if(x<=0)return k;}return e[0][0];};
 D.floors.forEach((F,fi)=>{for(let r=0;r<(F.rows||3);r++){const [lo,hi]=F.width||[2,3],n=lo+Math.floor(R()*(hi-lo+1)),ids=[];
   for(let i=0;i<n;i++){const fx=(D.fixed||{})[`${fi}-${r}-${i}`]||(D.fixed||{})[`${fi}-${r}`];const kind=fx?.kind||(r===0&&fi===0?(F.first||'battle'):pickKind(F.kinds,R));
    const id=nodes.length;nodes.push({id,row,floor:fi,x:(i+1)/(n+1),kind,arg:fx?.arg??null,next:[]});ids.push(id);}
   rows.push(ids);row++;}});
 if(D.end&&D.end.kind!=='none'){const id=nodes.length;nodes.push({id,row,floor:D.floors.length-1,x:.5,kind:'end',next:[]});rows.push([id]);}
 for(let r=0;r+1<rows.length;r++){const A=rows[r],B=rows[r+1];
  A.forEach((a,i)=>{const t=Math.round(i*(B.length-1)/Math.max(1,A.length-1));nodes[a].next.push(B[t]);if(R()<.45&&B[t+1]!=null&&A.length<B.length+1)nodes[a].next.push(B[t+1]);});
  B.forEach(b=>{if(!A.some(a=>nodes[a].next.includes(b))){const a=A[Math.min(A.length-1,Math.round(B.indexOf(b)*(A.length-1)/Math.max(1,B.length-1)))];nodes[a].next.push(b);}});
  for(const a of A)nodes[a].next=[...new Set(nodes[a].next)].sort((x,y)=>nodes[x].x-nodes[y].x);}
 return {nodes,rows};}
let S=null;   // 지금 화면 {D, map, sel, done(끝났을 때 부를 함수)}
const D_=id=>(window.DUNGEONS||{})[id];
// 지금 갈 수 있는 칸
function options(){const g=G().dungeon,{nodes,rows}=S.map;return g.at==null?rows[0]:nodes[g.at].next;}
// ── 시작·이어하기
function run(id){return new Promise(async ok=>{const D=D_(id);if(!D){toast('없는 던전: '+id);return ok('none');}
 const g=G();if(!g.dungeon||g.dungeon.id!==id){g.dungeon={id,seed:Math.floor(Math.random()*1e9),at:null,done:[]};if(D.enter){const r=await RPG.run(D.enter,{id:'dg:'+id});if(r==='over')return ok('over');}}
 open(ok);});}
function resume(){const g=G();if(!g?.dungeon||!D_(g.dungeon.id))return false;open(()=>{});return true;}
function open(done){const g=G(),D=D_(g.dungeon.id);S={D,map:build(D,g.dungeon.seed),sel:0,done};RPG.scene='dungeon';Field.stop?.();document.body.classList.add('vn-mode');BGM.play?.(D.bgm||'');draw();}
// ── 지도 그리기
function draw(){if(!S)return;const g=G().dungeon,{nodes,rows}=S.map,opt=options(),W=880,H=Math.max(420,rows.length*86),Y=r=>H-40-r*((H-80)/Math.max(1,rows.length-1)),X=x=>60+x*(W-120);
 S.sel=Math.min(S.sel,opt.length-1);
 const lines=nodes.flatMap(n=>n.next.map(m=>{const b=nodes[m],on=(g.at===n.id||g.done.includes(n.id))&&(g.done.includes(m)||opt.includes(m));return `<line class="dg-ln${on?' on':''}" x1="${X(n.x)}" y1="${Y(n.row)}" x2="${X(b.x)}" y2="${Y(b.row)}"/>`;})).join('');
 const dots=nodes.map(n=>{const k=ICON[n.kind]||ICON.battle,can=opt.includes(n.id),cur=g.at===n.id,dn=g.done.includes(n.id),sel=can&&opt[S.sel]===n.id;
  return `<g class="dg-node ${n.kind}${can?' can':''}${cur?' cur':''}${dn?' done':''}${sel?' sel':''}" data-n="${n.id}" transform="translate(${X(n.x)} ${Y(n.row)})"><circle r="${n.kind==='end'?26:19}"/><text dy="6">${k[0]}</text>${sel?`<text class="dg-cap" dy="44">${k[1]}</text>`:''}</g>`;}).join('');
 const F=S.D.floors[nodes[opt[0]]?.floor??0]||{};
 $('#main').innerHTML=`<section class="rpg dg" aria-label="던전"><div class="dg-wrap"><header class="dg-top"><small>DUNGEON${S.D.elem&&window.Elements?` · ${esc(Elements.get(S.D.elem).hanja)}`:''}</small><h2>${esc(S.D.name)}</h2><span>${esc(F.name||'')}</span>
   <div class="dg-leg">${Object.entries(ICON).map(([k,v])=>`<i class="${k}">${v[0]} ${v[1]}</i>`).join('')}</div><button class="dw-btn" data-quit>나가기</button></header>
  <div class="dg-map"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${lines}${dots}</svg></div>
  <footer class="dg-foot">←→ 고르기 · Enter 나아가기 · Esc 메뉴</footer></div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 $('#main').querySelectorAll('.dg-node.can').forEach(el=>el.onclick=()=>go(+el.dataset.n));
 $('#main').querySelector('[data-quit]').onclick=quit;
 RPG.handler=keys;}
function keys(e){if(!S||RPG.scene!=='dungeon')return;const opt=options();
 if(e.key==='ArrowLeft'||e.key==='a'){e.preventDefault();S.sel=(S.sel+opt.length-1)%opt.length;draw();}
 else if(e.key==='ArrowRight'||e.key==='d'){e.preventDefault();S.sel=(S.sel+1)%opt.length;draw();}
 else if(RPG.isOk(e)&&!e.repeat){e.preventDefault();go(opt[S.sel]);}
 else if(RPG.isCancel(e)){e.preventDefault();RPG.menu();}}
async function quit(){const k=await RPG.choice(['그만 나간다','계속 탐색한다'],'오르페이아','이번 탐색은 여기서 접을까요? 나가면 지도는 다음에 처음부터예요.');if(k!==0)return draw();leave('quit');}
function leave(r){const done=S?.done;G().dungeon=null;S=null;RPG.handler=null;if(r!=='over'){RPG.scene=G().map?'field':'world';if(G().map)Field.enter();else World.enter();}done?.(r);}
// ── 칸에 들어간다
async function go(id){if(!S)return;const g=G(),n=S.map.nodes[id];if(!options().includes(id))return;RPG.handler=null;SFX.play('select');
 const F=S.D.floors[n.floor]||{};let r='win';
 try{r=await (KIND[n.kind]||KIND.battle)(n,F);}catch(e){console.error(e);r='win';}
 if(r==='over'||RPG.scene==='over'){S=null;return;}
 if(r==='flee'){RPG.scene='dungeon';return draw();}
 g.dungeon.at=id;g.dungeon.done.push(id);
 if(n.kind==='end'){const D=S.D,did=g.dungeon.id;RPG.setFlag('dg_'+did.replace(/\W/g,'_'),1);RPG.scene='dungeon';draw();
  await RPG.msg('',`「${D.name}」을(를) 끝까지 지나왔다.`);const x=D.exit?await RPG.run(D.exit,{id:'dg:'+did}):null;if(x==='over'){S=null;return;}return leave('clear');}
 RPG.scene='dungeon';S.sel=0;draw();}
// 몬스터 풀: 칸 → 층 → 던전 차례로
const poolOf=(n,F)=>n.arg?.pool||F.pool||S.D.pool||{};
async function fight(k,opts){const r=await Battle.start(k,opts);return r==='lose'?'over':r==='flee'?'flee':'win';}
const KIND={
 async battle(n,F){const ks=Encounter.pick({...poolOf(n,F)});if(!ks.length){await RPG.msg('','조용하다. 아무것도 나오지 않았다.');return 'win';}return fight(ks[0],{group:ks.slice(1),random:true});},
 // 엘리트: 서로 다른 개념 둘을 섞은 강화 무리
 async elite(n,F){const P=n.arg?.pool||F.elitePool||poolOf(n,F),c=Encounter.candidates(P),by={};for(const k of c){const u=QBY[k]?.unit;(by[u]||(by[u]=[])).push(k);}
  const us=Object.keys(by).sort(()=>Math.random()-.5).slice(0,2);if(!us.length)return KIND.battle(n,F);
  const ks=us.map(u=>by[u][Math.floor(Math.random()*by[u].length)]);return fight(ks[0],{group:ks.slice(1),random:true,elite:true});},
 // 쉼터: 세이브 포인트를 남기고 셋 중 하나
 async rest(n,F){const g=G();RPG.savePoint(`${S.D.name} 쉼터`);SFX.play('clear');
  const opts=['쉼 — 파티 HP를 30% 회복','단련 — 전술 카드 하나를 강화','어울리기 — 동료와 이야기'];
  const k=await RPG.choice(opts,'쉼터','모닥불이 따뜻하다. 여기를 마지막 세이브 포인트로 기억했다. 무엇을 할까?');
  if(k===0){Party.healPct?Party.healPct(g,.3):Party.healAll(g);await RPG.msg('','몸이 한결 가벼워졌다.');}
  else if(k===1)await upgrade();
  else if(k===2){if(typeof Bonds!=='undefined')await Bonds.hangout();else await RPG.msg('오르페이아','조금 쉬어 가요. 이야기는 나중에 천천히.');}
  return 'win';},
 // 사건: DG_EVENTS[id] = {who, text, choices:[[글, 명령, 조건?]…]} — 조건이 거짓인 선택지는 숨긴다
 async event(n,F){const list=n.arg?.event?[n.arg.event]:F.events||S.D.events||[],id=list[Math.floor(Math.random()*list.length)],E=(window.DG_EVENTS||{})[id];
  if(!E){await RPG.msg('','아무 일도 일어나지 않았다.');return 'win';}
  const ch=E.choices.filter(c=>RPG.test(c[2]));const r=await RPG.run([['choice',ch.map(c=>[c[0],c[1]]),E.who||'',E.text]],{id:'dge:'+id});return r==='over'?'over':'win';},
 async shop(n,F){await Shop.open(n.arg?.shop||F.shop||S.D.shop||'test');return 'win';},
 async treasure(n,F){const g=G(),m=20+Math.floor(Math.random()*41);g.money=(g.money||0)+m;const T=window.TACTICS||{},ids=Object.keys(T).filter(x=>!x.endsWith('+')&&(T[x].region===S.D.elem||!T[x].region)),c=ids[Math.floor(Math.random()*ids.length)];
  if(c)g.deck.push(c);SFX.play('card');await RPG.msg('',`보물 상자 — 은화 ${m}닢${c?`과 전술 카드 「${T[c].name}」`:''}을(를) 얻었다.`);return 'win';},
 async end(n,F){const E=S.D.end||{};
  if(E.kind==='boss')return fight(E.key,{boss:true});
  if(E.kind==='duel'){const r=await Duel.start(E.chapter);return r==='lose'?'over':r==='win'?'win':'flee';}
  if(E.kind==='scene'){const r=await RPG.run(E.run||[],{id:'dgend:'+G().dungeon.id});return r==='over'?'over':'win';}
  return 'win';},
};
// 단련: 덱의 카드 하나를 강화(id + '+' — data/tactics.js가 강화판을 만들어 둔다)
async function upgrade(){const g=G(),T=window.TACTICS||{},can=[...new Set(g.deck)].filter(id=>!id.endsWith('+')&&T[id+'+']);
 if(!can.length)return RPG.msg('','강화할 카드가 없다.');
 const k=await RPG.choice(can.map(id=>`${T[id].name} → ${T[id+'+'].note}`).slice(0,8),'단련','어느 카드를 다듬을까?');if(k<0)return;
 const id=can[k],i=g.deck.indexOf(id);g.deck[i]=id+'+';SFX.play('card');await RPG.msg('',`「${T[id].name}」이(가) 「${T[id+'+'].name}」(으)로 단련되었다.`);}
return {run,resume,build,_s:()=>S,go,options};
})();

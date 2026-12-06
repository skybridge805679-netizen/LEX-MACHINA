'use strict';
// 율령 결전 — 네임드 = 챕터 졸업 시험(docs/배틀-설계.md §4-8, docs/스토리-설계.md §9-5).
//  율령(법칙이 소녀가 된 몬무스)의 갑주 3~6부위 + 핵. 부위 하나 = 그 챕터 개념 1~3개, 개념마다 6단 실전 기출 1문항(data/plan.js의 real).
//  부위를 고르면 그 부위의 문항이 하나씩 전투(engine/battle.js, 옵션 duel)로 나오고, 다 이기면 부위 파괴 → 찢어짐 단계가 오른다.
//  모든 부위를 깨면 핵이 드러난다 — 핵 = 챕터 개념을 엮은 실전 기출 1문항(남은 real 가운데 레벨이 가장 높은 것).
//  깬 부위·맞힌 문항은 학습 기록 records.duel[챕터]에 남는다(게임 오버·후퇴에도) → 막히면 그 개념 던전에서 복습하고 다시 온다.
//  결전 방은 그 챕터의 5단 보스(plan.split 가운데 보스 데이터가 있는 것)를 모두 쓰러뜨려야 열린다(레벨이 아니라 이해로).
//  그림: 차분(몸 찢어짐 t0~t3 · 갑주 부위 · 핵 · 표정)을 engine/lawart.js가 겹쳐 쌓는다 — 목록 data/named-art.js, 없으면 청사진 실루엣.
//        부위 전투에도 같은 율령이 서고(지금 상태 그대로), 맞으면 아파하고 주인님이 틀리면 우쭐한다.
const Duel=(()=>{
const SLOTS={head:'투구',armL:'왼팔 건틀릿',armR:'오른팔 건틀릿',waist:'허리 갑주',legs:'다리 그리브',shoulder:'어깨 견갑'};
const PICK={1:['waist'],2:['head','waist'],3:['head','waist','legs'],4:['head','armL','armR','legs'],5:['head','armL','armR','waist','legs'],6:['head','shoulder','armL','armR','waist','legs']};
const W=()=>window;
let QK=null;const qOf=k=>{if(!QK)QK=Object.fromEntries((W().QS||[]).map(q=>[`${q.r}-${q.n}`,q]));return QK[k];};
const okQ=k=>{const q=qOf(k);return !!q&&!q.x&&!(W().PLAN?.excluded||[]).includes(k);};
const chapter=id=>(W().CHAPTERS||[]).find(c=>c.id===id);
const cname=c=>(W().CONCEPTS||[]).find(x=>x.id===c)?.name||c;
const lv=k=>(W().LEVELS?.q||{})[k]||1;
const traps=cs=>[...new Set(cs.flatMap(c=>(W().STAIRS?.[c]?.miss)||[]))].map(m=>(W().MISTAKES||{})[m]).filter(Boolean).map(s=>s.split('(')[0].trim());

// ── 결전 구성: 챕터 → {parts:[{slot,name,concepts,qs,traps}], core, coreConcepts, uncovered, bosses}
function plan(id){const ch=chapter(id);if(!ch)return null;
 const P=W().PLAN?.concepts||{},cons=(W().CONCEPTS||[]).filter(c=>ch.parts.includes(c.part)).map(c=>c.id);
 // 실전 기출이 없는 개념은 실전 수준으로 만든 연습 문제(step 6, data/drills.js)로 채운다
 const real=c=>{const r=(P[c]?.real||[]).filter(okQ);return r.length?r:(W().QS||[]).filter(q=>q.r==='연습'&&q.step===6&&q.unit===c).map(q=>`연습-${q.n}`);};
 const bosses=cons.map(c=>P[c]?.split).filter(k=>k&&okQ(k)&&((W().BOSSES||{})[k]||(W().BOSSES_OX||{})[k]));
 if(ch.duelFix){const f=ch.duelFix,parts=f.parts.map((p,i)=>({slot:PICK[f.parts.length]?.[i]||'waist',name:p.name||SLOTS[PICK[f.parts.length]?.[i]],concepts:p.concepts,qs:p.qs,traps:traps(p.concepts)}));
  return {ch,parts,core:f.core,coreConcepts:cons,uncovered:cons.filter(c=>!parts.some(p=>p.concepts.includes(c))),bosses};}
 const cand=cons.filter(c=>real(c).length),n=cand.length;
 const k=n<=6?n:Math.min(6,Math.max(4,Math.ceil(n/2)));
 const groups=[];let at=0;for(let i=0;i<k;i++){const size=Math.floor(n/k)+(i<n%k?1:0);groups.push(cand.slice(at,at+size));at+=size;}
 const slots=PICK[k]||[];
 const parts=groups.map((g,i)=>({slot:slots[i],name:ch.partNames?.[slots[i]]||SLOTS[slots[i]],concepts:g,qs:g.map(c=>real(c)[0]),traps:traps(g)}));
 const used=new Set(parts.flatMap(p=>p.qs)),rest=cand.flatMap(c=>real(c).slice(1)).filter(q=>!used.has(q));
 const pool=rest.filter(q=>!/^P/.test(q)).length?rest.filter(q=>!/^P/.test(q)):rest;
 // 남은 real이 없으면(6부처럼 개념마다 실전 1문항) 그 챕터 개념의 남는 풀(spare)에서
 const spare=cons.flatMap(c=>(P[c]?.spare||[]).filter(okQ));
 const core=(pool.length?pool:spare).sort((a,b)=>lv(b)-lv(a))[0]||null;
 return {ch,parts,core,coreConcepts:cons,uncovered:cons.filter(c=>!cand.includes(c)),bosses};}
function all(){return (W().CHAPTERS||[]).filter(c=>c.duel).map(c=>plan(c.id));}

// ── 기록: records.duel[챕터] = {hit:{문항:1}, done:0|1}. 훈련장은 메모리에만
let D=null;const mem={};
function rec(id,arena){if(arena)return mem[id]||(mem[id]={hit:{},done:0});const r=records.duel||(records.duel={});return r[id]||(r[id]={hit:{},done:0});}
const partDone=(p,r)=>p.qs.every(q=>r.hit[q]);
function status(id){const pl=plan(id),r=rec(id);const broken=pl.parts.filter(p=>partDone(p,r)).length;return {broken,total:pl.parts.length,done:!!r.done,tear:tear(broken,pl.parts.length)};}
const tear=(b,n)=>n?Math.min(3,Math.floor(b/n*3+1e-9)):0;
// 결전 방이 열렸나: 그 챕터 5단 보스를 다 쓰러뜨렸는가 → 아직 남은 보스 목록
function locked(id){const pl=plan(id),g=RPG.state();return pl.bosses.filter(k=>!g?.defeated?.[k]);}
const lawName=ch=>ch.lawName||(typeof LawArt!=='undefined'&&LawArt.name(ch.id))||`${ch.name}의 율령`;

// ── 시작 → Promise('win'|'lose'|'flee'|'locked')
async function start(id,opts={}){const pl=plan(id);if(!pl){toast('없는 율령: '+id);return 'flee';}
 if(!opts.arena){const left=locked(id);if(left.length){await RPG.msg('',`결계가 문을 막고 있다. 이 일대의 술식 장벽 보스(${left.length}마리)를 모두 쓰러뜨려야 결계가 풀린다.`);return 'locked';}}
 return new Promise(done=>{Field.stop?.();D={id,pl,ch:pl.ch,arena:!!opts.arena,sel:0,done,busy:false};RPG.scene='duel';
  BGM.play('bgm_approach');document.body.classList.add('vn-mode');render(true);RPG.handler=keys;});}
const R=()=>rec(D.id,D.arena);
// 고를 수 있는 것: 부위들 + 핵
function items(){const r=R(),ps=D.pl.parts.map((p,i)=>({i,p,done:partDone(p,r),left:p.qs.filter(q=>!r.hit[q]).length}));
 const open=ps.every(x=>x.done);return [...ps,{core:true,done:!!(D.pl.core&&r.hit[D.pl.core])||r.done,locked:!open||!D.pl.core}];}
function brokenN(){const r=R();return D.pl.parts.filter(p=>partDone(p,r)).length;}

// ── 화면
function render(first){const ch=D.ch,el=Elements.get(ch.elem),r=R(),its=items(),b=brokenN(),n=D.pl.parts.length,t=tear(b,n);
 D.sel=Math.min(D.sel,its.length-1);const cur=its[D.sel],g=RPG.state();
 $('#main').innerHTML=`<section class="dx el-${ch.elem} t${t}${r.done?' calm':''}" style="${Elements.vars(ch.elem)}" aria-label="율령 결전">
  <div class="dx-sky"></div><div class="dx-floor"></div>
  <header class="dx-plate"><small>律靈 決戰 · 제${ch.no}율령</small><b>${esc(lawName(ch))}</b><div class="dx-plate-el">${Elements.badge(ch.elem)}<span>${esc(ch.region)}</span></div>
   <div class="dx-tear"><span>갑주 파괴</span><div class="dx-tear-bar">${D.pl.parts.map(p=>`<i class="${partDone(p,r)?'on':''}"></i>`).join('')}<i class="core${its[its.length-1].done?' on':''}"></i></div><em>찢어짐 ${t} / 3</em></div></header>
  <div class="dx-stage"><div class="dx-aura"></div>
   <div class="dx-fig" id="dxFig" style="aspect-ratio:${LawArt.ratio(D.id)}">${figure(its,t)}<div class="dx-tags">${its.map((x,i)=>tag(x,i)).join('')}</div></div><div class="dx-fx" id="dxFx"></div><div class="dx-banner" id="dxBanner"></div></div>
  <aside class="dx-side"><header>${r.done?'CONTRACT':'TARGET'}</header><div class="dx-list">${its.map((x,i)=>row(x,i)).join('')}</div>
   <div class="dx-detail">${detail(cur)}</div>
   <div class="dx-btns"><button class="bx-go" data-go ${cur.done||cur.locked||r.done?'disabled':''}>⚔ ${cur.core?'핵을 친다':'결전 — 이 부위부터'} <kbd>Enter</kbd></button><button class="dx-flee" data-flee>↩ 물러나기 <kbd>Esc</kbd></button></div></aside>
  <div class="dx-hud"><div class="bx-hud-job">${esc(Elements.job().name)} <em>MP 0</em></div><div class="bx-hud-row"><b>상철</b><div class="bx-bar hp"><i style="width:${Math.max(0,g.hp/g.hpMax*100)}%"></i></div><em>${g.hp}/${g.hpMax}</em></div></div>
  <div class="dx-say" id="dxSay"><p>${esc(line(its))}</p></div><div id="rpgLayer" class="rpg-layer"></div></section>`;
 $('#main').querySelectorAll('[data-it]').forEach(x=>{x.onclick=()=>{const i=+x.dataset.it;if(D.sel===i)return go();D.sel=i;SFX.play('select');render();};});
 $('[data-go]').onclick=go;$('[data-flee]').onclick=flee;
 if(first)banner('律靈 決戰',lawName(ch),1400);
}
function line(its){const r=R(),c=its[its.length-1],b=brokenN(),t=tear(b,D.pl.parts.length),q=t>0&&typeof LawArt!=='undefined'&&LawArt.line?LawArt.line(D.id,t):null;
 if(r.done)return '과충전 코어의 열기가 고요히 가라앉았어요. 이제 이 율령도 주인님의 든든한 계약자예요!';
 if(!c.locked)return q?`${lawName(D.ch)}: 「${q}」 — 드러난 코어에 결정 술식을 꽂아 주세요!`:'구속 갑주가 전부 부서져 나갔어요! 드러난 가슴의 코어에 이 일대 법칙을 하나로 엮은 결정 술식을 꽂아 주세요!';
 if(!b)return `과충전 구속 갑주 ${D.pl.parts.length}부위와 중심 코어예요. 어느 부위부터 깨뜨릴지는 주인님이 골라 주세요!`;
 return q?`${lawName(D.ch)}: 「${q}」 (${b}/${D.pl.parts.length} 부위 파괴)`:`${b}부위 파열 완료! 깨뜨린 갑주는 물러나도 복구되지 않으니, 막히면 현장에서 식을 다듬고 돌아오셔도 괜찮아요.`;}
function tag(x,i){const pos=x.core?'core':x.p.slot,[hx,hy]=LawArt.hot(D.id,pos),side=hx<50||(hx===50&&['waist','shoulder'].includes(pos))?'l':'r';
 return `<i class="dx-lead ${side}${i===D.sel?' on':''}" style="--hx:${hx}%;--hy:${hy}%"></i><button style="--hx:${hx}%;--hy:${hy}%" class="dx-tag ${side} s-${pos}${x.done?' done':''}${x.locked?' locked':''}${i===D.sel?' on':''}" data-it="${i}">${x.core?'<b>核</b>':`<b>${esc(x.p.name)}</b><small>${esc(x.p.concepts.map(cname).join(' · '))}</small><span>${x.p.qs.map(q=>`<i class="${R().hit[q]?'on':''}"></i>`).join('')}</span>`}</button>`;}
function row(x,i){const on=i===D.sel;
 if(x.core)return `<button class="dx-row core${on?' on':''}${x.locked?' locked':''}${x.done?' done':''}" data-it="${i}"><span class="dx-cur">${on?'▶':''}</span><b>核 · 율령의 핵</b><em>${x.done?'정화':x.locked?'🔒 갑주를 모두 깨면':'Lv '+lv(D.pl.core)}</em></button>`;
 return `<button class="dx-row${on?' on':''}${x.done?' done':''}" data-it="${i}"><span class="dx-cur">${on?'▶':''}</span><b>${esc(x.p.name)}</b><em>${x.done?'파괴':`${x.p.qs.length-x.left}/${x.p.qs.length}`}</em></button>`;}
function detail(x){
 if(x.core){const cs=D.pl.coreConcepts;return `<h4>核 — 마지막 술식</h4><p>${x.locked?(D.pl.core?'갑주를 모두 깨야 드러나요.':'이 율령의 핵 술식이 아직 정해지지 않았어요.'):'이 일대의 개념을 엮은 실전 술식 한 문제. 깨면 결전이 끝나요.'}</p><dl><dt>엮인 개념</dt><dd>${esc(cs.map(cname).join(' · '))}</dd><dt>반격 기술</dt><dd>${esc(traps(cs).slice(0,4).join(' · ')||'—')}</dd></dl>`;}
 const p=x.p,r=R();return `<h4>${esc(p.name)}</h4><p>${x.done?'이미 깨진 부위예요.':`술식 ${p.qs.length}겹 — 개념마다 실전 한 문제. 다 깨면 부위 파괴.`}</p>
  <dl><dt>개념</dt><dd>${p.concepts.map((c,j)=>`<span class="dx-con${r.hit[p.qs[j]]?' on':''}">${esc(cname(c))} <small class="bx-stage-badge s${Mastery.stage(c)}">${Mastery.NAMES[Mastery.stage(c)]}</small></span>`).join('')}</dd>
  <dt>반격 기술</dt><dd>${esc(p.traps.join(' · ')||'—')}</dd><dt>가장 센 술식</dt><dd>Lv ${Math.max(...p.qs.map(lv))}</dd></dl>`;}

function artState(){const its=items(),c=its[its.length-1];return {tear:tear(brokenN(),D.pl.parts.length),live:its.filter(x=>x.p&&!x.done).map(x=>x.p.slot),broken:its.filter(x=>x.p&&x.done).map(x=>x.p.slot),core:c.done?'done':c.locked?'locked':'open'};}
// 율령 그림: 차분(engine/lawart.js) — 살아 있는 갑주·깨진 갑주·핵·찢어짐 단계·표정
function figure(its,t){return LawArt.html(D.id,{...artState(),calm:!!R().done});}

// ── 공격: 한 전투 결전 — 율령은 한가운데 한 번 서고, 깨지지 않은 부위마다 지금 술식 하나가 겨눌 과녁이 된다(← →로 겨눔).
//  부위를 깨면 그 부위의 다음 술식이 같은 자리에 다시 둘리고, 부위가 모두 깨지면 핵이 드러난다(배틀-설계 §4-8).
//  고른 부위가 처음 겨눈 과녁. 물러나도 맞힌 술식은 기록에 남는다.
function partInfo(p){const r=R(),qs=p.qs.filter(q=>!r.hit[q]);return {slot:p.slot,part:p.name,traps:p.traps,core:false,left:qs.length};}
function coreInfo(){return {slot:'core',part:'핵',traps:traps(D.pl.coreConcepts),core:true,left:1};}
async function go(){if(!D||D.busy)return;const its=items(),x=its[D.sel];if(x.done||x.locked||R().done)return;
 D.busy=true;SFX.play('vb_go');
 const r=R(),live=D.pl.parts.filter(p=>!partDone(p,r)),first=x.core?null:x.p,order=first?[first,...live.filter(p=>p!==first)]:live;
 const ks=[],info={};for(const p of order){const k=p.qs.find(q=>!r.hit[q]);ks.push(k);info[k]=partInfo(p);}
 if(!ks.length&&D.pl.core&&!r.hit[D.pl.core]){ks.push(D.pl.core);info[D.pl.core]=coreInfo();}
 const before=brokenN();
 const onKill=k=>{const r=R();r.hit[k]=1;if(!D.arena)save();if(k===D.pl.core)return {};
  const p=D.pl.parts.find(p=>p.qs.includes(k));if(!p)return {};const nx=p.qs.find(q=>!r.hit[q]),out={};
  if(nx){out.next=nx;out.nextInfo=partInfo(p);}else out.broke=true;
  if(D.pl.parts.every(p=>partDone(p,r))&&D.pl.core&&!r.hit[D.pl.core]){out.core=D.pl.core;out.coreInfo=coreInfo();}
  return out;};
 const res=await Battle.start(ks[0],{arena:D.arena,group:ks.slice(1),duelParts:info,duel:{id:D.id,elem:D.ch.elem,name:lawName(D.ch),art:artState,multi:{onKill}}});
 if(res==='lose'){const d=D.done;D=null;return d('lose');}   // 전투가 게임 오버(또는 훈련 종료)를 맡는다 — 맞힌 문항은 기록에 남아 있다
 RPG.scene='duel';RPG.handler=keys;D.busy=false;
 render();
 const done=D.pl.core?!!R().hit[D.pl.core]:D.pl.parts.every(p=>partDone(p,R()));
 if(done)return calm();
 const t0=tear(before,D.pl.parts.length),t=tear(brokenN(),D.pl.parts.length);
 if(t>t0){LawArt.face($('#dxFig'),'hurt',1600);await banner('찢어짐',`${t} 단계`,900);await cut(LawArt.cg(D.id,'tear',t));}
 const its2=items(),nx=its2.findIndex(y=>!y.done&&!y.locked);if(nx>=0){D.sel=nx;render();}
}
// 컷(선택): 그림 목록에 cg가 있을 때만 — 눌러서 넘긴다
function cut(src){if(!src)return Promise.resolve();return new Promise(ok=>{const box=RPG.layer(),prev=RPG.handler;box.innerHTML=`<div class="dx-cut"><img src="${esc(src)}" alt=""><span>눌러서 계속 ▶</span></div>`;
 const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};box.querySelector('.dx-cut').onclick=done;RPG.handler=e=>{if(RPG.isOk(e)||RPG.isCancel(e)){e.preventDefault();done();}};});}
async function calm(){const r=R();r.done=1;if(!D.arena){save();RPG.setFlag('duel_'+D.id,1);}SFX.play('vb_purify');BGM.play('bgm_sanctuary');
 render();await contractFx();if(!D)return;await cut(LawArt.cg(D.id,'calm'));if(!D)return;banner('律靈 鎭靜',`${lawName(D.ch)} — 이해의 계약`,1800).then(()=>{if(!D)return;
  const box=RPG.layer();box.innerHTML=`<div class="dx-win"><small>CONTRACT</small><h3>${esc(lawName(D.ch))}</h3><p>억눌려 있던 법칙이 제자리로 돌아갔다. 갑주를 벗은 율령이 처음으로 고개를 들었다.</p>
   <ul><li>이 일대의 개념 ${D.pl.coreConcepts.length}개 · 실전 술식 ${D.pl.parts.reduce((s,p)=>s+p.qs.length,0)+1}문제를 모두 깼어요.</li>${D.ch.body?`<li>오르페이아 몸 설계도 — 「${esc(D.ch.body)}」</li>`:''}</ul><button class="bx-go" data-ok>계속 ▶</button></div>`;
  const ok=()=>{box.innerHTML='';end('win');};box.querySelector('[data-ok]').onclick=ok;RPG.handler=e=>{if(RPG.isOk(e)){e.preventDefault();ok();}};});}
// 계약 연출(연출-에셋-설계 C): 마법진 세 겹이 좁혀 들어와 번쩍 → 같은 율령의 동료 컷인(cut_ally)이 왼쪽에서 — 결전 시작의 적 컷인(오른쪽)과 마주 본다
async function contractFx(){if(typeof TransFX!=='undefined')await TransFX.seal(document.body,{el:D.ch.elem});if(!D)return;
 const face=window.PARTY_DEFS?.[D.id]?.face;if(!face||typeof EyeCutin==='undefined')return;const k=records.battleSpeed??1;
 const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:8700;pointer-events:none';document.body.appendChild(host);   // 화면 전체(결전 그림 칸에 갇히지 않게)
 if(await EyeCutin.play(face,{badge:'律靈 契約',name:lawName(D.ch),host,ms:Math.round(1900*k)}))await new Promise(r=>setTimeout(r,1800*k));host.remove();}
function flee(){if(!D||D.busy)return;SFX.play('select');end(R().done?'win':'flee');}
function end(res){const d=D.done;D=null;RPG.handler=null;d(res);}
function keys(e){if(!D||D.busy)return;const n=items().length;
 if(e.key==='ArrowDown'||e.key==='s'||e.key==='ArrowRight'||e.key==='d'){e.preventDefault();D.sel=(D.sel+1)%n;SFX.play('select');render();}
 else if(e.key==='ArrowUp'||e.key==='w'||e.key==='ArrowLeft'||e.key==='a'){e.preventDefault();D.sel=(D.sel+n-1)%n;SFX.play('select');render();}
 else if(RPG.isOk(e)){e.preventDefault();if(!e.repeat)go();}else if(RPG.isCancel(e)){e.preventDefault();flee();}
 RPG.held.clear();}

// ── 연출
function banner(a,b,ms){return new Promise(ok=>{const el=$('#dxBanner');if(!el)return ok();el.innerHTML=`<div><small>${esc(a)}</small><b>${esc(b)}</b></div>`;el.className='dx-banner show';setTimeout(()=>{if(el)el.className='dx-banner';ok();},ms);});}
function fxBreak(slot){const f=$('#dxFx'),pl=$(`#dxFig [data-slot="${slot}"]`);if(!f)return;const fig=$('#dxFig')?.getBoundingClientRect(),st=f.getBoundingClientRect();
 let cx=50,cy=45;if(pl&&fig){const b=pl.getBoundingClientRect();cx=(b.left+b.width/2-st.left)/st.width*100;cy=(b.top+b.height/2-st.top)/st.height*100;}
 for(let i=0;i<14;i++){const s=document.createElement('i');s.className='dx-shard';s.style.left=cx+'%';s.style.top=cy+'%';s.style.setProperty('--dx',(Math.random()-.5)*260+'px');s.style.setProperty('--dy',(Math.random()*-.6-.2)*220+'px');s.style.setProperty('--r',(Math.random()*720-360)+'deg');f.appendChild(s);setTimeout(()=>s.remove(),1200);}
 const fl=document.createElement('div');fl.className='dx-flash';f.appendChild(fl);setTimeout(()=>fl.remove(),600);SFX.play('vb_break');}

return {start,plan,all,status,locked,lawName,_d:()=>D};
})();

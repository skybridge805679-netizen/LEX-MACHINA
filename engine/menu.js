'use strict';
// 일시정지 메뉴(필드·월드맵에서 Esc) — 왼쪽 명령 · 가운데 내용 · 오른쪽 파티 카드.
//  상태 · 마도서(카드 앞뒷면) · 도감 · 학습 기록(과목별 풀이 기록) · 설정 · 타이틀로
const PauseMenu=(()=>{
const TABS=[['status','상태'],['book','마도서'],['bench','작업대'],['dex','도감'],['study','학습 기록'],['cfg','설정'],['title','타이틀로'],['close','닫기']];
const CT={spell:'술식',compound:'합성',convert:'변환',truename:'진명',ability:'능력',support:'보조'};
const ctype_=c=>c.compound?'compound':c.type;
let tab='status',sel=0,ctype='spell',card=null;
function open(){return new Promise(ok=>{const prev=RPG.handler;const box=RPG.layer();tab='status';sel=0;
 const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};
 const draw=()=>{const g=RPG.state(),r=RPG.rank(),pct=r.next?Math.round((r.pts-r.floor)/(r.next-r.floor)*100):100;
  box.innerHTML=`<div class="pm"><nav class="pm-cmd"><header>MENU</header>${TABS.map(([k,t],i)=>`<button data-t="${k}" class="${tab===k?'on':''}${i===sel?' cur':''}">${t}</button>`).join('')}<footer>${esc((window.MAPS||{})[g.map]?.name||(window.WORLD||{}).name||'')}<br><span>${playTime(g.playTime)}</span></footer></nav>
   <main class="pm-body">${body()}</main>
   <aside class="pm-party"><div class="pm-rank"><small>ADVENTURER RANK</small><b>${r.name}</b><div class="pm-rbar"><i style="width:${pct}%"></i></div><span>${r.pts}점${r.next?` · ${r.nextName}까지 ${r.next-r.pts}`:' · 최고 랭크'}</span></div>
    <div class="pm-pc"><div class="pm-face me">상</div><div><b>상철</b><small>${esc(Elements.job().name)} · MP 0</small><div class="pm-bar hp"><i style="width:${g.hp/g.hpMax*100}%"></i></div><span>HP ${g.hp} / ${g.hpMax}</span></div></div>
    <div class="pm-pc"><div class="pm-face orp"><span class="pm-phone"><i></i></span></div><div><b>오르페이아</b><small>폰 속 전뇌시녀</small><div class="pm-bar sync"><i style="width:${g.sync||0}%"></i></div><span>SYNC ${g.sync||0}%</span></div></div></aside></div>`;
  box.querySelectorAll('[data-t]').forEach((b,i)=>b.onclick=()=>pick(TABS[i][0],i));
  box.querySelectorAll('[data-ct]').forEach(b=>b.onclick=()=>{ctype=b.dataset.ct;card=null;draw();});
  box.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{card=b.dataset.card;draw();});
  if(tab==='cfg')Title.wireSettings(box);
  if(tab==='bench')Forge.benchWire(box,draw);
 };
 const pick=(k,i)=>{sel=i;if(k==='close')return done();if(k==='title'){if(confirm('타이틀로 갈까요? 마지막 세이브 포인트 뒤의 진행은 사라져요.')){done();RPG.toTitle();}return;}tab=k;card=null;SFX.play('select');draw();};
 RPG.handler=e=>{e.preventDefault();if(RPG.isCancel(e))return done();
  if(e.key==='ArrowDown'||e.key==='s'){sel=(sel+1)%TABS.length;draw();}else if(e.key==='ArrowUp'||e.key==='w'){sel=(sel+TABS.length-1)%TABS.length;draw();}
  else if(RPG.isOk(e)&&!e.repeat)pick(TABS[sel][0],sel);RPG.held.clear();};
 draw();});}
const playTime=ms=>{const m=Math.floor((ms||0)/60000);return `플레이 ${Math.floor(m/60)}시간 ${m%60}분`;};
function body(){
 const g=RPG.state();
 if(tab==='status'){const dk=Object.keys(g.defeated),first=dk.filter(k=>RPG.mult(g.defeated[k])>=1.5).length,bt={mob:0,named:0,boss:0};for(const k of dk)bt[Battle.info(k).tier]++;
  const J=Elements.job();
  return `<h2>상태</h2><div class="pm-job"><div class="pm-crystal">${Elements.ids().map((el,i)=>`<i class="lv${J.lit[i]}" style="${Elements.vars(el)};--k:${i}" title="${esc(Elements.get(el).fantasy)}">${Elements.get(el).hanja}</i>`).join('')}<b>${esc(J.grade)}</b></div><div><small>직업 · 팔원의 수정 판정</small><h3>${esc(J.name)} <em>${esc(J.hanja)}</em></h3><p>${esc(J.note)} · 등급 ${esc(J.grade)} · MP 0</p>${J.next?`<p class="pm-note">다음 판정까지: ${esc(J.next)}</p>`:''}</div></div><div class="pm-grid"><div><small>집중력(HP)</small><b>${g.hp} / ${g.hpMax}</b></div><div><small>MP</small><b>0</b><em>마력 없음 — 공학으로 싸운다</em></div>
   <div><small>쓰러뜨린 몬스터</small><b>${dk.length}</b><em>잡몹 ${bt.mob} · 네임드 ${bt.named} · 보스 ${bt.boss}</em></div><div><small>첫 시도 처치</small><b>${dk.length?Math.round(first/dk.length*100):0}%</b><em>${first}마리 (랭크 ×1.5)</em></div>
   <div><small>마도서</small><b>${RPG.cards().length}장</b><em>영창 카드</em></div><div><small>마지막 세이브 포인트</small><b class="sm">${esc(RPG.lastPoint()||'—')}</b></div></div>
   <h3 class="pm-h3">속성 칭호 <small>그 속성 종족들의 숙련도로 — 견습(하나라도 숙련) · 술사(30% 숙련) · 대술사(60% 달인)</small></h3><div class="pm-elems">${Elements.ids().map(el=>{const E=Elements.get(el),m=Elements.mastery(el);return `<div class="pm-el lv${m.lv}" style="${Elements.vars(el)}"><i>${E.hanja}</i><b>${esc(E.fantasy)}</b><span>${esc(m.title)}</span><small>숙련 ${m.s1} · 달인 ${m.s2} / ${m.total}</small></div>`;}).join('')}</div>
   <p class="pm-note">저장은 맵의 세이브 포인트(◆)에서만 해요. 쓰러지면 마지막 세이브 포인트로 돌아가지만, 풀이 기록과 도감은 남아요.</p>`;}
 if(tab==='book'){const all=RPG.cards(),list=all.filter(c=>ctype_(c)===ctype),c=card&&all.find(x=>x.id===card);
  return `<h2>마도서 <small>${all.length}장</small></h2><div class="pm-tabs">${Object.entries(CT).map(([k,t])=>`<button data-ct="${k}" class="${ctype===k?'on':''}">${t} ${all.filter(x=>ctype_(x)===k).length}</button>`).join('')}</div>
   <div class="pm-book"><div class="pm-cards">${list.slice(0,120).map(x=>`<button class="pm-card${card===x.id?' on':''}" data-card="${x.id}"><b>${esc(x.name)}</b><code>${esc(x.lhs?Battle.front(x):x.type==='truename'?(x.keys||[]).join(' · '):x.effect||'')}</code></button>`).join('')||'<p class="pm-note">아직 이 종류의 카드가 없어요.</p>'}${list.length>120?`<p class="pm-note">…외 ${list.length-120}장</p>`:''}</div>
   <div class="pm-detail">${c?detail(c):'<p class="pm-note">카드를 고르면 뒷면(기호·단위·함정)이 보여요.</p>'}</div></div>`;}
 if(tab==='dex')return `<h2>도감</h2>${Title.dexHtml()}`;
 if(tab==='study'){const rec=records.quiz||{},S=['재료역학','기계열역학','기계유체역학','기계재료 및 유압기기','기계제작법 및 기계동력학','기계설계'];
  const sk=records.skill||{},ms=Mastery.summary(),rows=Object.entries(sk).sort((a,b)=>(b[1].st||0)-(a[1].st||0)||b[1].w-a[1].w);
  return `<h2>학습 기록 <small>게임 오버에도 남아요</small></h2>
   <h3 class="pm-h3">공학 숙련도 <small>종족마다 견습 → 숙련 → 달인 · 지금 달인 ${ms.stages[2]} · 숙련 ${ms.stages[1]} · 견습 ${ms.stages[0]}${Mastery.mental()?' · 기술 「암산」 익힘':''}</small></h3>
   ${rows.length?`<div class="pm-skill">${rows.slice(0,40).map(([c,v])=>`<div><b>${esc((window.CONCEPTS||[]).find(x=>x.id===c)?.name||c)}</b><span class="bx-stage-badge s${v.st||0}">${Mastery.NAMES[v.st||0]}</span><small>승 ${v.w} · 첫 시도 ${v.f}</small></div>`).join('')}</div>`:'<p class="pm-note">아직 싸운 종족이 없어요. 이기면 종족마다 숙련도가 쌓여요.</p>'}
   <h3 class="pm-h3">과목별 풀이 기록</h3><table class="pm-table"><tr><th>과목(지역)</th><th>몬스터</th><th>싸워 본</th><th>첫 시도 처치</th></tr>${S.map((s,i)=>{const qs=(window.QS||[]).filter(q=>q.s===i+1&&q.r!=='연습'),seen=qs.filter(q=>rec[qKey(q)]),c=qs.filter(q=>rec[qKey(q)]?.c);return `<tr><td>${s}</td><td>${qs.length}</td><td>${seen.length}</td><td>${c.length}<i style="--p:${qs.length?c.length/qs.length*100:0}%"></i></td></tr>`;}).join('')}</table>`;}
 if(tab==='cfg')return `<h2>설정</h2>${Title.settingsHtml()}`;
 if(tab==='bench')return Forge.benchHtml();
 return '';
}
function detail(c){
 const S=c.sym||{};
 return `<div class="pm-face-card"><small>${CT[ctype_(c)]} 카드</small><b>${esc(c.name)}</b>${c.lhs?`<code>${esc(Battle.front(c))}</code>`:''}${c.type==='truename'?`<p>핵심 낱말: ${esc((c.keys||[]).join(' · '))}</p><p>헷갈리는 이름: ${esc((c.fake||[]).join(' · '))}</p>`:''}${c.effect?`<p>${esc(c.effect)}</p>`:''}</div>
  ${Object.keys(S).length?`<table class="pm-table sym"><tr><th>기호</th><th>뜻</th><th>단위</th></tr>${Object.values(S).map(v=>`<tr><td><code>${esc(v.label)}</code></td><td>${esc(v.name)}</td><td>${esc(v.unit||'—')}</td></tr>`).join('')}</table>`:''}
  ${c.note?`<p class="pm-trap">함정 · ${esc(c.note)}</p>`:''}<p class="pm-note">얻는 개념: ${esc((window.CONCEPTS||[]).find(x=>x.id===c.concept)?.name||c.concept)}</p>`;}
return {open};
})();

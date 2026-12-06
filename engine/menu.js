'use strict';
// 일시정지 메뉴(필드·월드맵에서 Esc) — 왼쪽 명령 · 가운데 내용 · 오른쪽 파티 카드.
//  상태 · 마도서(카드 앞뒷면) · 도감 · 학습 기록(과목별 풀이 기록) · 설정 · 타이틀로
const PauseMenu=(()=>{
const TABS_ALL=[['status','상태'],['party','파티'],['map','지도'],['deck','덱·유물'],['book','마도서'],['bench','작업대'],['dex','도감'],['know','지식'],['quest','의뢰'],['life','생활'],['study','학습 기록'],['cfg','설정'],['title','타이틀로'],['close','닫기']];
const tabsOf=()=>TABS_ALL.filter(([k])=>typeof RPG==='undefined'||!RPG.unlocked?true:k==='deck'?RPG.unlocked('tactics'):k==='bench'?RPG.unlocked('bench'):true);
const CT={spell:'술식',compound:'합성',convert:'변환',truename:'진명',ability:'능력',support:'보조'};
const ctype_=c=>c.compound?'compound':c.type;
let tab='status',sel=0,ctype='spell',card=null,pmem=null;
function open(){return new Promise(ok=>{const prev=RPG.handler;const box=RPG.layer();tab='status';sel=0;
 const done=()=>{box.innerHTML='';RPG.handler=prev;ok();};
 const draw=()=>{const TABS=tabsOf(),g=RPG.state(),r=RPG.rank(),pct=r.next?Math.round((r.pts-r.floor)/(r.next-r.floor)*100):100;
  box.innerHTML=`<div class="pm"><nav class="pm-cmd"><header>MENU</header>${TABS.map(([k,t],i)=>`<button data-t="${k}" class="${tab===k?'on':''}${i===sel?' cur':''}">${t}</button>`).join('')}<footer>${esc((window.MAPS||{})[g.map]?.name||(window.WORLD||{}).name||'')}<br><span>${playTime(g.playTime)}</span></footer></nav>
   <main class="pm-body">${body()}</main>
   <aside class="pm-party"><div class="pm-rank"><small>ADVENTURER RANK</small><b>${r.name}</b><div class="pm-rbar"><i style="width:${pct}%"></i></div><span>${r.pts}점${r.next?` · ${r.nextName}까지 ${r.next-r.pts}`:' · 최고 랭크'}</span></div>
    ${Party.members(g).map(m=>{const d=Party.def(m.id),st=Party.stats(m),low=m.hp<=st.hp*.4,p=RPG.portrait(m.id,low?'dmg':'smile');
     const face=p?`<img src="${esc(p.src)}"${p.fb?` data-fb="${esc(p.fb)}" onerror="if(this.dataset.fb){this.src=this.dataset.fb;delete this.dataset.fb}"`:''} style="--py:${p.py}" alt="">`:(d.elem?Elements.get(d.elem).hanja:'無');
     return `<div class="pm-pc"><div class="pm-face me${p?' art':''}" style="${d.elem?Elements.vars(d.elem):''}">${face}</div><div><b>${esc(d.name)} <em style="font-style:normal;color:var(--gold);font-size:12px">Lv ${m.lv}</em></b><small>${m.id==='sangcheol'?esc(Elements.job().name)+' · MP 0':esc(d.title||'')}</small><div class="pm-bar hp"><i style="width:${m.hp/st.hp*100}%"></i></div><span>HP ${m.hp} / ${st.hp}</span></div></div>`;}).join('')}
    ${(()=>{const op=RPG.portrait('orpheia','smile');return `<div class="pm-pc"><div class="pm-face orp${op?' art':''}">${op?`<img src="${esc(op.src)}" style="--py:${op.py}" alt="">`:'<span class="pm-phone"><i></i></span>'}</div><div><b>오르페이아</b><small>${g.flags?.orpheiaBody?'전뇌시녀 안드로이드':'폰 속 전뇌시녀'}</small><div class="pm-bar sync"><i style="width:${g.sync||0}%"></i></div><span>SYNC ${g.sync||0}%</span></div></div>`;})()}</aside></div>`;
  box.querySelectorAll('[data-t]').forEach((b,i)=>b.onclick=()=>pick(TABS[i][0],i));
  wire(box,draw);
 };
 const pick=(k,i)=>{sel=i;if(k==='close')return done();if(k==='title'){if(confirm('타이틀로 갈까요? 마지막 세이브 포인트 뒤의 진행은 사라져요.')){done();RPG.toTitle();}return;}tab=k;card=null;SFX.play('select');draw();};
 RPG.handler=e=>{const TABS=tabsOf();e.preventDefault();if(RPG.isCancel(e))return done();
  if(e.key==='ArrowDown'||e.key==='s'){sel=(sel+1)%TABS.length;draw();}else if(e.key==='ArrowUp'||e.key==='w'){sel=(sel+TABS.length-1)%TABS.length;draw();}
  else if(RPG.isOk(e)&&!e.repeat)pick(TABS[sel][0],sel);RPG.held.clear();};
 draw();});}
function wire(box,draw){
 box.querySelectorAll('[data-ct]').forEach(b=>b.onclick=()=>{ctype=b.dataset.ct;card=null;draw();});
 box.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{card=b.dataset.card;draw();});
 if(tab==='cfg')Title.wireSettings(box);
 if(tab==='bench')Forge.benchWire(box,draw);
 if(tab==='party')partyWire(box,draw);
 if(tab==='know')Codex.wire(box,draw);
 if(tab==='quest')Quest.menuWire(box,draw);}
// 폰 앱 하나(engine/phone.js): 그 탭의 내용만 el에 그린다 — redraw는 다시 그리기(카드 고르기 등)
function panel(t,el,redraw){if(tab!==t)card=null;tab=t;el.innerHTML=body();wire(el,redraw);}
const playTime=ms=>{const m=Math.floor((ms||0)/60000);return `플레이 ${Math.floor(m/60)}시간 ${m%60}분`;};
function body(){
 const g=RPG.state();
 if(tab==='status'){const dk=Object.keys(g.defeated),first=dk.filter(k=>RPG.mult(g.defeated[k])>=1.5).length,bt={mob:0,named:0,boss:0};for(const k of dk)bt[Battle.info(k).tier]++;
  const J=Elements.job();
  return `<h2>상태</h2><div class="pm-job"><div class="pm-crystal">${Elements.ids().map((el,i)=>`<i class="lv${J.lit[i]}" style="${Elements.vars(el)};--k:${i}" title="${esc(Elements.get(el).fantasy)}">${Elements.get(el).hanja}</i>`).join('')}<b>${esc(J.grade)}</b></div><div><small>직업 · 팔원의 수정 판정</small><h3>${esc(J.name)} <em>${esc(J.hanja)}</em></h3><p>${esc(J.note)} · 등급 ${esc(J.grade)} · MP 0</p>${J.next?`<p class="pm-note">다음 판정까지: ${esc(J.next)}</p>`:''}</div></div><div class="pm-grid"><div><small>집중력(HP)</small><b>${g.hp} / ${g.hpMax}</b></div><div><small>MP</small><b>0</b><em>마력 없음 — 공학으로 싸운다</em></div>
   <div><small>쓰러뜨린 몬스터</small><b>${dk.length}</b><em>잡몹 ${bt.mob} · 네임드 ${bt.named} · 보스 ${bt.boss}</em></div><div><small>첫 시도 처치</small><b>${dk.length?Math.round(first/dk.length*100):0}%</b><em>${first}마리 (랭크 ×1.5)</em></div>
   <div><small>마도서</small><b>${RPG.cards().length}장</b><em>영창 카드</em></div><div><small>마지막 저장</small><b class="sm">${esc(RPG.lastPoint()||'—')}</b></div></div>
   <h3 class="pm-h3">속성 칭호 <small>그 속성 종족들의 숙련도로 — 견습(하나라도 숙련) · 술사(30% 숙련) · 대술사(60% 달인)</small></h3><div class="pm-elems">${Elements.ids().map(el=>{const E=Elements.get(el),m=Elements.mastery(el);return `<div class="pm-el lv${m.lv}" style="${Elements.vars(el)}"><i>${E.hanja}</i><b>${esc(E.fantasy)}</b><span>${esc(m.title)}</span><small>숙련 ${m.s1} · 달인 ${m.s2} / ${m.total}</small></div>`;}).join('')}</div>
   ${powersHtml()}
   <p class="pm-note">저장은 폰의 「저장」 앱으로 어디서나 해요. 세이브 포인트(◆)에서는 파티가 회복되고 그 자리가 저장돼요. 쓰러지면 마지막 저장으로 돌아가지만, 풀이 기록과 도감은 남아요.</p>`;}
 if(tab==='book'){const all=RPG.cards(),list=all.filter(c=>ctype_(c)===ctype),c=card&&all.find(x=>x.id===card);
  return `<h2>마도서 <small>${all.length}장</small></h2><div class="pm-tabs">${Object.entries(CT).map(([k,t])=>`<button data-ct="${k}" class="${ctype===k?'on':''}">${t} ${all.filter(x=>ctype_(x)===k).length}</button>`).join('')}</div>
   <div class="pm-book"><div class="pm-cards">${list.slice(0,120).map(x=>`<button class="pm-card${card===x.id?' on':''}" data-card="${x.id}"><b>${esc(x.name)}</b><code${x.lhs&&window.MathType?' class="pm-math"':''}>${x.lhs&&window.MathType?(MathType.card(x)||esc(Battle.front(x))):esc(x.lhs?Battle.front(x):x.type==='truename'?(x.keys||[]).join(' · '):x.effect||'')}</code></button>`).join('')||'<p class="pm-note">아직 이 종류의 카드가 없어요.</p>'}${list.length>120?`<p class="pm-note">…외 ${list.length-120}장</p>`:''}</div>
   <div class="pm-detail">${c?detail(c):'<p class="pm-note">카드를 고르면 뒷면(기호·단위·함정)이 보여요.</p>'}</div></div>`;}
 if(tab==='party')return partyHtml();
 if(tab==='map')return typeof Minimap!=='undefined'?Minimap.html():'';
 if(tab==='deck'){const T=window.TACTICS||{},R=window.RELICS||{},cnt={};for(const id of g.deck)cnt[id]=(cnt[id]||0)+1;
  return `<h2>덱 <small>전술 카드 ${g.deck.length}장 · 전투에서 아군 차례마다 5장, 집중 3</small></h2><div class="pm-deck">${Object.entries(cnt).map(([id,n])=>{const c=T[id]||{};return Battle.tacFace?Battle.tacFace(id,n):'';}).join('')}</div>
   <h3 class="pm-h3">공학 유물 <small>지니고 있으면 늘 켜져 있어요 — 보스·결전 보상</small></h3>${(g.relics||[]).length?`<div class="pm-relics">${g.relics.map(id=>`<div><b>${esc(R[id]?.name||id)}</b><small>${esc(R[id]?.note||'')}</small></div>`).join('')}</div>`:'<p class="pm-note">아직 없어요.</p>'}
   <p class="pm-note">카드를 빼려면 상점의 「카드 빼기」에서. 소지금 은화 ${g.money||0}닢.</p>`;}
 if(tab==='dex')return `<h2>도감</h2>${Title.dexHtml()}`;
 if(tab==='know')return Codex.html();
 if(tab==='quest')return Quest.menuHtml();
 // 생활(6단계 장치): 오늘 · 커뮤(랭크·다음 조건·캐릭터별 고유 코옵 어빌리티) · 마을 시설
 if(tab==='life'&&typeof Life!=='undefined'){const g=RPG.state(),B=window.BONDS||{},mem=g.party?.members||{};
  const bonds=Object.keys(mem).filter(x=>Party.def(x)?.elem).map(id=>{const b=Life.Bonds.get(id),n=Life.Bonds.nextNeed(id),sks=Life.Bonds.skillsOf(id),nx=n?sks[n.r]:null;
   const got=Object.entries(sks).filter(([r])=>b.rank>=+r).map(([r,s])=>`R${r} <b>${esc(s.name||'코옵')}</b>(${esc(s.note)})`).join(' · ');
   return `<div class="pm-bond"><b>${esc(Party.def(id).name)}</b><span>랭크 ${b.rank}${b.rank>=5?' · 각성':''}</span><div class="pm-bar"><i style="width:${n?Math.min(100,b.pts/n.pts*100):100}%"></i></div><small>${n?`다음 랭크 ${n.r}: 점수 ${b.pts}/${n.pts} · 숙련 개념 ${n.have}/${n.gate}${nx?` → 【${esc(nx.name||'')}】 ${esc(nx.note)}`:''}`:'최고 랭크 달성'}</small><em>${got||'코옵 어빌리티 개방 전(랭크 2부터)'}</em></div>`;}).join('')||'<p>함께하는 동료가 없다.</p>';
  const fus=(B.fusions||[]).map(f=>{const [a,b]=f.pair,ra=Life.Bonds.get(a).rank,rb=Life.Bonds.get(b).rank,on=ra>=5&&rb>=5,na=mem[a]?Party.def(a).name:'???',nb=mem[b]?Party.def(b).name:'???';
   return `<li><b>${on?'✦ 【'+esc(f.name)+'】':esc(na+' × '+nb)}</b> — ${on?`${esc(na)} × ${esc(nb)} · ${esc(f.note)}`:`두 율령 모두 커뮤 랭크 5 필요 (${mem[a]?ra:0}/5 · ${mem[b]?rb:0}/5)`}</li>`;}).join('');
  const town=Object.entries(window.TOWN||{}).map(([id,T])=>`<li><b>${esc(T.name)}</b> ${Life.Town.lv(id)}/${T.levels.length}단계</li>`).join('');
  return `<h3>생활</h3><p class="pm-day">${esc(Life.Day.label())}</p><h4>커뮤</h4>${bonds}${fus?`<h4>법칙 융합 비기</h4><ul>${fus}</ul>`:''}<h4>마을</h4><ul>${town||'<li>아직 지은 것이 없다.</li>'}</ul><h4>복습 의뢰</h4><ul>${Life.Review.list().map(r=>`<li>${esc((window.CONCEPTS||[]).find(c=>c.id===r.c)?.name||r.c)} — ${esc(r.why[1])}</li>`).join('')||'<li>붙은 의뢰가 없다.</li>'}</ul>`;}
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
// ── 파티: 전열(상철 + 율령 3)·대기, 장비
// 율령의 힘(필드 능력 — 엔진-설계 §12): 얻은 힘은 이름·설명·조작, 아직인 힘은 「???」 칸만(무엇이 있는지 미리 알리지 않게)
function powersHtml(){const P=window.POWERS||{};if(typeof Powers==='undefined'||!Object.keys(P).length||(typeof RPG!=='undefined'&&RPG.unlocked&&!RPG.unlocked('powers')))return '';const own=Powers.list(),n=Object.keys(P).length;
 return `<h3 class="pm-h3">율령의 힘 <small>율령과 계약하면 필드에서 길을 여는 힘이 생겨요 · ${own.length}/${n}</small></h3><div class="pm-powers">${Object.entries(P).map(([id,p])=>Powers.has(id)?`<div class="pm-pow on"><i>${esc(p.icon||'✦')}</i><b>${esc(p.name)}</b><span>${esc(Party.def(p.from).name||'')}</span><p>${esc(p.desc)}${p.key?` <kbd>${esc(p.key)}</kbd>`:''}</p></div>`:`<div class="pm-pow"><i>?</i><b>???</b></div>`).join('')}</div>`;}
function partyHtml(){const g=RPG.state(),P=g.party,E=window.EQUIP||{},ids=[...P.front,...P.bench];pmem=pmem&&P.members[pmem]?pmem:ids[0];
 const m=P.members[pmem],d=Party.def(pmem),st=Party.stats(m),inv=Object.entries(g.items||{}).filter(([,n])=>n>0);
 const S=g.stats||{},sl=k=>RPG.statLv(k);
 return `<h2>파티 <small>전열 ${P.front.length}/4 · 소지금 은화 ${g.money||0}닢</small></h2>
  <div class="pm-party-list">${ids.map(id=>{const x=P.members[id],dd=Party.def(id),xs=Party.stats(x),front=P.front.includes(id),p=RPG.portrait(id,'smile');return `<button class="pm-mem${id===pmem?' on':''}" data-mem="${id}" style="${dd.elem?Elements.vars(dd.elem):''}">${p?`<span class="pm-mem-face"><img src="${esc(p.src)}"${p.fb?` data-fb="${esc(p.fb)}" onerror="if(this.dataset.fb){this.src=this.dataset.fb;delete this.dataset.fb}"`:''} style="--py:${p.py}" alt=""></span>`:`<i>${dd.elem?Elements.get(dd.elem).hanja:'無'}</i>`}<b>${esc(dd.name)}</b><small>Lv ${x.lv} · ${front?'전열':'대기'}</small><span>HP ${x.hp}/${xs.hp}</span></button>`;}).join('')}</div>
  <div class="pm-mem-detail"><h3>${esc(d.name)} <small>${esc(d.title||'')} · Lv ${m.lv} · 다음 레벨까지 ${Party.need(m.lv)-m.exp}</small></h3>
   ${d.trait?`<p class="pm-note">✦ 고유 특성 <b>${esc(d.trait.name)}</b> — ${esc(d.trait.note)}</p>`:''}
   ${pmem!=='sangcheol'&&typeof Life!=='undefined'?(()=>{const bf=Life.Bonds.fx(pmem);return bf.list?.length?`<p class="pm-note">♪ 코옵 어빌리티(랭크 ${Life.Bonds.get(pmem).rank}) — ${bf.list.map(s=>`<b>${esc(s.name)}</b>(${esc(s.note)})`).join(' · ')}</p>`:'';})():''}
    <div class="pm-stats">${[['HP',st.hp],['공격',st.atk],['방어',st.def],['속도',st.spd]].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
   ${pmem!=='sangcheol'?`<button class="pm-btn" data-swap>${P.front.includes(pmem)?'대기로 빼기':'전열로 넣기'}</button>`:'<p class="pm-note">상철은 늘 전열 — 식을 세우는 지휘예요.</p>'}
   <h4>장비</h4><div class="pm-slots">${['weapon','armor','charm'].map(sl=>{const id=m.equip?.[sl],e=E[id];return `<div class="pm-slot"><small>${Shop.slotName(sl)}</small><b>${e?esc(e.name):'—'}</b><em>${e?esc(Shop.statTxt(e)):''}</em>${e?`<button data-unequip="${sl}">빼기</button>`:''}</div>`;}).join('')}</div>
   <h4>가방 <small>누르면 장착</small></h4><div class="pm-bag">${inv.filter(([id])=>Party.canWear(pmem,id)).map(([id,n])=>`<button data-equip="${id}"><b>${esc(E[id]?.name||id)}</b><small>${esc(Shop.slotName(E[id]?.slot))} · ${esc(Shop.statTxt(E[id]||{}))}</small><em>${n}</em></button>`).join('')||'<p class="pm-note">장착할 수 있는 장비가 없어요 — 상점에서.</p>'}</div>
   ${(()=>{const bs=typeof RPG!=='undefined'&&RPG.orpUnlocked?RPG.orpUnlocked(g):[];if(pmem!=='sangcheol'||!bs.length)return '';RPG.orpSync(g);const mx=RPG.orpMaxSlots(g),eq=g.orpModules||[];return `<h4>오르페이아 생체의체 모듈 <small>${eq.length}/${mx}칸 장착 · 누르면 교체 (보유 ${bs.length}개)</small></h4><div class="pm-bag pm-orpmods">${bs.map(c=>{const on=eq.includes(c.id);return `<button type="button" class="pm-orpmod${on?' on':''}" data-orpmod="${esc(c.id)}"><b>${on?'▣ 장착':'◇ 대기'} · ${esc(c.body)}</b><small>${esc(c.bodyNote||'')}</small></button>`;}).join('')}</div>`;})()}
   ${(()=>{const fs=typeof Bonds!=='undefined'&&Bonds.fusions?Bonds.fusions(ids):[];return fs.length?`<h4>법칙 융합 <small>커뮤 랭크 5 합동 효과</small></h4><div class="pm-bag">${fs.map(f=>`<div class="pm-slot"><small>${f.pair.map(x=>Party.def(x).name).join(' × ')}</small><b>${esc(f.name)}</b><em>${esc(f.note)}</em></div>`).join('')}</div>`:'';})()}
   ${pmem==='sangcheol'?`<h4>상철의 능력치 <small>활동으로 오른다 — 커뮤·의뢰·공방·지역 진입의 조건(전투 판정에는 쓰지 않음)</small></h4><div class="pm-stats">${Object.entries(RPG.STAT_NAMES).map(([k,t])=>`<div><small>${t}</small><b>${'◆'.repeat(sl(k))}${'◇'.repeat(5-sl(k))}</b><em>${S[k]||0}</em></div>`).join('')}</div>`:''}</div>`;}
function partyWire(box,draw){const g=RPG.state(),P=g.party;
 box.querySelectorAll('[data-mem]').forEach(b=>b.onclick=()=>{pmem=b.dataset.mem;SFX.play('select');draw();});
 box.querySelector('[data-swap]')?.addEventListener('click',()=>{if(P.front.includes(pmem)){P.front=P.front.filter(x=>x!==pmem);P.bench.push(pmem);}else{if(P.front.length>=4)return toast('전열은 4명까지예요');P.bench=P.bench.filter(x=>x!==pmem);P.front.push(pmem);}SFX.play('select');draw();});
 box.querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>{const id=b.dataset.equip,e=(window.EQUIP||{})[id],m=P.members[pmem];const old=m.equip[e.slot];if(old)g.items[old]=(g.items[old]||0)+1;m.equip[e.slot]=id;g.items[id]--;m.hp=Math.min(m.hp,Party.stats(m).hp);SFX.play('stamp');draw();});
 box.querySelectorAll('[data-unequip]').forEach(b=>b.onclick=()=>{const m=P.members[pmem],sl=b.dataset.unequip,id=m.equip[sl];if(!id)return;g.items[id]=(g.items[id]||0)+1;delete m.equip[sl];m.hp=Math.min(m.hp,Party.stats(m).hp);SFX.play('select');draw();});
 box.querySelectorAll('[data-orpmod]').forEach(b=>b.onclick=()=>{const r=RPG.toggleOrpMod(b.dataset.orpmod);SFX.play(r?'stamp':'select');draw();});}
function detail(c){
 const S=c.sym||{};
 return `${c.type!=='truename'&&Battle.cardFace?`<div class="pm-face-big">${Battle.cardFace(c)}</div>`:''}<div class="pm-face-card"><small>${CT[ctype_(c)]} 카드${c.type!=='truename'&&Battle.rankOf?` · ${Battle.rankOf(c)}`:''}</small><b>${esc(c.name)}</b>${c.lhs?`<code class="pm-math">${(window.MathType&&MathType.card(c))||esc(Battle.front(c))}</code>`:''}${c.type==='truename'?`<p>핵심 낱말: ${esc((c.keys||[]).join(' · '))}</p><p>헷갈리는 이름: ${esc((c.fake||[]).join(' · '))}</p>`:''}${c.effect?`<p>${esc(c.effect)}</p>`:''}</div>
  ${Object.keys(S).length?`<table class="pm-table sym"><tr><th>기호</th><th>뜻</th><th>단위</th></tr>${Object.values(S).map(v=>`<tr><td><code class="pm-math"><span class="mt">${window.MathType?MathType.label(v.label):esc(v.label)}</span></code></td><td>${esc(v.name)}</td><td>${esc(v.unit||'—')}</td></tr>`).join('')}</table>`:''}
  ${c.note?`<p class="pm-trap">함정 · ${esc(c.note)}</p>`:''}<p class="pm-note">얻는 개념: ${esc((window.CONCEPTS||[]).find(x=>x.id===c.concept)?.name||c.concept)}</p>`;}
return {open,panel,playTime};
})();

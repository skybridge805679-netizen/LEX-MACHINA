'use strict';
// 타이틀 — RPG 첫 화면: 새 모험(이야기 첫 장부터) · 이어하기 · 불러오기 · 훈련장 · 도감 · 설정 · 기록실(지나온 장·노트·그림 다시 보기) · 엔진 시험장(개발용)
//  모양(2026.11.30 주인님 지정): 왼쪽 위 로고 + 그 아래 상자 없는 세로 메뉴(◆ 커서, 왼쪽 룬 레일) · 오른쪽은 타이틀 일러스트 자리.
//   - 일러스트 assets/cg_title_mech.webp(새로 뽑을 예정)가 있으면 화면 전체에 깔고 왼쪽을 어둡게 덮어 글자를 살린다(.has-art).
//   - 없으면 오른쪽에 술식진이 그 자리를 채운다. 기존 오르페이아 스탠딩은 쓰지 않는다.
//   - 마우스를 움직이면 그림·술식진이 살짝 따라 움직인다(시차).
//  훈련장: 지역(과목) → 종족(개념)을 고르면 그 종족 몬스터와 연달아 싸운다(게임 진행과 따로 — 랭크 없음, 지면 훈련 종료).
const Title=(()=>{
let sel=0,view='main';
const SUBJ=['기초','재료역학','기계열역학','기계유체역학','기계재료 및 유압기기','기계제작법 및 기계동력학','기계설계'];
const FORMULAS=['τ = T / Zp','σ = pd / 2t','Q = A·V','η = 1 − T_L/T_H','P = T·ω','δ = PL / AE','Re = ρVD / μ','pv = RT','M = σ·Z','h = v² / 2g','F = m·a','W = ∫p dV'];
// 엔진 시험장은 만드는 사람용 — 주소 끝에 ?dev를 붙였을 때만 메뉴에 나온다(2026.12.03 주인님: 개발 중 문구 정리)
const DEV=/[?&]dev\b/.test(location.search);
const items=()=>[
 {k:'new',t:'새 모험',e:'NEW GAME',g:'✦',d:'폰 하나 들고, 마력 0으로 이세계에 떨어진다'},
 {k:'cont',t:'이어하기',e:'CONTINUE',g:'⟳',d:'가장 최근 기록에서 다시',off:!RPG.hasSave()&&!VN.hasSave()},
 {k:'load',t:'불러오기',e:'LOAD',g:'▤',d:'세이브 포인트·슬롯 고르기',off:!RPG.hasSave()},
 {k:'arena',t:'훈련장',e:'ARENA',g:'⚔',d:'종족을 골라 문제 몬스터와 대전'},
 {k:'dex',t:'몬스터 도감',e:'BESTIARY',g:'◈',d:'만난 종족과 쓰러뜨린 기록'},
 {k:'cfg',t:'설정',e:'CONFIG',g:'⚙',d:'소리·대사 속도'},
 {k:'lab',t:'기록실',e:'ARCHIVE',g:'✎',d:'지나온 장·노트·그림 다시 보기'},
 ...(DEV?[{k:'test',t:'엔진 시험장',e:'TEST FIELD',g:'⚙',d:'맵·전투 장치를 돌려 보는 개발용 마을'}]:[]),
];
const ART='cg_title_mech';
function show(){
 view='main';RPG.scene='title';RPG.handler=keys;Field.stop?.();BGM.play('bgm_title');document.body.classList.add('vn-mode');
 for(const d of document.querySelectorAll('dialog[open]'))d.close();
 const last=RPG.lastSave();
 $('#main').innerHTML=`<section class="tt" aria-label="타이틀">
  <div class="tt-bg"><svg class="tt-circle" viewBox="0 0 600 600">${circle()}</svg><div class="tt-formulas">${FORMULAS.map((f,i)=>`<span style="left:${(i*37)%92+4}%;animation-delay:${-i*2.3}s">${esc(f)}</span>`).join('')}</div></div>
  <div class="tt-art"><img src="${asset(ART+'.webp')}" alt=""></div><div class="tt-shade"></div><div class="tt-sparks">${[...Array(18)].map((_,i)=>`<i style="left:${(i*53)%100}%;animation-delay:${-i*.9}s;animation-duration:${6+(i%5)}s"></i>`).join('')}</div>
  <div class="tt-logo"><img class="tt-emblem" src="assets/ui-deco/ui_logo_emblem.webp" alt="" onerror="this.remove()"><small>ORPHEIA · 律令機械</small><h1 class="lx-word" aria-label="LEX MACHINA 렉스 마키나"><span>LEX</span>MACHINA</h1><div class="lx-sub">ZERO MANA, ALL LAW</div><p><b>렉스 마키나</b> — 마력 0의 지구인, 법칙의 화신과 계약하다</p><i class="tt-circuit"></i></div>
  <nav class="tt-menu" id="ttMenu" aria-label="메뉴"></nav>
  <footer class="tt-foot"><span>${last?`최근 기록 · ${esc(last.label)} · 랭크 <b>${esc(last.rank)}</b>`:'기록 없음'}</span><span>↑↓ 고르기 · Enter 결정</span><span>문제 몬스터 ${(window.QS||[]).length}마리 · 영창 카드 ${(window.CARDS||[]).length}장</span></footer>
  <div class="tt-sub" id="ttSub" hidden></div></section>`;
 const sec=$('.tt'),img=$('.tt-art img');
 img.onload=()=>sec.classList.add('has-art');img.onerror=()=>img.remove();
 sec.onmousemove=e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;sec.style.setProperty('--px',x.toFixed(3));sec.style.setProperty('--py',y.toFixed(3));};
 menu();
}
function circle(){
 const ticks=[...Array(72)].map((_,i)=>{const a=i*5*Math.PI/180,r1=i%6?268:258;return `<line x1="${300+Math.cos(a)*r1}" y1="${300+Math.sin(a)*r1}" x2="${300+Math.cos(a)*278}" y2="${300+Math.sin(a)*278}"/>`;}).join('');
 const gear=[...Array(24)].map((_,i)=>{const a=i*15*Math.PI/180;return `<rect x="292" y="${300-212}" width="16" height="20" transform="rotate(${i*15} 300 300)"/>`;}).join('');
 const runes='ΣΔΩπτσμρηθλω∫∂√∞'.split('').map((c,i,arr)=>{const a=i/arr.length*2*Math.PI;return `<text x="${300+Math.cos(a)*238}" y="${300+Math.sin(a)*238+8}" text-anchor="middle">${c}</text>`;}).join('');
 return `<g class="c1"><circle cx="300" cy="300" r="280"/><circle cx="300" cy="300" r="250"/>${ticks}${runes}</g><g class="c2">${gear}<circle cx="300" cy="300" r="190"/><path d="M300 110 L465 395 L135 395Z"/><path d="M300 490 L135 205 L465 205Z"/></g><g class="c3"><circle cx="300" cy="300" r="120"/><circle cx="300" cy="300" r="60"/><path d="M180 300 H420 M300 180 V420"/></g>`;
}
function menu(){const m=$('#ttMenu');if(!m)return;const it=items();if(it[sel]?.off)sel=it.findIndex(x=>!x.off);
 m.innerHTML=it.map((x,i)=>`<button data-k="${x.k}" class="${i===sel?'on':''}" ${x.off?'disabled':''}><i>${x.g}</i><b>${x.t}</b><em>${x.e}</em><small>${x.d}</small></button>`).join('');
 m.querySelectorAll('[data-k]').forEach((b,i)=>{b.onclick=()=>{sel=i;go(b.dataset.k);};b.onmouseenter=()=>{if(!b.disabled&&sel!==i){sel=i;SFX.play('select');m.querySelectorAll('button').forEach((x,j)=>x.classList.toggle('on',j===i));}};});}
function move(dir){const it=items(),n=it.length;let i=sel;do i=(i+dir+n)%n;while(it[i].off);if(i===sel)return;sel=i;SFX.play('select');menu();}
function keys(e){
 if(view!=='main'){if(RPG.isCancel(e)){e.preventDefault();closeSub();}return;}
 if(['ArrowDown','s'].includes(e.key)){e.preventDefault();move(1);}
 else if(['ArrowUp','w'].includes(e.key)){e.preventDefault();move(-1);}
 else if(RPG.isOk(e)&&!e.repeat){e.preventDefault();go(items()[sel].k);}
 RPG.held.clear();
}
function go(k){SFX.play('confirm');
 if(k==='new')return RPG.newStory();
 if(k==='test')return RPG.newGame();
 // 이어하기: 이야기(VN 자동 저장)와 맵 세이브 중 더 최근 것 — 이야기 맵이 생기면 세이브를 하나로 모은다
 if(k==='cont'){const v=VN.hasSave(),r=RPG.lastSave();if(v&&(!r||!RPG.hasSave()||VN.lastTime()>=r.time))return VN.resume();return RPG.continueGame();}
 if(k==='load')return sub('세이브 불러오기',slotsHtml(),wireSlots);
 if(k==='arena')return arena();
 if(k==='dex')return sub('몬스터 도감',dexHtml(),null);
 if(k==='cfg')return sub('설정',settingsHtml(),wireSettings);
 if(k==='lab')return VN.title({legacy:true});
}
function sub(title,html,wire){view='sub';const s=$('#ttSub');s.hidden=false;s.innerHTML=`<div class="tt-win"><header><b>${esc(title)}</b><button data-x>닫기 ✕ <small>Esc</small></button></header><div class="tt-win-body">${html}</div></div>`;s.querySelector('[data-x]').onclick=closeSub;wire&&wire(s);}
function closeSub(){view='main';const s=$('#ttSub');if(s){s.hidden=true;s.innerHTML='';}}

// ── 세이브 슬롯
function slotsHtml(){const all=RPG.saves();return all.map(s=>`<button class="tt-slot" data-slot="${s.id}" ${s.snap?'':'disabled'}><b>${s.id==='point'?'마지막 세이브 포인트':'슬롯 '+s.id}</b>${s.snap?`<span>${esc(s.snap.label)}</span><span>랭크 <em>${esc(s.snap.rank)}</em></span><small>${new Date(s.snap.time).toLocaleString('ko-KR')}</small>`:'<span>비어 있음</span>'}</button>`).join('');}
function wireSlots(s){s.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>RPG.loadSlot(b.dataset.slot));}

// ── 도감(학습 기록: 게임 오버에도 남는다)
function dexHtml(){
 const d=records.dex||{},cons=window.CONCEPTS||[],by={};
 for(const k of Object.keys(d)){const i=Battle.info(k);(by[i.concept]||(by[i.concept]={seen:0,beat:0,key:k})).seen++;if(d[k].beat)by[i.concept].beat++;}
 const total=Object.keys(d).length,beat=Object.keys(d).filter(k=>d[k].beat).length;
 return `<p class="tt-note">만난 몬스터 <b>${total}</b> · 쓰러뜨린 몬스터 <b>${beat}</b> · 종족 <b>${Object.keys(by).length}</b> / ${cons.length}</p>`+Elements.ids().map(el=>{const cs=cons.filter(c=>Elements.of(c.id)===el);if(!cs.length)return '';const E=Elements.get(el),m=Elements.mastery(el);
  return `<h4 style="${Elements.vars(el)}" class="el-h"><i>${E.hanja}</i> ${esc(E.fantasy)} <small>${esc(E.domain)} · 칭호 ${esc(m.title)}</small></h4><div class="tt-dex">${cs.map(c=>{const r=by[c.id],ms=Mastery.stage(c.id);return `<div class="tt-dex-c${r?'':' unknown'}">${r?MonsterArt.svg(r.key,{subj:c.subj,elem:el,concept:c.id,tier:'mob',tear:ms>=2?2:r.beat?1:0}):'<span>?</span>'}<b>${r?esc(c.name):'???'}</b><small>${r?`만남 ${r.seen} · 조율 ${r.beat}`:'아직 못 만남'}</small>${r?`<span class="bx-stage-badge s${ms}">${Mastery.NAMES[ms]}</span>`:''}</div>`;}).join('')}</div>`;}).join('');
}

// ── 설정(타이틀·일시정지 메뉴 공용)
function settingsHtml(){const b=BGM.settings(),f=SFX.settings();
 return `<div class="tt-cfg"><label>배경 음악<input type="range" min="0" max="1" step=".05" value="${b.volume}" data-cfg="bgm"></label><label class="chk"><input type="checkbox" data-cfg="bgmMute" ${b.muted?'checked':''}> 음악 끄기</label>
  <label>효과음<input type="range" min="0" max="1" step=".05" value="${f.volume}" data-cfg="sfx"></label><label class="chk"><input type="checkbox" data-cfg="sfxMute" ${f.muted?'checked':''}> 효과음 끄기</label>
  <label>대사 속도<input type="range" min="0" max="60" step="2" value="${60-(records.textSpeed??28)}" data-cfg="text"></label>
  <label>전투 연출 속도<select data-cfg="bspeed">${[[1,'보통'],[.6,'빠름'],[.3,'아주 빠름']].map(([v,t])=>`<option value="${v}" ${(records.battleSpeed??1)==v?'selected':''}>${t}</option>`).join('')}</select></label>
  <h4>회화창 테마</h4>${typeof UISkin!=='undefined'?UISkin.html():''}
  <p class="tt-note">계산은 손에 든 공학용 계산기로 해요. 게임 안에는 계산기가 없어요.</p></div>`;}
function wireSettings(s){if(typeof UISkin!=='undefined')UISkin.wire(s);s.querySelectorAll('[data-cfg]').forEach(i=>i.oninput=()=>{const v=i.type==='checkbox'?i.checked:+i.value;
 ({bgm:()=>BGM.setVolume(v),bgmMute:()=>BGM.setMuted(v),sfx:()=>{SFX.setVolume(v);SFX.play('select');},sfxMute:()=>SFX.setMuted(v),text:()=>{records.textSpeed=60-v;save();},bspeed:()=>{records.battleSpeed=v;save();}})[i.dataset.cfg]();});
 s.querySelectorAll('select[data-cfg]').forEach(i=>i.onchange=i.oninput);}

// ── 훈련장
function pool(cid){return Object.entries(window.QMAP||{}).filter(([k,c])=>c===cid&&QBY[k]&&!QBY[k].x).map(([k])=>k).concat((window.QS||[]).filter(q=>q.r==='연습'&&q.unit===cid&&q.calc).map(q=>qKey(q)));}
function arena(){
 const cons=window.CONCEPTS||[];
 sub('훈련장',`<p class="tt-note">종족을 고르면 그 종족 몬스터가 차례로 나와요. 훈련용 마도서(모든 카드)를 쓰고, 랭크는 오르지 않아요. 풀이 기록과 도감은 남아요.</p>`+SUBJ.map(sj=>{const cs=cons.filter(c=>c.subj===sj).map(c=>[c,pool(c.id)]).filter(([,p])=>p.length);if(!cs.length)return '';
  return `<h4>${esc(sj)}</h4><div class="tt-arena">${cs.map(([c,p])=>`<button data-c="${c.id}"><b>${esc(c.name)}</b><small>${p.length}마리 · Lv ${Math.min(...p.map(RPG.level))}~${Math.max(...p.map(RPG.level))}</small></button>`).join('')}</div>`;}).join(''),
+(typeof Duel!=='undefined'?`<h4>율령 결전 — 챕터 졸업 시험</h4><div class="tt-arena">${Duel.all().map(p=>`<button data-duel="${p.ch.id}"><b>제${p.ch.no}율령 · ${esc(p.ch.name)}</b><small>갑주 ${p.parts.length}부위 + 핵 · 실전 ${p.parts.reduce((s,x)=>s+x.qs.length,0)+(p.core?1:0)}문제</small></button>`).join('')}</div>`:''),
  s=>{s.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>fight(b.dataset.c));s.querySelectorAll('[data-duel]').forEach(b=>b.onclick=()=>duel(b.dataset.duel));});
}
async function duel(id){RPG.training();await Duel.start(id,{arena:true});show();arena();}
async function fight(cid){
 const keys=pool(cid).sort(()=>Math.random()-.5);
 RPG.training();          // 훈련용 진행 상태(저장하지 않음, 모든 카드)
 for(const k of keys){const r=await Battle.start(k,{arena:true});if(r!=='win')break;}
 show();arena();
}
return {show,settingsHtml,wireSettings,dexHtml};
})();

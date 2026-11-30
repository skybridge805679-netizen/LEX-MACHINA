'use strict';
// 타이틀 — RPG 첫 화면: 새 모험 · 이어하기 · 불러오기 · 훈련장 · 도감 · 설정 · 기록실(스토리 확정 전 VN 시험본)
//  모양(2026.11.30 주인님 지정: 왼쪽에 세운 직사각형 메뉴는 쓰지 않는다): 화면 가운데 술식진, 그 둘레에 메뉴 문장(紋章)이 고리로 돈다.
//  ←/→(↑/↓)로 고리를 돌리면 고른 문장이 아래 정면으로 와서 커지고, 그 밑 명판에 이름·설명이 뜬다. Enter로 들어간다.
//  인물 그림은 새로 뽑을 예정이라 쓰지 않는다(그림이 생기면 술식진 뒤에 세운다).
//  훈련장: 지역(과목) → 종족(개념)을 고르면 그 종족 몬스터와 연달아 싸운다(게임 진행과 따로 — 랭크 없음, 지면 훈련 종료).
const Title=(()=>{
let sel=0,view='main';
const SUBJ=['기초','재료역학','기계열역학','기계유체역학','기계재료 및 유압기기','기계제작법 및 기계동력학','기계설계'];
const FORMULAS=['τ = T / Zp','σ = pd / 2t','Q = A·V','η = 1 − T_L/T_H','P = T·ω','δ = PL / AE','Re = ρVD / μ','pv = RT','M = σ·Z','h = v² / 2g','F = m·a','W = ∫p dV'];
const items=()=>[
 {k:'new',t:'새 모험',e:'NEW GAME',g:'✦',d:'폰 하나 들고, 마력 0으로 이세계에 떨어진다'},
 {k:'cont',t:'이어하기',e:'CONTINUE',g:'⟳',d:'가장 최근 기록에서 다시',off:!RPG.hasSave()},
 {k:'load',t:'불러오기',e:'LOAD',g:'▤',d:'세이브 포인트·슬롯 고르기',off:!RPG.hasSave()},
 {k:'arena',t:'훈련장',e:'ARENA',g:'⚔',d:'종족을 골라 문제 몬스터와 대전'},
 {k:'dex',t:'몬스터 도감',e:'BESTIARY',g:'◈',d:'만난 종족과 쓰러뜨린 기록'},
 {k:'cfg',t:'설정',e:'CONFIG',g:'⚙',d:'소리·대사 속도'},
 {k:'lab',t:'기록실',e:'ARCHIVE',g:'✎',d:'스토리 확정 전 VN 시험본'},
];
let rot=90;   // 고리 회전(도). 고른 문장이 90°(아래 정면)에 오게 누적으로 돌린다
function show(){
 view='main';rot=90-sel*360/items().length;RPG.scene='title';RPG.handler=keys;Field.stop?.();BGM.play('bgm_title');document.body.classList.add('vn-mode');
 for(const d of document.querySelectorAll('dialog[open]'))d.close();
 const last=RPG.lastSave(),r=last?last.rank:'—';
 $('#main').innerHTML=`<section class="tt" aria-label="타이틀">
  <div class="tt-bg"><svg class="tt-circle" viewBox="0 0 600 600">${circle()}</svg><div class="tt-formulas">${FORMULAS.map((f,i)=>`<span style="--i:${i};left:${(i*37)%92+4}%;animation-delay:${-i*2.3}s">${esc(f)}</span>`).join('')}</div></div>
  <div class="tt-logo"><small>MAGITECH ENGINEERING · 機械工學</small><h1>공학 오르페이아</h1><p>마력 0의 지구인, 공학으로 살아남기</p></div>
  <nav class="tt-ring-wrap" aria-label="메뉴"><div class="tt-ring" id="ttRing"></div></nav>
  <div class="tt-plate" id="ttPlate"></div>
  <footer class="tt-foot"><span>${last?`최근 기록 · ${esc(last.label)} · 랭크 ${esc(r)}`:'기록 없음'}</span><span>문제 몬스터 ${(window.QS||[]).length}마리 · 영창 카드 ${(window.CARDS||[]).length}장</span></footer>
  <div class="tt-sub" id="ttSub" hidden></div></section>`;
 menu();
}
function circle(){
 const ticks=[...Array(72)].map((_,i)=>{const a=i*5*Math.PI/180,r1=i%6?268:258;return `<line x1="${300+Math.cos(a)*r1}" y1="${300+Math.sin(a)*r1}" x2="${300+Math.cos(a)*278}" y2="${300+Math.sin(a)*278}"/>`;}).join('');
 const gear=[...Array(24)].map((_,i)=>{const a=i*15*Math.PI/180;return `<rect x="292" y="${300-212}" width="16" height="20" transform="rotate(${i*15} 300 300)"/>`;}).join('');
 const runes='ΣΔΩπτσμρηθλω∫∂√∞'.split('').map((c,i,arr)=>{const a=i/arr.length*2*Math.PI;return `<text x="${300+Math.cos(a)*238}" y="${300+Math.sin(a)*238+8}" text-anchor="middle">${c}</text>`;}).join('');
 return `<g class="c1"><circle cx="300" cy="300" r="280"/><circle cx="300" cy="300" r="250"/>${ticks}${runes}</g><g class="c2">${gear}<circle cx="300" cy="300" r="190"/><path d="M300 110 L465 395 L135 395Z"/><path d="M300 490 L135 205 L465 205Z"/></g><g class="c3"><circle cx="300" cy="300" r="120"/><circle cx="300" cy="300" r="60"/><path d="M180 300 H420 M300 180 V420"/></g>`;
}
function menu(){const ring=$('#ttRing');if(!ring)return;const it=items(),n=it.length,step=360/n;
 if(it[sel]?.off){sel=it.findIndex(x=>!x.off);rot=90-sel*step;}
 ring.style.setProperty('--rot',rot+'deg');
 if(!ring.children.length){ring.innerHTML=it.map((x,i)=>`<button class="tt-sig" style="--a:${i*step}deg" data-i="${i}" ${x.off?'disabled':''} aria-label="${x.t}"><span class="tt-hex"><i>${x.g}</i></span><em>${x.e}</em></button>`).join('');
  ring.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(i===sel)return go(it[i].k);turnTo(i);});}
 ring.querySelectorAll('[data-i]').forEach(b=>b.classList.toggle('on',+b.dataset.i===sel));
 const x=it[sel];$('#ttPlate').innerHTML=`<small>${x.e}</small><b>${x.t}</b><p>${x.d}</p><span>Enter · 클릭으로 들어가기 &nbsp; ←/→ 고리 돌리기</span>`;}
// 가장 짧은 쪽으로 돌린다
function turnTo(i){const n=items().length,step=360/n;let d=(i-sel)%n;if(d>n/2)d-=n;if(d<-n/2)d+=n;sel=i;rot-=d*step;SFX.play('select');menu();}
function move(dir){const it=items(),n=it.length;let i=sel;do i=(i+dir+n)%n;while(it[i].off);const step=360/n;let d=(i-sel+n)%n;if(dir<0)d-=n;if(d===0)return;sel=i;rot-=d*step;SFX.play('select');menu();}
function keys(e){
 if(view!=='main'){if(RPG.isCancel(e)){e.preventDefault();closeSub();}return;}
 if(['ArrowRight','ArrowDown','d','s'].includes(e.key)){e.preventDefault();move(1);}
 else if(['ArrowLeft','ArrowUp','a','w'].includes(e.key)){e.preventDefault();move(-1);}
 else if(RPG.isOk(e)&&!e.repeat){e.preventDefault();go(items()[sel].k);}
 RPG.held.clear();
}
function go(k){SFX.play('confirm');
 if(k==='new'){if(RPG.hasSave()&&!confirm('새 모험을 시작할까요? 세이브 슬롯은 그대로 남아요.'))return;return RPG.newGame();}
 if(k==='cont')return RPG.continueGame();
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
 return `<p class="tt-note">만난 몬스터 <b>${total}</b> · 쓰러뜨린 몬스터 <b>${beat}</b> · 종족 <b>${Object.keys(by).length}</b> / ${cons.length}</p>`+SUBJ.map(sj=>{const cs=cons.filter(c=>c.subj===sj);if(!cs.length)return '';
  return `<h4>${esc(sj)} <small>${MonsterArt.kin(sj).name}</small></h4><div class="tt-dex">${cs.map(c=>{const r=by[c.id];return `<div class="tt-dex-c${r?'':' unknown'}">${r?MonsterArt.svg(r.key,{subj:sj,tier:'mob',glyph:Battle.glyph(r.key)}):'<span>?</span>'}<b>${r?esc(c.name):'???'}</b><small>${r?`만남 ${r.seen} · 처치 ${r.beat}`:'아직 못 만남'}</small></div>`;}).join('')}</div>`;}).join('');
}

// ── 설정(타이틀·일시정지 메뉴 공용)
function settingsHtml(){const b=BGM.settings(),f=SFX.settings();
 return `<div class="tt-cfg"><label>배경 음악<input type="range" min="0" max="1" step=".05" value="${b.volume}" data-cfg="bgm"></label><label class="chk"><input type="checkbox" data-cfg="bgmMute" ${b.muted?'checked':''}> 음악 끄기</label>
  <label>효과음<input type="range" min="0" max="1" step=".05" value="${f.volume}" data-cfg="sfx"></label><label class="chk"><input type="checkbox" data-cfg="sfxMute" ${f.muted?'checked':''}> 효과음 끄기</label>
  <label>대사 속도<input type="range" min="0" max="60" step="2" value="${60-(records.textSpeed??28)}" data-cfg="text"></label>
  <p class="tt-note">계산은 손에 든 공학용 계산기로 해요. 게임 안에는 계산기가 없어요.</p></div>`;}
function wireSettings(s){s.querySelectorAll('[data-cfg]').forEach(i=>i.oninput=()=>{const v=i.type==='checkbox'?i.checked:+i.value;
 ({bgm:()=>BGM.setVolume(v),bgmMute:()=>BGM.setMuted(v),sfx:()=>{SFX.setVolume(v);SFX.play('select');},sfxMute:()=>SFX.setMuted(v),text:()=>{records.textSpeed=60-v;save();}})[i.dataset.cfg]();});}

// ── 훈련장
function pool(cid){return Object.entries(window.QMAP||{}).filter(([k,c])=>c===cid&&QBY[k]&&!QBY[k].x).map(([k])=>k).concat((window.QS||[]).filter(q=>q.r==='연습'&&q.unit===cid&&q.calc).map(q=>qKey(q)));}
function arena(){
 const cons=window.CONCEPTS||[];
 sub('훈련장',`<p class="tt-note">종족을 고르면 그 종족 몬스터가 차례로 나와요. 훈련용 마도서(모든 카드)를 쓰고, 랭크는 오르지 않아요. 풀이 기록과 도감은 남아요.</p>`+SUBJ.map(sj=>{const cs=cons.filter(c=>c.subj===sj).map(c=>[c,pool(c.id)]).filter(([,p])=>p.length);if(!cs.length)return '';
  return `<h4>${esc(sj)}</h4><div class="tt-arena">${cs.map(([c,p])=>`<button data-c="${c.id}"><b>${esc(c.name)}</b><small>${p.length}마리 · Lv ${Math.min(...p.map(RPG.level))}~${Math.max(...p.map(RPG.level))}</small></button>`).join('')}</div>`;}).join(''),
  s=>s.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>fight(b.dataset.c)));
}
async function fight(cid){
 const keys=pool(cid).sort(()=>Math.random()-.5);
 RPG.training();          // 훈련용 진행 상태(저장하지 않음, 모든 카드)
 for(const k of keys){const r=await Battle.start(k,{arena:true});if(r!=='win')break;}
 show();arena();
}
return {show,settingsHtml,wireSettings,dexHtml};
})();

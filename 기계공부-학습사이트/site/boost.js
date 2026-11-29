import {resourcesHTML,bindResources} from './resource-reader.js?v=20261001-integrated1';
import {deep,validDeepCheck} from './deep-reader.js?v=20261004-specific1';
import {questions, sets} from './data.js?v=20260921';
import {foundations} from './lessons.js?v=20260921';
import {beginner} from './beginner.js?v=20261001-integrated1';
import {SUBJECTS, TOPIC_OF, NEW_LESSONS, GLOSSARY, FORMULAS} from './boost-data.js?v=20260930-audit1';
import {APPROACH, PREP, COMPARE} from './study-scaffold.js?v=20260930-audit1';
(function(){'use strict';
// 기계공부, 한 걸음 — 초보자 강화 모듈 (boost.js)
// app.js에서 불러와 기존 학습 기록과 문항 탐색을 확장합니다.

const STORE = 'mechanics-study-v1';
const DAY = 86400000;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = s => document.querySelector(s);

// ── 1. 문항 주제 바로잡기 + 새 기초 강의 합치기 (app.js가 그리기 전에 실행) ──
for (const q of questions) { q.originalTopic = q.topic; if (TOPIC_OF[q.id]) q.topic = TOPIC_OF[q.id]; }
{
  const merged = {...foundations, ...NEW_LESSONS};
  const order = SUBJECTS.flatMap(s => s.topics).filter(t => merged[t]);
  for (const k of Object.keys(foundations)) delete foundations[k];
  for (const t of order) foundations[t] = merged[t];
  for (const [t, l] of Object.entries(merged)) if (!foundations[t]) foundations[t] = l;
}
const subjectOfTopic = {};
for (const s of SUBJECTS) for (const t of s.topics) subjectOfTopic[t] = s;
const byTopic = {};
for (const q of questions) (byTopic[q.topic] ??= []).push(q);

// ── 2. 기존 앱의 문항 열기 함수와 연결 ──
function go(id) {
  const dlg = $('#boostDialog'); if (dlg?.open) dlg.close();
  hidePop();
  if (typeof window.mechanicsStudyOpen === 'function') {
    window.mechanicsStudyOpen(id);
    return;
  }
  location.hash = '#' + encodeURIComponent(id); location.reload();
}
function openTopic(topic) {
  const dlg = $('#boostDialog'); if (dlg?.open) dlg.close();
  if (typeof window.mechanicsStudyOpenTopic === 'function') window.mechanicsStudyOpenTopic(topic);
}

// ── 3. 학습 기록 읽기 (app.js가 저장한 값) ──
function saved() {
  if (window.mechanicsStudyGetState) return window.mechanicsStudyGetState();
  let s = {}; try { s = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch {}
  s.answers ??= {}; s.status ??= {}; s.notes ??= {}; s.study ??= {}; return s;
}
function currentId() {
  if (window.mechanicsStudyCurrentId) return window.mechanicsStudyCurrentId();
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch {}
  if (questions.some(q => q.id === h) || foundations[h]) return h;
  const last = saved().last; if (last && (questions.some(q => q.id === last) || foundations[last])) return last;
  return '1-1';
}
const qById = Object.fromEntries(questions.map(q => [q.id, q]));
const setName = id => sets.find(s => s.id === id)?.name || '';
const qLabel = q => `${setName(q.set).replace('모의고사 ', '')} ${q.n}번`;
const qTitle = q => beginner[q.id]?.title || q.title;
function topicStats(t, s = saved()) {
  const list = byTopic[t] || []; let answered = 0, correct = 0;
  for (const q of list) { const r = s.answers[q.id]; if (r) { answered++; if (r.correct) correct++; } }
  return {total: list.length, answered, correct, wrong: answered - correct};
}
function nextInTopic(t, except) {
  const s = saved(); const list = (byTopic[t] || []).filter(q => q.id !== except);
  return list.find(q => !s.answers[q.id]) || list.find(q => s.answers[q.id] && !s.answers[q.id].correct) || null;
}
function reviewQueue(now = Date.now()) {
  const s = saved(); const due = [], later = [], marked = [];
  for (const q of questions) {
    const r = s.answers[q.id];
    if (r && !r.correct) {
      const tries = r.tries || 1;
      const at = Date.parse(r.at) || 0; const dueAt = at + DAY;
      (dueAt <= now ? due : later).push({q, dueAt, tries});
    } else if (s.status[q.id] === 'review') marked.push({q});
  }
  due.sort((a, b) => a.dueAt - b.dueAt); later.sort((a, b) => a.dueAt - b.dueAt);
  return {due, later, marked};
}

// ── 4. 용어사전 인덱스와 자동 연결 ──
const glossary = GLOSSARY.map(([term, subject, def, topic, aliases], i) => ({i, term, subject, def, topic, aliases: aliases || []}));
const words = [];
for (const g of glossary) for (const w of [g.term, ...g.aliases]) if (w.length >= 2) words.push({w, g});
words.sort((a, b) => b.w.length - a.w.length);
const wordMap = new Map(words.map(x => [x.w, x.g]));
const wordRe = new RegExp(words.map(x => x.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
function linkTerms(root, max = 14) {
  if (!root) return;
  const used = new Set(); let count = 0;
  const targets = root.querySelectorAll('p, dd, li > div > p, .concept-box strong, .hint');
  for (const el of targets) {
    if (count >= max) break;
    if (el.closest('.bx-skip, button, .source-reference, .note-area, .reader-formula, .formula, .equation')) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (count >= max) break;
      if (node.parentElement.closest('.bx-term, button, a')) continue;
      const text = node.nodeValue; wordRe.lastIndex = 0; let m, last = 0; const frag = document.createDocumentFragment(); let changed = false;
      while ((m = wordRe.exec(text)) && count < max) {
        const g = wordMap.get(m[0]); if (!g || used.has(g.i)) continue;
        used.add(g.i); count++; changed = true;
        frag.append(text.slice(last, m.index));
        const b = document.createElement('button'); b.type = 'button'; b.className = 'bx-term'; b.dataset.term = g.i; b.textContent = m[0];
        b.setAttribute('aria-label', `${m[0]} 뜻 보기`); frag.append(b); last = m.index + m[0].length;
      }
      if (changed) { frag.append(text.slice(last)); node.replaceWith(frag); }
    }
  }
}
let pop;
function showPop(btn) {
  window.mechanicsStudyUseHelp?.();
  const g = glossary[Number(btn.dataset.term)]; if (!g) return;
  if (!pop) { pop = document.createElement('div'); pop.id = 'bxPop'; pop.setAttribute('role', 'dialog'); document.body.append(pop); }
  const l = foundations[g.topic];
  pop.innerHTML = `<div class="bx-pop-head"><b>${esc(g.term)}</b>${g.aliases.length ? `<small>${esc(g.aliases.join(' · '))}</small>` : ''}<button type="button" class="bx-x" aria-label="닫기">✕</button></div><p>${esc(g.def)}</p>${l ? `<button type="button" class="bx-link" data-go="${g.topic}">기초 강의: ${esc(l.short)} →</button>` : ''}`;
  pop.querySelector('.bx-x').onclick = hidePop;
  pop.querySelector('[data-go]')?.addEventListener('click', e => go(e.currentTarget.dataset.go));
  pop.style.display = 'block';
  const r = btn.getBoundingClientRect(); const w = Math.min(320, innerWidth - 24);
  pop.style.width = w + 'px';
  let left = r.left + scrollX; left = Math.max(12 + scrollX, Math.min(left, scrollX + innerWidth - w - 12));
  pop.style.left = left + 'px'; pop.style.top = (r.bottom + scrollY + 8) + 'px';
  pop.querySelector('.bx-x').focus({preventScroll: true});
}
function hidePop() { if (pop) pop.style.display = 'none'; }
document.addEventListener('click', e => {
  const t = e.target.closest?.('.bx-term'); if (t) { e.preventDefault(); showPop(t); return; }
  if (pop && pop.style.display === 'block' && !e.target.closest?.('#bxPop')) hidePop();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') hidePop(); });

// ── 5. 문제·해설 화면 보강 ──
function formulaCard(topic, limit = 3) {
  const list = FORMULAS.filter(f => f[0] === topic).slice(0, limit); if (!list.length) return '';
  return `<section class="bx-card bx-formulas bx-skip"><div class="bx-card-head"><span class="small-label">이 주제의 대표 공식</span><button type="button" class="text-button" data-bx-open="formulas" data-bx-topic="${topic}">공식노트 전체 →</button></div>${list.map(f => `<div class="bx-f"><span>${esc(f[1])}</span><code>${esc(f[2])}</code><small>${esc(f[3])}</small></div>`).join('')}<p class="local-note">문제 조건(단위·가정)이 공식과 맞는지 먼저 확인하세요.</p></section>`;
}
function similarCard(q) {
  const s = saved(); const list = (byTopic[q.topic] || []).filter(x => x.id !== q.id);
  const pick = [...list.filter(x => !s.answers[x.id]), ...list.filter(x => s.answers[x.id] && !s.answers[x.id].correct), ...list.filter(x => s.answers[x.id]?.correct)].slice(0, 4);
  if (!pick.length) return '';
  const l = foundations[q.topic];
  return `<section class="bx-card bx-skip"><div class="bx-card-head"><span class="small-label">같은 주제로 한 문제 더 · ${esc(l?.short || '')} (${list.length + 1}문항)</span><button type="button" class="text-button" data-topic-list="${q.topic}">전체 보기 →</button></div><div class="bx-qlist">${pick.map(x => qButton(x, s)).join('')}</div></section>`;
}
function qButton(x, s = saved(), extra = '') {
  const r = s.answers[x.id]; const tag = r ? (r.correct ? '<span class="bx-tag ok">정답</span>' : '<span class="bx-tag no">오답</span>') : '<span class="bx-tag">안 풂</span>';
  return `<button type="button" class="bx-q" data-go="${x.id}"><b>${esc(qLabel(x))}</b><span>${esc(qTitle(x))}${extra}</span>${tag}</button>`;
}
function hintCard(q) {
  const e=deep[q.id];if(!e)return '';
  return `<details class="bx-hint bx-skip"><summary>막히면 힌트를 한 단계씩 열어 보세요</summary><div class="bx-hint-body"><b>${e.kind==='calc'?'먼저 구할 것 확인하기':'먼저 판단할 내용 확인하기'}</b><p>${esc(e.find)}</p><details><summary>방법을 고르는 단서 보기</summary><p>${esc(e.reason)}</p></details><p class="local-note">힌트를 보면 도움을 받고 푼 기록으로 구분합니다.</p></div></details>`;
}
function approachCard(q) {
  const a = APPROACH[q.topic]; if (!a) return '';
  return `<section class="bx-card bx-approach bx-skip"><h3>풀이 방향을 다시 잡기</h3><div class="bx-approach-grid"><div><b>문제에서 확인</b><p>${esc(a[0])}</p></div><div><b>이 방법을 고르는 이유</b><p>${esc(a[1])}</p></div><div><b>공식 적용 전 조건</b><p>${esc(a[2])}</p></div></div><p class="local-note">주제 공통 안내입니다. 실제 조건과 정답 판단은 위 문항 해설을 따르세요.</p></section>`;
}
function compareCard(topic) {
  const rows = COMPARE[topic]; if (!rows) return '';
  return `<section class="bx-card bx-compare bx-skip"><h3>헷갈리는 개념 비교</h3><p>각 용어를 원리와 쓰임으로 구분해 보세요. 이 문항의 보기와는 별도로 보는 기초 표입니다.</p><div class="bx-table-wrap"><table><thead><tr><th>개념</th><th>무엇인가</th><th>기억할 점</th></tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}
const diagrams = {
  beam:['대표적인 단순보: 양끝 반력과 중앙 하중','<path d="M28 74H292" stroke="#3855aa" stroke-width="7"/><path d="M40 86l-15 19h30zM280 86l-15 19h30z" fill="#a7b6df"/><path d="M160 20v42m-8-14 8 14 8-14" stroke="#dc5c4b" stroke-width="4" fill="none"/><text x="166" y="33">하중</text><text x="22" y="125">반력 ↑</text><text x="250" y="125">↑ 반력</text>'],
  torsion:['대표적인 원형축: 돌리려는 힘과 축 단면','<rect x="55" y="42" width="210" height="58" rx="8" fill="#dce5ff" stroke="#5268aa" stroke-width="3"/><ellipse cx="55" cy="71" rx="22" ry="29" fill="#eef2ff" stroke="#5268aa" stroke-width="3"/><path d="M245 25q42 10 20 42m-2-13 2 13 12-8" fill="none" stroke="#dc5c4b" stroke-width="4"/><text x="196" y="24">토크 T</text><text x="115" y="127">지름 d</text>'],
  gear:['대표적인 외접 기어: 맞물리는 두 피치원','<circle cx="102" cy="70" r="46" fill="#e4ecff" stroke="#5368ad" stroke-width="3"/><circle cx="219" cy="70" r="70" fill="#f4e6ce" stroke="#a67736" stroke-width="3"/><circle cx="102" cy="70" r="4"/><circle cx="219" cy="70" r="4"/><text x="78" y="76">z₁</text><text x="197" y="76">z₂</text><text x="32" y="137">맞물린 피치원의 접선속도는 같다</text>'],
  refrig:['냉동기는 저온부에서 Qₗ을 흡수하고 외부 일 W를 받아 고온부에 Qₕ = Qₗ + W를 내보냅니다.','<rect x="4" y="25" width="57" height="55" rx="8" fill="#dceefa"/><rect x="125" y="25" width="70" height="55" rx="8" fill="#e4ecff"/><rect x="259" y="25" width="57" height="55" rx="8" fill="#ffe7cf"/><g stroke="#3b5daa" fill="none" stroke-width="3"><path d="M65 55h53m-9-7 9 7-9 7M201 55h52m-9-7 9 7-9 7M160 125V87m-7 9 7-9 7 9"/></g><text x="12" y="58">저온부</text><text x="139" y="58">냉동기</text><text x="267" y="58">고온부</text><text x="78" y="42">Qₗ</text><text x="215" y="42">Qₕ</text><text x="174" y="119">외부 일 W</text>'],
  heattreat:['열처리의 큰 흐름: 가열, 냉각, 필요하면 재가열','<rect x="14" y="45" width="75" height="52" rx="8" fill="#ffe7cf"/><rect x="121" y="45" width="75" height="52" rx="8" fill="#dceefa"/><rect x="228" y="45" width="75" height="52" rx="8" fill="#f2e7ce"/><path d="M91 71h26m-9-8 9 8-9 8M198 71h26m-9-8 9 8-9 8" stroke="#5368ad" fill="none" stroke-width="3"/><text x="30" y="76">가열</text><text x="137" y="76">냉각</text><text x="236" y="76">재가열</text><text x="42" y="124">냉각 속도와 재가열 목적을 구분</text>']
};
function diagramCard(topic) {
  const d = diagrams[topic]; if (!d) return '';
  return `<figure class="bx-card bx-diagram bx-skip"><svg viewBox="0 0 320 145" role="img" aria-label="${esc(d[0])}" xmlns="http://www.w3.org/2000/svg"><g font-size="14" fill="#33415c" font-family="sans-serif">${d[1]}</g></svg><figcaption>${esc(d[0])} · 개념용 그림이며 문제 원문 그림의 조건은 따로 확인하세요.</figcaption></figure>`;
}
function reflectCard(q) {
  const d=deep[q.id], e=d?{key:d.reason,steps:[{body:d.formula}],trap:d.mistakes.map(x=>x[1]).join(' ')}:beginner[q.id], st=saved().study[q.id]||{};
  return `<section class="bx-card bx-reflect bx-skip"><h3>이제 내 말로 설명해 볼까요?</h3><p>${d?.kind==='calc'?'이 문제에서 무엇을 구했고, 왜 그 식을 골랐나요?':'이 문제의 보기를 어떤 기준으로 구별했고, 왜 그렇게 판단했나요?'} 필요한 조건과 헷갈렸던 점까지 말해 보세요.</p><button type="button" class="outline" data-recall aria-pressed="false">해설 가리고 설명하기</button><details class="bx-recall-answer"><summary>설명한 뒤 해설과 비교하기</summary><p><b>${esc(e.key)}</b></p><p>${esc(e.steps?.[0]?.body||e.concept)}</p>${e.trap?`<p>${esc(e.trap)}</p>`:''}</details><div class="bx-reflect-actions"><button type="button" class="outline ${st.mastery==='explained'?'active':''}" data-mastery="explained" aria-pressed="${st.mastery==='explained'}">혼자 설명했어요</button><button type="button" class="outline ${st.mastery==='needs_review'?'active':''}" data-mastery="needs_review" aria-pressed="${st.mastery==='needs_review'}">아직 다시 볼래요</button></div><p class="local-note">스스로 평가한 기록입니다. ‘다시 볼래요’를 누르면 복습 목록에도 담깁니다.</p><fieldset class="bx-reasons"><legend>어디서 막혔나요? (선택)</legend>${(d?.kind==='calc'?[['concept','개념·용어'],['method','식 선택'],['units','단위'],['calculation','계산']]:[['concept','개념·용어'],['method','판단 기준'],['comparison','보기 구별'],['conditions','조건·예외']]).map(([k,n])=>`<button type="button" class="outline ${st.reason===k?'active':''}" data-reason="${k}" aria-pressed="${st.reason===k}">${n}</button>`).join('')}</fieldset><div class="bx-reason-next" aria-live="polite">${st.reason?reasonNext(st.reason,q):''}</div></section>`;
}
function reasonNext(reason,q) {
  const calc=deep[q.id]?.kind==='calc';
  const coach = {comparison:['pitfall-0','이 문제에서 헷갈리는 점 확인하기'],conditions:['conditions','판단의 조건과 범위 확인하기'],concept:['words','헷갈리는 용어 구별하기'],method:['route',calc?'이 문제의 식을 선택하는 근거':'이 문제의 보기를 판단하는 근거'],units:['units','숫자와 단위를 나눠 보기'],calculation:['arithmetic','작은 단계로 계산 따라가기']}[reason];
  if(coach)return `<p>막힌 부분을 현재 문항에서 바로 다시 확인해 보세요.</p><button class="outline" type="button" data-coach-focus="${coach[0]}">${coach[1]}</button>`;
  return '';
}
function enhanceMain() {
  const main = $('#main'); if (!main) return;
  const id = currentId(); const q = qById[id];
  if (q && main.querySelector('.question-heading')) {
    const eyebrow = main.querySelector('.question-heading .eyebrow');
    const subj = subjectOfTopic[q.topic]; const l = foundations[q.topic];
    if (eyebrow && subj && l && !eyebrow.dataset.bx) { eyebrow.dataset.bx = '1'; eyebrow.textContent = `${subj.name} · ${l.short}`; }
    const panel = main.querySelector('.answer-panel');
    if (panel && !main.querySelector('.bx-hint') && !panel.querySelector('.grade-feedback')) panel.insertAdjacentHTML('afterend', hintCard(q));
    const hint = main.querySelector('.bx-hint');
    if (hint && !hint.dataset.bxBound) { hint.dataset.bxBound='1'; hint.addEventListener('toggle',()=>{if(hint.open) window.mechanicsStudyUseHelp?.(q.id);}); }
    const ex = main.querySelector('.text-explanation');
    if (ex && !ex.dataset.bxEnhanced) {
      ex.dataset.bxEnhanced='1';
      const summary = ex.querySelector('.reader-summary');
      linkTerms(ex);
      if(!deep[q.id])summary?.insertAdjacentHTML('afterend', approachCard(q)+diagramCard(q.topic)+formulaCard(q.topic));
      ex.querySelector('.explanation-bottom')?.insertAdjacentHTML('beforebegin', (deep[q.id]?'':compareCard(q.topic))+reflectCard(q)+similarCard(q));
    }
    const help = main.querySelector('.basic-help');
    if (help && !help.dataset.bx) { help.dataset.bx = '1'; const sum = help.querySelector('summary'); if (sum && l) sum.textContent = `이 문제의 기초 개념: ${l.short}`; }
  } else if (!q && foundations[id] && main.querySelector('#lessonBody')) {
    const body = main.querySelector('#lessonBody');
    if (!body.querySelector('.bx-diagram') && diagrams[id] && body.querySelector('.concept-box')) body.querySelector('.concept-box').insertAdjacentHTML('afterend',diagramCard(id));
    if (!body.querySelector('.bx-linked')) { linkTerms(body, 10); body.insertAdjacentHTML('beforeend', '<i class="bx-linked" hidden></i>'); }
    const footer = main.querySelector('.lesson-footer');
    if (footer && !main.querySelector('.bx-practice')) {
      const st = topicStats(id); const next = nextInTopic(id);
      if (next) footer.insertAdjacentHTML('afterend', `<div class="bx-card bx-practice bx-skip"><div><span class="small-label">강의를 읽었다면 바로 연습해요</span><b>${esc(foundations[id].short)} 문제 ${st.total}개 · 푼 문제 ${st.answered}개</b></div><button type="button" class="primary" data-go="${next.id}">${st.answered ? '이어서 풀기' : '첫 문제 풀기'} →</button></div>`);
    }
  } else if (q && main.querySelector('#lessonBody')) {
    const body = main.querySelector('#lessonBody'); if (!body.querySelector('.bx-linked')) { linkTerms(body, 10); body.insertAdjacentHTML('beforeend', '<i class="bx-linked" hidden></i>'); }
  }
  main.querySelectorAll('[data-go]').forEach(b => { if (!b.dataset.bxBound) { b.dataset.bxBound = '1'; b.addEventListener('click', () => go(b.dataset.go)); } });
  main.querySelectorAll('[data-topic-list]').forEach(b => { if (!b.dataset.bxBound) { b.dataset.bxBound = '1'; b.addEventListener('click', () => openTopic(b.dataset.topicList)); } });
  main.querySelectorAll('[data-bx-open]').forEach(b => { if (!b.dataset.bxBound) { b.dataset.bxBound = '1'; b.addEventListener('click', () => openBoost(b.dataset.bxOpen, b.dataset.bxTopic)); } });
  main.querySelectorAll('[data-prep]').forEach(b => { if (!b.dataset.bxBound) { b.dataset.bxBound='1'; b.addEventListener('click',()=>openBoost('basics',b.dataset.prep)); } });
  main.querySelectorAll('[data-recall]').forEach(b => { if (!b.dataset.bxBound) { b.dataset.bxBound='1'; b.onclick=()=>{const ex=b.closest('.text-explanation'),on=ex.classList.toggle('bx-recalling');b.setAttribute('aria-pressed',String(on));b.textContent=on?'해설 다시 펼치기':'해설 가리고 설명하기';if(on)ex.querySelector('.bx-recall-answer').open=false;b.closest('.bx-reflect').scrollIntoView({block:'start'});}; } });
  main.querySelectorAll('[data-help-target]').forEach(b => { if (!b.dataset.bxBound) { b.dataset.bxBound='1'; b.onclick=()=>{const ex=main.querySelector('.text-explanation');ex?.classList.remove('bx-recalling');const toggle=ex?.querySelector('[data-recall]');if(toggle){toggle.textContent='해설 가리고 설명하기';toggle.setAttribute('aria-pressed','false');}main.querySelector('.deep-method,.bx-approach')?.scrollIntoView({block:'start'});}; } });
  main.querySelectorAll('[data-mastery]').forEach(b => { if (!b.dataset.bxBound) { b.dataset.bxBound='1'; b.onclick=()=>{const value=b.dataset.mastery;window.mechanicsStudyUpdateStudy?.(q.id,{mastery:value}); if(value==='needs_review'){window.mechanicsStudySetReview?.(q.id);return;} main.querySelectorAll('[data-mastery]').forEach(x=>{const on=x.dataset.mastery===value;x.classList.toggle('active',on);x.setAttribute('aria-pressed',String(on));});}; } });
  main.querySelectorAll('[data-reason]').forEach(b => { if (!b.dataset.bxBound) { b.dataset.bxBound='1'; b.onclick=()=>{window.mechanicsStudyUpdateStudy?.(q.id,{reason:b.dataset.reason}); main.querySelectorAll('[data-reason]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));}); const p=main.querySelector('.bx-reason-next'); if(p)p.innerHTML=reasonNext(b.dataset.reason,q);}; } });
}

// ── 6. 사이드바의 기초 강의 목록을 과목별로 묶기 ──
function enhanceSidebar() {
  const nav = document.querySelector('#lessonList .foundation-nav'); if (!nav || nav.dataset.bx) return;
  nav.dataset.bx = '1';
  const buttons = [...nav.querySelectorAll('[data-lesson]')]; const map = Object.fromEntries(buttons.map(b => [b.dataset.lesson, b]));
  const cur = currentId(); const curTopic = qById[cur]?.topic || cur;
  nav.innerHTML = '';
  for (const s of SUBJECTS) {
    const items = s.topics.filter(t => map[t]); if (!items.length) continue;
    const d = document.createElement('details'); d.className = 'bx-group'; if (items.includes(curTopic)) d.open = true;
    const sum = document.createElement('summary'); sum.innerHTML = `<span>${esc(s.name)}</span><small>${items.length}</small>`; d.append(sum);
    for (const t of items) { const b = map[t]; if (t === curTopic) b.classList.add('bx-related'); d.append(b); }
    nav.append(d);
  }
  const label = nav.previousElementSibling; if (label?.classList.contains('list-label')) label.textContent = '과목별 기초 강의';
}

// ── 7. 상단 도우미 막대와 대화상자 ──
const TABS = [['roadmap', '학습 로드맵'], ['basics', '기초 수학·단위'], ['resources','그림·비교표·수학'], ['progress', '내 진도'], ['review', '오늘의 복습'], ['glossary', '용어사전'], ['formulas', '공식노트']];
let tab = 'roadmap', gQuery = '', gSubject = 'all', fSubject = 'all', focusTopic = null;
try { const t = localStorage.getItem('mechanics-boost-tab'); if (TABS.some(x => x[0] === t)) tab = t; } catch {}
function buildChrome() {
  const top = document.querySelector('header.top');
  if (top && !$('#boostBar')) {
    const bar = document.createElement('nav'); bar.id = 'boostBar'; bar.setAttribute('aria-label', '학습 도우미');
    bar.innerHTML = TABS.map(([k, n]) => `<button type="button" data-bx-tab="${k}">${n}${k === 'review' ? ' <span class="bx-badge" id="bxBadge" hidden></span>' : ''}</button>`).join('');
    top.after(bar);
    bar.querySelectorAll('[data-bx-tab]').forEach(b => b.onclick = () => openBoost(b.dataset.bxTab));
  }
  if (!$('#boostDialog')) {
    const d = document.createElement('dialog'); d.id = 'boostDialog'; d.setAttribute('aria-labelledby', 'bxTitle');
    d.innerHTML = `<div class="bx-dialog"><div class="bx-dialog-head"><h2 id="bxTitle">학습 도우미</h2><button type="button" class="outline" id="bxClose">닫기 ✕</button></div><div class="bx-tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" data-t="${k}">${n}</button>`).join('')}</div><div id="bxBody" class="bx-body"></div></div>`;
    document.body.append(d);
    d.querySelector('#bxClose').onclick = () => d.close();
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { openBoost(b.dataset.t); });
  }
  updateBadge();
}
function updateBadge() {
  const b = $('#bxBadge'); if (!b) return; const n = reviewQueue().due.length;
  b.hidden = !n; b.textContent = n;
}
function openBoost(which, topic) {
  if (which) tab = which; focusTopic = topic || null;
  if (['basics','resources','glossary','formulas'].includes(tab)) window.mechanicsStudyUseHelp?.();
  if (tab === 'formulas' && topic) fSubject = subjectOfTopic[topic]?.id || 'all';
  const d = $('#boostDialog'); renderBoost(); if (!d.open) d.showModal();
  try { localStorage.setItem('mechanics-boost-tab', tab); } catch {}
  if (focusTopic) setTimeout(() => d.querySelector(`[data-topic-anchor="${focusTopic}"]`)?.scrollIntoView({block: 'start'}), 30);
}
function renderBoost() {
  const d = $('#boostDialog'); const body = $('#bxBody');
  d.querySelectorAll('[data-t]').forEach(b => { const on = b.dataset.t === tab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
  $('#bxTitle').textContent = TABS.find(t => t[0] === tab)[1];
  body.innerHTML = ({roadmap: roadmapHTML, basics: basicsHTML, resources: resourcesHTML, progress: progressHTML, review: reviewHTML, glossary: glossaryHTML, formulas: formulasHTML})[tab]();
  bindBody(body);
  body.scrollTop = 0;
}
function bindBody(body) {
  bindResources(body);
  body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  body.querySelectorAll('[data-topic-list]').forEach(b => b.onclick = () => openTopic(b.dataset.topicList));
  body.querySelectorAll('[data-bx-open]').forEach(b => b.onclick = () => openBoost(b.dataset.bxOpen, b.dataset.bxTopic));
  body.querySelectorAll('[data-prep]').forEach(b => b.onclick = () => openBoost('basics', b.dataset.prep));
  const gi = body.querySelector('#bxGSearch');
  if (gi) { gi.oninput = e => { gQuery = e.target.value; const list = body.querySelector('#bxGList'); list.innerHTML = glossaryList(); bindBody(list); body.querySelector('#bxGCount').textContent = glossaryFiltered().length + '개'; }; }
  body.querySelectorAll('[data-gsub]').forEach(b => b.onclick = () => { gSubject = b.dataset.gsub; renderBoost(); body.querySelector('#bxGSearch')?.focus(); });
  body.querySelectorAll('[data-fsub]').forEach(b => b.onclick = () => { fSubject = b.dataset.fsub; focusTopic = null; renderBoost(); });
  body.querySelector('#bxPrint')?.addEventListener('click', () => { document.body.classList.add('bx-printing'); setTimeout(() => { print(); document.body.classList.remove('bx-printing'); }, 50); });
  body.querySelector('#bxStartReview')?.addEventListener('click', e => go(e.currentTarget.dataset.id));
  body.querySelector('#bxExport')?.addEventListener('click', exportProgress);
  body.querySelector('#bxImportButton')?.addEventListener('click', () => body.querySelector('#bxImport')?.click());
  body.querySelector('#bxImport')?.addEventListener('change', importProgress);
}
function bar(p, cls = '') { return `<span class="bx-bar ${cls}"><i style="width:${Math.round(p * 100)}%"></i></span>`; }
function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }

function recommendation(s) {
  for (const sub of SUBJECTS) for (const t of sub.topics) {
    const l = foundations[t]; if (!l) continue; const st = topicStats(t, s);
    if (s.status[t] !== 'done' && st.answered < Math.min(3, st.total)) return {t, l, sub, st, action: 'lesson'};
    if (st.answered < st.total) return {t, l, sub, st, action: 'solve'};
  }
  return null;
}
function roadmapHTML() {
  const s = saved(); const rec = recommendation(s);
  const total = questions.length; const answered = questions.filter(q => s.answers[q.id]).length;
  const recHTML = rec ? `<div class="bx-rec"><div><span class="small-label">다음 추천 단계</span><b>${esc(rec.sub.name)} › ${esc(rec.l.short)}</b><p>${rec.action === 'lesson' ? '먼저 기초 강의(4단계)를 읽고 ‘이해했어요’를 누른 뒤 문제로 넘어가요.' : `강의는 끝냈어요. 이 주제 문제 ${rec.st.total - rec.st.answered}개가 남았어요.`}</p></div><button type="button" class="primary" data-go="${rec.action === 'lesson' ? rec.t : (nextInTopic(rec.t)?.id || rec.t)}">${rec.action === 'lesson' ? '강의 읽기' : '문제 풀기'} →</button></div>` : '<div class="bx-rec"><b>로드맵의 모든 주제를 한 번씩 끝냈어요. 이제 ‘오늘의 복습’으로 오답을 다져 보세요.</b></div>';
  return `<p class="bx-lead">610문항을 과목 순서대로 묶었어요. 각 주제는 <b>① 기초 강의 → ② 같은 주제 문제</b> 순서로 공부하면 해설이 훨씬 쉽게 읽혀요. 전체 진행: ${answered}/${total}문항</p>${recHTML}` +
    SUBJECTS.map(sub => {
      const rows = sub.topics.filter(t => foundations[t]).map(t => {
        const l = foundations[t]; const st = topicStats(t, s); const done = s.status[t] === 'done'; const next = nextInTopic(t);
        return `<div class="bx-row" data-topic-anchor="${t}"><div class="bx-row-main"><b>${done ? '<span class="bx-done" title="강의 이해 완료">✓</span>' : ''}${esc(l.short)}</b><small>${st.total ? `문제 ${st.total}개 · 푼 ${st.answered} · 맞힘 ${st.correct}` : '연결된 문제 없음'}</small>${st.total ? bar(st.answered / st.total) : ''}</div><div class="bx-row-act"><button type="button" class="outline" data-go="${t}">강의</button>${st.total ? `<button type="button" class="outline" data-topic-list="${t}">전체 문제</button>` : ''}${next ? `<button type="button" class="outline" data-go="${next.id}">다음 문제 →</button>` : ''}</div></div>`;
      }).join('');
      const qs = sub.topics.reduce((a, t) => a + (byTopic[t]?.length || 0), 0);
      return `<section class="bx-subject"><h3><span class="bx-step">${sub.icon}</span>${esc(sub.name)} <small>${qs}문항</small></h3><p class="bx-desc">${esc(sub.desc)}</p>${rows}</section>`;
    }).join('');
}
function basicsHTML() {
  return `<p class="bx-lead">계산에 막혔다면 해당 카드 하나만 읽고 문제로 돌아가세요. 예시는 교재 문제와 별개입니다.</p><div class="bx-basics">${Object.entries(PREP).map(([id,p])=>`<section class="bx-prep" data-topic-anchor="${id}"><h3>${esc(p[0])}</h3><p>${esc(p[1])}</p><div><b>짧은 예</b><p>${esc(p[2])}</p></div><small><b>주의</b> ${esc(p[3])}</small></section>`).join('')}</div>`;
}
function progressHTML() {
  const s = saved(); const answered = questions.filter(q => s.answers[q.id]).length; const correct = questions.filter(q => s.answers[q.id]?.correct).length;
  const independent=questions.filter(q=>s.answers[q.id]?.correct && s.answers[q.id]?.independentVersion===2 && s.answers[q.id]?.independent).length;
  const assisted=questions.filter(q=>s.answers[q.id]?.correct && s.answers[q.id]?.independentVersion===2 && !s.answers[q.id]?.independent).length;
  const explained=questions.filter(q=>s.study[q.id]?.mastery==='explained').length;
  const reasons=[['concept','개념·용어'],['method','식 선택·판단 기준'],['units','단위'],['calculation','계산'],['comparison','보기 구별'],['conditions','조건·예외']].map(([id,name])=>({id,name,n:questions.filter(q=>s.study[q.id]?.reason===id).length})).filter(x=>x.n);
  const subj = SUBJECTS.map(sub => { let t = 0, a = 0, c = 0; for (const tp of sub.topics) { const st = topicStats(tp, s); t += st.total; a += st.answered; c += st.correct; } return {sub, t, a, c}; }).filter(x => x.t);
  const weak = Object.keys(byTopic).map(t => ({t, ...topicStats(t, s)})).filter(x => x.answered >= 2 && x.wrong > 0).sort((a, b) => (a.correct / a.answered) - (b.correct / b.answered) || b.wrong - a.wrong).slice(0, 5);
  const lessonsDone = Object.keys(foundations).filter(t => s.status[t] === 'done').length;
  return `<div class="bx-stats"><div><b>${answered}<small>/${questions.length}</small></b><span>푼 문제</span></div><div><b>${pct(correct, answered)}<small>%</small></b><span>정답률</span></div><div><b>${lessonsDone}<small>/${Object.keys(foundations).length}</small></b><span>이해한 기초 강의</span></div><div><b>${independent}</b><span>최근 풀이에서 도움 없이 맞힘</span></div><div><b>${assisted}</b><span>최근 풀이에서 도움 받고 맞힘</span></div><div><b>${explained}</b><span>설명 완료로 표시한 문제</span></div></div><p class="local-note">도움 여부는 이번 검수 이후의 최근 풀이만 집계합니다. 힌트·해설·공식·기초 도움말을 열었는지를 기록하며, 이전 시도의 학습 여부를 뜻하지 않습니다. 예전 정답은 도움 여부를 추정하지 않고 총 정답률에만 포함합니다.</p>
  <h3 class="bx-h">내가 막힌 지점</h3>${reasons.length?`<div class="bx-reason-summary">${reasons.map(x=>`<span>${x.name} <b>${x.n}</b></span>`).join('')}</div><p class="local-note">각 해설 끝의 ‘어디서 막혔나요?’에서 가장 최근에 표시한 이유별 문항 수입니다.</p>`:'<p class="bx-empty">해설 끝에서 막힌 지점을 선택하면 여기에 모아 보여 드려요.</p>'}
  <h3 class="bx-h">과목별 진도와 정답률</h3>${subj.map(x => `<div class="bx-prog"><span>${esc(x.sub.name)}</span><div>${bar(x.a / x.t)}<small>푼 문제 ${x.a}/${x.t}${x.a ? ` · 정답률 ${pct(x.c, x.a)}%` : ''}</small></div></div>`).join('')}
  <h3 class="bx-h">약점 주제</h3>${weak.length ? weak.map(w => { const l = foundations[w.t]; const wrongQ = (byTopic[w.t] || []).find(q => s.answers[q.id] && !s.answers[q.id].correct); return `<div class="bx-row"><div class="bx-row-main"><b>${esc(l?.short || w.t)}</b><small>${w.answered}문제 중 ${w.correct}개 맞힘 (${pct(w.correct, w.answered)}%)</small>${bar(w.correct / w.answered, 'warn')}</div><div class="bx-row-act"><button type="button" class="outline" data-go="${w.t}">강의 복습</button>${wrongQ ? `<button type="button" class="outline" data-go="${wrongQ.id}">틀린 문제 →</button>` : ''}</div></div>`; }).join('') : '<p class="bx-empty">한 주제에서 두 문제 이상 풀면, 정답률이 낮은 주제를 여기에 보여 드려요.</p>'}
  <section class="bx-backup"><h3 class="bx-h">학습 기록 보관</h3><p>현재 브라우저의 풀이·메모·진도를 파일로 저장할 수 있어요. 다른 브라우저에서는 그 파일을 가져오면 이어서 공부할 수 있습니다.</p><div class="bx-backup-actions"><button type="button" class="outline" id="bxExport">기록 파일 저장</button><button type="button" class="outline" id="bxImportButton">기록 파일 가져오기</button><input id="bxImport" type="file" accept="application/json,.json" hidden></div></section>
  <p class="local-note">기록은 이 브라우저에 저장됩니다. 파일로 옮기지 않으면 다른 기기와 자동 동기화되지 않아요.</p>`;
}
function exportProgress() {
  const backup = {format: 'mechanics-study-backup-v1', exportedAt: new Date().toISOString(), data: saved()};
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type: 'application/json'}));
  const today = new Date();
  const date = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
  const a = document.createElement('a'); a.href = url; a.download = `기계공부-학습기록-${date}.json`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function importProgress(event) {
  const input = event.currentTarget;
  const file = input.files?.[0]; if (!file) return;
  try {
    if (file.size > 5_000_000) throw new Error('기록 파일이 너무 큽니다.');
    const backup = JSON.parse(await file.text());
    if (backup?.format !== 'mechanics-study-backup-v1' || !backup.data || typeof backup.data !== 'object') throw new Error('이 사이트에서 저장한 기록 파일이 아닙니다.');
    const source = backup.data, clean = {answers: {}, status: {}, notes: {}, study: {}};
    for (const q of questions) {
      const a = source.answers?.[q.id];
      if (a && Number.isInteger(a.choice) && a.choice >= 1 && a.choice <= (q.choiceCount || 5)) {
        clean.answers[q.id] = {choice: a.choice, correct: a.choice === q.correctChoice, independent: a.independent === true, independentVersion: a.independentVersion===2?2:0, tries: Number.isInteger(a.tries) ? Math.max(1, Math.min(a.tries, 999)) : 1, at: Number.isFinite(Date.parse(a.at)) ? a.at : new Date().toISOString()};
      }
    }
    for (const q of questions) { const v=source.study?.[q.id]; if (v && typeof v==='object') { const x={}; if(['explained','needs_review'].includes(v.mastery))x.mastery=v.mastery; if(['concept','method','units','calculation','comparison','conditions'].includes(v.reason))x.reason=v.reason; if(v.helpUsed===true)x.helpUsed=true; if(v.viewedExplanation===true)x.viewedExplanation=true; if(validDeepCheck(q.id,v.deepCheck))x.deepCheck={version:v.deepCheck.version,choice:v.deepCheck.choice}; if(Object.keys(x).length)clean.study[q.id]=x; } }
    for (const id of [...questions.map(q => q.id), ...Object.keys(foundations)]) {
      if (['done', 'review'].includes(source.status?.[id])) clean.status[id] = source.status[id];
      if (typeof source.notes?.[id] === 'string') clean.notes[id] = source.notes[id].slice(0, 10000);
    }
    if (Object.hasOwn(qById, source.last) || Object.hasOwn(foundations, source.last)) clean.last = source.last;
    if (!confirm('현재 브라우저의 학습 기록을 이 파일의 기록으로 바꿀까요? 기존 기록은 덮어씁니다.')) return;
    localStorage.setItem(STORE, JSON.stringify(clean));
    location.reload();
  } catch (error) { alert(`기록을 가져오지 못했어요. ${error.message}`); }
  finally { input.value = ''; }
}
function fmtDate(t) { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일`; }
function reviewHTML() {
  const {due, later, marked} = reviewQueue(); const s = saved();
  const list = (arr, extra) => `<div class="bx-qlist">${arr.map(x => qButton(x.q, s, extra ? extra(x) : '')).join('')}</div>`;
  return `<p class="bx-lead">틀린 문제는 마지막으로 푼 다음 날 다시 보여 드려요. 다시 틀리면 그다음 날 한 번 더 확인합니다. 맞힌 뒤에도 ‘복습’ 표시를 남겨두면 아래 목록에서 언제든 다시 볼 수 있어요.</p>
  <h3 class="bx-h">오늘 다시 풀 차례 <small>${due.length}문항</small></h3>${due.length ? `<button type="button" class="primary bx-wide" id="bxStartReview" data-id="${due[0].q.id}">오늘 복습 시작 →</button>${list(due, x => `<small>최근 ${x.tries}회 풀이</small>`)}` : '<p class="bx-empty">오늘 다시 풀 문제가 없어요. 새 문제를 풀어 보세요.</p>'}
  ${later.length ? `<h3 class="bx-h">곧 다시 풀 문제 <small>${later.length}문항</small></h3>${list(later.slice(0, 20), x => `<small>${fmtDate(x.dueAt)}부터</small>`)}` : ''}
  ${marked.length ? `<h3 class="bx-h">복습에 담은 문제 <small>${marked.length}문항</small></h3>${list(marked)}` : ''}`;
}
function glossaryFiltered() {
  const n = gQuery.trim().toLowerCase();
  return glossary.filter(g => (gSubject === 'all' || g.subject === gSubject) && (!n || [g.term, g.def, ...g.aliases].join(' ').toLowerCase().includes(n)));
}
function glossaryList() {
  const list = glossaryFiltered();
  return list.length ? list.map(g => { const l = foundations[g.topic]; return `<div class="bx-gl"><dt>${esc(g.term)}${g.aliases.length ? ` <small>${esc(g.aliases.join(' · '))}</small>` : ''}</dt><dd>${esc(g.def)}${l ? ` <button type="button" class="bx-link" data-go="${g.topic}">${esc(l.short)} 강의 →</button>` : ''}</dd></div>`; }).join('') : '<p class="bx-empty">찾는 용어가 없어요. 다른 낱말로 검색해 보세요.</p>';
}
function chips(attr, cur) { return `<div class="bx-chips">${[['all', '전체'], ...SUBJECTS.map(s => [s.id, s.name])].map(([k, n]) => `<button type="button" data-${attr}="${k}" class="${cur === k ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
function glossaryHTML() {
  return `<p class="bx-lead">해설에서 <span class="bx-term-sample">밑줄 친 낱말</span>을 누르면 뜻이 바로 떠요. 여기서는 ${glossary.length}개 용어를 한꺼번에 찾아볼 수 있어요.</p><input id="bxGSearch" type="search" placeholder="용어 검색 (예: 엔탈피, 푸아송, 담금질)" value="${esc(gQuery)}" aria-label="용어 검색">${chips('gsub', gSubject)}<p class="local-note" id="bxGCount">${glossaryFiltered().length}개</p><dl id="bxGList" class="bx-gls">${glossaryList()}</dl>`;
}
function formulasHTML() {
  const subs = SUBJECTS.filter(s => fSubject === 'all' || s.id === fSubject);
  return `<p class="bx-lead">과목별 핵심 공식 ${FORMULAS.length}개를 모았어요. 시험 직전 훑어보기용으로 인쇄할 수도 있어요.</p>${chips('fsub', fSubject)}<button type="button" class="outline bx-print-btn" id="bxPrint">이 목록 인쇄하기</button>` +
    subs.map(sub => { const topics = sub.topics.filter(t => FORMULAS.some(f => f[0] === t)); if (!topics.length) return '';
      return `<section class="bx-subject"><h3>${esc(sub.name)}</h3>${topics.map(t => `<div class="bx-ftopic ${focusTopic === t ? 'focus' : ''}" data-topic-anchor="${t}"><div class="bx-ftopic-head"><b>${esc(foundations[t]?.short || t)}</b><button type="button" class="bx-link" data-go="${t}">강의 →</button></div>${FORMULAS.filter(f => f[0] === t).map(f => `<div class="bx-f"><span>${esc(f[1])}</span><code>${esc(f[2])}</code><small>${esc(f[3])}</small></div>`).join('')}</div>`).join('')}</section>`; }).join('');
}

// ── 8. 시작 ──
function start() {
  buildChrome();
  const main = $('#main'); const side = $('#lessonList');
  const run = () => { mo.disconnect(); try { enhanceSidebar(); enhanceMain(); updateBadge(); } finally { observe(); } };
  const mo = new MutationObserver(run);
  const observe = () => { if (main) mo.observe(main, {childList: true, subtree: true}); if (side) mo.observe(side, {childList: true}); };
  observe(); run();
  addEventListener('storage', updateBadge);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

})();

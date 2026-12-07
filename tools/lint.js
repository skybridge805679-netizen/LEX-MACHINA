#!/usr/bin/env node
// 대본·데이터 점검(그림을 새로 그리지 않고 지킬 수 있는 것들). node tools/lint.js  → 오류가 있으면 종료 코드 1.
// 실행기(vn.js)의 parse 규칙을 그대로 따라 story/*.js 를 읽는다. 오류(E)는 실제로 깨지는 것, 경고(W)는 확인해 볼 것.
// 보는 것: JS 문법 · 문항(있는지·이야기 전체 한 번만) · 연습 문제 정답 재계산(calc) · 개념 그래프(없는 id·순환) · 문제 그림 파일 · @bg/@cutin 그림 · @show/[이름|표정] 인물·표정 그림 · 이름표 ·
//          라벨·점프·선택지·@if·@top 대상 · @bgm 곡 · @board 판서 · @photo 사진 · 묵/사연 의상 · 외전 @ending 금지 ·
//          화면 글의 만드는 쪽 말 · data/stands.js 최신 · CAST 스탠딩 파일.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const rel = p => path.join(ROOT, p);
const errs = [], warns = [];
const E = (w, m) => errs.push(`${w}  ${m}`), W = (w, m) => warns.push(`${w}  ${m}`);

// ── 1. JS 문법
const jsFiles = ['vn.js', 'core.js', 'quiz.js', 'spell.js', 'bgm.js', 'sfx.js', 'minigame.js',
  ...fs.readdirSync(rel('engine')).filter(f => f.endsWith('.js')).map(f => 'engine/' + f),
  ...fs.readdirSync(rel('story')).filter(f => f.endsWith('.js')).map(f => 'story/' + f),
  ...fs.readdirSync(rel('data')).filter(f => f.endsWith('.js')).map(f => 'data/' + f),
  ...fs.readdirSync(rel('data/maps')).filter(f => f.endsWith('.js')).map(f => 'data/maps/' + f),
  ...fs.readdirSync(rel('data/core-notes')).filter(f => f.endsWith('.js')).map(f => 'data/core-notes/' + f)];
for (const f of jsFiles) { try { cp.execFileSync(process.execPath, ['--check', rel(f)], { stdio: 'pipe' }); } catch (e) { E(f, '문법 오류: ' + String(e.stderr).split('\n').slice(0, 4).join(' / ')); } }

// ── 2. 실행기 표(CAST·ALIAS …)를 vn.js에서 꺼낸다(대괄호·중괄호 짝 맞추기)
const VN = fs.readFileSync(rel('vn.js'), 'utf8');
function grab(name) {
  const i = VN.indexOf(`const ${name}=`); if (i < 0) return null;
  let j = VN.indexOf('=', i) + 1, depth = 0, str = null;
  for (let k = j; k < VN.length; k++) {
    const c = VN[k];
    if (str) { if (c === '\\') { k++; continue; } if (c === str) str = null; continue; }
    if (c === "'" || c === '"' || c === '`') { str = c; continue; }
    if ('{[('.includes(c)) depth++; else if ('}])'.includes(c)) depth--;
    else if ((c === ';' || c === '\n') && depth === 0) return VN.slice(j, k);
  }
}
const ctx = vm.createContext({ orpHanbok: () => false });
const T = n => { const s = grab(n); return s == null ? null : vm.runInContext(`(${s})`, ctx); };
const CAST = T('CAST'), ALIAS = T('ALIAS'), MOB_BY_NAME = T('MOB_BY_NAME') || {}, CUTIN = T('CUTIN') || {}, CUTIN_ALL = T('CUTIN_ALL') || {};
const HOME_IDS = (VN.match(/const HOME_IDS='([^']+)'/) || [, ''])[1].split(' ');
const COSTUME = T('COSTUME') || {}; HOME_IDS.forEach(id => { (COSTUME[id] || (COSTUME[id] = new Set())).add('home'); });
for (const m of VN.matchAll(/COSTUME\.(\w+)\.add\('(\w+)'\)/g)) (COSTUME[m[1]] || (COSTUME[m[1]] = new Set())).add(m[2]);
const COSTUME_EXPR = T('COSTUME_EXPR') || {};
const NAMES = new Set(Object.values(CAST).map(c => c.name));

// ── 3. 데이터
const W_ = {}; const load = f => vm.runInNewContext(fs.readFileSync(rel(f), 'utf8'), { window: W_, console });
['data/qs.js', 'data/qs-public.js', 'data/drills.js', 'data/drills-t.js', 'data/figures.js', 'data/figures-public.js', 'data/concepts.js', 'data/stairs.js', 'data/qmap.js', 'data/plan.js', 'data/levels.js', 'data/cards.js', 'data/bosses.js', 'data/bosses-ox.js', 'data/chapters.js', 'data/equip.js', 'data/muk-skins.js', 'data/sayeon-skins.js', 'data/profiles.js', 'data/stands.js'].forEach(f => { try { load(f); } catch (e) { E(f, '읽기 실패 ' + e.message); } });
fs.readdirSync(rel('data/core-notes')).forEach(f => load('data/core-notes/' + f));
const QKEYS = new Set((W_.QS || []).map(q => `${q.r}-${q.n}`));
const NOTES = new Set((W_.CORE_NOTES || []).map(n => n.id));
const ASSETS = new Set(fs.readdirSync(rel('assets')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));
const NAI_PENDING = new Set(); try { const nai = JSON.parse(fs.readFileSync(rel('tools/nai-assets.json'), 'utf8')); for (const it of nai.items || []) if (it.id) NAI_PENDING.add(it.id); } catch (_) {}
const BGMS = new Set(fs.readdirSync(rel('assets/bgm')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)));
const FIGNAMES = new Set(); for (const v of Object.values(W_.QUESTION_FIGURES || {})) for (const c of v.choices || []) if (c.nameStatus === 'identified') FIGNAMES.add(c.name);
const photoOk = n => { const H = W_.HERITAGE || {}; if (H[n] || FIGNAMES.has(n)) return true; for (const k of [...FIGNAMES, ...Object.keys(H)]) if (k.includes(n) || n.includes(k)) return true; return false; };

// ── 3-1. 기계공학판 데이터 점검
{ const QS = W_.QS || [], C = W_.CONCEPTS || [], CID = new Set(C.map(c => c.id)), seen = new Set();
  // 보기 숫자 읽기: 3200 · 0.25 · -4 · 3.2 × 10⁵ · 3.2e5
  const SUPN = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
  const chNum = c => { const t = String(c || '').replace(/,/g, '').replace(/−/g, '-'); const m = t.match(/(-?\d+(?:\.\d+)?)(?:\s*×\s*10([⁻-]?[⁰¹²³⁴⁵⁶⁷⁸⁹\d]+)|e(-?\d+))?/i); if (!m) return null; let e = 0; if (m[2]) e = +m[2].replace('⁻', '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, d => SUPN[d]); else if (m[3]) e = +m[3]; return +m[1] * 10 ** e; };
  for (const q of QS) { const k = `${q.r}-${q.n}`;
    if (seen.has(k)) E('data', `문항 키 중복 ${k}`); seen.add(k);
    if (!Array.isArray(q.ch) || !(q.a >= 1 && q.a <= q.ch.length)) E(k, `정답 번호 ${q.a}가 보기 범위 밖`);
    if (q.audit) W(k, `레퍼런스가 정답을 의심했는데 아직 검증 안 한 기출(${q.audit}) — 직접 풀어 tools/qfix.json에 결과를 적을 것`);
    if (q.r !== '연습') continue;
    if (!q.part || !q.unit || !q.step) E(k, '연습 문제에 part·unit·step이 없다');
    if (q.unit && !CID.has(q.unit)) E(k, `없는 개념 ${q.unit}`);
    if (q.src && !seen.has(q.src) && !QS.some(x => `${x.r}-${x.n}` === q.src)) E(k, `분해 기출의 원래 문항 ${q.src}이(가) 없다`);
    // 진명 틀(개념형 잡몹 TN): 여러 번 뽑아 장벽 수·보기 수·정답 번호·겹치는 이름을 본다
    if (q.gen) { const G = W_.TN_GEN, want = { name: 1, ox: 2, pair: 3 }[q.gen];
      if (!G || !want) E(k, `진명 틀 형식 ${q.gen}을(를) 만들 수 없다`);
      else for (let t = 0; t < 30; t++) { const ph = G(q); const bad = !ph.length ? '진명 카드가 없다' : ph.length !== want ? `장벽 ${ph.length}개(${want}개여야)`
          : ph.find(p => p.type === 'name' && (p.ch.length < 3 || new Set(p.ch).size !== p.ch.length || !(p.a >= 1 && p.a <= p.ch.length))) ? '보기가 3개 미만이거나 겹친다' : ph.find(p => p.type === 'ox' && !p.text) ? '진술이 비었다' : null;
        if (bad) { E(k, `진명 틀(${q.unit}·${q.gen}): ${bad}`); break; } } }
    if (q.kind === 'calc') {
      if (!q.calc) { E(k, '계산 문제인데 calc(정답 재계산 식)가 없다'); continue; }
      // 재영창 변주(q.vary: {이름:[최소,최대,간격]}, 원문 숫자는 q.def): 원문으로 정답을 다시 계산하고, 범위 안 몇 값에서도 식이 유한한지
      if (q.vary) { if (!q.def) { E(k, 'vary가 있는데 def(원문 숫자)가 없다'); continue; }
        for (const n of Object.keys(q.vary)) if (!(n in q.def)) E(k, `vary의 ${n}이 def에 없다`);
        for (let t = 0; t < 5; t++) { const o = {}; for (const [n, [a, b, st]] of Object.entries(q.vary)) o[n] = a + (st || 1) * Math.floor(Math.random() * (Math.round((b - a) / (st || 1)) + 1));
          let x; try { x = vm.runInNewContext(q.calc, { Math, ...(q.def || {}), ...o }); } catch (e) { x = NaN; } if (!isFinite(x)) { E(k, `vary 값 ${JSON.stringify(o)}에서 calc가 계산되지 않는다`); break; } } }
      let v; try { v = vm.runInNewContext(q.calc, { Math, ...(q.def || {}) }); } catch (e) { E(k, `calc 식 오류: ${e.message}`); continue; }
      const want = chNum(q.ch[q.a - 1]);
      if (want == null) { E(k, `정답 보기에서 숫자를 못 읽음: ${q.ch[q.a - 1]}`); continue; } if (Math.abs(v - want) > Math.max(1e-9, Math.abs(want) * 0.005)) E(k, `정답 재계산 불일치: calc=${v}, 정답 보기=${want}`);
      { const xs = q.ch.map(chNum); xs.forEach((x, i) => { if (x != null && xs.findIndex(y => y != null && Math.abs(y - x) <= Math.abs(x) * 0.005) !== i) E(k, `보기 ${i + 1}의 숫자가 다른 보기와 겹친다: ${q.ch[i]}`); }); }
      q.ch.forEach((c, i) => { if (i + 1 !== q.a) { const x = chNum(c); if (x != null && Math.abs(x - v) <= Math.abs(v) * 0.005) E(k, `오답 보기 ${i + 1}도 정답 값과 같다: ${c}`); } });
      if (q.expT && q.vary) { const ks = Object.keys(q.vary); const txt = JSON.stringify(q.expT); for (const m of txt.matchAll(/\{=([^}]+)\}/g)) { try { vm.runInNewContext(m[1], { Math, ...q.def }); } catch (e) { E(k, `풀이 식 {=${m[1]}} 계산 실패: ${e.message}`); } } }
    }
  }
  const byId = Object.fromEntries(C.map(c => [c.id, c]));
  for (const c of C) for (const p of c.pre || []) if (!CID.has(p)) E('data/concepts.js', `${c.id}의 선수 개념 ${p}이(가) 없다`);
  const state = {}; const dfs = (id, path) => { if (state[id] === 2) return; if (state[id] === 1) { E('data/concepts.js', `선수 관계 순환: ${[...path, id].join(' → ')}`); return; } state[id] = 1; for (const p of byId[id]?.pre || []) dfs(p, [...path, id]); state[id] = 2; };
  C.forEach(c => dfs(c.id, []));
  // 마디 순서: 선수 개념은 같은 마디이거나 앞 마디여야 한다(학습-설계 §3).
  const pk = p => p.split('-').map(Number), before = (a, b) => { const [x, y] = pk(a), [u, v] = pk(b); return x < u || (x === u && y <= v); };
  for (const c of C) for (const p of c.pre || []) if (byId[p] && !before(byId[p].part, c.part)) E('data/concepts.js', `${c.id}(${c.part})의 선수 개념 ${p}(${byId[p].part})가 뒤 마디에 있다`);
  for (const c of C) { if (!(W_.PARTS || {})[c.part]) E('data/concepts.js', `${c.id}의 마디 ${c.part} 이름이 PARTS에 없다`); if (!['calc', 'concept', 'mixed'].includes(c.kind)) E('data/concepts.js', `${c.id}의 kind ${c.kind}`); }
  // 계단표: 개념마다 한 칸, 필수 칸, LAB·실수 태그가 정의돼 있는지
  const ST = W_.STAIRS || {};
  for (const c of C) { const s = ST[c.id]; if (!s) { E('data/stairs.js', `계단표에 ${c.id}가 없다`); continue; }
    for (const f of ['can', 'feel', 'talk', 'read']) if (!s[f]) E('data/stairs.js', `${c.id}.${f}가 비었다`);
    if (s.lab && !(W_.LABS || {})[s.lab]) E('data/stairs.js', `${c.id}의 LAB ${s.lab}이(가) LABS에 없다`);
    for (const m of s.miss || []) if (!(W_.MISTAKES || {})[m]) E('data/stairs.js', `${c.id}의 실수 태그 ${m}이(가) MISTAKES에 없다`); }
  for (const k of Object.keys(ST)) if (!CID.has(k)) E('data/stairs.js', `개념 목록에 없는 ${k}`);
  // 문항-개념 표·배정표: 개념 id가 있는지, 배정이 겹치지 않는지
  for (const [k, c] of Object.entries(W_.QMAP || {})) if (!CID.has(c)) E('data/qmap.js', `${k} → 없는 개념 ${c}`);
  const used = new Map();
  for (const [c, p] of Object.entries((W_.PLAN || {}).concepts || {})) { if (!CID.has(c)) E('data/plan.js', `없는 개념 ${c}`);
    for (const k of [p.split, ...(p.real || []), ...(p.review || []).map(x => x[0]), ...(p.spare || [])].filter(Boolean)) { if (used.has(k)) E('data/plan.js', `${k}가 ${used.get(k)}와 ${c}에 두 번 배정`); used.set(k, c); if (W_.QMAP && (k.startsWith('연습-') ? QS.find(q => `${q.r}-${q.n}` === k)?.unit : W_.QMAP[k]) !== c) E('data/plan.js', `${k}의 개념이 qmap(${W_.QMAP[k]})과 다르다(${c})`); } }
  for (const k of (W_.PLAN || {}).excluded || []) if (used.has(k)) E('data/plan.js', `결함으로 뺀 ${k}가 배정됐다`);
  if (W_.PLAN && (W_.QMAP && Object.keys(W_.QMAP).length) && [...used.keys()].filter(k => !k.startsWith('연습-')).length + ((W_.PLAN || {}).excluded || []).length !== Object.keys(W_.QMAP).length) W('data/plan.js', `배정 ${used.size} + 결함 제외 ≠ 문항 ${Object.keys(W_.QMAP).length} → python3 tools/plan_stairs.py`);
  // 영창 카드(docs/배틀-설계.md §4-0): id 중복, 개념, 기호 정의, 차원 공명, 변형·미끼 대상, 진명 룬
  { const SP = require(rel('spell.js')), CARDS = W_.CARDS || [], cid = new Set();
    for (const c of CARDS) {
      const at = `data/cards.js ${c.id}`;
      if (cid.has(c.id)) E(at, 'id 중복'); cid.add(c.id);
      if (c.concept && !CID.has(c.concept)) E(at, `없는 개념 ${c.concept}`);
      if (!['spell', 'convert', 'truename', 'support', 'ability'].includes(c.type)) E(at, `모르는 종류 ${c.type}`);
      if (c.type === 'spell' || c.type === 'convert') {
        try {
          const vs = new Set([...SP.vars(c.lhs), ...SP.vars(c.rhs)]);
          for (const v of vs) if (!c.sym[v]) E(at, `기호 ${v}의 뜻·차원이 없다`);
          for (const [k, v] of Object.entries(c.sym)) { if (!vs.has(k)) W(at, `식에 안 쓰는 기호 ${k}`); if (!SP.Q[v.q]) E(at, `모르는 물리량 ${v.q}`); }
          if (!c.nodim) { const r = SP.resonates(c); if (!r.ok) E(at, `불협화음: 좌변 ${r.lhs} ≠ 우변 ${r.rhs}`); }
          for (const x of c.solve || []) if (!vs.has(x)) E(at, `변형할 기호 ${x}가 식에 없다`);
        } catch (e) { E(at, `식 오류: ${e.message}`); }
      }
      if (c.type === 'truename' && (!(c.keys || []).length || !(c.fake || []).length)) E(at, '진명 카드에 핵심 낱말·거짓 이름이 없다');
    }
    for (const c of CARDS) for (const d of c.decoy || []) if (!cid.has(d)) E(`data/cards.js ${c.id}`, `없는 미끼 카드 ${d}`);
    const got = new Set(CARDS.map(c => c.concept)); for (const c of C) if (!got.has(c.id)) W('data/cards.js', `카드·능력이 없는 개념 ${c.id}`);
  }
  // 보스 페이즈(계단 5단): 모든 분해 기출에 보스가 있는지, 카드로 다시 계산해 정답 보기와 맞는지, 쓰는 카드를 그때 이미 가졌는지
  { const SP = require(rel('spell.js')), CK = Object.fromEntries((W_.CARDS || []).map(c => [c.id, c]));
    const pk = p => p.split('-').map(Number), le = (a, b) => { const [x, y] = pk(a), [u, v] = pk(b); return x < u || (x === u && y <= v); };
    const SUPN = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
    const nums = t => { const s = String(t).replace(/,/g, '').replace(/[⁰-⁹⁻¹²³]/g, c => SUPN[c] ?? c); const out = [];
      for (const m of s.matchAll(/(-?\d+(?:\.\d+)?)\s*×\s*10(-?\d+)|(?<![\d.])10(-\d+)(?![\d.])|(-?\d+(?:\.\d+)?)/g)) {
        if (m[1]) out.push([+m[1] * 10 ** +m[2], null]); else if (m[3]) out.push([10 ** +m[3], null]); else out.push([+m[4], (m[4].split('.')[1] || '').length]); }
      return out; };
    const matches = (v, list) => list.some(([n, dec]) => Math.abs(v - n) <= Math.abs(n) * 0.01 + 1e-15 || (dec != null && Math.abs(v - n) <= 0.5 * 10 ** -dec + 1e-12));
    const ALL = { ...(W_.BOSSES_OX || {}), ...(W_.BOSSES || {}) }, QBYK = Object.fromEntries(QS.map(q => [`${q.r}-${q.n}`, q]));
    for (const [c, p] of Object.entries((W_.PLAN || {}).concepts || {})) if (p.split && !ALL[p.split]) W('data/bosses.js', `보스가 아직 없는 분해 기출 ${p.split}(${c})`);
    for (const [k, b] of Object.entries(W_.BOSSES || {})) {
      const at = `data/bosses.js ${k}`, part = byId[b.concept]?.part;
      if (!part) { E(at, `없는 개념 ${b.concept}`); continue; }
      if ((W_.PLAN?.concepts?.[b.concept] || {}).split !== k) W(at, `plan.js의 ${b.concept} 분해 기출이 아니다`);
      if ((b.phases || []).every(ph => ph.type === 'ox')) { if (!b.final?.answer) E(at, '결정타 정답 번호가 없다'); continue; }
      const env = { ...(b.test || {}) };
      try {
        for (const [i, ph] of b.phases.entries()) {
          if (!ph.card && ph.expr != null) { const kn = {}; for (const [sym, ex] of Object.entries(ph.in || {})) kn[sym] = SP.evaluate(SP.parse(String(ex)), env);   // 값 장벽
            const v = SP.evaluate(SP.parse(String(ph.expr)), { ...env, ...kn }); if (!isFinite(v)) E(at, `페이즈 ${i + 1}: 값 장벽 식이 계산되지 않는다`); if (!ph.as) E(at, `페이즈 ${i + 1}: as가 없다`); env[ph.as] = v; continue; }
          const card = CK[ph.card]; if (!card) { E(at, `페이즈 ${i + 1}: 없는 카드 ${ph.card}`); break; }
          if (card.concept && byId[card.concept] && !le(byId[card.concept].part, part)) E(at, `페이즈 ${i + 1}: 카드 ${ph.card}(${byId[card.concept].part})를 아직 못 얻은 마디(${part})`);
          const target = ph.solve || card.lhs, need = new Set([...SP.vars(card.lhs), ...SP.vars(card.rhs)]); need.delete(target);
          const known = {}; for (const [sym, ex] of Object.entries(ph.in || {})) known[sym] = SP.evaluate(SP.parse(String(ex)), env);
          for (const v of need) if (!(v in known)) E(at, `페이즈 ${i + 1}: ${ph.card}의 ${v} 값이 없다`);
          if (ph.solve && !(card.solve || []).includes(ph.solve) && ph.solve !== card.lhs) W(at, `페이즈 ${i + 1}: ${ph.card}를 ${ph.solve}로 뒤집는데 카드의 solve에 없다`);
          env[ph.as] = SP.solve(card, target, known);
        }
        const v = SP.evaluate(SP.parse(b.final.value), env), q = QBYK[k];
        if (b.final.choiceExpr) { const w = SP.evaluate(SP.parse(b.final.choiceExpr), env); if (Math.abs(v - w) > 1e-6 * Math.max(1, Math.abs(w))) E(at, `결정타 값 ${v} ≠ 정답 보기 식 ${w}`); }
        else if (b.final.expect) { const w = SP.evaluate(SP.parse(b.final.expect), env); if (Math.abs(v - w) > Math.abs(w) * 0.01) E(at, `결정타 값 ${v} ≠ 기대 ${w}`); }
        else if (q) { const firsts = q.ch.map(c => (nums(c)[0] || [NaN])[0]), rel = n => Math.abs(v - n) / Math.abs(n), mine = rel(firsts[b.final.answer - 1]);
          const closest = firsts.every((n, i) => i === b.final.answer - 1 || !(rel(n) <= mine)) && mine <= 0.05;   // 시험의 「약」: 보기 중 가장 가깝고 5% 안
          if (!matches(v, nums(q.ch[b.final.answer - 1])) && !closest) E(at, `결정타 값 ${+v.toPrecision(5)}가 정답 보기 「${q.ch[b.final.answer - 1]}」와 안 맞는다`); }
        if (q && q.a !== b.final.answer) E(at, `정답 번호 ${b.final.answer} ≠ 문항 정답 ${q.a}`);
      } catch (e) { E(at, `계산 실패: ${e.message}`); }
    }
  }
  // 몬스터 레벨: 모든 문항·연습 문제에 1~99 레벨이 있는지
  if (W_.LEVELS) { for (const k of [...Object.keys(W_.QMAP || {}), ...QS.filter(q => q.r === '연습').map(q => `연습-${q.n}`)]) { const v = W_.LEVELS.q[k]; if (!(v >= 1 && v <= 99)) W('data/levels.js', `${k}의 몬스터 레벨이 없다 → python3 tools/monster_levels.py`); } }
  for (const n of W_.CORE_NOTES || []) for (const m of n.match || []) if (!CID.has(m) && !seen.has(m)) W('data/core-notes', `${n.id}의 match ${m}이(가) 개념 id도 문항 키도 아니다`);
  for (const [k, f] of Object.entries(W_.QUESTION_FIGURES || {})) for (const src of [f.src, f.exp, ...(f.choices || []).map(c => c.src)].filter(Boolean)) if (!fs.existsSync(rel(src))) E('data/figures.js', `${k} 그림 파일 없음 ${src}`);
}

// ── 4. 대본 읽기(vn.js parse와 같은 규칙)
const chapters = [];
const VNstub = { chapter: (id, title, sub, src, opt) => chapters.push({ id, title, sub, src, file: cur, side: id.startsWith('sp_') }),
  // 맵 이벤트가 부르는 VN 장면(data/maps/*-scenes.js): 장 목록에는 없지만 대본 검사는 같이 받는다
  defScene: (id, src) => chapters.push({ id, title: '', sub: '', src, file: cur, side: true, scene: true }) };
let cur = '';
for (const f of fs.readdirSync(rel('story')).filter(f => f.endsWith('.js')).sort()) { cur = 'story/' + f; try { vm.runInNewContext(fs.readFileSync(rel(cur), 'utf8'), { VN: VNstub, window: {} }); } catch (e) { E(cur, '불러오기 실패 ' + e.message); } }
for (const f of fs.readdirSync(rel('data/maps')).filter(f => f.endsWith('-scenes.js')).sort()) { cur = 'data/maps/' + f; try { vm.runInNewContext(fs.readFileSync(rel(cur), 'utf8'), { VN: VNstub, window: {} }); } catch (e) { E(cur, '불러오기 실패 ' + e.message); } }
function parse(c) {
  const ops = []; let choice = null, styleOff = false;
  c.src.split('\n').forEach((raw, n) => {
    const line = raw.trim(), at = `${c.file}:${n + 2}`;   // 파일의 첫 줄이 VN.chapter(…`
    if (/^\/\/ 문체 예외 시작/.test(line)) styleOff = true; if (/^\/\/ 문체 예외 끝/.test(line)) styleOff = false;
    if (!line || line.startsWith('//')) { choice = null; return; }
    if (line.startsWith('>') && choice) { const m = line.match(/^>\s*(.+?)\s*->\s*(\S+)(?:\s*\{(.+)\})?$/); if (!m) return E(at, '선택지 형식'); choice.opts.push({ label: m[2], set: m[3] || '', at }); return; }
    choice = null;
    if (line.startsWith('@')) {
      const [cmd, ...rest] = line.slice(1).split(/\s+/), arg = rest.join(' ');
      if (cmd === 'choice') { choice = { t: 'choice', opts: [], at }; ops.push(choice); }
      else if (cmd === 'show') { const [who, expr = 'neutral'] = rest; ops.push({ t: 'show', who: ALIAS[who] || who, expr, at }); }
      else if (cmd === 'if') { const m = arg.match(/^(\w+)\s*(>=|<=|==|>|<)?\s*(-?\d+)?\s*->\s*(\S+)$/); if (!m) E(at, '@if 형식'); else ops.push({ t: 'if', label: m[4], at }); }
      else if (cmd === 'top') { const m = arg.match(/^(.+?)\s*->\s*(\S+)$/); if (!m) E(at, '@top 형식'); else ops.push({ t: 'top', flags: m[1].trim().split(/\s+/), prefix: m[2], at }); }
      else ops.push({ t: cmd, arg, at });
      return;
    }
    const m = line.match(/^\[([^\]|]+)(?:\|(\w+))?\]\s*(.*)$/);
    if (m) ops.push({ t: 'say', name: m[1].trim(), who: ALIAS[m[1].trim()] || m[1].trim(), expr: m[2] || '', text: m[3], at });
    else ops.push({ t: 'narr', text: line, at, styleOff });
  });
  return ops;
}

// ── 5. 점검
const SPECIAL_SPEAKERS = new Set(['먹물', '댓글', '나', '??', '???', '악귀', '책 속 목소리']);   // 실루엣 없이 말하는 자리(먹물 계정·팬 댓글·1인칭·보이지 않는 목소리)
const META = /히로인|CG\b|엔딩|컷인|히든|러브코미디|배틀 규칙|주인님 지정|[0-9]단계|이 장의|이번 장|(?<![제0-9])[0-9]{1,2}장(?=[에의은이엔을까부때,·\s)]|$)/;   // 「3장에서 본」 같은 장 번호 회상도 만드는 쪽 말
const standFile = (who, expr) => { const s = CAST[who]?.stand || {}; return s[expr] || null; };
const quizSeen = new Map(), chLabels = new Map();
for (const c of chapters) {
  const ops = parse(c), labels = new Map();
  ops.forEach(o => { if (o.t === 'label') { if (labels.has(o.arg)) E(o.at, `라벨 중복: ${o.arg}`); labels.set(o.arg, o.at); } });
  if (!c.scene) chLabels.set(c.id, labels);
  const need = (lab, at) => { if (!labels.has(lab)) E(at, `없는 라벨로 이동: ${lab}`); };
  let bgBoards = 0, preRpgBoards = 0, postRpgBoards = 0, seenRpg = false;
  for (const o of ops) {
    switch (o.t) {
      case 'jump': need(o.arg.trim(), o.at); break;
      case 'if': need(o.label, o.at); break;
      case 'choice': if (!o.opts.length) E(o.at, '선택지가 비었다'); o.opts.forEach(x => { need(x.label, x.at); if (x.set && !/^(\s*\w+\s*[+\-=]\s*-?\d+\s*,?)+$/.test(x.set)) W(x.at, `선택지 플래그 형식 {${x.set}}`); }); break;
      case 'top': o.flags.forEach(f => need(o.prefix + f, o.at)); break;
      case 'rpg': seenRpg = true; break;
      case 'quiz': if (!c.side) W(o.at, '본편 장 대본에 @quiz가 있음 — VN에서는 가르치기만 하고 문제는 맵에서 만난다(장-흐름-정렬)');
        for (const k of o.arg.split(/\s+/).filter(Boolean)) { if (!QKEYS.has(k)) E(o.at, `없는 문항 ${k}`); if ((W_.QS || []).some(q => `${q.r}-${q.n}` === k && q.x)) E(o.at, `검증에서 결함으로 뺀 문항 ${k}(tools/qfix.json)`); if (quizSeen.has(k)) E(o.at, `문항 ${k} 두 번 출제(먼저: ${quizSeen.get(k)})`); else quizSeen.set(k, o.at); } break;
      case 'bg': { bgBoards = 0; const [a, b] = o.arg.split('|').map(x => x.trim()); if (a === 'off') break;
        if (!ASSETS.has(a)) { if (b && ASSETS.has(b)) W(o.at, `아직 없는 그림 ${a} → 대체 ${b}`); else E(o.at, `없는 배경 ${a}${b ? ' (대체 ' + b + '도 없음)' : ''}`); } break; }
      case 'cutin': { const a = o.arg.trim(); if (a === 'off') break; const ks = CUTIN_ALL[a] || (CUTIN[a] ? [CUTIN[a]()] : [a]); ks.forEach(k => { if (!ASSETS.has(k)) E(o.at, `없는 컷인 그림 ${k}`); }); break; }
      case 'bgm': { const a = o.arg.trim(); if (!['auto', 'off', ''].includes(a) && !BGMS.has(a)) E(o.at, `없는 곡 ${a}`); break; }
      case 'board': { const bids = o.arg.split(/\s+/).filter(Boolean); bids.forEach(id => { if (!NOTES.has(id)) E(o.at, `없는 판서 ${id}`); });
        if (!c.side && bids.length > 1) W(o.at, `판서 몰림: 한 줄에 판서 ${bids.length}장 묶음(${bids.join(' ')}) — 한 번에 한 장씩(판서-몰림-전달.md)`);
        if (!c.side) { bgBoards += bids.length; if (!seenRpg) preRpgBoards += bids.length; else postRpgBoards += bids.length; if (bgBoards > 1) W(o.at, `판서 몰림: 같은 장면에서 판서 ${bgBoards}장 연속(판서-몰림-전달.md)`); } break; }
      case 'photo': { const n = o.arg.split('|')[0].trim(); if (n !== 'off' && !photoOk(n)) E(o.at, `사진을 찾을 수 없음: ${n}`); break; }
      case 'battle': { const sk = /^muk\b/.test(o.arg) ? (o.arg.match(/(?:^|\s)skin=(\S+)/) || [])[1] : null, ak = (o.arg.match(/askin=(\S+)/) || [])[1];
        if (sk && !(W_.MUK_SKINS || {})[sk]) E(o.at, `없는 묵 의상 ${sk}`); if (ak && !(W_.SAYEON_SKINS || {})[ak]) E(o.at, `없는 사연 의상 ${ak}`); break; }
      case 'ending': if (c.side) E(o.at, '외전에는 @ending을 쓰지 않는다(엔딩 수가 바뀜)'); break;
      case 'show': { if (!CAST[o.who]) { E(o.at, `CAST에 없는 인물 @show ${o.who}`); break; }
        const [c0, e0] = o.expr.includes('+') ? o.expr.split('+') : [null, o.expr];
        if (c0 && !COSTUME[o.who]?.has(c0)) E(o.at, `${o.who}에게 없는 옷 ${c0}`);
        if (!c0 && !COSTUME[o.who]?.has(e0) && !standFile(o.who, e0) && e0 !== 'neutral') W(o.at, `${o.who}에게 없는 표정 ${e0}(기본 그림으로 나옴)`);
        if (c0 === 'home' && e0 === 'pregnant' && !ASSETS.has(`st_${o.who}_home_pregnant`)) { if (NAI_PENDING.has(`st_${o.who}_home_pregnant`)) W(o.at, `생성 대기 그림 st_${o.who}_home_pregnant`); else E(o.at, `없는 그림 st_${o.who}_home_pregnant`); }
        break; }
      case 'say': {
        if (!CAST[o.who] && !NAMES.has(o.name) && !MOB_BY_NAME[o.name] && !SPECIAL_SPEAKERS.has(o.name)) W(o.at, `모브 원형이 없는 이름표 [${o.name}](실루엣 없이 말함)`);
        if (o.expr && CAST[o.who] && !standFile(o.who, o.expr) && !COSTUME_EXPR[o.who]?.has(o.expr) && !/^(d|g)\d$/.test(o.expr)) W(o.at, `[${o.name}|${o.expr}] — ${o.who}에게 없는 표정(무시됨)`);
        if (META.test(o.text)) W(o.at, `화면 글에 만드는 쪽 말: ${o.text.slice(0, 40)}`); break; }
      case 'narr': if (!c.side && !o.styleOff) { const plain = o.text.replace(/「[^」]*」|"[^"]*"/g, '').trim(), ss = plain.split(/(?<=[.!?…])\s+/).filter(Boolean), shortN = ss.filter(x => x.replace(/[「」『』…\s]/g, '').length <= 7).length;
          if (ss.length >= 3 && shortN >= 2) W(o.at, `서술 문체: 짧은 문장 연타 — ${o.text.slice(0, 40)}`);
          if (/(둘|셋|넷) 다, /.test(o.text) || /(\S+)이다\. \1\./.test(o.text)) W(o.at, `서술 문체: 대구·되풀이 정리문 — ${o.text.slice(0, 40)}`);
          if (/^노래가 흐른다\.|^먹물이 번진다\. 그런데 이번엔/.test(o.text)) W(o.at, `서술 문체: 장마다 돌려쓰는 틀 — ${o.text.slice(0, 40)}`); }
        if (/\s@(sfx|bg|bgm|show|hide|fx|cutin|wait|day)\b/.test(o.text)) E(o.at, `연출 명령이 서술 줄에 붙어 글자로 찍힘: ${o.text.slice(-30)}`);
        if (META.test(o.text)) W(o.at, `화면 글에 만드는 쪽 말: ${o.text.slice(0, 40)}`); break;
    }
  }
  if (!c.side && !c.scene && preRpgBoards > 1) W(c.file, `판서 몰림: 앞부분 VN(@rpg 전)에 판서 ${preRpgBoards}장 몰림 — 첫 개념 1장만 두고 나머지는 현장으로(판서-몰림-전달.md)`);
  if (!c.side && !c.scene && postRpgBoards > 0) W(c.file, `판서 몰림: 뒷부분 VN(@rpg 뒤)에 판서 ${postRpgBoards}장 있음 — 해결·서사·보상에 집중하고 학습은 현장으로(판서-몰림-전달.md)`);
}
// 장 사이 이동(@jump 가 다른 장 라벨이면 위에서 오류가 나므로, 그건 vn.js finishChapter(next)로만 한다)

// ── 6. CAST 스탠딩 파일, stands.js 최신, NAI 프롬프트 규칙(tools/nai-rules.json) 점검
for (const [id, c] of Object.entries(CAST)) for (const [e, f] of Object.entries(c.stand || {})) if (f) { const stem = f.replace(/\.webp$/, ''); if (!ASSETS.has(stem)) { if (NAI_PENDING.has(stem)) W('vn.js CAST', `${id}.${e} → 생성 대기 그림 ${f}`); else E('vn.js CAST', `${id}.${e} → 없는 그림 ${f}`); } }
try { const before = fs.readFileSync(rel('data/stands.js'), 'utf8'); const out = cp.execFileSync('python3', ['-c', `
import re,json,sys
from pathlib import Path
R=Path(sys.argv[1]);ids=sorted(set(re.findall(r"\\{id:'([a-z_]+)'",(R/'data/profiles.js').read_text())),key=len,reverse=True);o={}
for f in sorted((R/'assets').glob('st_*.webp')):
  n=f.stem
  for i in ids:
    if n==f'st_{i}' or n.startswith(f'st_{i}_'):o.setdefault(i,[]).append(n);break
print(json.dumps(o,ensure_ascii=False,separators=(',',':')))`, ROOT]).toString().trim();
  if (!before.includes(out)) E('data/stands.js', '스탠딩 목록이 오래됨 → python3 tools/stand_index.py'); } catch (e) { W('data/stands.js', '점검 못 함 ' + e.message); }
try {
  const rules = JSON.parse(fs.readFileSync(rel('tools/nai-rules.json'), 'utf8'));
  const naiLog = JSON.parse(fs.readFileSync(rel('tools/nai-log.json'), 'utf8'));
  const naiAssets = JSON.parse(fs.readFileSync(rel('tools/nai-assets.json'), 'utf8'));
  const bmap = rules.character_breast_map || {};
  const loliSet = new Set(rules.loli_characters || []);
  const badRe = (rules.forbidden_patterns || []).map(p => new RegExp(p, 'i'));
  const aliasRe = Object.keys(rules.tag_replacements || {}).map(k => [k, new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i')]);
  const tierOf = b => b <= 78 ? 'flat chest' : b <= 82 ? 'small breasts' : b <= 88 ? 'medium breasts' : b <= 93 ? 'large breasts' : 'huge breasts';
  for (const p of W_.PROFILES || []) {
    if (!p.bwh || !bmap[p.id]) continue;
    const b = parseInt(p.bwh.split('·')[0].trim(), 10);
    if (!isNaN(b) && bmap[p.id] !== tierOf(b)) E('tools/nai-rules.json', `${p.id} 바스트(${b}) 구간은 '${tierOf(b)}'이어야 하는데 '${bmap[p.id]}'로 적힘`);
  }
  const checkPrompt = (where, txt, cast, opt = {}) => {
    if (!txt) return;
    const posOnly = txt.replace(/-?\d+(?:\.\d+)?::[^:]+::/g, '');
    for (const r of badRe) { const m = posOnly.match(r); if (m) E(where, `금지된 나이·비표준 프롬프트 '${m[0]}' (tools/nai-rules.json)`); }
    for (const [k, r] of aliasRe) if (r.test(posOnly)) E(where, `단부루 비표준 태그 '${k}' → '${rules.tag_replacements[k]}'로 바꿀 것`);
    if (cast && bmap[cast] && !opt.face) {
      const tiers = posOnly.match(/\b(flat chest|small breasts|medium breasts|large breasts|huge breasts)\b/g) || [];
      if (!tiers.includes(bmap[cast])) E(where, `${cast} 가슴 크기 태그 '${bmap[cast]}' 누락`);
      const wrong = tiers.find(t => t !== bmap[cast]);
      if (wrong) E(where, `${cast} 가슴 크기 태그 충돌: '${wrong}' (기준: '${bmap[cast]}')`);
    }
    if (cast) {
      const hasLoli = /\bloli\b/i.test(posOnly);
      if (loliSet.has(cast) && !hasLoli) E(where, `${cast}에게 필수인 'loli' 태그 누락 (tools/nai-rules.json)`);
      if (!loliSet.has(cast) && hasLoli) E(where, `${cast}에게는 'loli' 태그를 쓰지 않음 (설아·울림·단비 전용)`);
    }
  };
  for (const [cid, entry] of Object.entries(naiLog)) {
    if (typeof entry === 'string') {
      checkPrompt(`tools/nai-log.json (${cid})`, entry, cid);
    } else if (entry && typeof entry === 'object') {
      checkPrompt(`tools/nai-log.json (${cid}.looks)`, entry.looks, cid);
      if (bmap[cid] && entry.breast_tier !== bmap[cid]) E(`tools/nai-log.json (${cid})`, `breast_tier '${entry.breast_tier}' !== '${bmap[cid]}'`);
      if (!entry.seed) W(`tools/nai-log.json (${cid})`, '고유 seed 누락');
      for (const [ok, op] of Object.entries(entry.outfits || {})) checkPrompt(`tools/nai-log.json (${cid}.outfits.${ok})`, op, null);
      if (entry.face) { checkPrompt(`tools/nai-log.json (${cid}.face)`, entry.face, cid, { face: true }); if (/\b(breasts?|flat chest|hips|thighs?|abs|waist|tail|legs?)\b/i.test(entry.face)) W(`tools/nai-log.json (${cid}.face)`, '얼굴 클로즈업용 외형에 몸 쪽 태그가 있음'); }
    }
  }
  // 프롬프트 칸 / 캐릭터 칸 구분(2026.12.04 주인님 지정 — tools/nai.py 머리말):
  //  프롬프트 칸(it.prompt) = 장면만 · 캐릭터 칸 = nai-log looks(+outfit) + it.char 또는 chars[].prompt
  const looksOf = (cid, outfit) => { const e = naiLog[cid]; if (!e) return ''; if (typeof e === 'string') return e; if (outfit === 'face' && e.face) return e.face; return [e.looks, outfit ? (e.outfits || {})[outfit] : ''].filter(Boolean).join(', '); };
  const tagsOf = t => (t || '').replace(/-?\d+(?:\.\d+)?::[^:]+::/g, '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const STYLE_IN_CHAR = /\bartist:|\b(best quality|very aesthetic|masterpiece|amazing quality|highres|best details|year \d{4})\b/i;
  const charStyle = (where, t) => { const m = (t || '').match(STYLE_IN_CHAR); if (m) E(where, `작화·작풍 태그 '${m[0]}'는 캐릭터 칸이 아니라 프롬프트 칸(style)에`); };
  // NAI는 캐릭터 칸 첫 태그로 성별을 가른다(girl·boy, 없으면 other) — nai.py lead_gender가 맨 앞으로 옮기니 외형에 성별 태그나 gender 칸이 있어야 한다
  for (const [cid, entry] of Object.entries(naiLog)) {
    const t = typeof entry === 'string' ? entry : entry.looks || '';
    const g = typeof entry === 'object' && entry.gender;
    if (g && !['girl', 'boy', 'other'].includes(g)) E(`tools/nai-log.json (${cid})`, `gender는 girl·boy·other 중 하나 — '${g}'`);
    if (!g && !/(^|,)\s*(1|one\s+)?(girl|boy)\s*(,|$)/i.test(t)) E(`tools/nai-log.json (${cid})`, `성별을 알 수 없다 — looks에 1girl·1boy를 넣거나 gender: 'other'를 적는다(NAI 캐릭터 칸 첫 태그)`);
  }
  for (const [cid, entry] of Object.entries(naiLog)) charStyle(`tools/nai-log.json (${cid})`, typeof entry === 'string' ? entry : [entry.looks, ...Object.values(entry.outfits || {})].join(', '));
  // 승인 전 초안(tools/nai-drafts/*.json — nai-assets.json에 넣으면 Actions가 바로 뽑으므로 따로 둔다)도 같은 규칙으로 본다
  const naiDrafts = []; try { for (const f of fs.readdirSync(rel('tools/nai-drafts'))) if (f.endsWith('.json')) for (const it of JSON.parse(fs.readFileSync(rel('tools/nai-drafts/' + f), 'utf8')).items || []) naiDrafts.push([it, `tools/nai-drafts/${f} (${it.id})`]); } catch (e) { if (e.code !== 'ENOENT') E('tools/nai-drafts', '읽지 못함 ' + e.message); }
  const NAI_SIZES = new Set(['bg', 'stand', 'square', 'pixel_char', 'pixel_obj']);
  for (const [it, atDraft] of [...(naiAssets.items || []).map(it => [it, null]), ...naiDrafts]) {
    const at = atDraft || `tools/nai-assets.json (${it.id})`;
    if (!(it.w && it.h) && !NAI_SIZES.has(it.size || 'bg')) E(at, `모르는 size '${it.size}' — bg·stand·square·pixel_char·pixel_obj 중 하나이거나 w·h 숫자 지정`);
    if (it.init && !fs.existsSync(rel(it.init))) E(at, `없는 init 파일 '${it.init}'`);
    if (it.cutin && !it.init) W(at, 'cutin 주문에 init 띠 틀이 없음');
    checkPrompt(at, it.prompt, null);   // 프롬프트 칸엔 인물 규칙(가슴 구간·loli)을 요구하지 않는다 — 캐릭터 칸에서 본다
    if (it.cast && it.chars) E(at, 'cast와 chars를 함께 쓰지 않는다 — 인물은 chars 안의 cast로');
    const people = it.chars ? it.chars.map(c => ({ cast: c.cast, outfit: c.outfit, extra: c.prompt })) : (it.cast ? [].concat(it.cast).map((cid, i) => ({ cast: cid, outfit: it.outfit, extra: Array.isArray(it.char) ? it.char[i] : it.char })) : []);
    if (it.char && !it.cast) E(at, 'char는 cast 인물의 캐릭터 칸 — cast 없이 쓰지 않는다');
    if (Array.isArray(it.cast) && it.cast.length > 1 && it.char && !Array.isArray(it.char)) E(at, '인물이 여럿이면 char를 인물 순서대로 목록으로');
    // 캐릭터 위치: 안 적으면 AI's choice, 적으면 좌표 — 좌표는 그림 하나에 켜고 끄므로 섞지 않는다(nai.py char_params 위 설명)
    const AT = /^([a-e][1-5]|((left|right|center|middle|top|bottom|center-left|center-right|upper|lower)[\s,]*)+)$/i;
    const okAt = a => AT.test(String(a).trim());
    if (it.pos !== undefined) {
      if (!it.cast) E(at, 'pos는 cast 인물의 위치 — chars에서는 칸마다 at');
      else if (!(it.pos === 'ai' || it.pos === 'spread' || (Array.isArray(it.pos) && it.pos.length === [].concat(it.cast).length && it.pos.every(okAt)))) E(at, `pos는 "ai"·"spread" 또는 인물 수만큼의 at 목록(A1~E5·left·right…) — ${JSON.stringify(it.pos)}`);
    }
    if (it.chars) {
      const placed = it.chars.map(c => c.at !== undefined || c.x !== undefined || c.y !== undefined);
      if (placed.some(Boolean) && !placed.every(Boolean)) E(at, '위치를 적은 인물과 안 적은 인물이 섞임 — 좌표는 모두 적거나(at) 모두 빼서 AI\'s choice로');
      it.chars.forEach((c, i) => {
        if (c.at !== undefined && !okAt(c.at)) E(`${at}#char${i + 1}`, `모르는 위치 at '${c.at}' — A1~E5 또는 left·center·right·top·bottom 조합`);
        for (const k of ['x', 'y']) if (c[k] !== undefined && ![0.1, 0.3, 0.5, 0.7, 0.9].includes(c[k])) W(`${at}#char${i + 1}`, `${k}=${c[k]}는 격자(0.1·0.3·0.5·0.7·0.9)가 아니라 가까운 칸으로 맞춰짐 — at으로 적기를`);
      });
    }
    // 품(effort): 캐릭터가 나오는 에셋 = high(23스텝) · 캐릭터가 없는 에셋 = medium(2026.12.04 주인님 지정, tools/nai_batch.py 머리말)
    if (it.effort !== undefined) {
      if (!['high', 'medium'].includes(it.effort)) E(at, `effort는 high·medium 중 하나 — '${it.effort}'`);
      else if (it.effort === 'high' && !people.length) E(at, 'effort high는 캐릭터가 나오는 에셋 — 캐릭터가 없으면 effort medium');
      else if (it.effort === 'medium' && people.length) E(at, '캐릭터가 나오는 에셋은 effort high(23스텝)');
      if (it.effort === 'high' && it.steps !== undefined && it.steps !== 23) E(at, `effort high는 23스텝 — steps ${it.steps}`);
      if (it.effort === 'medium' && it.steps !== undefined) E(at, 'effort medium은 모델 기본 스텝 — steps를 적지 않는다');
    }
    const own = new Set();
    for (const [ci, p] of people.entries()) {
      const where = `${at}#char${ci + 1}`;
      if (p.cast && !naiLog[p.cast]) { E(where, `nai-log.json에 외형이 없는 인물 '${p.cast}'`); continue; }
      const full = [p.cast ? looksOf(p.cast, p.outfit) : '', p.extra || ''].filter(Boolean).join(', ');
      checkPrompt(where, full, typeof p.cast === 'string' ? p.cast : null, { face: p.outfit === 'face' });   // 얼굴 클로즈업은 몸 쪽 태그(가슴 구간)를 요구하지 않는다
      charStyle(where, p.extra);
      if (p.cast) for (const t of tagsOf(looksOf(p.cast, p.outfit))) if (!['1girl', '1boy', 'solo'].includes(t)) own.add(t);
    }
    const leak = tagsOf(it.prompt).filter(t => own.has(t));
    if (leak.length) W(at, `인물 외형 태그가 프롬프트 칸에도 있음(${leak.slice(0, 4).join(', ')}${leak.length > 4 ? ' …' : ''}) — 캐릭터 칸으로만(배치 도구가 생성 때 옮기긴 함)`);
  }
} catch (e) { W('tools/nai-rules.json', '프롬프트 규칙 점검 실패: ' + e.message); }

// ── 7. 결과
const showW = process.argv.includes('-w') || process.argv.includes('--warn');

// ── 공격 속성(data/elements.js): 모든 마디에 속성·기술 이름, 속성 id가 있는지
{
  try { load('data/elements.js'); const EL = W_.ELEMENTS || {}, PE = W_.PART_ELEMENT || {};
    for (const p of Object.keys(W_.PARTS || {})) { const e = PE[p]; if (!e) E('data/elements.js', `마디 ${p}에 속성이 없다`); else if (!EL[e[0]]) E('data/elements.js', `마디 ${p}의 속성 ${e[0]}이 ELEMENTS에 없다`); else if (!e[1]) W('data/elements.js', `마디 ${p}에 기술 이름이 없다`); }
    for (const [id, e] of Object.entries(EL)) if (!e.hanja || !e.glow || !(e.titles || []).length) E('data/elements.js', `속성 ${id}에 한자·빛·칭호가 없다`);
    // 몬스터 행동 패턴(data/patterns.js): 속성마다 mob·boss, 아는 행동 종류, 모으기엔 결과 행동, 무게 > 0, 공격 행동이 하나는 있어야
    load('data/patterns.js'); const KINDS = new Set(['atk', 'guard', 'charge', 'burn', 'weak', 'slow', 'heal', 'buff', 'regen', 'disg']);
    for (const id of Object.keys(EL)) { const P = (W_.PATTERNS || {})[id]; if (!P) { E('data/patterns.js', `속성 ${id}의 행동 패턴이 없다`); continue; }
      for (const t of ['mob', 'boss']) { const L = P[t] || []; if (!L.length) E('data/patterns.js', `${id}.${t}가 비었다`);
        if (!L.some(x => x.k === 'atk' || x.k === 'charge')) E('data/patterns.js', `${id}.${t}에 공격 행동이 없다`);
        for (const x of L) { if (!KINDS.has(x.k)) E('data/patterns.js', `${id}.${t}: 모르는 행동 ${x.k}`); if (!(x.w > 0)) E('data/patterns.js', `${id}.${t} ${x.name}: 무게가 없다`);
          if (x.k === 'charge' && !x.then) E('data/patterns.js', `${id}.${t} ${x.name}: 모으기 뒤 행동(then)이 없다`); if (t === 'mob' && (x.k === 'regen' || x.k === 'disg')) W('data/patterns.js', `${id}.mob ${x.name}: 잡몹에는 장벽·값 조각이 없어 뽑히지 않는다`); } } }
  } catch (e) { E('data/elements.js', '읽기 실패 ' + e.message); }
}
// ── 챕터·율령 결전(data/chapters.js + engine/duel.js): 마디를 빠짐없이 한 번씩, 결전 문항이 있고 겹치지 않는지
{
  try { const CH = W_.CHAPTERS || [], seenP = new Map();
    for (const c of CH) { for (const p of c.parts) { if (!(W_.PARTS || {})[p]) E('data/chapters.js', `${c.id}: 없는 마디 ${p}`); if (seenP.has(p)) E('data/chapters.js', `마디 ${p}가 ${seenP.get(p)}·${c.id}에 겹친다`); seenP.set(p, c.id); }
      if (!(W_.ELEMENTS || {})[c.elem]) E('data/chapters.js', `${c.id}: 없는 속성 ${c.elem}`); }
    for (const p of Object.keys(W_.PARTS || {})) if (!seenP.has(p)) E('data/chapters.js', `마디 ${p}가 어느 챕터에도 없다`);
    const ctx = { window: W_, records: {}, save: () => {}, console };
    vm.runInNewContext(fs.readFileSync(rel('engine/duel.js'), 'utf8') + ';this.Duel=Duel;', ctx);
    const used = new Map(), QX2 = new Set((W_.QS || []).filter(q => q.x).map(q => `${q.r}-${q.n}`));
    for (const pl of ctx.Duel.all()) { const at = `율령 ${pl.ch.id}`;
      if (pl.parts.length < 3 || pl.parts.length > 6) W(at, `갑주 ${pl.parts.length}부위(3~6이어야)`);
      if (!pl.core) W(at, '핵 문항이 없다');
      for (const k of [...pl.parts.flatMap(p => p.qs), pl.core].filter(Boolean)) { if (!QKEYS.has(k)) E(at, `없는 문항 ${k}`); else if (QX2.has(k)) E(at, `결함 문항 ${k}`); if (used.has(k)) E(at, `문항 ${k}가 ${used.get(k)}에도 나온다`); used.set(k, pl.ch.id); }
      for (const k of [...pl.parts.flatMap(p => p.qs), pl.core].filter(Boolean)) { if (quizSeen.has(k)) E(at, `문항 ${k}가 이야기에도 나온다(${quizSeen.get(k)})`); else quizSeen.set(k, at); }
      if (pl.uncovered.some(c => [...(W_.PLAN.concepts[c]?.real || []), ...(W_.PLAN.concepts[c]?.spare || [])].length)) W(at, `실전 문항이 없어 부위에 못 넣은 개념: ${pl.uncovered.join(', ')}`); }
    // 율령 그림 목록(data/named-art.js): 적은 차분 파일이 실제로 있는지
    load('data/named-art.js');
    for (const [id, m] of Object.entries(W_.NAMED_ART || {})) { const at = `data/named-art.js ${id}`, dir = rel('assets/named/' + id);
      if (!CH.some(c => c.id === id)) E(at, '없는 챕터');
      const ex = f => fs.existsSync((m.dir != null ? rel(m.dir) : dir + '/') + f), sub = (p, o) => String(p).replace(/\{(\w)\}/g, (_, k) => o[k] ?? '');
      if (m.frames) { for (const [t, fr] of Object.entries(m.frames)) for (const [f, file] of Object.entries(fr)) if (!ex(file)) E(at, `없는 그림 ${file} (단계 ${t}·${f})`); if (!m.frames[0]) E(at, 'frames에 0단계가 없다'); }
      else if (!m.body) { E(at, 'body(몸 차분) 또는 frames가 없다'); continue; }
      else for (let t = 0; t < 4; t++) if (!ex(sub(m.body, { t }))) E(at, `없는 그림 ${sub(m.body, { t })}`);
      if (m.face) for (const f of m.faces || []) { const ts = /\{t\}/.test(m.face) ? [0, 1, 2, 3] : [0]; for (const t of ts) if (!ex(sub(m.face, { f, t }))) E(at, `없는 그림 ${sub(m.face, { f, t })}`); }
      const slots = new Set(ctx.Duel.plan(id)?.parts.map(p => p.slot) || []);
      for (const s of slots) { if (m.armor && !ex(sub(m.armor, { s }))) E(at, `없는 그림 ${sub(m.armor, { s })}`); if (m.armorBroken && !ex(sub(m.armorBroken, { s }))) E(at, `없는 그림 ${sub(m.armorBroken, { s })}`); if (m.hot && !m.hot[s]) W(at, `부위 ${s}의 위치(hot)가 없다 — 실루엣 좌표를 쓴다`); }
      if (m.core) for (const c of ['locked', 'open', 'done']) if (!ex(sub(m.core, { c }))) E(at, `없는 그림 ${sub(m.core, { c })}`);
      if (m.cg?.tear) for (let t = 1; t < 4; t++) if (!ex(sub(m.cg.tear, { t }))) E(at, `없는 그림 ${sub(m.cg.tear, { t })}`);
      if (m.cg?.calm && !ex(m.cg.calm)) E(at, `없는 그림 ${m.cg.calm}`); }
  } catch (e) { E('engine/duel.js', '결전 점검 실패 ' + e.message); }
}
// ── 전술 카드·공학 유물(data/tactics.js): 속성·효과 이름·시작 덱
{
  try { load('data/tactics.js'); const T = W_.TACTICS || {}, FX = new Set(['guard','heal','atk','turns','pow','crit','react','sync','haste','def','slow','stun','gauge','reveal','focus','draw','cleanse']), KW = new Set(['exhaust','retain','chain','react']), TO = new Set(['self','ally','party','foe','foes']);
    for (const [id, c] of Object.entries(T)) { const at = 'data/tactics.js ' + id;
      if (!c.name || !(c.cost >= 0)) E(at, '이름·비용이 없다'); if (!TO.has(c.to)) E(at, `모르는 대상 ${c.to}`);
      for (const k of Object.keys(c.fx || {})) if (!FX.has(k)) E(at, `모르는 효과 ${k}`); for (const k of c.kw || []) if (!KW.has(k)) E(at, `모르는 키워드 ${k}`);
      if (c.elem && !(W_.ELEMENTS || {})[c.elem]) E(at, `없는 속성 ${c.elem}`); }
    for (const id of W_.TACTICS_START || []) if (!T[id]) E('data/tactics.js', `시작 덱에 없는 카드 ${id}`);
    // 지역 표시: 카드·유물·장비의 region은 있는 속성이어야
    for (const [id, c] of Object.entries(T)) if (c.region && !(W_.ELEMENTS || {})[c.region]) E('data/tactics.js ' + id, `없는 지역 ${c.region}`);
    for (const [id, r] of Object.entries(W_.RELICS || {})) if (r.region && !(W_.ELEMENTS || {})[r.region]) E('data/tactics.js ' + id, `없는 지역 ${r.region}`);
    for (const [id, e] of Object.entries(W_.EQUIP || {})) if (e.region && !(W_.ELEMENTS || {})[e.region]) E('data/equip.js ' + id, `없는 지역 ${e.region}`);
    const EQ = W_.EQUIP || {}; for (const [id, e] of Object.entries(EQ)) { if (!['weapon','armor','charm'].includes(e.slot)) E('data/equip.js ' + id, `모르는 슬롯 ${e.slot}`); if (!['sangcheol','law','any'].includes(e.who)) E('data/equip.js ' + id, `모르는 착용자 ${e.who}`); if (e.fx?.elem && !(W_.ELEMENTS || {})[e.fx.elem]) E('data/equip.js ' + id, `없는 속성 ${e.fx.elem}`); }
    for (const [who, sl] of Object.entries(W_.EQUIP_START || {})) for (const id of Object.values(sl)) if (!EQ[id]) E('data/equip.js', `시작 장비에 없는 장비 ${id}(${who})`);
    for (const [sid, S] of Object.entries(W_.SHOPS || {})) { for (const id of S.equip || []) if (!EQ[id]) E('상점 ' + sid, `없는 장비 ${id}`); for (const id of S.tactics || []) if (!T[id]) E('상점 ' + sid, `없는 전술 카드 ${id}`); }
  } catch (e) { E('data/tactics.js', '읽기 실패 ' + e.message); }
}
// ── 합성 술식 레시피(engine/forge.js): 보스 데이터에서 뽑은 사슬이 그 문제 값에서 풀리는지
{
  try {
    const ctx = { window: W_, Spell: require(rel('spell.js')), records: {}, save: () => {}, Mastery: { stage: () => 0 }, console };
    vm.runInNewContext(fs.readFileSync(rel('engine/forge.js'), 'utf8') + ';this.Forge=Forge;', ctx);
    const rs = ctx.Forge.recipes(); let bad = 0;
    for (const r of rs) { let v; try { v = ctx.Forge.truth(r, r.base); } catch (e) { v = NaN; } if (!isFinite(v)) { bad++; E('engine/forge.js', `합성 레시피 ${r.from}(${r.steps.map(x => x.card).join('→')})가 문제 값에서 풀리지 않는다`); } }
    if (!rs.length) W('engine/forge.js', '합성 레시피가 하나도 없다');
  } catch (e) { E('engine/forge.js', '레시피 점검 실패 ' + e.message); }
}
// ── LAB(현장 장치): 목표마다 장치가 있고, solve 값을 넣으면 목표가 이뤄지는지 다시 계산
{
  try { load('data/numsense.js'); for (const x of W_.NUM_SENSE || []) if (!(W_.CONCEPTS || []).some(c => c.id === x.concept)) E('data/numsense.js ' + x.id, `없는 개념 ${x.concept}`); } catch (e) { E('data/numsense.js', '읽기 실패 ' + e.message); }
  try { load('data/observe.js'); for (const [c, o] of Object.entries(W_.OBSERVES || {})) { const at = 'data/observe.js ' + c; if (!(W_.CONCEPTS || []).some(x => x.id === c)) E(at, '없는 개념'); if (!(o.lines || []).length || o.lines.length > 8) W(at, `장면 줄 수 ${o.lines?.length}`); if ((W_.STAIRS || {})[c]?.lab) W(at, `LAB(${W_.STAIRS[c].lab})이 있는 개념인데 관찰도 있다`); } } catch (e) { E('data/observe.js', '읽기 실패 ' + e.message); }
  try { load('data/labs.js'); const ctx = { window: {}, toast: () => {}, records: {}, esc: x => x, $: () => null }; vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(rel('engine/lab.js'), 'utf8') + ';window.Lab=Lab;' + fs.readFileSync(rel('engine/lab-kits.js'), 'utf8'), ctx); const Lab = ctx.window.Lab;
    for (const [c, g] of Object.entries(W_.LAB_GOALS || {})) { const at = 'data/labs.js ' + c, kit = Lab.KIT[g.lab];
      if (!(W_.CONCEPTS || []).some(x => x.id === c)) E(at, '없는 개념');
      if (!kit) { E(at, `없는 장치 ${g.lab}`); continue; }
      for (const k of g.show || []) if (!kit.measure(Object.fromEntries(kit.params.map(q => [q.key, q.def])))[k]) E(at, `show의 계측 ${k}가 장치에 없다`);
      for (const k of Object.keys(g.set || {})) if (!kit.params.some(q => q.key === k)) E(at, `set의 손잡이 ${k}가 장치에 없다`);
      if ((W_.STAIRS || {})[c]?.lab && W_.STAIRS[c].lab !== g.lab) W(at, `계단표의 LAB(${W_.STAIRS[c].lab})과 장치(${g.lab})가 다르다`);
      if (!g.guess || !(g.guess.a >= 1 && g.guess.a <= g.guess.ch.length)) E(at, '예측 물음의 답 번호가 보기 밖');
      const p = {}; for (const q of kit.params) p[q.key] = q.def; Object.assign(p, g.set || {}); p[g.solve.key] = g.solve.val;
      if (!kit.params.some(q => q.key === g.solve.key)) E(at, `손잡이 없음 ${g.solve.key}`);
      const m = kit.measure(p); if (!m[g.target.key]) E(at, `계측 없음 ${g.target.key}`); else if (!Lab.met(g, m)) E(at, `solve ${g.solve.key}=${g.solve.val}로 목표가 안 이뤄진다(${g.target.key}=${m[g.target.key].v})`);
      const q = kit.params.find(q => q.key === g.solve.key); if (q && (g.solve.val < q.min || g.solve.val > q.max)) E(at, 'solve 값이 손잡이 범위 밖'); }
  } catch (e) { E('engine/lab.js', 'LAB 점검 실패 ' + e.message); }
}
// ── 맵(RPG 엔진: data/maps/*.js, docs/엔진-설계.md) — 타일·이벤트·몬스터·명령·월드맵
{
  const M = {}; const ctxM = { window: M, VN: { defScene: () => {} }, console };
  const mapOrder = [...fs.readFileSync(rel('index.html'), 'utf8').matchAll(/data\/maps\/([\w.-]+\.js)/g)].map(m => m[1]), ord = f => { const i = mapOrder.indexOf(f); return i < 0 ? 1e9 : i; };   // index.html 순서대로(뒤 파일이 앞 파일의 맵을 고쳐 잇는다)
  for (const f of fs.readdirSync(rel('data/maps')).filter(f => f.endsWith('.js') && !f.endsWith('-scenes.js')).sort((a, b) => ord(a) - ord(b) || a.localeCompare(b))) { try { vm.runInNewContext(fs.readFileSync(rel('data/maps/' + f), 'utf8'), ctxM); } catch (e) { E('data/maps/' + f, '불러오기 실패 ' + e.message); } }
  const FIELD = fs.readFileSync(rel('engine/field.js'), 'utf8');
  const TILESET = new Set([...FIELD.matchAll(/'(.)':\{n:'[^']*',c:'[^']*'(,[^}]*)?\}/g)].map(m => m[1]));
  const SOLID = new Set([...FIELD.matchAll(/'(.)':\{n:'[^']*',c:'[^']*',[^}]*solid:1/g)].map(m => m[1]));
  const SCENES = new Set(chapters.filter(c => c.scene).map(c => c.id));
  const CARD_IDS = new Set((W_.CARDS || []).map(c => c.id));
  const MAPS = M.MAPS || {}, WORLD = M.WORLD || { nodes: {} };
  const ids = Object.keys(MAPS).filter(k => !k.startsWith('_'));
  const walk = (m, x, y) => { const mp = MAPS[m]; if (!mp) return false; if (mp.side) return x >= 0 && x <= mp.w && !(mp.blocks || []).some(([bx, by, bw, bh]) => x > bx && x < bx + bw && (y ?? mp.ground) > by && (y ?? mp.ground) < by + bh); const row = mp.tiles[y]; if (row == null || x < 0 || x >= row.length) return false; const ch = row[x]; const lg = (mp.legend || {})[ch]; return lg ? !lg.solid : !SOLID.has(ch); };
  // 학습 장치(4단계): 새길 카드(core) · 조건 글
  const CONCEPT_IDS = new Set((W_.CONCEPTS || []).map(c => c.id));
  const coreOf = id => { const cs = (W_.CARDS || []).filter(c => c.concept === id); const m = cs.filter(c => c.core); if (m.length) return m; const sp = cs.find(c => c.type === 'spell' || c.type === 'convert'); if (sp) return [sp]; const tn = cs.filter(c => c.type === 'truename'); return tn.length ? tn.slice(0, 3) : cs.slice(0, 1); };
  try { load('data/powers.js'); } catch (e) { E('data/powers.js', '읽기 실패 ' + e.message); }
  const POW = W_.POWERS || {};
  const condCheck = (cond, w) => { for (const tok of String(cond || '').trim().split(/\s+/).filter(Boolean)) for (let c of tok.split('|')) { if (c[0] === '!') c = c.slice(1);
    const m = c.match(/^(engraved|hunt|lab|seen):([\w-]+)(>=\d+)?$/); if (m) { if (!CONCEPT_IDS.has(m[2])) E(w, `조건 ${c}: 없는 개념 ${m[2]}`); else if (m[1] === 'engraved' && !coreOf(m[2]).length) E(w, `조건 ${c}: 새길 카드가 없는 개념`); continue; }
    if (/^(engraved|hunt|lab|seen):/.test(c)) E(w, `조건 글을 읽을 수 없다 ${c}`);
    if (c.startsWith('stat:')) { const sm = c.slice(5).match(/^(\w+)(>=|>|==)(\d+)$/); if (!sm || !['calc','prec','nerve','craft','talk'].includes(sm[1])) E(w, `조건 ${c}: 잘못된 능력치 조건`); continue; }
    if (c.startsWith('beat:') && !QKEYS.has(c.slice(5))) E(w, `조건 ${c}: 없는 문항`);
    if (c.startsWith('card:') && !CARD_IDS.has(c.slice(5))) E(w, `조건 ${c}: 없는 카드`);
    if (c.startsWith('power:') && !POW[c.slice(6)]) E(w, `조건 ${c}: 없는 율령의 힘`);
    { const q = c.match(/^(qactive|qready):(.*)$/); if (q && !QUESTS[q[2]]) E(w, `조건 ${c}: 없는 의뢰`); } } };
  try { load('data/quests.js'); } catch (e) { E('data/quests.js', '읽기 실패 ' + e.message); }
  try { load('data/talks.js'); } catch (e) { E('data/talks.js', '읽기 실패 ' + e.message); }
  const PHONE_APPS = [...fs.readFileSync(rel('engine/phone.js'), 'utf8').matchAll(/\b(\w+):\['[^']+','.'/g)].map(m => m[1]);
  const QUESTS = W_.QUESTS || {};
  const cmds = (list, at) => { for (const c of list || []) { const [op, ...a] = c; const w = `${at} [${op}]`;
    if (op === 'go') { if (!MAPS[a[0]]) E(w, `없는 맵 ${a[0]}`); else if (!walk(a[0], a[1], a[2])) E(w, `${a[0]} (${a[1]},${a[2]})는 걸을 수 없는 칸`); }
    else if (op === 'world') { if (a[0] && !WORLD.nodes[a[0]]) E(w, `없는 거점 ${a[0]}`); }
    else if (op === 'vn') { if (!SCENES.has(a[0])) E(w, `없는 VN 장면 ${a[0]} (VN.defScene)`); }
    else if (op === 'battle') { if (!QKEYS.has(a[0])) E(w, `없는 문항 ${a[0]}`); }
    else if (op === 'duel') { if (!(W_.CHAPTERS || []).some(c => c.id === a[0] && c.duel)) E(w, `없는 율령 결전 ${a[0]}`); cmds(a[1], w); cmds(a[2], w); }
    else if (op === 'shop') { if (!(W_.SHOPS || {})[a[0]]) E(w, `없는 상점 ${a[0]}`); }
    else if (op === 'item') { if (!(W_.EQUIP || {})[a[0]]) E(w, `없는 장비 ${a[0]}`); }
    else if (op === 'stat') { if (!['calc','prec','nerve','craft','talk'].includes(a[0])) E(w, `없는 능력치 ${a[0]}`); }
    else if (op === 'card') { if (a[0] !== '*' && !CARD_IDS.has(a[0])) E(w, `없는 카드 ${a[0]}`); }
    else if (op === 'observe') { if (!(W_.OBSERVES || {})[a[0]]) E(w, `관찰 거리가 없는 개념 ${a[0]}`); cmds(a[1], w); }
    else if (op === 'lab') { if (!(W_.LAB_GOALS || {})[a[0]]) E(w, `현장 장치 목표가 없는 개념 ${a[0]}`); cmds(a[1], w); }
    else if (op === 'note' || op === 'loot') { if (!CONCEPT_IDS.has(a[0])) E(w, `없는 개념 ${a[0]}`); }
    else if (op === 'engrave') { if (!CONCEPT_IDS.has(a[0])) E(w, `없는 개념 ${a[0]}`); else if (!coreOf(a[0]).length) E(w, `${a[0]}에 새길 카드가 없다`); cmds(a[1], w); }
    else if (op === 'quest') { if (!a[0]) E(w, '의뢰 id 없음'); }
    else if (op === 'offer' || op === 'report') { if (!QUESTS[a[0]]) E(w, `없는 의뢰 ${a[0]}`); }
    else if (op === 'qboard') { if (!Object.values(QUESTS).some(q => q.board === a[0])) E(w, `의뢰가 하나도 없는 게시판 ${a[0]}`); }
    else if (op === 'time') { if (a[0] != null && !(a[0] >= 1)) E(w, '넘길 칸 수'); }
    else if (op === 'hangout' || op === 'join') { if (a[0] && !(W_.PARTY_DEFS || {})[a[0]]) E(w, `없는 동료 ${a[0]}`); }
    else if (op === 'build') { if (!(W_.TOWN || {})[a[0]]) E(w, `없는 시설 ${a[0]}`); }
    else if (op === 'craft') { if (!(W_.CRAFT || {})[a[0]]) E(w, `없는 제작 ${a[0]}`); }
    else if (op === 'dungeon') { if (!(W_.DUNGEONS || {})[a[0]]) E(w, `없는 던전 ${a[0]}`); }
    else if (op === 'tactic') { if (!(W_.TACTICS || {})[a[0]]) E(w, `없는 전술 카드 ${a[0]}`); }
    else if (op === 'relic') { if (!(W_.RELICS || {})[a[0]]) E(w, `없는 유물 ${a[0]}`); }
    else if (op === 'money' || op === 'hp') { if (typeof a[0] !== 'number') E(w, '숫자가 아니다'); }
    else if (op === 'choice') a[0].forEach(o => { cmds(o[1], w); if (o[2]) condCheck(o[2], w); });
    else if (op === 'if') { condCheck(a[0], w); cmds(a[1], w); cmds(a[2], w); }
    else if (op === 'talk') { if (!(W_.TALKS || {})[a[0]]) E(w, `없는 톡 ${a[0]}`); }
    else if (op === 'phone') { if (a[0] && !PHONE_APPS.includes(a[0])) E(w, `없는 폰 앱 ${a[0]}`); }
    else if (op === 'bond') { if (!(W_.PARTY_DEFS || {})[a[0]]) E(w, `없는 동료 ${a[0]}`); if (a[1] != null && typeof a[1] !== 'number') E(w, '점수가 숫자가 아니다'); }
    else if (op === 'chresume') { const lbs = chLabels.get(a[0]); if (!lbs) E(w, `없는 장 ${a[0]}`); else if (!lbs.has(a[1] || 'after_map')) E(w, `${a[0]}에 없는 라벨 ${a[1] || 'after_map'}`); }
    else if (!['msg', 'set', 'add', 'heal', 'save', 'gone', 'wait', 'sfx', 'sleep', 'review', 'nextch', 'portal'].includes(op)) E(w, `모르는 명령 ${op}`); } };
  // 생활(data/life.js · data/bond-talks.js): 마을 시설 단계 · 공방 제작 · 커뮤 표 · 코옵 어빌리티·어울리기 에피소드
  try { load('data/party.js'); load('data/life.js'); load('data/bond-talks.js'); const EQ = W_.EQUIP || {};
    for (const [id, p] of Object.entries(POW)) { if (p.from && !(W_.PARTY_DEFS || {})[p.from]) E('data/powers.js ' + id, `없는 율령 ${p.from}`); if (!['clear', 'move', 'sense'].includes(p.kind)) E('data/powers.js ' + id, `모르는 종류 ${p.kind}`); }
    for (const [id, T] of Object.entries(W_.TOWN || {})) (T.levels || []).forEach((L1, i) => { if (!(L1.cost >= 0)) E('data/life.js ' + id, `${i + 1}단계 값`); if (L1.cond) condCheck(L1.cond, id);
      for (const [sh, x] of Object.entries(L1.shop || {})) { if (!(W_.SHOPS || {})[sh]) E('data/life.js ' + id, `없는 상점 ${sh}`); for (const e of x.equip || []) if (!EQ[e]) E('data/life.js ' + id, `없는 장비 ${e}`); for (const t of x.tactics || []) if (!(W_.TACTICS || {})[t]) E('data/life.js ' + id, `없는 전술 카드 ${t}`); } });
    for (const [id, C] of Object.entries(W_.CRAFT || {})) { if (!(C.grades || []).length) E('data/life.js ' + id, '등급이 없다'); for (const g of C.grades || []) if (!EQ[g[1]]) E('data/life.js ' + id, `없는 장비 ${g[1]}`); if (!C.goal?.lab || !C.goal.target) E('data/life.js ' + id, '장치·목표가 없다'); }
    const B = W_.BONDS || {}; if ((B.pts || []).length !== 6 || (B.gate || []).length !== 6) E('data/life.js BONDS', 'pts·gate는 랭크 0~5 여섯 칸'); for (let r = 2; r <= 5; r++) if (B.pts[r] < B.pts[r - 1]) E('data/life.js BONDS', `랭크 ${r} 점수가 줄어든다`);
    for (const e of (W_.LIFE || {}).dayEvents || []) { if (e.cond) condCheck(e.cond, e.id); cmds(e.run, 'data/life.js ' + e.id); }
    for (const [id, sk] of Object.entries(W_.BOND_SKILLS || {})) { if (!(W_.PARTY_DEFS || {})[id]) E('data/bond-talks.js ' + id, '없는 동료'); for (const r of [2, 3, 4, 5]) if (!sk[r]?.name || !sk[r]?.note) E('data/bond-talks.js ' + id, `랭크 ${r} 코옵 어빌리티 누락`); }
    for (const [id, eps] of Object.entries(W_.BOND_TALKS || {})) { if (!(W_.PARTY_DEFS || {})[id]) E('data/bond-talks.js ' + id, '없는 동료'); if (!Array.isArray(eps) || !eps.length) E('data/bond-talks.js ' + id, '어울리기 대화 없음');
      for (const ep of eps) { if (!(ep.opts || []).length) E('data/bond-talks.js ' + id, '선택지 없음'); for (const o of ep.opts || []) if (o[4] && !['calc','prec','nerve','craft','talk'].includes(o[4])) E('data/bond-talks.js ' + id, `모르는 능력치 ${o[4]}`); } }
  } catch (e) { E('data/life.js', '읽기 실패 ' + e.message); }
  // 던전(data/dungeons.js): 층·칸 종류·풀·사건·상점·끝 칸·손으로 박은 칸·명령
  // 의뢰(data/quests.js): 이름·목표 종류와 대상·보상 명령·연작(next 있는지·고리 없음)·조건
  { try { if (!W_.DUNGEONS) load('data/dungeons.js'); } catch {} const KIND = { hunt: o => CONCEPT_IDS.has(o.c) && o.n >= 1, lab: o => !!(W_.LAB_GOALS || {})[o.c], observe: o => !!(W_.OBSERVES || {})[o.c], engraved: o => CONCEPT_IDS.has(o.c) && coreOf(o.c).length > 0,
      beat: o => QKEYS.has(o.k), item: o => !!(W_.EQUIP || {})[o.id], money: o => o.n > 0, dungeon: o => !!(W_.DUNGEONS || {})[o.id], flag: o => !!o.f && !!o.label, cond: o => !!o.cond && !!o.label };
    for (const [id, D] of Object.entries(QUESTS)) { const at = 'data/quests.js ' + id;
      if (!D.name) E(at, '이름 없음'); if (!(D.goals || []).length) E(at, '목표가 없다');
      for (const o of D.goals || []) { if (!KIND[o.t]) E(at, `모르는 목표 종류 ${o.t}`); else if (!KIND[o.t](o)) E(at, `목표 ${o.t}의 대상·수가 잘못됨 ${JSON.stringify(o)}`); if (o.t === 'cond') condCheck(o.cond, at); if (o.take && !['item', 'money'].includes(o.t)) E(at, `take는 item·money 목표에만`); }
      if (D.cond) condCheck(D.cond, at); cmds(D.rewards, at + ' rewards'); cmds(D.accept, at + ' accept'); cmds(D.done, at + ' done');
      if (D.next && !QUESTS[D.next]) E(at, `없는 다음 의뢰 ${D.next}`);
      const seen = new Set([id]); for (let n = D.next; n; n = QUESTS[n]?.next) { if (seen.has(n)) { E(at, '연작이 고리를 이룬다'); break; } seen.add(n); } } }
  // 톡(data/talks.js): 연락처·단체방·줄 모양·답장 갈래·do 명령·조건
  { const CT = W_.CONTACTS || {}, PD = W_.PARTY_DEFS || {}, known = id => !!(CT[id] || PD[id]);
    for (const [id, c] of Object.entries(CT)) if (!c.name && !PD[id]) E('data/talks.js ' + id, '연락처 이름 없음');
    for (const [id, t] of Object.entries(W_.TALKS || {})) { const at = 'data/talks.js ' + id, mem = Array.isArray(t.with) ? t.with : [t.with];
      if (!mem.length || mem.some(m => !known(m))) E(at, `없는 연락처 ${mem.filter(m => !known(m)).join(', ') || '(with 없음)'}`);
      if (t.cond) condCheck(t.cond, at); cmds(t.after, at + ' after');
      const walkL = (L, w) => { if (!Array.isArray(L) || !L.length) return E(w, '줄이 없다');
        for (const l of L) { if (!Array.isArray(l)) { E(w, '줄은 [누가, 글] 모양'); continue; } const [who, x] = l;
          if (who === 'reply') { if (!Array.isArray(x) || !x.length) E(w, '답장 칸에 갈래가 없다'); else x.forEach((o, i) => { if (typeof o[0] !== 'string' || !o[0]) E(w, `답장 ${i + 1} 글 없음`); if (o[2]) condCheck(o[2], w + ` 답장${i + 1}`); if (o[1] && o[1].length) walkL(o[1], w + ` 답장${i + 1}`); }); }
          else if (who === 'do') cmds(x, w + ' do');
          else if (who === 'photo') { const [, pWho, img, cap] = l; if (!mem.includes(pWho)) E(w, `방에 없는 사람이 사진을 보낸다 ${pWho}`); if (typeof img !== 'string' || (!ASSETS.has(img) && !NAI_PENDING.has(img))) E(w, `없는 사진 그림 ${img}`); if (cap != null && typeof cap !== 'string') E(w, '사진 설명은 문자열'); }
          else { if (who !== 'me' && who !== 'sys' && !mem.includes(who)) E(w, `방에 없는 사람이 말한다 ${who}`); if (typeof x !== 'string' || !x) E(w, `${who}의 글이 없다`); } } };
      walkL(t.lines, at); } }
  try { load('data/dungeons.js'); const KINDS = new Set(['battle', 'elite', 'rest', 'event', 'shop', 'treasure']);
    for (const [id, D] of Object.entries(W_.DUNGEONS || {})) { const at = 'data/dungeons.js ' + id;
      if (!(D.floors || []).length) E(at, '층이 없다');
      (D.floors || []).forEach((F, i) => { if (!(F.rows > 0)) E(at, `${i}층 줄 수`); const [lo, hi] = F.width || [2, 3]; if (!(lo >= 1 && hi >= lo)) E(at, `${i}층 폭`);
        for (const k of Object.keys(F.kinds || {})) if (!KINDS.has(k)) E(at, `${i}층 모르는 칸 ${k}`);
        for (const ev of F.events || []) if (!(W_.DG_EVENTS || {})[ev]) E(at, `${i}층 없는 사건 ${ev}`);
        const sh = F.shop || D.shop; if ((F.kinds || {}).shop && !(W_.SHOPS || {})[sh || 'test']) E(at, `${i}층 공방 칸의 상점 ${sh}`); });
      for (const ev of D.events || []) if (!(W_.DG_EVENTS || {})[ev]) E(at, `없는 사건 ${ev}`);
      for (const [k, v] of Object.entries(D.fixed || {})) { if (!KINDS.has(v.kind)) E(at, `fixed ${k}: 모르는 칸 ${v.kind}`); if (v.arg?.event && !(W_.DG_EVENTS || {})[v.arg.event]) E(at, `fixed ${k}: 없는 사건`); }
      const e = D.end || {}; if (e.kind === 'boss' && !QKEYS.has(e.key)) E(at, `끝 보스 ${e.key}가 없다`); else if (e.kind === 'duel' && !(W_.CHAPTERS || []).some(c => c.id === e.chapter && c.duel)) E(at, `끝 결전 ${e.chapter}가 없다`); else if (e.kind === 'scene') cmds(e.run, at + ' end');
      else if (e.kind && !['boss', 'duel', 'scene', 'none'].includes(e.kind)) E(at, `모르는 끝 칸 ${e.kind}`);
      cmds(D.enter, at + ' enter'); cmds(D.exit, at + ' exit'); }
    for (const [id, ev] of Object.entries(W_.DG_EVENTS || {})) { if (!(ev.choices || []).length) E('data/dungeons.js ' + id, '선택지가 없다'); for (const c of ev.choices || []) { cmds(c[1], 'data/dungeons.js ' + id); if (c[2]) condCheck(c[2], id); } }
  } catch (e) { E('data/dungeons.js', '읽기 실패 ' + e.message); }
  const QX = new Set((W_.QS || []).filter(q => q.x).map(q => `${q.r}-${q.n}`));
  const BOSS = { ...(W_.BOSSES || {}), ...(W_.BOSSES_OX || {}) };
  for (const id of ids) { const mp = MAPS[id], at = 'data/maps ' + id;
    if (mp.id !== id) E(at, `id가 키와 다르다 (${mp.id})`);
    if (mp.side) {   // 횡스크롤 맵(engine/side.js)
      if (!(mp.w > 0 && mp.h > 0)) E(at, '횡스크롤 맵에 w·h가 없다');
      if (!(mp.ground > 0 && mp.ground <= mp.h)) E(at, `바닥 ground(${mp.ground})가 맵 높이 밖`);
      for (const b of mp.bg || []) if (!fs.existsSync(`assets/${b}.webp`)) E(at, `없는 배경 그림 ${b}`);
      for (const [k, v] of Object.entries(mp.exits || {})) { if (!['left', 'right'].includes(k)) E(at, `모르는 출구 ${k}`); else if (!MAPS[v[0]]) E(at, `출구 ${k}: 없는 맵 ${v[0]}`); else if (!walk(v[0], v[1], v[2])) E(at, `출구 ${k}: ${v[0]} (${v[1]},${v[2]})는 설 수 없는 자리`); }
      for (const l of [...(mp.ladders || []), ...(mp.secret?.ladders || [])]) if (!(l[1] < l[2])) E(at, `사다리 ${l} 위·아래가 거꾸로`);
      // 율령의 힘(엔진-설계 §12): 방해물 · 깊은 물 · 숨은 발판
      for (const g of mp.gates || []) { const ga = `${at} 방해물 ${g.id}`; if (!g.id) E(ga, 'id가 없다'); if (!POW[g.need]) E(ga, `없는 율령의 힘 ${g.need}`);
        if (g.look && !['crack', 'valve', 'ice', 'seal', 'heat', 'press', 'gear', 'bell', 'arc'].includes(g.look)) E(ga, `모르는 모양 ${g.look}`); if (!(g.x >= 0 && g.x + (g.w ?? 1) <= mp.w)) E(ga, '맵 밖'); condCheck(g.cond, ga); condCheck(g.show, ga); cmds(g.run, ga); }
      for (const r of mp.water || []) if (r.length !== 4 || !(r[2] > 0 && r[3] > 0)) E(at, `물 영역 ${r}는 [x,y,w,h]`);
      if ((mp.water || []).length && !Object.values(POW).some(p => p.kind === 'move' && POW.buoy)) E(at, '깊은 물을 건널 힘(buoy)이 data/powers.js에 없다');
    } else if (!mp.tiles?.length) { E(at, '타일 없음'); continue; }
    const w = mp.side ? mp.w : mp.tiles[0].length; if (!mp.side) mp.tiles.forEach((r, y) => { if (r.length !== w) E(at, `${y}번째 줄 길이 ${r.length} ≠ ${w}`); for (const ch of r) if (!TILESET.has(ch) && !(mp.legend || {})[ch]) E(at, `${y}번째 줄 모르는 타일 「${ch}」`); });
    if (mp.bgm && !BGMS.has(mp.bgm)) W(at, `없는 곡 ${mp.bgm}`);
    if (mp.mini) { const mi = mp.mini; if (!(Number.isFinite(mi.x) && Number.isFinite(mi.y))) E(at, 'mini(지도 자리)에 x·y 숫자가 없다'); if (mi.region && !((M.MINIMAP || {}).regions || {})[mi.region]) E(at, `mini: MINIMAP.regions에 없는 지역 ${mi.region}`); }
    const seen = new Set();
    for (const e of mp.events || []) { const ea = `${at} 이벤트 ${e.id}`; if (seen.has(e.id)) E(ea, 'id 겹침'); seen.add(e.id);
      if (!['npc', 'sign', 'save', 'chest', 'door', 'trigger', 'rune', 'lab', 'observe', 'portal'].includes(e.kind)) E(ea, `모르는 종류 ${e.kind}`);
      condCheck(e.cond, ea);
      if (e.kind === 'observe' && !e.run && !(W_.OBSERVES || {})[e.concept]) E(ea, `관찰 거리가 없는 개념 ${e.concept}`);
      if (e.kind === 'lab' && !e.run && !(W_.LAB_GOALS || {})[e.concept]) E(ea, `현장 장치 목표가 없는 개념 ${e.concept}`);
      if (e.kind === 'rune' && !e.run) { if (!CONCEPT_IDS.has(e.concept)) E(ea, `각인대 개념이 없다 ${e.concept}`); else if (!coreOf(e.concept).length) E(ea, `${e.concept}에 새길 카드가 없다`); }
      if (mp.side ? (e.x < 0 || e.x > w || (e.y != null && (e.y < 0 || e.y > mp.h))) : (e.y < 0 || e.y >= mp.tiles.length || e.x < 0 || e.x >= w)) E(ea, '맵 밖');
      cmds(e.run, ea); cmds(mp.onEnter, at + ' onEnter'); }
    for (const m of mp.monsters || []) { const ma = `${at} 몬스터 ${m.id}`; if (seen.has(m.id)) E(ma, 'id 겹침'); seen.add(m.id);
      condCheck(m.cond, ma);
      if (m.pool) { const cs = new Set(m.pool.concepts || []), ps = new Set(m.pool.parts || []);
        for (const c of cs) if (!(W_.CONCEPTS || []).some(x => x.id === c)) E(ma, `풀에 없는 개념 ${c}`);
        const n = (W_.QS || []).filter(q => q.r === '연습' && q.step === 4 && (q.calc || q.gen) && (cs.has(q.unit) || ps.has(q.part))).length; if (!n) E(ma, '종족 풀에 문제 틀(4단 연습 문제)이 하나도 없다'); }
      else if (!QKEYS.has(m.q)) E(ma, `없는 문항 ${m.q}`); else if (QX.has(m.q)) E(ma, `결함 문항 ${m.q}(x:1)는 몬스터로 쓰지 않는다`);
      if (!walk(id, m.x, m.y)) E(ma, `(${m.x},${m.y})는 걸을 수 없는 칸`);
      if (!(mp.side ? ['patrol', 'fly', 'hang', 'chase', 'still'] : ['wander', 'still', 'chase']).includes(m.move)) E(ma, `모르는 움직임 ${m.move}`);
      for (const p of BOSS[m.q]?.phases || []) if (p.card && !CARD_IDS.has(p.card)) E(ma, `보스 페이즈 카드 없음 ${p.card}`); } }
  const st = MAPS._start; if (!st || !MAPS[st.map]) E('data/maps', '_start 맵 없음'); else if (!walk(st.map, st.x, st.y)) E('data/maps', '_start 자리가 걸을 수 없는 칸');
  for (const [id, n] of Object.entries(WORLD.nodes)) { const at = 'WORLD ' + id;
    for (const l of n.links || []) { if (!WORLD.nodes[l]) E(at, `없는 거점으로 이어짐 ${l}`); else if (!(WORLD.nodes[l].links || []).includes(id)) W(at, `${l} 쪽에서 되돌아오는 길이 없다`); }
    if (n.map && !MAPS[n.map]) E(at, `없는 맵 ${n.map}`); else if (n.map && !walk(n.map, ...(n.at || [1, 1]))) E(at, `들어가는 자리 (${n.at})가 걸을 수 없는 칸`); }
  if (st?.node && !WORLD.nodes[st.node]) E('data/maps', `_start 거점 없음 ${st.node}`);
  console.log(`맵 ${ids.length} · 거점 ${Object.keys(WORLD.nodes).length} · 몬스터 ${ids.reduce((s, k) => s + (MAPS[k].monsters || []).length, 0)} · VN 장면 ${SCENES.size}`);
}
console.log(`대본 ${chapters.length}편 · 이야기 속 문항 ${quizSeen.size} / 기출·연습 ${QKEYS.size} · 개념 ${(W_.CONCEPTS || []).length} · 그림 ${ASSETS.size}`);
const notUsed = [...QKEYS].filter(k => k.startsWith('연습-') && !quizSeen.has(k)); if (notUsed.length) W('연습', `이야기에 안 나온 연습 문제 ${notUsed.length}개: ${notUsed.slice(0, 12).join(' ')}`);
if (errs.length) { console.log(`\n오류 ${errs.length}`); errs.forEach(x => console.log('  E ' + x)); }
const wsum = {}; warns.forEach(w => { const k = w.replace(/^.*?  /, '').replace(/[:\s].*$/, ''); wsum[k] = (wsum[k] || 0) + 1; });
console.log(`\n경고 ${warns.length}` + (showW ? '' : '  (자세히: node tools/lint.js -w)'));
if (showW) warns.forEach(x => console.log('  W ' + x)); else if (warns.length) console.log('  ' + Object.entries(wsum).map(([k, v]) => `${k} ×${v}`).join(' · '));
process.exit(errs.length ? 1 : 0);

'use strict';
// 마법공학 영창 판정(docs/배틀-설계.md §4-0). 브라우저(window.Spell)와 node(require) 양쪽에서 쓴다.
//  · parse(식)       : 'T/Zp', 'p*d/(2*t)', 'sqrt(k*R*T)', '2*pi*N/60', 'x^2' … → 식 나무
//  · evaluate(나무, 값) : 숫자
//  · same(식1, 식2, 기호들) : 기호에 무작위 값을 여러 번 넣어 같은 값이 나오면 같은 식(이항·약분한 식도 인정)
//  · dim(나무, 기호→차원) : 차원 [M, L, T, Θ] 계산. 더하기·빼기에서 차원이 다르면 오류(= 「불협화음」)
//  · Q : 물리량 이름 → 차원(카드의 sym.q가 이 이름을 쓴다)
// 식 문법: 숫자, 기호(영문자·숫자·_), + − * / ^, 괄호, 함수 sqrt ln log exp sin cos tan, 상수 pi e. 곱하기는 * 를 꼭 쓴다.
(function (root) {
  const Q = {
    dimless: [0, 0, 0, 0], length: [0, 1, 0, 0], area: [0, 2, 0, 0], volume: [0, 3, 0, 0], L4: [0, 4, 0, 0],
    mass: [1, 0, 0, 0], time: [0, 0, 1, 0], temp: [0, 0, 0, 1], freq: [0, 0, -1, 0], angvel: [0, 0, -1, 0], angacc: [0, 0, -2, 0],
    velocity: [0, 1, -1, 0], accel: [0, 1, -2, 0], force: [1, 1, -2, 0], pressure: [1, -1, -2, 0], energy: [1, 2, -2, 0],
    torque: [1, 2, -2, 0], power: [1, 2, -3, 0], density: [1, -3, 0, 0], specweight: [1, -2, -2, 0], specvol: [-1, 3, 0, 0],
    flow: [0, 3, -1, 0], massflow: [1, 0, -1, 0], stiffness: [1, 0, -2, 0], linload: [1, 0, -2, 0], damping: [1, 0, -1, 0],
    visc: [1, -1, -1, 0], kvisc: [0, 2, -1, 0], tension: [1, 0, -2, 0], momentum: [1, 1, -1, 0], inertia: [1, 2, 0, 0],
    specenergy: [0, 2, -2, 0], spheat: [0, 2, -2, -1], gasconst: [0, 2, -2, -1], entropy: [1, 2, -2, -1], heatrate: [1, 2, -3, 0],
    heatflux: [1, 0, -3, 0], conductivity: [1, 1, -3, -1], htc: [1, 0, -3, -1], thexp: [0, 0, 0, -1], sbconst: [1, 0, -3, -4],
    head: [0, 1, 0, 0], perlength: [0, -1, 0, 0], compliance: [-1, 1, 2, 0], energyden: [1, -1, -2, 0],
  };
  const FN = { sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp, sin: Math.sin, cos: Math.cos, tan: Math.tan };
  const CONST = { pi: Math.PI, e: Math.E };

  function tokenize(s) {
    const out = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.eE]/.test(s[j]) && !(/[eE]/.test(s[j]) && !/[0-9+-]/.test(s[j + 1] || ''))) { if (/[eE]/.test(s[j]) && /[+-]/.test(s[j + 1])) j++; j++; } out.push({ t: 'n', v: parseFloat(s.slice(i, j)) }); i = j; continue; }
      if (/[A-Za-z_]/.test(c)) { let j = i; while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++; out.push({ t: 'id', v: s.slice(i, j) }); i = j; continue; }
      if ('+-*/^(),'.includes(c)) { out.push({ t: c }); i++; continue; }
      throw new Error(`식에 쓸 수 없는 글자 「${c}」: ${s}`);
    }
    return out;
  }
  // 우선순위: + - < * / < 단항 - < ^ (오른쪽 결합)
  function parse(s) {
    const tk = tokenize(s); let p = 0;
    const peek = () => tk[p], eat = t => { if (tk[p]?.t !== t) throw new Error(`「${t}」가 와야 한다: ${s}`); return tk[p++]; };
    function expr() { let a = term(); while (peek() && (peek().t === '+' || peek().t === '-')) { const op = tk[p++].t; a = { op, a, b: term() }; } return a; }
    function term() { let a = unary(); while (peek() && (peek().t === '*' || peek().t === '/')) { const op = tk[p++].t; a = { op, a, b: unary() }; } return a; }
    function unary() { if (peek()?.t === '-') { p++; return { op: 'neg', a: unary() }; } if (peek()?.t === '+') { p++; return unary(); } return power(); }
    function power() { const a = atom(); if (peek()?.t === '^') { p++; return { op: '^', a, b: unary() }; } return a; }
    function atom() {
      const k = peek(); if (!k) throw new Error(`식이 끝났다: ${s}`);
      if (k.t === 'n') { p++; return { n: k.v }; }
      if (k.t === '(') { p++; const e = expr(); eat(')'); return e; }
      if (k.t === 'id') { p++; if (peek()?.t === '(' && FN[k.v]) { p++; const e = expr(); eat(')'); return { fn: k.v, a: e }; } if (k.v in CONST) return { c: k.v }; return { v: k.v }; }
      throw new Error(`뜻밖의 「${k.t}」: ${s}`);
    }
    const tree = expr(); if (p < tk.length) throw new Error(`남은 글자가 있다: ${s}`); return tree;
  }
  function vars(t, out = new Set()) { if (!t) return out; if (t.v) out.add(t.v); vars(t.a, out); vars(t.b, out); return out; }
  function evaluate(t, env) {
    if ('n' in t) return t.n; if (t.c) return CONST[t.c];
    if (t.v) { if (!(t.v in env)) throw new Error(`값이 없는 기호 ${t.v}`); return env[t.v]; }
    if (t.fn) return FN[t.fn](evaluate(t.a, env));
    const a = evaluate(t.a, env); if (t.op === 'neg') return -a; const b = evaluate(t.b, env);
    return t.op === '+' ? a + b : t.op === '-' ? a - b : t.op === '*' ? a * b : t.op === '/' ? a / b : Math.pow(a, b);
  }
  // 식 두 개(같은 기호들)가 같은지. 등식이면 'lhs = rhs'를 lhs − rhs 꼴로 비교하지 않고, 「풀린 문자」가 같은 값을 주는지로 본다.
  function same(e1, e2, names, trials = 8) {
    const t1 = typeof e1 === 'string' ? parse(e1) : e1, t2 = typeof e2 === 'string' ? parse(e2) : e2;
    const ks = [...new Set([...(names || []), ...vars(t1), ...vars(t2)])];
    let seed = 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < trials; i++) {
      const env = Object.fromEntries(ks.map(k => [k, 0.3 + 2.7 * rnd()]));
      const a = evaluate(t1, env), b = evaluate(t2, env);
      if (!isFinite(a) || !isFinite(b)) continue;
      if (Math.abs(a - b) > 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))) return false;
    }
    return true;
  }
  const add = (x, y, k = 1) => x.map((v, i) => v + k * y[i]), eq = (x, y) => x.every((v, i) => Math.abs(v - y[i]) < 1e-9);
  const fmt = d => { const n = ['M', 'L', 'T', 'Θ']; const s = d.map((v, i) => v ? n[i] + (v === 1 ? '' : String(+v.toFixed(3))) : '').join(''); return s || '무차원'; };
  // 차원 계산. dims: 기호 → [M,L,T,Θ] 또는 Q 이름. 더하기·빼기 차원이 다르면 {error}를 던진다.
  function dim(t, dims) {
    const D = k => { const d = dims[k]; if (d == null) throw new Error(`차원이 없는 기호 ${k}`); return typeof d === 'string' ? Q[d] || (() => { throw new Error(`모르는 물리량 ${d}`); })() : d; };
    const go = t => {
      if ('n' in t || t.c) return [0, 0, 0, 0];
      if (t.v) return D(t.v);
      if (t.fn) { const a = go(t.a); if (t.fn === 'sqrt') return a.map(v => v / 2); if (!eq(a, [0, 0, 0, 0])) throw Object.assign(new Error(`${t.fn}() 안은 무차원이어야 한다(지금 ${fmt(a)})`), { dimError: true }); return [0, 0, 0, 0]; }
      if (t.op === 'neg') return go(t.a);
      const a = go(t.a);
      if (t.op === '^') { if (!('n' in t.b) && !(t.b.op === 'neg' && 'n' in t.b.a) && !(t.b.op === '/' && 'n' in t.b.a && 'n' in t.b.b)) { if (!eq(a, [0, 0, 0, 0])) throw Object.assign(new Error('지수에 기호가 있으면 밑은 무차원이어야 한다'), { dimError: true }); return a; } return a.map(v => v * evaluate(t.b, {})); }
      const b = go(t.b);
      if (t.op === '*') return add(a, b); if (t.op === '/') return add(a, b, -1);
      if (!eq(a, b)) throw Object.assign(new Error(`더하고 빼는 두 항의 차원이 다르다: ${fmt(a)} ≠ ${fmt(b)}`), { dimError: true });
      return a;
    };
    return go(typeof t === 'string' ? parse(t) : t);
  }
  // 카드 한 장의 영창이 공명하는지(좌변 차원 = 우변 차원).
  function resonates(card) {
    const dims = Object.fromEntries(Object.entries(card.sym || {}).map(([k, v]) => [k, v.q]));
    const l = dim(card.lhs, dims), r = dim(card.rhs, dims);
    return { ok: eq(l, r), lhs: fmt(l), rhs: fmt(r) };
  }
  // 식 나무 → 보기 좋은 글(카드 앞면). labels: 기호 → 표시 글자(τ, Zp …).
  const SUPD = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '.': '·', '/': 'ᐟ' };
  const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3, '^': 4 };
  function pretty(t, labels = {}) {
    const go = (t, parent, right) => {
      let s, me;
      if ('n' in t) { s = String(+t.n.toPrecision(6)).replace(/e([+-]?\d+)/, (_, x) => '×10' + String(+x).replace(/./g, c => SUPD[c])); me = 9; }
      else if (t.c) { s = t.c === 'pi' ? 'π' : 'e'; me = 9; }
      else if (t.v) { s = labels[t.v] || t.v; me = 9; }
      else if (t.fn) { s = t.fn === 'sqrt' ? `√(${go(t.a, null)})` : `${t.fn}(${go(t.a, null)})`; me = 9; }
      else if (t.op === 'neg') { s = '−' + go(t.a, 'neg'); me = PREC.neg; }
      else if (t.op === '^') {
        const b = t.b, simple = ('n' in b) || (b.op === 'neg' && 'n' in b.a) || (b.op === '/' && 'n' in b.a && 'n' in b.b);
        if (b.op === '/' && 'n' in b.a && 'n' in b.b && b.a.n === 1 && (b.b.n === 2 || b.b.n === 3)) { s = (b.b.n === 2 ? '√' : '∛') + '(' + go(t.a, null) + ')'; me = 9; const pp = parent ? PREC[parent] : 0; return s; }
        const base = go(t.a, '^');
        if (simple) { const txt = 'n' in b ? String(b.n) : b.op === 'neg' ? '-' + b.a.n : b.a.n + '/' + b.b.n; s = base + [...txt].map(c => SUPD[c] ?? c).join(''); }
        else s = base + '^(' + go(b, null) + ')';
        me = PREC['^'];
      } else {
        const op = { '+': ' + ', '-': ' − ', '*': '·', '/': '/' }[t.op];
        s = go(t.a, t.op) + op + go(t.b, t.op, true); me = PREC[t.op];
      }
      const pp = parent ? PREC[parent] : 0;
      if (parent && (me < pp || (right && me === pp && (parent === '-' || parent === '/')) || (parent === '^' && me <= pp))) s = '(' + s + ')';
      return s;
    };
    return go(typeof t === 'string' ? parse(t) : t, null);
  }
  // 카드를 풀어 값 하나를 구한다(역상 영창). known: 나머지 기호의 값. target이 좌변이면 그냥 계산, 아니면 수치로 푼다.
  function solve(card, target, known) {
    const L = typeof card.lhs === 'string' ? parse(card.lhs) : card.lhs, R = typeof card.rhs === 'string' ? parse(card.rhs) : card.rhs;
    const lv = vars(L), rv = vars(R);
    if (lv.has(target) && lv.size === 1 && card.lhs === target) return evaluate(R, known);
    const f = x => { const env = { ...known, [target]: x }; return evaluate(L, env) - evaluate(R, env); };
    // 양수 쪽부터 로그 눈금으로 부호가 바뀌는 구간을 찾고 이분법
    for (const sign of [1, -1]) {
      let px = sign * 1e-12, pf = f(px);
      for (let e = -11.9; e <= 13; e += 0.1) {
        const x = sign * Math.pow(10, e), fx = f(x);
        if (isFinite(pf) && isFinite(fx) && (pf === 0 || pf * fx < 0)) {
          let a = px, b = x, fa = pf;
          for (let i = 0; i < 200; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
          return (a + b) / 2;
        }
        px = x; pf = fx;
      }
    }
    throw new Error(`${target}에 대해 풀 수 없다`);
  }
  const api = { solve, pretty, Q, parse, evaluate, vars: t => [...vars(typeof t === 'string' ? parse(t) : t)], same, dim, fmt, resonates };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Spell = api;
})(typeof window !== 'undefined' ? window : globalThis);

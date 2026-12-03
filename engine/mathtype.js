'use strict';
// 식 조판(2026.12.03) — Spell 식 나무를 책에 쓰는 모양으로: 분수는 위아래로 쌓고, 근호는 지붕을 씌우고, 지수는 위첨자, 기호 꼬리는 아래첨자.
//  MathType.html(식 또는 나무, labels) → HTML 조각.  MathType.card(c) → 카드 좌변 = 우변.
//  지수 안·아래첨자 안에서는 분수를 쌓지 않고 a/b로 쓴다(작아서 못 읽음).
const MathType = (() => {
  const esc0 = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  // 한글은 수식 기울임 없이 본문 글꼴로
  const esc = s => esc0(s).replace(/[가-힣]+(?:\s+[가-힣]+)*/g, m => `<span class="mt-ko">${m}</span>`);
  const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3, '^': 4 };
  // 이름이 두 글자인 무차원수는 꼬리를 내리지 않는다
  const WHOLE = new Set(['Re', 'Fr', 'We', 'Ma', 'Nu', 'Pr', 'COP', 'RT', 'HB', 'TR']);
  function label(s) {
    s = String(s);
    let m = s.match(/^(.+?)_(.+)$/);
    if (m) return esc(m[1]) + `<sub>${esc(m[2])}</sub>`;
    if (WHOLE.has(s)) return esc(s);
    m = s.match(/^([A-Za-zα-ωΑ-ΓΘ-ΩΣ][̄̅′̄]?)([a-z0-9가-힣]+)$/);
    if (m && m[1][0] !== 'Δ') return esc(m[1]) + `<sub>${esc(m[2])}</sub>`;
    return esc(s);
  }
  function num(n) {
    const s = String(+n.toPrecision(6));
    const m = s.match(/^(-?[\d.]+)e([+-]?\d+)$/);
    return m ? `${m[1]}×10<sup>${+m[2]}</sup>` : s;
  }
  function html(t, labels = {}) {
    if (typeof t === 'string') t = Spell.parse(t);
    // flat: 분수를 쌓지 않음. 반환 {h, tall(쌓은 분수가 들어 있나), p(우선순위)}
    const go = (t, flat) => {
      if ('n' in t) return { h: num(t.n), p: 9 };
      if (t.c) return { h: t.c === 'pi' ? 'π' : 'e', p: 9 };
      if (t.v) return { h: label(labels[t.v] || t.v), p: 9 };
      if (t.fn === 'sqrt') return root(go(t.a, flat), '');
      if (t.fn) { const a = go(t.a, flat); return { h: `<span class="mt-fn">${t.fn}</span>${par(a, true)}`, tall: a.tall, p: 9 }; }
      if (t.op === 'neg') { const a = go(t.a, flat); return { h: '−' + (a.p < PREC.neg ? par(a) : a.h), tall: a.tall, p: PREC.neg }; }
      if (t.op === '^') {
        const b = t.b;
        if (b.op === '/' && 'n' in b.a && 'n' in b.b && b.a.n === 1 && (b.b.n === 2 || b.b.n === 3)) return root(go(t.a, flat), b.b.n === 3 ? '3' : '');
        const base = go(t.a, flat), ex = go(b, true);
        const bh = base.p < 9 || base.tall ? par(base) : base.h;
        return { h: `${bh}<sup class="mt-sup">${ex.h}</sup>`, tall: base.tall, p: PREC['^'] };
      }
      if (t.op === '/' && !flat) {
        const a = go(t.a, false), b = go(t.b, false);
        return { h: `<span class="mt-frac"><span class="mt-num">${a.h}</span><span class="mt-den">${b.h}</span></span>`, tall: true, p: 9 };
      }
      const a = go(t.a, flat), b = go(t.b, flat), P = PREC[t.op];
      const ah = a.p < P ? par(a) : a.h;
      const bh = b.p < P || (b.p === P && (t.op === '-' || t.op === '/')) ? par(b) : b.h;
      const op = { '+': '<i class="mt-op">+</i>', '-': '<i class="mt-op">−</i>', '*': '<i class="mt-dot">·</i>', '/': '/' }[t.op];
      return { h: ah + op + bh, tall: a.tall || b.tall, p: P };
    };
    const par = (x, force) => `<span class="mt-par${x.tall ? ' tall' : ''}"><i>(</i>${x.h}<i>)</i></span>`;
    const root = (x, idx) => ({ h: `<span class="mt-root${x.tall ? ' tall' : ''}">${idx ? `<sup class="mt-ridx">${idx}</sup>` : ''}<i>√</i><span class="mt-rad">${x.h}</span></span>`, tall: x.tall, p: 9 });
    return go(t, false).h;
  }
  // 좌변 = 우변(기호 이름표 L — 대입한 값 「(3.2)」·「?」도 이름표로 넘기면 그대로 찍힌다)
  function eq(lhs, rhs, L = {}) {
    try {
      // 줄바꿈 자리: 맨 바깥 +/− 마디마다 한 덩어리(연산자는 뒤 항에 붙임) — 칸이 좁으면 그 자리에서 줄이 바뀐다
      const terms = [], flat = t => { if (t.op === '+' || t.op === '-') { flat(t.a); terms.push([t.op, t.b]); } else terms.push(['', t]); };
      flat(typeof rhs === 'string' ? Spell.parse(rhs) : rhs);
      const part = ([op, t], i) => {
        let h = html(t, L);
        if (op === '-' && (t.op === '+' || t.op === '-')) h = `<span class="mt-par${h.includes('mt-frac') ? ' tall' : ''}"><i>(</i>${h}<i>)</i></span>`;
        const o = op ? `<i class="mt-op">${op === '-' ? '−' : '+'}</i>` : '';
        return i ? `<span class="mt-t">${o}${h}</span>` : h;
      };
      const [first, ...rest] = terms;
      return `<span class="mt"><span class="mt-t">${html(lhs, L)}<i class="mt-eq">=</i></span><span class="mt-t">${part(first, 0)}</span>${rest.map((x, i) => part(x, i + 1)).join('')}</span>`;
    } catch { return null; }
  }
  function card(c) {
    if (!c?.lhs) return null;
    return eq(c.lhs, c.rhs, Object.fromEntries(Object.entries(c.sym || {}).map(([k, v]) => [k, v.label])));
  }
  return { html, eq, card, label };
})();
window.MathType = MathType;

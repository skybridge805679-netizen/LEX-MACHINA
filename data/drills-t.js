// 연습 문제 틀(7단계 내용 채우기) — 줄인 문법으로 적으면 보기·정답 번호·오답 설명·풀이 숫자가 자동으로 맞춰진다.
//  data/drills.js 다음에 읽는다. 키는 drills.js의 마지막 번호 다음부터 이 파일에 적힌 순서대로(연습-17, 18 …).
//  **새 틀은 맨 뒤에만 붙인다** — 중간에 끼우면 뒤 문항 번호가 밀려 세이브의 풀이 기록이 엇갈린다.
//
//  T({part, unit, subj?, q:'… {F} kN …', def:{F:3.2}, vary:{F:[최소, 최대, 간격]},
//     ans:['정답 식', '단위'],                    ← 정답 식은 def/vary 이름으로(JS 식, Math 사용 가능)
//     traps:[['실수 식', '이 숫자가 나오는 실수'], …],   ← 오답 보기 = 실제로 저지르는 실수의 결과(2~4개)
//     key:'알고 풀기', given:[[이름, '{F} kN']…], find:'구할 것', reason?, steps:[[제목, 설명, 식]…], mistakes?:[[이름, 설명]…]})
//  풀이 글(given·steps·reason·key)에는 {이름}(그 문제의 숫자)과 {=식}(계산한 값)을 쓸 수 있다 — 숫자가 바뀐 변주에서도 풀이가 그 숫자로 다시 채워진다(q.expT).
//  보기 숫자는 4자리 유효숫자로 적고, 아주 크거나 작으면 「× 10ⁿ」으로 적는다.
var T;   // 틀 함수(브라우저에선 전역, node에선 이 파일 안)
(function () {
  const QS = window.QS || (window.QS = []);
  let n = Math.max(0, ...QS.filter(q => q.r === '연습').map(q => q.n));
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const num = v => {
    if (!isFinite(v)) return String(v);
    const a = Math.abs(v);
    if (a !== 0 && (a >= 1e6 || a < 1e-3)) { const e = Math.floor(Math.log10(a)); const m = +(v / 10 ** e).toPrecision(3); return `${m} × 10${String(e).replace(/./g, c => SUP[c])}`; }
    return String(+v.toPrecision(4));
  };
  const ev = (expr, vals) => Function(...Object.keys(vals), '"use strict";return (' + expr + ')')(...Object.values(vals));
  const fill = (t, vals) => typeof t === 'string' ? t.replace(/\{=([^}]+)\}/g, (_, e) => { try { return num(ev(e, vals)); } catch { return '?'; } }).replace(/\{(\w+)\}/g, (m, k) => k in vals ? String(vals[k]) : m)
    : Array.isArray(t) ? t.map(x => fill(x, vals)) : t && typeof t === 'object' ? Object.fromEntries(Object.entries(t).map(([k, v]) => [k, fill(v, vals)])) : t;
  window.FILL_EXP = fill; window.FMT_NUM = num;
  T = window.T = function (o) {
    n = Math.max(n, ...QS.filter(q => q.r === '연습').map(q => q.n)) + 1;   // TN(진명 틀)과 섞여도 번호가 겹치지 않게
    const vals = o.def || {}, [expr, unit = ''] = o.ans, right = ev(expr, vals), u = unit ? ' ' + unit : '';
    const traps = (o.traps || []).map(([e, why]) => ({ v: ev(e, vals), why })).filter(t => isFinite(t.v) && Math.abs(t.v - right) > Math.abs(right) * 0.02)
      .filter((t, i, a) => a.findIndex(u => Math.abs(u.v - t.v) <= Math.abs(t.v) * 0.02) === i);   // 같은 숫자가 나오는 실수는 하나만
    const pos = n % (traps.length + 1);                      // 정답 자리(문항마다 다르게, 결정적)
    const ch = [], wrong = {}; let ti = 0;
    for (let i = 0; i <= traps.length; i++) { if (i === pos) ch.push(num(right) + u); else { const t = traps[ti++]; ch.push(num(t.v) + u); wrong[i + 1] = t.why; } }
    const expT = { given: o.given, find: o.find, key: o.key, reason: o.reason, steps: o.steps, mistakes: o.mistakes };
    QS.push({ r: '연습', n, part: o.part, unit: o.unit, step: o.step || 4, subj: o.subj || '기초', kind: 'calc',
      q: o.q, def: o.def, vary: o.vary, ch, a: pos + 1, calc: expr, traps: o.traps, expT, exp: { ...fill(expT, vals), wrong } });
  };
})();

// ── 진명 틀(개념형 잡몹, 2026.12.01) — TN({part, unit, subj, form}). 문제는 마주칠 때마다 진명 카드(data/cards.js의 truename)에서 새로 뽑는다.
//  form  name: 핵심 낱말을 듣고 참 이름 고르기(한 장벽) · ox: 「이름 — 낱말」 진술의 참·거짓 두 장벽 · pair: 이름 셋과 설명 셋 짝 맞추기(세 장벽)
//  헷갈리는 짝은 카드의 fake 중 다른 진명 카드 이름인 것 → 같은 개념 → 같은 마디 → 같은 과목 차례로 고르고,
//  이름이 상대 낱말에 들어 있거나 낱말이 같은 짝은 뺀다(답이 둘이 되지 않게). 낱말을 지어내지 않고 카드끼리만 섞으니 진술의 참·거짓은 카드가 보증한다.
//  같은 틀이라도 만날 때마다 다른 카드·다른 짝이 나온다(Judge.build → window.TN_GEN). 점검 도구가 틀마다 여러 번 뽑아 본다.
var TN;
(function () {
  const QS = window.QS;
  TN = window.TN = function (o) {
    const n = Math.max(0, ...QS.filter(q => q.r === '연습').map(q => q.n)) + 1;
    const say = { name: '핵심 낱말이 가리키는 참 이름을 불러 봉인한다.', ox: '몬스터가 외는 진술의 참·거짓을 가린다.', pair: '이름 셋과 설명 셋을 짝지어 봉인한다.' }[o.form];
    QS.push({ r: '연습', n, part: o.part, unit: o.unit, step: 4, subj: o.subj || '기초', kind: 'concept', gen: o.form, q: say, ch: ['진명'], a: 1,
      exp: { key: '진명은 핵심 낱말과 짝으로 외운다 — 비슷한 이름끼리 무엇이 다른지가 약점이다.' } });
  };
  const base = s => String(s).split('(')[0].trim();
  const squash = s => String(s).replace(/\s+/g, '');
  const kt = c => c.keys.join(' · ');
  window.TN_GEN = function (q, rnd = Math.random) {
    const CON = window.CONCEPTS || [], tn = (window.CARDS || []).filter(c => c.type === 'truename'), meta = id => CON.find(c => c.id === id) || {};
    const me = meta(q.unit), shuf = a => a.map(x => [rnd(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    const own = tn.filter(c => c.concept === q.unit); if (!own.length) return [];
    const sib = tn.filter(c => c.concept !== q.unit && meta(c.concept).part === me.part), far = tn.filter(c => c.concept !== q.unit && meta(c.concept).part !== me.part && meta(c.concept).subj === me.subj);
    const byName = nm => tn.find(c => c.name === nm || base(c.name) === base(nm));
    const clash = (x, y) => x === y || base(x.name) === base(y.name) || kt(x) === kt(y) || squash(kt(x)).includes(squash(base(y.name))) || squash(kt(y)).includes(squash(base(x.name)));
    // x와 헷갈리는 짝 n개(서로도, 함께 낼 카드 with와도 부딪치지 않게)
    const distract = (x, n, with_ = []) => { const out = [];
      for (const y of [...(x.fake || []).map(byName).filter(Boolean), ...shuf(own), ...shuf(sib), ...shuf(far)])
        if (out.length < n && !clash(x, y) && out.every(z => !clash(z, y)) && with_.every(z => !clash(z, y))) out.push(y);
      return out; };
    const why = (y, x) => `그건 「${y.name}」 — ${kt(y)}. 이 낱말은 「${x.name}」의 것이에요.`;
    const hint = '낱말 하나하나가 어느 이름의 표식인지 — 헷갈리는 짝과 무엇이 다른지 떠올려요.';
    if (q.gen === 'name') {
      const x = shuf(own)[0], ds = distract(x, 3), ch = shuf([x, ...ds]), a = ch.indexOf(x) + 1;
      return [{ type: 'name', ask: 'name', prompt: kt(x), ch: ch.map(c => c.name), a, why: Object.fromEntries(ch.map((y, i) => [i + 1, why(y, x)]).filter(([i]) => i !== a)), note: x.note || '', hint, vtext: `「${kt(x)}」 — 이 낱말들이 가리키는 참 이름은?` }];
    }
    if (q.gen === 'ox') {
      const xs = shuf(own), out = [];
      for (let i = 0; i < 2; i++) { const x = xs[i % xs.length], y = rnd() < .5 ? distract(x, 1)[0] : null;
        out.push(y ? { type: 'ox', text: `${y.name} — ${kt(x)}`, truth: false, note: `「${kt(x)}」는 「${x.name}」이에요. 「${y.name}」은 ${kt(y)}.`, hint, vtext: '몬스터가 외는 진술 — 참인가 거짓인가?' }
          : { type: 'ox', text: `${x.name} — ${kt(x)}`, truth: true, note: `맞아요. ${x.name}: ${kt(x)}${x.note ? ' — ' + x.note : ''}`, hint, vtext: '몬스터가 외는 진술 — 참인가 거짓인가?' }); }
      return out;
    }
    if (q.gen === 'pair') {
      const set = []; for (const c of shuf(own)) if (set.length < 3 && set.every(z => !clash(z, c))) set.push(c);
      if (set.length < 3) set.push(...distract(set[0], 3 - set.length, set));
      const names = shuf(set);
      return shuf(set).map(x => { const a = names.indexOf(x) + 1;
        return { type: 'name', ask: 'pair', prompt: kt(x), ch: names.map(c => c.name), a, why: Object.fromEntries(names.map((y, i) => [i + 1, why(y, x)]).filter(([i]) => i !== a)), note: x.note || '', hint, vtext: '이름 셋과 설명 셋 — 짝지어 봉인하라.' }; });
    }
    return [];
  };
})();

// ═══ 0-1 숫자와 단위 ═══
// ── arith(분수·소수·음수)
T({ part: '0-1', unit: 'arith', q: '밧줄 {L} m를 {k}명이 똑같이 나눠 가진 뒤, 각자 자기 몫의 절반을 썼다. 한 사람에게 남은 길이는 몇 m인가?',
  def: { L: 12, k: 3 }, vary: { L: [6, 30, 2], k: [2, 6, 1] }, ans: ['L/k/2', 'm'],
  traps: [['L/(k*2)*2', '절반을 쓴 것을 빼먹었어요'], ['L/2-k', '나누기 대신 빼기를 했어요'], ['L*k/2', '나누어야 할 것을 곱했어요']],
  key: '나눠 갖기는 나누기, 「절반」은 한 번 더 ÷ 2.', given: [['밧줄', '{L} m'], ['나눠 갖는 사람', '{k}명']], find: '한 사람에게 남은 길이',
  steps: [['한 사람 몫', '{L} ÷ {k}', '= {=L/k} m'], ['절반 쓰기', '{=L/k} ÷ 2', '= {=L/k/2} m']] });
T({ part: '0-1', unit: 'arith', q: '온도가 {a} ℃였던 쇳덩이가 식어서 −{b} ℃가 되었다. 온도는 몇 ℃ 내려갔는가?',
  def: { a: 25, b: 8 }, vary: { a: [5, 60, 1], b: [2, 30, 1] }, ans: ['a+b', '℃'],
  traps: [['a-b', '영하 온도를 양수처럼 빼 버렸어요'], ['b-a', '순서를 거꾸로 뺐어요']],
  key: '「얼마나 내려갔나」 = 처음 − 나중. 나중이 음수면 빼기가 더하기로 바뀐다.', given: [['처음', '{a} ℃'], ['나중', '−{b} ℃']], find: '내려간 온도',
  steps: [['처음 − 나중', '{a} − (−{b})', '= {a} + {b}'], ['계산', '음수를 빼면 더하기', '= {=a+b} ℃']] });
T({ part: '0-1', unit: 'arith', q: '기어 하나가 1분에 {a}/{b} 바퀴 돈다. {t}분 동안 몇 바퀴 도는가?',
  def: { a: 3, b: 4, t: 8 }, vary: { a: [1, 7, 1], b: [2, 9, 1], t: [2, 20, 2] }, ans: ['a/b*t', '바퀴'],
  traps: [['b/a*t', '분수를 뒤집어서 곱했어요'], ['a/(b*t)', '시간으로 나눴어요 — 오래 돌수록 많이 돈다'], ['(a+t)/b', '분자에 시간을 더했어요']],
  key: '1분에 도는 양 × 분 = 전체.', given: [['1분에', '{a}/{b} 바퀴'], ['시간', '{t}분']], find: '전체 회전수',
  steps: [['곱하기', '{a}/{b} × {t}', '= {a} × {t} / {b}'], ['계산', '', '= {=a/b*t} 바퀴']] });
// ── unit-prefix(k·M·G·m·μ)
T({ part: '0-1', unit: 'unit-prefix', q: '수압 실험에서 압력계가 {p} MPa를 가리킨다. 몇 kPa인가?',
  def: { p: 2.5 }, vary: { p: [0.2, 9.8, 0.1] }, ans: ['p*1000', 'kPa'],
  traps: [['p*1e6', 'M를 kPa가 아니라 Pa로 바꿨어요(10⁶배)'], ['p/1000', '큰 단위로 갈 때처럼 나눴어요'], ['p*100', '1000 대신 100을 곱했어요']],
  key: 'M = 10⁶, k = 10³ — M에서 k로는 한 칸, 1000배.', given: [['압력', '{p} MPa']], find: '같은 압력을 kPa로',
  steps: [['칸 세기', 'M → k는 접두어 한 칸', '× 1000'], ['곱하기', '{p} × 1000', '= {=p*1000} kPa']] });
T({ part: '0-1', unit: 'unit-prefix', q: '얇은 판의 두께가 {t} μm이다. 몇 mm인가?',
  def: { t: 250 }, vary: { t: [20, 900, 10] }, ans: ['t/1000', 'mm'],
  traps: [['t/1e6', 'μ를 m로 바꿨어요 — mm까지는 한 칸뿐'], ['t*1000', '작은 단위 → 큰 단위인데 곱했어요'], ['t/100', '1000 대신 100으로 나눴어요']],
  key: 'μ = 10⁻⁶, m(밀리) = 10⁻³ — μm에서 mm는 한 칸 위, ÷ 1000.', given: [['두께', '{t} μm']], find: '같은 두께를 mm로',
  steps: [['방향', '작은 단위 → 큰 단위면 숫자는 작아진다', '÷ 1000'], ['나누기', '{t} ÷ 1000', '= {=t/1000} mm']] });
T({ part: '0-1', unit: 'unit-prefix', q: '발전기 출력이 {P} kW이다. 몇 MW인가?',
  def: { P: 4500 }, vary: { P: [200, 9800, 100] }, ans: ['P/1000', 'MW'],
  traps: [['P*1000', 'k → M인데 곱했어요'], ['P/1e6', 'kW를 W처럼 보고 10⁶으로 나눴어요'], ['P/100', '100으로 나눴어요']],
  key: 'k → M는 한 칸 위 — 숫자는 ÷ 1000.', given: [['출력', '{P} kW']], find: '같은 출력을 MW로',
  steps: [['칸 세기', 'k(10³) → M(10⁶)', '÷ 1000'], ['나누기', '{P} ÷ 1000', '= {=P/1000} MW']] });
// ── pow10(10의 거듭제곱)
T({ part: '0-1', unit: 'pow10', q: '단면적 {a} × 10⁻⁴ m²인 봉에 {F} × 10³ N의 힘이 걸린다. 힘 ÷ 넓이(N/m²)는 얼마인가? (× 10ⁿ 꼴로 생각해 볼 것)',
  def: { a: 2, F: 6 }, vary: { a: [1, 9, 1], F: [2, 9, 1] }, ans: ['F*1e3/(a*1e-4)', 'N/m²'],
  traps: [['F*1e3/(a*1e4)', '10⁻⁴로 나누는 것을 10⁴로 나누는 것처럼 했어요'], ['F*1e3*(a*1e-4)', '나누기를 곱하기로 했어요'], ['F/a*1e7*10', '음수 지수를 빼다가 한 자리 더 갔어요']],
  key: '10ᵃ ÷ 10ᵇ = 10ᵃ⁻ᵇ. 음수 지수로 나누면 지수가 오히려 커진다.', given: [['힘', '{F} × 10³ N'], ['넓이', '{a} × 10⁻⁴ m²']], find: '힘 ÷ 넓이',
  steps: [['숫자끼리', '{F} ÷ {a}', '= {=F/a}'], ['지수끼리', '10³ ÷ 10⁻⁴ = 10³⁻⁽⁻⁴⁾', '= 10⁷'], ['합치기', '', '= {=F*1e3/(a*1e-4)} N/m²']] });
T({ part: '0-1', unit: 'pow10', q: '{a} × 10⁵ 에 {b} × 10³ 을 곱하면?',
  def: { a: 3, b: 4 }, vary: { a: [1, 9, 1], b: [1, 9, 1] }, ans: ['a*b*1e8', ''],
  traps: [['a*b*1e15', '지수를 곱했어요 — 곱하기는 지수를 더한다'], ['a*b*1e2', '지수를 뺐어요'], ['(a+b)*1e8', '앞 숫자를 더했어요']],
  key: '10ᵃ × 10ᵇ = 10ᵃ⁺ᵇ — 지수는 더한다.', given: [['수 1', '{a} × 10⁵'], ['수 2', '{b} × 10³']], find: '곱',
  steps: [['앞 숫자', '{a} × {b}', '= {=a*b}'], ['지수', '10⁵ × 10³', '= 10⁸'], ['합치기', '', '= {=a*b*1e8}']] });
T({ part: '0-1', unit: 'pow10', q: '강철의 탄성계수는 약 {E} × 10⁹ Pa이다. 이것을 MPa(10⁶ Pa)로 나타내면?',
  def: { E: 200 }, vary: { E: [50, 220, 10] }, ans: ['E*1000', 'MPa'],
  traps: [['E', '10⁹와 10⁶의 차이를 잊었어요'], ['E*1e6', '10⁹ × 10⁶처럼 지수를 더했어요'], ['E/1000', '지수 차이 방향을 거꾸로 했어요']],
  key: '10⁹ ÷ 10⁶ = 10³ — 숫자에 1000이 곱해진다.', given: [['탄성계수', '{E} × 10⁹ Pa']], find: 'MPa로',
  steps: [['지수 차이', '10⁹ ÷ 10⁶', '= 10³'], ['곱하기', '{E} × 10³', '= {=E*1000} MPa']] });
// ── unit-convert(길이·넓이·부피)
T({ part: '0-1', unit: 'unit-convert', q: '판 한 장의 넓이가 {A} cm²이다. 몇 mm²인가?',
  def: { A: 3.5 }, vary: { A: [0.5, 25, 0.5] }, ans: ['A*100', 'mm²'],
  traps: [['A*10', '넓이를 길이처럼 10배만 했어요'], ['A*1000', '부피처럼 1000배 했어요'], ['A/100', '작은 단위로 가는데 나눴어요']],
  key: '넓이는 가로·세로 두 번 바꾼다: 1 cm² = 10 × 10 = 100 mm².', given: [['넓이', '{A} cm²']], find: 'mm²로',
  steps: [['한 변', '1 cm = 10 mm', ''], ['넓이', '10 × 10', '1 cm² = 100 mm²'], ['곱하기', '{A} × 100', '= {=A*100} mm²']] });
T({ part: '0-1', unit: 'unit-convert', q: '물탱크의 부피가 {V} m³이다. 몇 L인가?',
  def: { V: 2.4 }, vary: { V: [0.2, 9.6, 0.2] }, ans: ['V*1000', 'L'],
  traps: [['V*100', '1000 대신 100을 곱했어요'], ['V*1e6', 'm³를 cm³로 바꿨어요(L가 아니라)'], ['V/1000', '나눴어요 — L가 더 작은 단위']],
  key: '1 m³ = 1000 L (1 L = 1000 cm³ = 10 × 10 × 10 cm 상자).', given: [['부피', '{V} m³']], find: 'L로',
  steps: [['약속', '1 m³ = 1000 L', ''], ['곱하기', '{V} × 1000', '= {=V*1000} L']] });
T({ part: '0-1', unit: 'unit-convert', q: '가로 {a} mm, 세로 {b} mm인 철판의 넓이는 몇 m²인가?',
  def: { a: 200, b: 150 }, vary: { a: [50, 900, 10], b: [50, 900, 10] }, ans: ['a*b/1e6', 'm²'],
  traps: [['a*b/1000', '넓이인데 길이처럼 1000으로 한 번만 나눴어요'], ['a*b/1e9', '부피처럼 10⁹으로 나눴어요'], ['(a+b)/1000', '곱할 것을 더했어요']],
  key: '1 m = 1000 mm → 1 m² = 1000 × 1000 = 10⁶ mm². 먼저 mm²로 곱한 뒤 한꺼번에 바꿔도 되고, m로 바꾼 뒤 곱해도 된다.', given: [['가로', '{a} mm'], ['세로', '{b} mm']], find: '넓이 [m²]',
  steps: [['mm²로', '{a} × {b}', '= {=a*b} mm²'], ['m²로', '÷ 10⁶', '= {=a*b/1e6} m²']] });

// ═══ 0-2 식 다루기 ═══
// ── algebra-move(이항)
T({ part: '0-2', unit: 'algebra-move', q: '응력 σ = P/A 에서 σ = {s} MPa, A = {A} mm² 이면 하중 P는 몇 N인가?',
  def: { s: 80, A: 50 }, vary: { s: [20, 200, 5], A: [10, 300, 5] }, ans: ['s*A', 'N'],
  traps: [['s/A', 'P = σ/A로 잘못 옮겼어요'], ['A/s', 'P = A/σ로 거꾸로 옮겼어요'], ['s+A', '곱할 것을 더했어요']],
  key: 'σ = P/A → 양쪽에 A를 곱하면 P = σA. (MPa = N/mm²라 단위도 바로 N)', given: [['σ', '{s} MPa'], ['A', '{A} mm²']], find: 'P [N]',
  steps: [['이항', 'σ = P/A → P = σ × A', ''], ['대입', '{s} × {A}', '= {=s*A} N']] });
T({ part: '0-2', unit: 'algebra-move', q: 'v = d/t 에서 v = {v} m/s, d = {d} m 이면 걸린 시간 t는 몇 초인가?',
  def: { v: 4, d: 60 }, vary: { v: [2, 20, 1], d: [20, 400, 10] }, ans: ['d/v', 's'],
  traps: [['v/d', 't = v/d로 거꾸로 옮겼어요'], ['v*d', '나눌 것을 곱했어요']],
  key: 'v = d/t → t를 왼쪽으로: t = d/v.', given: [['v', '{v} m/s'], ['d', '{d} m']], find: 't [s]',
  steps: [['이항', 'v = d/t → vt = d → t = d/v', ''], ['대입', '{d} ÷ {v}', '= {=d/v} s']] });
T({ part: '0-2', unit: 'algebra-move', q: 'Q = m·c·ΔT 에서 Q = {Q} kJ, m = {m} kg, c = {c} kJ/(kg·K) 이면 ΔT는 몇 K인가?',
  def: { Q: 84, m: 5, c: 4.2 }, vary: { Q: [20, 400, 2], m: [1, 20, 1] }, ans: ['Q/(m*c)', 'K'],
  traps: [['Q*m/c', 'm까지 분자에 올렸어요'], ['Q/m*c', 'c로 나누지 않고 곱했어요'], ['m*c/Q', '통째로 뒤집었어요']],
  key: '곱으로 묶인 둘(m·c)을 한꺼번에 반대편으로 → 나누기.', given: [['Q', '{Q} kJ'], ['m', '{m} kg'], ['c', '{c} kJ/(kg·K)']], find: 'ΔT [K]',
  steps: [['이항', 'ΔT = Q / (m·c)', ''], ['분모', '{m} × {c}', '= {=m*c}'], ['나누기', '{Q} ÷ {=m*c}', '= {=Q/(m*c)} K']] });
// ── fraction(분수식 정리 — 몇 배가 되나)
T({ part: '0-2', unit: 'fraction', q: 'σ = P/A 에서 하중 P를 {a}배로, 단면적 A를 {b}배로 바꾸면 σ는 처음의 몇 배가 되는가?',
  def: { a: 3, b: 2 }, vary: { a: [2, 6, 1], b: [2, 5, 1] }, ans: ['a/b', '배'],
  traps: [['a*b', '분모가 커진 것도 곱했어요'], ['b/a', '분자·분모를 거꾸로 봤어요'], ['a-b', '배수끼리 뺐어요']],
  key: '분자가 a배 → a배, 분모가 b배 → 1/b배. 둘을 곱한다.', given: [['P', '{a}배'], ['A', '{b}배']], find: 'σ의 배수',
  steps: [['분자', 'P → {a}P', '× {a}'], ['분모', 'A → {b}A', '× 1/{b}'], ['합치기', '{a} / {b}', '= {=a/b}배']] });
T({ part: '0-2', unit: 'fraction', q: '같은 일을 사람 {a}명이 하면 {t}시간 걸린다. {b}명이 하면 몇 시간 걸리는가? (한 사람 몫은 같다)',
  def: { a: 4, t: 6, b: 3 }, vary: { a: [2, 8, 1], t: [2, 12, 1], b: [2, 10, 1] }, ans: ['a*t/b', '시간'],
  traps: [['b*t/a', '사람이 줄면 시간도 준다고 봤어요(반비례인데 비례로)'], ['a*b/t', '시간을 분모에 놓았어요']],
  key: '전체 일 = 사람 × 시간(일정) → 사람과 시간은 반비례.', given: [['처음', '{a}명 · {t}시간'], ['나중', '{b}명']], find: '걸리는 시간',
  steps: [['전체 일', '{a} × {t}', '= {=a*t} (사람·시간)'], ['나누기', '{=a*t} ÷ {b}', '= {=a*t/b} 시간']] });
T({ part: '0-2', unit: 'fraction', q: '1/R = 1/{a} + 1/{b} 일 때 R은 얼마인가? (병렬 저항·직렬 스프링 꼴)',
  def: { a: 6, b: 3 }, vary: { a: [2, 20, 1], b: [2, 20, 1] }, ans: ['a*b/(a+b)', ''],
  traps: [['a+b', '역수를 잊고 그냥 더했어요'], ['1/a+1/b', '1/R을 R로 착각했어요'], ['(a+b)/2', '역수가 아니라 평균을 냈어요']],
  key: '역수끼리 더한 다음, 마지막에 다시 뒤집는다: R = ab/(a + b).', given: [['a', '{a}'], ['b', '{b}']], find: 'R',
  steps: [['통분', '1/{a} + 1/{b} = ({b} + {a}) / ({a}·{b})', ''], ['뒤집기', 'R = {a}·{b} / ({a} + {b})', '= {=a*b/(a+b)}']] });
// ── power-root(제곱·제곱근·지수)
T({ part: '0-2', unit: 'power-root', q: '정사각형 판의 넓이가 {A} cm²이다. 한 변은 몇 cm인가?',
  def: { A: 144 }, vary: { A: [16, 900, 1] }, ans: ['Math.sqrt(A)', 'cm'],
  traps: [['A/2', '제곱근 대신 2로 나눴어요'], ['A/4', '둘레처럼 4로 나눴어요'], ['A*A', '제곱근 대신 제곱했어요']],
  key: '넓이 = 변², 한 변 = √넓이.', given: [['넓이', '{A} cm²']], find: '한 변',
  steps: [['제곱근', '√{A}', '= {=Math.sqrt(A)} cm']] });
T({ part: '0-2', unit: 'power-root', q: '축의 비틀림 강성은 지름의 4제곱(d⁴)에 비례한다. 지름을 {k}배로 하면 강성은 몇 배가 되는가?',
  def: { k: 3 }, vary: { k: [1.5, 4, 0.5] }, ans: ['k**4', '배'],
  traps: [['k*4', '4제곱 대신 4를 곱했어요'], ['k**2', '제곱까지만 했어요'], ['k**3', '세제곱으로 했어요']],
  key: 'y ∝ dⁿ 이면 d가 k배 → y는 kⁿ배.', given: [['지름', '{k}배'], ['관계', '강성 ∝ d⁴']], find: '강성의 배수',
  steps: [['지수 그대로', '({k})⁴', '= {=k**4}배']] });
T({ part: '0-2', unit: 'power-root', q: '원 넓이 A = πd²/4 = {A} mm²일 때 지름 d는 약 몇 mm인가?',
  def: { A: 314.2 }, vary: { A: [50, 5000, 10] }, ans: ['Math.sqrt(4*A/Math.PI)', 'mm'],
  traps: [['Math.sqrt(A/Math.PI)', '4를 빼먹었어요(반지름이 나와요)'], ['4*A/Math.PI', '제곱근을 안 했어요'], ['Math.sqrt(4*A)', 'π로 나누지 않았어요']],
  key: 'A = πd²/4 → d² = 4A/π → d = √(4A/π).', given: [['넓이', '{A} mm²']], find: '지름 d',
  steps: [['이항', 'd² = 4A/π', '= {=4*A/Math.PI}'], ['제곱근', '√{=4*A/Math.PI}', '= {=Math.sqrt(4*A/Math.PI)} mm']] });
// ── proportion(비례·반비례 — 몇 배)
T({ part: '0-2', unit: 'proportion', q: '보의 처짐은 길이의 세제곱(L³)에 비례한다. 길이를 {k}배로 늘리면 처짐은 몇 배가 되는가?',
  def: { k: 2 }, vary: { k: [1.5, 3, 0.5] }, ans: ['k**3', '배'],
  traps: [['k*3', '세제곱 대신 3을 곱했어요'], ['k**2', '제곱으로 했어요'], ['k', '그냥 비례로 봤어요']],
  key: 'y ∝ xⁿ → x가 k배면 y는 kⁿ배.', given: [['길이', '{k}배'], ['관계', '처짐 ∝ L³']], find: '처짐의 배수',
  steps: [['지수 그대로', '({k})³', '= {=k**3}배']] });
T({ part: '0-2', unit: 'proportion', q: '같은 힘을 받는 봉의 응력은 단면적에 반비례한다. 단면적을 {k}배로 늘리면 응력은 몇 배가 되는가?',
  def: { k: 4 }, vary: { k: [2, 8, 1] }, ans: ['1/k', '배'],
  traps: [['k', '반비례인데 비례로 봤어요'], ['1/(k*k)', '제곱 반비례로 봤어요']],
  key: '반비례 = 한쪽이 k배면 다른 쪽은 1/k배(시소).', given: [['단면적', '{k}배']], find: '응력의 배수',
  steps: [['반비례', '1/{k}', '= {=1/k}배']] });
T({ part: '0-2', unit: 'proportion', q: '원심력은 회전수의 제곱에 비례한다. 회전수를 {a} rpm에서 {b} rpm으로 올리면 원심력은 몇 배가 되는가?',
  def: { a: 600, b: 1800 }, vary: { a: [300, 1200, 100], b: [1300, 3600, 100] }, ans: ['(b/a)**2', '배'],
  traps: [['b/a', '제곱을 빼먹었어요'], ['(b-a)**2/a**2*1', '늘어난 몫만 제곱했어요'], ['2*b/a', '제곱 대신 2를 곱했어요']],
  key: '먼저 몇 배인지(b/a) 구하고, 그다음 지수만큼 거듭제곱.', given: [['처음', '{a} rpm'], ['나중', '{b} rpm']], find: '원심력의 배수',
  steps: [['몇 배', '{b} ÷ {a}', '= {=b/a}배'], ['제곱', '({=b/a})²', '= {=(b/a)**2}배']] });
// ── log-exp(로그·지수 직관)
T({ part: '0-2', unit: 'log-exp', q: 'ln(eˣ) = x 이다. ln(e^{a}) 은 얼마인가?',
  def: { a: 3 }, vary: { a: [2, 9, 1] }, ans: ['a', ''],
  traps: [['Math.exp(a)', 'ln을 지우지 않고 e를 계산했어요'], ['a*Math.E', 'e를 곱했어요'], ['Math.log10(Math.exp(a))', 'ln을 log(상용로그)로 계산했어요']],
  key: 'ln과 e는 서로를 지운다.', given: [['식', 'ln(e^{a})']], find: '값', steps: [['지우기', 'ln(eˣ) = x', '= {a}']] });
T({ part: '0-2', unit: 'log-exp', q: '기체가 등온으로 부피 {v1} L에서 {v2} L로 팽창했다. 부피비의 자연로그 ln(V₂/V₁)은 약 얼마인가?',
  def: { v1: 2, v2: 6 }, vary: { v1: [1, 5, 1], v2: [6, 30, 1] }, ans: ['Math.log(v2/v1)', ''],
  traps: [['Math.log10(v2/v1)', 'ln 대신 log(상용로그, 밑 10)를 눌렀어요'], ['v2/v1', '로그를 안 했어요'], ['Math.log(v2)-v1', '빼는 자리를 잘못 잡았어요']],
  key: '계산기에서 ln(밑 e)과 log(밑 10)는 다른 버튼. ln(a/b) = ln a − ln b.', given: [['V₁', '{v1} L'], ['V₂', '{v2} L']], find: 'ln(V₂/V₁)',
  steps: [['비', '{v2} ÷ {v1}', '= {=v2/v1}'], ['ln', 'ln({=v2/v1})', '≈ {=Math.log(v2/v1)}']] });
T({ part: '0-2', unit: 'log-exp', q: '어떤 양이 1분마다 절반씩 줄어든다. {t}분 뒤에는 처음의 몇 배가 남는가?',
  def: { t: 3 }, vary: { t: [2, 6, 1] }, ans: ['0.5**t', '배'],
  traps: [['1-0.5*t', '매번 처음의 절반씩 뺐어요(비율이 아니라 양으로)'], ['0.5*t', '절반에 시간을 곱했어요'], ['1/(2*t)', '거듭제곱 대신 2t로 나눴어요']],
  key: '「같은 비율로」 줄어들면 곱하기를 반복 → 거듭제곱(지수).', given: [['비율', '1분마다 ½'], ['시간', '{t}분']], find: '남은 비율',
  steps: [['반복 곱', '½ × ½ × … ({t}번)', '= (½)^{t}'], ['계산', '', '= {=0.5**t}배']] });

// ═══ 0-3 원·부피·각 ═══
// ── circle(둘레·넓이·π)
T({ part: '0-3', unit: 'circle', q: '지름 {d} mm인 둥근 봉의 단면적은 약 몇 mm²인가?',
  def: { d: 20 }, vary: { d: [8, 60, 2] }, ans: ['Math.PI*d*d/4', 'mm²'],
  traps: [['Math.PI*d*d', '지름을 반지름처럼 써서 4배 크게 했어요'], ['Math.PI*d', '둘레(πd)를 구했어요'], ['Math.PI*(d/2)', '반지름에 π만 곱했어요']],
  key: '원 넓이 = πd²/4 = πr². 지름을 쓰면 4로 나누는 걸 잊지 말 것.', given: [['지름', '{d} mm']], find: '단면적',
  steps: [['제곱', '{d}²', '= {=d*d}'], ['× π ÷ 4', 'π × {=d*d} ÷ 4', '≈ {=Math.PI*d*d/4} mm²']] });
T({ part: '0-3', unit: 'circle', q: '지름 {D} mm인 바퀴가 한 바퀴 구르면 몇 mm 나아가는가?',
  def: { D: 600 }, vary: { D: [100, 1200, 50] }, ans: ['Math.PI*D', 'mm'],
  traps: [['Math.PI*D/2', '반지름으로 둘레를 냈어요'], ['2*Math.PI*D', '지름에 2π를 곱했어요'], ['Math.PI*D*D/4', '넓이를 구했어요']],
  key: '한 바퀴 = 둘레 = πD (= 2πr).', given: [['지름', '{D} mm']], find: '한 바퀴에 나아가는 거리',
  steps: [['둘레', 'π × {D}', '≈ {=Math.PI*D} mm']] });
T({ part: '0-3', unit: 'circle', q: '바깥지름 {D} mm, 안지름 {d} mm인 속이 빈 관의 단면적은 약 몇 mm²인가?',
  def: { D: 60, d: 40 }, vary: { D: [40, 120, 2], d: [10, 36, 2] }, ans: ['Math.PI*(D*D-d*d)/4', 'mm²'],
  traps: [['Math.PI*(D-d)**2/4', '지름 차이를 먼저 빼고 제곱했어요'], ['Math.PI*D*D/4', '안쪽 빈 곳을 빼지 않았어요'], ['Math.PI*(D*D-d*d)', '4로 나누지 않았어요']],
  key: '빈 관 = 바깥 원 − 안쪽 원 = π(D² − d²)/4. 제곱을 먼저 하고 뺀다.', given: [['바깥지름', '{D} mm'], ['안지름', '{d} mm']], find: '단면적',
  steps: [['제곱의 차', '{D}² − {d}²', '= {=D*D-d*d}'], ['× π ÷ 4', '', '≈ {=Math.PI*(D*D-d*d)/4} mm²']] });
// ── volume(원기둥·구)
T({ part: '0-3', unit: 'volume', q: '지름 {d} cm, 높이 {h} cm인 원통 물통에 물이 몇 L 들어가는가? (1 L = 1000 cm³)',
  def: { d: 20, h: 30 }, vary: { d: [10, 40, 2], h: [10, 60, 5] }, ans: ['Math.PI*d*d/4*h/1000', 'L'],
  traps: [['Math.PI*d*d/4*h', 'cm³를 L로 바꾸지 않았어요'], ['Math.PI*d*d*h/1000', '지름을 반지름처럼 썼어요'], ['Math.PI*d*h/1000', '바닥 넓이 대신 둘레를 곱했어요']],
  key: '원기둥 부피 = 바닥 넓이(πd²/4) × 높이. 1 L = 1000 cm³.', given: [['지름', '{d} cm'], ['높이', '{h} cm']], find: '들어가는 물 [L]',
  steps: [['바닥', 'π × {d}² ÷ 4', '≈ {=Math.PI*d*d/4} cm²'], ['× 높이', '× {h}', '≈ {=Math.PI*d*d/4*h} cm³'], ['L로', '÷ 1000', '≈ {=Math.PI*d*d/4*h/1000} L']] });
T({ part: '0-3', unit: 'volume', q: '지름 {d} mm인 강철 공의 부피는 약 몇 mm³인가? (구 = πd³/6)',
  def: { d: 30 }, vary: { d: [10, 80, 2] }, ans: ['Math.PI*d**3/6', 'mm³'],
  traps: [['Math.PI*d**3*4/3', '지름을 반지름처럼 4πr³/3에 넣었어요(8배)'], ['Math.PI*d*d/4', '넓이를 구했어요'], ['Math.PI*d**2/6', '세제곱 대신 제곱했어요']],
  key: '구 부피 = 4πr³/3 = πd³/6. 반지름 식에 지름을 넣으면 8배가 된다.', given: [['지름', '{d} mm']], find: '부피',
  steps: [['세제곱', '{d}³', '= {=d**3}'], ['× π ÷ 6', '', '≈ {=Math.PI*d**3/6} mm³']] });
T({ part: '0-3', unit: 'volume', q: '가로 {a} m, 세로 {b} m, 깊이 {c} m인 직육면체 기름 탱크는 몇 L인가?',
  def: { a: 2, b: 1.5, c: 1 }, vary: { a: [1, 4, 0.5], b: [0.5, 3, 0.5], c: [0.5, 2, 0.5] }, ans: ['a*b*c*1000', 'L'],
  traps: [['a*b*c', 'm³를 L로 바꾸지 않았어요'], ['a*b*c*100', '1000 대신 100을 곱했어요'], ['(a+b+c)*1000', '곱할 것을 더했어요']],
  key: '부피 = 가로 × 세로 × 높이, 1 m³ = 1000 L.', given: [['가로·세로·깊이', '{a} · {b} · {c} m']], find: '부피 [L]',
  steps: [['m³', '{a} × {b} × {c}', '= {=a*b*c} m³'], ['L로', '× 1000', '= {=a*b*c*1000} L']] });
// ── trig(삼각비)
T({ part: '0-3', unit: 'trig', q: '길이 {L} m인 비탈길이 수평에서 30° 기울어 있다. 비탈길 끝은 몇 m 높이인가?',
  def: { L: 10 }, vary: { L: [2, 40, 1] }, ans: ['L*0.5', 'm'],
  traps: [['L*Math.sqrt(3)/2', '높이에 cos을 썼어요(수평 거리가 나와요)'], ['L/0.5', 'sin으로 나눴어요'], ['L*Math.tan(Math.PI/6)', 'tan을 썼어요']],
  key: '높이 = 빗변 × sinθ, sin 30° = 1/2.', given: [['빗변(비탈길)', '{L} m'], ['각', '30°']], find: '높이',
  steps: [['sin', '높이 = {L} × sin 30°', ''], ['계산', '{L} × 0.5', '= {=L*0.5} m']] });
T({ part: '0-3', unit: 'trig', q: '높이 {h} m의 지붕 꼭대기까지 사다리를 수평에서 60°로 걸쳤다. 사다리 아래 끝은 벽에서 몇 m 떨어져 있는가?',
  def: { h: 6 }, vary: { h: [2, 15, 0.5] }, ans: ['h/Math.sqrt(3)', 'm'],
  traps: [['h*Math.sqrt(3)', 'tan으로 나눌 것을 곱했어요'], ['h/2', '30° 삼각형처럼 반으로 봤어요'], ['h*2/Math.sqrt(3)', '빗변(사다리 길이)을 구했어요']],
  key: 'tanθ = 높이/밑변 → 밑변 = 높이/tanθ, tan 60° = √3 ≈ 1.732.', given: [['높이', '{h} m'], ['각', '60°']], find: '벽까지의 거리(밑변)',
  steps: [['tan', '밑변 = {h} ÷ tan 60°', ''], ['계산', '{h} ÷ 1.732', '≈ {=h/Math.sqrt(3)} m']] });
T({ part: '0-3', unit: 'trig', q: '밑변 {a} cm, 높이 {b} cm인 직각삼각형의 빗변은 몇 cm인가?',
  def: { a: 6, b: 8 }, vary: { a: [3, 20, 1], b: [4, 24, 1] }, ans: ['Math.sqrt(a*a+b*b)', 'cm'],
  traps: [['a+b', '두 변을 그냥 더했어요'], ['Math.sqrt(a+b)', '제곱하지 않고 더해서 제곱근했어요'], ['Math.sqrt(b*b-a*a)', '빼서 제곱근했어요']],
  key: '피타고라스: 빗변² = 밑변² + 높이².', given: [['밑변', '{a} cm'], ['높이', '{b} cm']], find: '빗변',
  steps: [['제곱의 합', '{a}² + {b}²', '= {=a*a+b*b}'], ['제곱근', '', '= {=Math.sqrt(a*a+b*b)} cm']] });
// ── angle-rad(rpm → rad/s, 원주 속도)
T({ part: '0-3', unit: 'angle-rad', q: '축이 {N} rpm으로 돈다. 각속도 ω는 약 몇 rad/s인가?',
  def: { N: 1200 }, vary: { N: [300, 3600, 100] }, ans: ['2*Math.PI*N/60', 'rad/s'],
  traps: [['N/60', '1초에 도는 바퀴 수에서 멈췄어요(2π를 안 곱함)'], ['2*Math.PI*N', '분을 초로 바꾸지 않았어요'], ['Math.PI*N/60', '2π 대신 π를 곱했어요']],
  key: '한 바퀴 = 2π rad, 1분 = 60초 → ω = 2πN/60.', given: [['회전수', '{N} rpm']], find: 'ω [rad/s]',
  steps: [['초당 바퀴', '{N} ÷ 60', '= {=N/60} 바퀴/s'], ['× 2π', '', '≈ {=2*Math.PI*N/60} rad/s']] });
T({ part: '0-3', unit: 'angle-rad', q: '지름 {D} mm인 숫돌이 {N} rpm으로 돈다. 숫돌 바깥 둘레의 속도는 약 몇 m/s인가?',
  def: { D: 300, N: 1800 }, vary: { D: [100, 600, 20], N: [600, 3600, 100] }, ans: ['Math.PI*D*N/60000', 'm/s'],
  traps: [['Math.PI*D*N/60', 'mm를 m로 바꾸지 않았어요'], ['Math.PI*D*N/1000', '분을 초로 바꾸지 않았어요'], ['Math.PI*(D/2)*N/60000', '반지름을 썼어요']],
  key: 'v = πDN/60 (D는 m). mm로 넣으면 1000으로 한 번 더 나눈다: v = πDN/60000.', given: [['지름', '{D} mm'], ['회전수', '{N} rpm']], find: '둘레 속도 [m/s]',
  steps: [['한 바퀴 거리', 'π × {D} mm', '≈ {=Math.PI*D} mm'], ['× 초당 바퀴', '× {N}/60', '≈ {=Math.PI*D*N/60} mm/s'], ['m/s로', '÷ 1000', '≈ {=Math.PI*D*N/60000} m/s']] });
T({ part: '0-3', unit: 'angle-rad', q: '각도 {deg}°는 몇 rad인가?',
  def: { deg: 90 }, vary: { deg: [15, 270, 15] }, ans: ['deg*Math.PI/180', 'rad'],
  traps: [['deg*180/Math.PI', '거꾸로 곱했어요'], ['deg/360', '한 바퀴 비율에서 멈췄어요'], ['deg*Math.PI/360', '180 대신 360으로 나눴어요']],
  key: '180° = π rad → rad = 도 × π/180.', given: [['각', '{deg}°']], find: 'rad',
  steps: [['× π/180', '{deg} × π ÷ 180', '≈ {=deg*Math.PI/180} rad']] });

// ═══ 0-4 힘 ═══
// ── mass-weight
T({ part: '0-4', unit: 'mass-weight', q: '질량 {m} kg인 상자의 무게는 몇 N인가? (g = 9.8 m/s²)',
  def: { m: 25 }, vary: { m: [2, 200, 1] }, ans: ['m*9.8', 'N'],
  traps: [['m', 'kg을 그대로 N으로 썼어요'], ['m/9.8', 'g로 나눴어요'], ['m*9.8/1000', 'kN으로 바꿨어요(N을 물었는데)']],
  key: '무게 W = mg — 질량에 9.8을 곱한다.', given: [['질량', '{m} kg']], find: '무게 [N]', steps: [['W = mg', '{m} × 9.8', '= {=m*9.8} N']] });
T({ part: '0-4', unit: 'mass-weight', q: '크레인 갈고리에 걸린 짐의 무게가 {W} kN이다. 짐의 질량은 약 몇 kg인가?',
  def: { W: 4.9 }, vary: { W: [0.5, 20, 0.1] }, ans: ['W*1000/9.8', 'kg'],
  traps: [['W*1000', 'g로 나누지 않았어요'], ['W/9.8', 'kN을 N으로 바꾸지 않았어요'], ['W*1000*9.8', 'g를 곱했어요']],
  key: 'm = W/g. kN이면 먼저 N으로(× 1000).', given: [['무게', '{W} kN']], find: '질량 [kg]',
  steps: [['N으로', '{W} kN', '= {=W*1000} N'], ['÷ g', '{=W*1000} ÷ 9.8', '≈ {=W*1000/9.8} kg']] });
T({ part: '0-4', unit: 'mass-weight', q: '저울에 {f} kgf가 표시되었다. 몇 N인가?',
  def: { f: 30 }, vary: { f: [1, 300, 1] }, ans: ['f*9.8', 'N'],
  traps: [['f', 'kgf와 N을 같다고 봤어요'], ['f/9.8', '9.8로 나눴어요'], ['f*10*9.8', '0을 하나 더 붙였어요']],
  key: '1 kgf = 9.8 N (1 kg을 지구가 당기는 힘).', given: [['힘', '{f} kgf']], find: 'N', steps: [['× 9.8', '{f} × 9.8', '= {=f*9.8} N']] });
// ── force-resolve
T({ part: '0-4', unit: 'force-resolve', q: '{F} N의 힘이 수평에서 {th}° 위쪽으로 당긴다. 수평 성분 Fx는 약 몇 N인가?',
  def: { F: 200, th: 30 }, vary: { F: [50, 500, 10], th: [15, 75, 5] }, ans: ['F*Math.cos(th*Math.PI/180)', 'N'],
  traps: [['F*Math.sin(th*Math.PI/180)', '수평 성분에 sin을 썼어요'], ['F*Math.cos(th)', '계산기가 RAD 모드였어요(도를 라디안으로 안 바꿈)'], ['F/Math.cos(th*Math.PI/180)', 'cos으로 나눴어요']],
  key: '수평 = F cosθ, 수직 = F sinθ (θ는 수평에서 잰 각). 계산기 DEG 모드 확인.', given: [['힘', '{F} N'], ['각', '{th}°']], find: 'Fx',
  steps: [['cos', 'Fx = {F} × cos {th}°', ''], ['계산', '', '≈ {=F*Math.cos(th*Math.PI/180)} N']] });
T({ part: '0-4', unit: 'force-resolve', q: '서로 직각인 두 힘 {a} N과 {b} N의 합력은 몇 N인가?',
  def: { a: 30, b: 40 }, vary: { a: [10, 90, 5], b: [10, 120, 5] }, ans: ['Math.sqrt(a*a+b*b)', 'N'],
  traps: [['a+b', '방향이 다른 힘을 그냥 더했어요'], ['Math.abs(b-a)', '그냥 뺐어요'], ['(a+b)/2', '평균을 냈어요']],
  key: '직각인 두 힘의 합력 = √(a² + b²) (힘은 화살표 — 피타고라스).', given: [['힘 1', '{a} N'], ['힘 2', '{b} N (직각)']], find: '합력',
  steps: [['제곱의 합', '{a}² + {b}²', '= {=a*a+b*b}'], ['제곱근', '', '= {=Math.sqrt(a*a+b*b)} N']] });
T({ part: '0-4', unit: 'force-resolve', q: '두 사람이 수레를 같은 쪽으로 각각 {a} N, {b} N으로 밀고, 한 사람이 반대쪽에서 {c} N으로 민다. 수레에 걸리는 알짜힘은 몇 N인가?',
  def: { a: 120, b: 80, c: 150 }, vary: { a: [50, 200, 10], b: [50, 200, 10], c: [20, 90, 10] }, ans: ['a+b-c', 'N'],
  traps: [['a+b+c', '반대 방향 힘도 더했어요'], ['a-b-c', '같은 쪽 힘 하나를 뺐어요'], ['(a+b+c)/3', '평균을 냈어요']],
  key: '한 줄 위의 힘은 방향(부호)을 붙여 더한다.', given: [['같은 쪽', '{a} N, {b} N'], ['반대쪽', '{c} N']], find: '알짜힘',
  steps: [['부호 붙여 더하기', '{a} + {b} − {c}', '= {=a+b-c} N']] });
// ── friction
T({ part: '0-4', unit: 'friction', q: '무게 {W} N인 상자가 바닥에 놓여 있다. 마찰계수가 {mu}일 때 상자를 밀기 시작하는 데 필요한 힘은?',
  def: { W: 500, mu: 0.3 }, vary: { W: [100, 1500, 50], mu: [0.1, 0.8, 0.05] }, ans: ['mu*W', 'N'],
  traps: [['W', '마찰계수를 곱하지 않았어요'], ['W/mu', '마찰계수로 나눴어요'], ['mu*W*9.8', '이미 N인 무게에 g를 또 곱했어요']],
  key: '마찰력 f = μN, 평평한 바닥이면 누르는 힘 N = 무게.', given: [['무게', '{W} N'], ['μ', '{mu}']], find: '필요한 힘(최대 마찰력)',
  steps: [['f = μN', '{mu} × {W}', '= {=mu*W} N']] });
T({ part: '0-4', unit: 'friction', q: '질량 {m} kg인 상자를 바닥에서 밀려면 {f} N이 든다. 마찰계수는 얼마인가? (g = 9.8)',
  def: { m: 40, f: 117.6 }, vary: { m: [10, 100, 5], f: [40, 400, 2] }, ans: ['f/(m*9.8)', ''],
  traps: [['f/m', 'kg을 N으로 바꾸지 않았어요'], ['m*9.8/f', '거꾸로 나눴어요'], ['f*m', '곱했어요']],
  key: 'μ = f/N, N = mg.', given: [['질량', '{m} kg'], ['미는 힘', '{f} N']], find: 'μ',
  steps: [['누르는 힘', '{m} × 9.8', '= {=m*9.8} N'], ['μ', '{f} ÷ {=m*9.8}', '≈ {=f/(m*9.8)}']] });
T({ part: '0-4', unit: 'friction', q: '비탈을 점점 기울였더니 {th}°에서 상자가 미끄러지기 시작했다. 마찰계수는 약 얼마인가?',
  def: { th: 30 }, vary: { th: [10, 45, 1] }, ans: ['Math.tan(th*Math.PI/180)', ''],
  traps: [['Math.sin(th*Math.PI/180)', 'tan 대신 sin을 썼어요'], ['Math.cos(th*Math.PI/180)', 'cos을 썼어요'], ['Math.tan(th)', 'RAD 모드로 계산했어요']],
  key: '미끄러지기 직전 각(마찰각)에서 μ = tanθ.', given: [['미끄러지는 각', '{th}°']], find: 'μ',
  steps: [['μ = tanθ', 'tan {th}°', '≈ {=Math.tan(th*Math.PI/180)}']] });

// ═══ 0-5 돌림과 평형 ═══
// ── moment
T({ part: '0-5', unit: 'moment', q: '렌치 끝에서 {F} N으로 돌린다. 볼트 중심에서 손까지 {d} mm라면 모멘트는 몇 N·m인가?',
  def: { F: 150, d: 300 }, vary: { F: [50, 400, 10], d: [100, 600, 20] }, ans: ['F*d/1000', 'N·m'],
  traps: [['F*d', 'mm를 m로 바꾸지 않았어요(N·mm가 나와요)'], ['F/d*1000', '나눴어요'], ['F*d/100', '100으로 나눴어요']],
  key: 'M = F × d(수직 거리). N·m로 쓰려면 거리를 m로.', given: [['힘', '{F} N'], ['팔 길이', '{d} mm']], find: 'M [N·m]',
  steps: [['m로', '{d} mm', '= {=d/1000} m'], ['곱하기', '{F} × {=d/1000}', '= {=F*d/1000} N·m']] });
T({ part: '0-5', unit: 'moment', q: '받침점에서 {a} m 떨어진 곳에 {W} N 짐이 있다. 반대쪽 {b} m 지점을 눌러 균형을 맞추려면 몇 N이 필요한가?',
  def: { a: 0.5, W: 600, b: 1.5 }, vary: { a: [0.2, 1.2, 0.1], W: [100, 1200, 50], b: [0.8, 3, 0.1] }, ans: ['W*a/b', 'N'],
  traps: [['W*b/a', '팔 길이를 거꾸로 넣었어요'], ['W', '팔 길이를 무시했어요'], ['W*(a+b)', '거리를 더해 곱했어요']],
  key: '균형: 왼쪽 돌림 = 오른쪽 돌림 → W·a = F·b.', given: [['짐', '{W} N, 받침점에서 {a} m'], ['누르는 곳', '{b} m']], find: '필요한 힘 F',
  steps: [['돌림 같게', '{W} × {a} = F × {b}', ''], ['F', '{=W*a} ÷ {b}', '= {=W*a/b} N']] });
T({ part: '0-5', unit: 'moment', q: '문 손잡이를 경첩에서 {d} m 떨어진 곳에서 문면과 {th}° 각도로 {F} N으로 당긴다. 문을 돌리는 모멘트는 약 몇 N·m인가?',
  def: { d: 0.8, th: 30, F: 50 }, vary: { d: [0.4, 1.0, 0.05], th: [20, 80, 10], F: [20, 120, 5] }, ans: ['F*Math.sin(th*Math.PI/180)*d', 'N·m'],
  traps: [['F*d', '수직 성분만 돌린다는 걸 잊었어요'], ['F*Math.cos(th*Math.PI/180)*d', '문면 방향 성분(cos)을 썼어요'], ['F*d/Math.sin(th*Math.PI/180)', 'sin으로 나눴어요']],
  key: '돌리는 건 팔에 수직인 성분만: M = F sinθ × d.', given: [['팔', '{d} m'], ['힘', '{F} N, 문면과 {th}°']], find: '모멘트',
  steps: [['수직 성분', '{F} × sin {th}°', '≈ {=F*Math.sin(th*Math.PI/180)} N'], ['× 팔', '× {d}', '≈ {=F*Math.sin(th*Math.PI/180)*d} N·m']] });
// ── equilibrium
T({ part: '0-5', unit: 'equilibrium', q: '길이 {L} m 막대 양끝을 두 사람이 든다. 왼쪽 끝에서 {x} m 지점에 {W} N 짐이 매달려 있다. 오른쪽 사람이 드는 힘은 몇 N인가?',
  def: { L: 4, x: 1, W: 800 }, vary: { L: [2, 6, 0.5], x: [0.5, 1.5, 0.25], W: [200, 1600, 50] }, ans: ['W*x/L', 'N'],
  traps: [['W*(L-x)/L', '가까운 쪽이 더 든다는 걸 거꾸로 봤어요(왼쪽 힘)'], ['W/2', '반씩 나눴어요'], ['W*L/x', '팔 길이를 거꾸로 넣었어요']],
  key: '왼쪽 끝을 축으로 돌림을 맞추면 오른쪽 힘 × L = W × x.', given: [['막대', '{L} m'], ['짐', '{W} N, 왼쪽에서 {x} m']], find: '오른쪽 사람의 힘',
  steps: [['왼쪽 끝 기준', 'R × {L} = {W} × {x}', ''], ['R', '{=W*x} ÷ {L}', '= {=W*x/L} N']] });
T({ part: '0-5', unit: 'equilibrium', q: '천장에 매단 줄 하나가 {W} N 전등을 들고 있다. 전등이 가만히 있을 때 줄의 장력은 몇 N인가?',
  def: { W: 45 }, vary: { W: [10, 300, 5] }, ans: ['W', 'N'],
  traps: [['W/2', '줄이 반만 든다고 봤어요'], ['2*W', '천장과 전등 양쪽을 더했어요'], ['W*9.8', '이미 N인 무게에 g를 곱했어요']],
  key: '정지 = 힘의 합 0 → 위로 당기는 장력 = 아래로 당기는 무게.', given: [['무게', '{W} N']], find: '장력', steps: [['ΣF = 0', 'T − {W} = 0', 'T = {W} N']] });
T({ part: '0-5', unit: 'equilibrium', q: '{W} N 간판을 두 줄이 같은 각도로 매달고 있다. 두 줄이 모두 수직에서 {th}° 기울어 있다면 줄 하나의 장력은 약 몇 N인가?',
  def: { W: 300, th: 30 }, vary: { W: [100, 800, 20], th: [10, 60, 5] }, ans: ['W/(2*Math.cos(th*Math.PI/180))', 'N'],
  traps: [['W/2', '기울어진 각도를 무시했어요'], ['W/(2*Math.sin(th*Math.PI/180))', 'cos 대신 sin을 썼어요(수직에서 잰 각)'], ['W*Math.cos(th*Math.PI/180)/2', 'cos으로 나눌 것을 곱했어요']],
  key: '세로 방향 평형: 2T cosθ = W (θ는 수직에서 잰 각).', given: [['무게', '{W} N'], ['각', '수직에서 {th}°']], find: '줄 하나의 장력',
  steps: [['세로 평형', '2T cos {th}° = {W}', ''], ['T', '{W} ÷ (2 × cos {th}°)', '≈ {=W/(2*Math.cos(th*Math.PI/180))} N']] });
// ── centroid
T({ part: '0-5', unit: 'centroid', q: '바닥에서 높이 {y1} cm에 무게중심이 있는 {A1} cm² 판과, 높이 {y2} cm에 무게중심이 있는 {A2} cm² 판을 붙였다. 합친 도형의 도심 높이는?',
  def: { A1: 40, y1: 2, A2: 20, y2: 8 }, vary: { A1: [10, 80, 5], y1: [1, 5, 0.5], A2: [10, 60, 5], y2: [6, 15, 0.5] }, ans: ['(A1*y1+A2*y2)/(A1+A2)', 'cm'],
  traps: [['(y1+y2)/2', '넓이를 무시하고 높이 평균을 냈어요'], ['(A1*y1+A2*y2)/2', '넓이 합 대신 2로 나눴어요'], ['(A1*y2+A2*y1)/(A1+A2)', '넓이와 높이를 엇갈려 짝지었어요']],
  key: '도심 = 넓이로 가중한 평균: ȳ = Σ(Aᵢyᵢ)/ΣAᵢ.', given: [['판 1', '{A1} cm², {y1} cm'], ['판 2', '{A2} cm², {y2} cm']], find: '도심 높이',
  steps: [['Σ(Ay)', '{A1}·{y1} + {A2}·{y2}', '= {=A1*y1+A2*y2}'], ['ΣA', '{A1} + {A2}', '= {=A1+A2}'], ['나누기', '', '= {=(A1*y1+A2*y2)/(A1+A2)} cm']] });
T({ part: '0-5', unit: 'centroid', q: '밑변 {b} cm, 높이 {h} cm인 삼각형 판의 도심은 밑변에서 몇 cm 높이에 있는가?',
  def: { b: 12, h: 9 }, vary: { b: [4, 30, 1], h: [3, 30, 1.5] }, ans: ['h/3', 'cm'],
  traps: [['h/2', '사각형처럼 절반으로 봤어요'], ['2*h/3', '꼭짓점에서 잰 거리를 썼어요'], ['b/3', '밑변으로 계산했어요']],
  key: '삼각형 도심은 밑변에서 높이의 1/3.', given: [['높이', '{h} cm']], find: '밑변에서 도심까지', steps: [['1/3', '{h} ÷ 3', '= {=h/3} cm']] });
T({ part: '0-5', unit: 'centroid', q: '길이 {L} m의 균일한 막대 한쪽 끝에 무게가 막대와 같은 추를 달았다. 전체 무게중심은 추 반대쪽 끝에서 몇 m인가?',
  def: { L: 2 }, vary: { L: [1, 6, 0.5] }, ans: ['(L/2+L)/2', 'm'],
  traps: [['L/2', '추를 무시했어요'], ['L', '추 위치로 봤어요'], ['(L/2+L)/3', '무게 합 대신 3으로 나눴어요']],
  key: '같은 무게 두 개의 무게중심 = 두 위치의 가운데. 막대의 무게중심은 L/2.', given: [['막대', '{L} m, 중심 {=L/2} m'], ['추', '끝({L} m), 같은 무게']], find: '전체 무게중심',
  steps: [['두 위치', '{=L/2} m와 {L} m', ''], ['가운데', '({=L/2} + {L}) ÷ 2', '= {=(L/2+L)/2} m']] });

// ═══ 0-6 에너지·동력·압력·온도 ═══
// ── work-energy
T({ part: '0-6', unit: 'work-energy', q: '{F} N의 힘으로 상자를 힘의 방향으로 {s} m 밀었다. 한 일은 몇 J인가?',
  def: { F: 50, s: 12 }, vary: { F: [10, 300, 5], s: [2, 40, 1] }, ans: ['F*s', 'J'],
  traps: [['F/s', '거리로 나눴어요'], ['F*s/2', '절반으로 봤어요'], ['F+s', '더했어요']],
  key: '일 W = 힘 × 힘 방향으로 간 거리, 1 J = 1 N·m.', given: [['힘', '{F} N'], ['거리', '{s} m']], find: '일 [J]', steps: [['W = Fs', '{F} × {s}', '= {=F*s} J']] });
T({ part: '0-6', unit: 'work-energy', q: '질량 {m} kg인 짐을 {h} m 들어 올렸다. 늘어난 위치에너지는 몇 J인가? (g = 9.8)',
  def: { m: 20, h: 3 }, vary: { m: [1, 100, 1], h: [1, 20, 0.5] }, ans: ['m*9.8*h', 'J'],
  traps: [['m*h', 'g를 빼먹었어요'], ['m*9.8/h', '높이로 나눴어요'], ['0.5*m*h*h', '운동에너지 꼴로 계산했어요']],
  key: '위치에너지 Ep = mgh.', given: [['질량', '{m} kg'], ['높이', '{h} m']], find: 'Ep [J]', steps: [['mgh', '{m} × 9.8 × {h}', '= {=m*9.8*h} J']] });
T({ part: '0-6', unit: 'work-energy', q: '질량 {m} kg인 수레가 {v} m/s로 달린다. 운동에너지는 몇 J인가?',
  def: { m: 50, v: 4 }, vary: { m: [5, 200, 5], v: [1, 20, 0.5] }, ans: ['0.5*m*v*v', 'J'],
  traps: [['m*v*v', '½을 빼먹었어요'], ['0.5*m*v', '속도를 제곱하지 않았어요'], ['m*v', '운동량을 구했어요']],
  key: '운동에너지 Ek = ½mv² — 속도는 제곱.', given: [['질량', '{m} kg'], ['속도', '{v} m/s']], find: 'Ek [J]',
  steps: [['v²', '{v}²', '= {=v*v}'], ['½m 곱', '½ × {m} × {=v*v}', '= {=0.5*m*v*v} J']] });
// ── power
T({ part: '0-6', unit: 'power', q: '모터가 {W} kJ의 일을 {t}초 동안 했다. 동력은 몇 kW인가?',
  def: { W: 600, t: 120 }, vary: { W: [60, 2400, 30], t: [10, 300, 10] }, ans: ['W/t', 'kW'],
  traps: [['W*t', '시간을 곱했어요'], ['W/t/60', '초를 분으로 또 바꿨어요'], ['W/t*1000', 'kW를 W로 바꿨어요']],
  key: '동력 = 일 ÷ 시간, kJ/s = kW.', given: [['일', '{W} kJ'], ['시간', '{t} s']], find: '동력 [kW]', steps: [['P = W/t', '{W} ÷ {t}', '= {=W/t} kW']] });
T({ part: '0-6', unit: 'power', q: '{F} N의 힘으로 물체를 {v} m/s로 끌어 올린다. 필요한 동력은 몇 kW인가?',
  def: { F: 2000, v: 1.5 }, vary: { F: [200, 6000, 100], v: [0.5, 5, 0.25] }, ans: ['F*v/1000', 'kW'],
  traps: [['F*v', 'W를 kW로 바꾸지 않았어요'], ['F/v/1000', '속도로 나눴어요'], ['F*v/60000', 'rpm 식처럼 60으로 또 나눴어요']],
  key: '동력 P = F × v (W). kW는 ÷ 1000.', given: [['힘', '{F} N'], ['속도', '{v} m/s']], find: '동력 [kW]',
  steps: [['P = Fv', '{F} × {v}', '= {=F*v} W'], ['kW로', '÷ 1000', '= {=F*v/1000} kW']] });
T({ part: '0-6', unit: 'power', q: '입력 {Pin} kW를 받는 펌프의 출력이 {Pout} kW이다. 효율은 몇 %인가?',
  def: { Pin: 15, Pout: 12 }, vary: { Pin: [10, 20, 1], Pout: [6, 9.5, 0.5] }, ans: ['Pout/Pin*100', '%'],
  traps: [['Pin/Pout*100', '입력과 출력을 거꾸로 나눴어요(100 % 넘음)'], ['(Pin-Pout)*100/Pin', '손실 비율을 구했어요'], ['Pout/Pin', '100을 곱하지 않았어요']],
  key: '효율 η = 출력 ÷ 입력 × 100 %. 늘 100 %보다 작다.', given: [['입력', '{Pin} kW'], ['출력', '{Pout} kW']], find: '효율 [%]',
  steps: [['출력 ÷ 입력', '{Pout} ÷ {Pin}', '= {=Pout/Pin}'], ['%', '× 100', '= {=Pout/Pin*100} %']] });
// ── pressure
T({ part: '0-6', unit: 'pressure', q: '넓이 {A} cm²인 피스톤을 {F} N으로 누른다. 압력은 몇 kPa인가?',
  def: { A: 20, F: 600 }, vary: { A: [5, 100, 5], F: [100, 3000, 50] }, ans: ['F/(A*1e-4)/1000', 'kPa'],
  traps: [['F/A', 'cm²를 m²로 바꾸지 않았어요'], ['F/(A*1e-2)/1000', '넓이를 한 번만(× 10⁻²) 바꿨어요'], ['F/(A*1e-4)', 'Pa에서 kPa로 바꾸지 않았어요']],
  key: 'p = F/A, Pa = N/m². 1 cm² = 10⁻⁴ m².', given: [['힘', '{F} N'], ['넓이', '{A} cm²']], find: '압력 [kPa]',
  steps: [['m²로', '{A} cm²', '= {=A*1e-4} m²'], ['F/A', '{F} ÷ {=A*1e-4}', '= {=F/(A*1e-4)} Pa'], ['kPa로', '÷ 1000', '= {=F/(A*1e-4)/1000} kPa']] });
T({ part: '0-6', unit: 'pressure', q: '타이어 압력계가 게이지압 {pg} kPa를 가리킨다. 대기압이 101 kPa일 때 절대압은 몇 kPa인가?',
  def: { pg: 220 }, vary: { pg: [50, 800, 10] }, ans: ['pg+101', 'kPa'],
  traps: [['pg', '게이지압을 그대로 썼어요'], ['pg-101', '대기압을 뺐어요'], ['pg*101', '곱했어요']],
  key: '절대압 = 게이지압 + 대기압.', given: [['게이지압', '{pg} kPa'], ['대기압', '101 kPa']], find: '절대압', steps: [['더하기', '{pg} + 101', '= {=pg+101} kPa']] });
T({ part: '0-6', unit: 'pressure', q: '압력 {p} bar는 몇 MPa인가? (1 bar = 100 kPa)',
  def: { p: 8 }, vary: { p: [1, 200, 1] }, ans: ['p*0.1', 'MPa'],
  traps: [['p*100', 'kPa로만 바꿨어요'], ['p', 'bar와 MPa를 같다고 봤어요'], ['p*0.01', '한 자리 더 나눴어요']],
  key: '1 bar = 100 kPa = 0.1 MPa.', given: [['압력', '{p} bar']], find: 'MPa', steps: [['kPa로', '{p} × 100', '= {=p*100} kPa'], ['MPa로', '÷ 1000', '= {=p*0.1} MPa']] });
// ── temperature
T({ part: '0-6', unit: 'temperature', q: '증기 온도가 {t} ℃이다. 절대온도로는 몇 K인가?',
  def: { t: 150 }, vary: { t: [-40, 600, 5] }, ans: ['t+273', 'K'],
  traps: [['t-273', '273을 뺐어요'], ['t', '℃와 K를 같다고 봤어요'], ['t*273', '곱했어요']],
  key: 'T(K) = t(℃) + 273.', given: [['온도', '{t} ℃']], find: 'K', steps: [['+273', '{t} + 273', '= {=t+273} K']] });
T({ part: '0-6', unit: 'temperature', q: '물 {m} kg을 {t1} ℃에서 {t2} ℃로 데우려면 몇 kJ이 필요한가? (물의 비열 4.2 kJ/(kg·K))',
  def: { m: 2, t1: 20, t2: 80 }, vary: { m: [0.5, 10, 0.5], t1: [5, 30, 1], t2: [40, 100, 2] }, ans: ['m*4.2*(t2-t1)', 'kJ'],
  traps: [['m*4.2*t2', '나중 온도만 썼어요'], ['m*4.2*(t2+t1)', '온도를 더했어요'], ['4.2*(t2-t1)', '질량을 빼먹었어요']],
  key: 'Q = m·c·ΔT, ΔT = 나중 − 처음(℃ 차이 = K 차이).', given: [['질량', '{m} kg'], ['온도', '{t1} → {t2} ℃']], find: 'Q [kJ]',
  steps: [['ΔT', '{t2} − {t1}', '= {=t2-t1} K'], ['Q', '{m} × 4.2 × {=t2-t1}', '= {=m*4.2*(t2-t1)} kJ']] });
T({ part: '0-6', unit: 'temperature', q: '쇳덩이가 {Q} kJ의 열을 받아 {dT} ℃ 올랐다. 질량이 {m} kg이면 비열은 몇 kJ/(kg·K)인가?',
  def: { Q: 46, dT: 20, m: 5 }, vary: { Q: [10, 200, 2], dT: [5, 60, 1], m: [1, 20, 1] }, ans: ['Q/(m*dT)', 'kJ/(kg·K)'],
  traps: [['Q*m/dT', '질량을 분자에 놓았어요'], ['Q/m', '온도 변화를 빼먹었어요'], ['m*dT/Q', '뒤집었어요']],
  key: 'Q = mcΔT → c = Q/(mΔT).', given: [['Q', '{Q} kJ'], ['m', '{m} kg'], ['ΔT', '{dT} K']], find: 'c',
  steps: [['이항', 'c = Q ÷ (m·ΔT)', ''], ['계산', '{Q} ÷ ({m} × {dT})', '= {=Q/(m*dT)} kJ/(kg·K)']] });

// ═══ 0-7 운동 ═══
// ── speed-accel
T({ part: '0-7', unit: 'speed-accel', q: '정지한 수레가 {a} m/s²로 가속한다. {t}초 뒤 속도는 몇 m/s인가?',
  def: { a: 2, t: 5 }, vary: { a: [0.5, 6, 0.5], t: [2, 20, 1] }, ans: ['a*t', 'm/s'],
  traps: [['0.5*a*t*t', '속도 대신 간 거리를 구했어요'], ['a/t', '시간으로 나눴어요'], ['a+t', '더했어요']],
  key: 'v = v₀ + at, 정지에서 출발하면 v = at.', given: [['가속도', '{a} m/s²'], ['시간', '{t} s']], find: '속도', steps: [['v = at', '{a} × {t}', '= {=a*t} m/s']] });
T({ part: '0-7', unit: 'speed-accel', q: '정지한 수레가 {a} m/s²로 {t}초 동안 가속했다. 그동안 간 거리는 몇 m인가?',
  def: { a: 2, t: 6 }, vary: { a: [0.5, 6, 0.5], t: [2, 15, 1] }, ans: ['0.5*a*t*t', 'm'],
  traps: [['a*t*t', '½을 빼먹었어요'], ['a*t', '속도를 구했어요'], ['0.5*a*t', '시간을 제곱하지 않았어요']],
  key: 's = v₀t + ½at², 정지 출발이면 s = ½at².', given: [['가속도', '{a} m/s²'], ['시간', '{t} s']], find: '거리',
  steps: [['t²', '{t}²', '= {=t*t}'], ['½a 곱', '½ × {a} × {=t*t}', '= {=0.5*a*t*t} m']] });
T({ part: '0-7', unit: 'speed-accel', q: '{v1} m/s로 달리던 수레가 일정하게 감속해 {s} m 만에 멈췄다. 감속도는 몇 m/s²인가?',
  def: { v1: 10, s: 25 }, vary: { v1: [4, 30, 1], s: [10, 120, 5] }, ans: ['v1*v1/(2*s)', 'm/s²'],
  traps: [['v1/s', 'v²를 안 쓰고 속도를 거리로 나눴어요'], ['v1*v1/s', '2를 빼먹었어요'], ['2*s/(v1*v1)', '뒤집었어요']],
  key: 'v² = v₀² + 2as, 멈추면 v = 0 → a = v₀²/(2s).', given: [['처음 속도', '{v1} m/s'], ['멈출 때까지', '{s} m']], find: '감속도',
  steps: [['v₀²', '{v1}²', '= {=v1*v1}'], ['÷ 2s', '{=v1*v1} ÷ (2 × {s})', '= {=v1*v1/(2*s)} m/s²']] });
// ── newton-law
T({ part: '0-7', unit: 'newton-law', q: '질량 {m} kg인 수레를 {F} N으로 민다(마찰 무시). 가속도는 몇 m/s²인가?',
  def: { m: 50, F: 150 }, vary: { m: [5, 200, 5], F: [20, 800, 10] }, ans: ['F/m', 'm/s²'],
  traps: [['F*m', '곱했어요'], ['m/F', '뒤집었어요'], ['F/(m*9.8)', '질량에 g를 곱해 무게로 나눴어요']],
  key: 'F = ma → a = F/m.', given: [['질량', '{m} kg'], ['힘', '{F} N']], find: 'a', steps: [['a = F/m', '{F} ÷ {m}', '= {=F/m} m/s²']] });
T({ part: '0-7', unit: 'newton-law', q: '질량 {m} kg인 승강기가 위로 {a} m/s²로 가속한다. 줄의 장력은 몇 N인가? (g = 9.8)',
  def: { m: 500, a: 1.2 }, vary: { m: [100, 2000, 50], a: [0.5, 3, 0.1] }, ans: ['m*(9.8+a)', 'N'],
  traps: [['m*9.8', '가속을 무시했어요(멈춰 있을 때 값)'], ['m*a', '무게를 빼먹었어요'], ['m*(9.8-a)', '내려갈 때처럼 뺐어요']],
  key: '위로 가속: T − mg = ma → T = m(g + a).', given: [['질량', '{m} kg'], ['가속도', '위로 {a} m/s²']], find: '장력',
  steps: [['식', 'T = m(g + a)', ''], ['계산', '{m} × (9.8 + {a})', '= {=m*(9.8+a)} N']] });
T({ part: '0-7', unit: 'newton-law', q: '{F} N의 힘이 질량 {m} kg인 물체를 {t}초 동안 밀었다. 정지 상태에서 시작했다면 나중 속도는 몇 m/s인가?',
  def: { F: 40, m: 8, t: 3 }, vary: { F: [10, 200, 5], m: [2, 40, 1], t: [1, 10, 1] }, ans: ['F/m*t', 'm/s'],
  traps: [['F*t', '질량으로 나누지 않았어요'], ['F/m', '가속도에서 멈췄어요'], ['F*m*t', '질량을 곱했어요']],
  key: 'a = F/m, 그다음 v = at.', given: [['힘', '{F} N'], ['질량', '{m} kg'], ['시간', '{t} s']], find: '나중 속도',
  steps: [['가속도', '{F} ÷ {m}', '= {=F/m} m/s²'], ['속도', '{=F/m} × {t}', '= {=F/m*t} m/s']] });

// ═══ 0-8 그래프와 계산기 ═══
// ── graph-slope
T({ part: '0-8', unit: 'graph-slope', q: '속도-시간 그래프가 (0 s, {v1} m/s)에서 ({t} s, {v2} m/s)까지 곧은 선이다. 가속도는 몇 m/s²인가?',
  def: { v1: 2, v2: 14, t: 4 }, vary: { v1: [0, 10, 1], v2: [12, 40, 1], t: [2, 10, 1] }, ans: ['(v2-v1)/t', 'm/s²'],
  traps: [['v2/t', '처음 속도를 빼지 않았어요'], ['t/(v2-v1)', '기울기를 뒤집었어요'], ['(v2+v1)/t', '속도를 더했어요']],
  key: '기울기 = 세로 변화 ÷ 가로 변화, v-t 그래프 기울기 = 가속도.', given: [['속도', '{v1} → {v2} m/s'], ['시간', '{t} s']], find: '가속도',
  steps: [['세로 변화', '{v2} − {v1}', '= {=v2-v1}'], ['÷ 가로', '÷ {t}', '= {=(v2-v1)/t} m/s²']] });
T({ part: '0-8', unit: 'graph-slope', q: '하중-늘음 그래프에서 하중이 {F} kN일 때 늘음이 {d} mm였다(곧은 선 구간, 원점 지남). 기울기(스프링 상수)는 몇 kN/mm인가?',
  def: { F: 12, d: 0.3 }, vary: { F: [2, 40, 1], d: [0.1, 1.5, 0.05] }, ans: ['F/d', 'kN/mm'],
  traps: [['d/F', '기울기를 뒤집었어요'], ['F*d', '곱했어요(넓이 꼴)'], ['F/d/1000', '단위를 또 바꿨어요']],
  key: '원점을 지나는 직선의 기울기 = y/x.', given: [['하중', '{F} kN'], ['늘음', '{d} mm']], find: '기울기', steps: [['y/x', '{F} ÷ {d}', '= {=F/d} kN/mm']] });
T({ part: '0-8', unit: 'graph-slope', q: '거리-시간 그래프에서 {t1}초에 {s1} m, {t2}초에 {s2} m였다(곧은 선). 속도는 몇 m/s인가?',
  def: { t1: 2, s1: 10, t2: 6, s2: 34 }, vary: { t1: [1, 4, 1], s1: [0, 20, 2], t2: [6, 15, 1], s2: [30, 120, 2] }, ans: ['(s2-s1)/(t2-t1)', 'm/s'],
  traps: [['s2/t2', '원점에서 잰 평균을 썼어요'], ['(t2-t1)/(s2-s1)', '뒤집었어요'], ['(s2-s1)/t2', '시간 변화 대신 나중 시간으로 나눴어요']],
  key: 's-t 그래프 기울기 = 속도 = Δs/Δt.', given: [['점 1', '({t1} s, {s1} m)'], ['점 2', '({t2} s, {s2} m)']], find: '속도',
  steps: [['Δs', '{s2} − {s1}', '= {=s2-s1}'], ['Δt', '{t2} − {t1}', '= {=t2-t1}'], ['Δs/Δt', '', '= {=(s2-s1)/(t2-t1)} m/s']] });
// ── graph-area
T({ part: '0-8', unit: 'graph-area', q: '속도-시간 그래프에서 수레가 {v} m/s로 {t}초 동안 일정하게 달렸다. 간 거리(그래프 아래 넓이)는 몇 m인가?',
  def: { v: 6, t: 8 }, vary: { v: [1, 20, 1], t: [2, 30, 1] }, ans: ['v*t', 'm'],
  traps: [['v/t', '나눴어요'], ['0.5*v*t', '삼각형 넓이로 봤어요'], ['v+t', '더했어요']],
  key: 'v-t 그래프 아래 넓이 = 간 거리. 직사각형이면 가로 × 세로.', given: [['속도', '{v} m/s'], ['시간', '{t} s']], find: '거리', steps: [['넓이', '{v} × {t}', '= {=v*t} m']] });
T({ part: '0-8', unit: 'graph-area', q: '정지에서 {t}초 동안 고르게 {v} m/s까지 빨라졌다. 그동안 간 거리는 몇 m인가? (v-t 그래프 = 삼각형)',
  def: { t: 10, v: 8 }, vary: { t: [2, 30, 1], v: [2, 30, 1] }, ans: ['0.5*v*t', 'm'],
  traps: [['v*t', '삼각형인데 직사각형 넓이를 냈어요'], ['v/t', '기울기(가속도)를 구했어요'], ['0.5*v/t', '반을 곱하고 나눴어요']],
  key: '삼각형 넓이 = ½ × 밑변 × 높이.', given: [['시간', '{t} s'], ['나중 속도', '{v} m/s']], find: '거리', steps: [['½ × 밑 × 높이', '½ × {t} × {v}', '= {=0.5*v*t} m']] });
T({ part: '0-8', unit: 'graph-area', q: '힘-늘음 그래프가 원점에서 ({d} mm, {F} N)까지 곧은 선이다. 그동안 한 일(넓이)은 몇 J인가?',
  def: { d: 40, F: 500 }, vary: { d: [10, 120, 5], F: [100, 2000, 50] }, ans: ['0.5*F*d/1000', 'J'],
  traps: [['0.5*F*d', 'mm를 m로 바꾸지 않았어요'], ['F*d/1000', '½을 빼먹었어요(직사각형)'], ['F/d', '기울기를 구했어요']],
  key: '힘-늘음 아래 넓이 = 일(변형에너지). 삼각형이면 ½Fδ, J = N·m.', given: [['늘음', '{d} mm'], ['힘', '{F} N']], find: '일 [J]',
  steps: [['m로', '{d} mm', '= {=d/1000} m'], ['½Fδ', '½ × {F} × {=d/1000}', '= {=0.5*F*d/1000} J']] });
// ── calculator
T({ part: '0-8', unit: 'calculator', q: '공학용 계산기로 {a} × 10^{e} ÷ ({b} × 10³)을 계산하면?',
  def: { a: 6, e: 5, b: 2 }, vary: { a: [2, 9, 1], e: [4, 8, 1], b: [1, 5, 1] }, ans: ['a*10**e/(b*1e3)', ''],
  traps: [['a*10**e/b*1e3', '괄호 없이 눌러 10³을 곱해 버렸어요'], ['a*10**e/b', '10³을 빼먹었어요'], ['a/b*10**(e+3)', '지수를 더했어요']],
  key: '분모가 곱으로 된 덩어리면 괄호로 묶는다. ×10ⁿ은 EXP(또는 ×10ˣ) 키.', given: [['식', '{a} × 10^{e} ÷ ({b} × 10³)']], find: '값',
  steps: [['앞 숫자', '{a} ÷ {b}', '= {=a/b}'], ['지수', '10^{e} ÷ 10³', '= 10^{=e-3}'], ['합치기', '', '= {=a*10**e/(b*1e3)}']] });
T({ part: '0-8', unit: 'calculator', q: '계산기가 RAD 모드인 줄 모르고 sin 30을 눌렀다. 화면에 나온 값과 원래 원하던 sin 30° 값의 차이(원하던 값 − 나온 값)는 약 얼마인가?',
  def: { k: 30 }, vary: { k: [30, 30, 1] }, ans: ['0.5-Math.sin(30)', ''],
  traps: [['0.5', 'RAD 모드 값이 0이라고 봤어요'], ['Math.sin(30)', '나온 값만 적었어요'], ['0.5+Math.sin(30)', '빼지 않고 더했어요']],
  key: '각도 문제는 DEG 모드. RAD 모드의 sin 30은 「30라디안」의 sin.', given: [['원하던 값', 'sin 30° = 0.5'], ['나온 값', 'sin(30 rad) ≈ {=Math.sin(30)}']], find: '차이',
  steps: [['RAD 값', 'sin(30 rad)', '≈ {=Math.sin(30)}'], ['차이', '0.5 − ({=Math.sin(30)})', '≈ {=0.5-Math.sin(30)}']] });
T({ part: '0-8', unit: 'calculator', q: '√({a}² + {b}²) 를 계산하면? (괄호를 빼먹지 말 것)',
  def: { a: 9, b: 12 }, vary: { a: [3, 30, 1], b: [4, 40, 1] }, ans: ['Math.sqrt(a*a+b*b)', ''],
  traps: [['Math.sqrt(a*a)+b*b', '√ 뒤 괄호를 닫는 자리를 잘못 잡았어요'], ['a+b', '제곱근 안을 그냥 더했어요'], ['Math.sqrt(a+b)', '제곱을 빼먹었어요']],
  key: '√ 키 뒤에는 더하기 전체를 괄호로 묶는다.', given: [['식', '√({a}² + {b}²)']], find: '값',
  steps: [['괄호 안', '{a}² + {b}²', '= {=a*a+b*b}'], ['√', '', '= {=Math.sqrt(a*a+b*b)}']] });

// ═══════════ 1부 · 재료역학 ═══════════
// ═══ 1-1 응력과 변형률 ═══ (stress는 drills.js 연습-14~16)
// ── strain
T({ part: '1-1', unit: 'strain', subj: '재료역학', q: '길이 {L} m인 봉을 당겼더니 {d} mm 늘어났다. 세로 변형률은 얼마인가?',
  def: { L: 2, d: 1 }, vary: { L: [0.5, 5, 0.5], d: [0.2, 4, 0.1] }, ans: ['d/(L*1000)', ''],
  traps: [['d/L', 'm와 mm를 맞추지 않았어요'], ['L*1000/d', '뒤집었어요'], ['d/(L*100)', 'm를 cm로 바꿨어요']],
  key: 'ε = δ/L — 단위를 맞추면 단위 없는 수가 나온다.', given: [['길이', '{L} m = {=L*1000} mm'], ['늘음', '{d} mm']], find: 'ε',
  steps: [['단위 맞추기', '{L} m', '= {=L*1000} mm'], ['ε = δ/L', '{d} ÷ {=L*1000}', '= {=d/(L*1000)}']] });
T({ part: '1-1', unit: 'strain', subj: '재료역학', q: '변형률이 {e} × 10⁻⁴인 봉의 처음 길이가 {L} mm라면 늘어난 길이는 몇 mm인가?',
  def: { e: 5, L: 800 }, vary: { e: [1, 12, 1], L: [200, 3000, 100] }, ans: ['e*1e-4*L', 'mm'],
  traps: [['e*L', '10⁻⁴를 빼먹었어요'], ['e*1e-4/L', '길이로 나눴어요'], ['e*1e-3*L', '10⁻³으로 읽었어요']],
  key: 'δ = ε × L.', given: [['ε', '{e} × 10⁻⁴'], ['L', '{L} mm']], find: 'δ', steps: [['δ = εL', '{e} × 10⁻⁴ × {L}', '= {=e*1e-4*L} mm']] });
T({ part: '1-1', unit: 'strain', subj: '재료역학', q: '길이 {L} mm인 고무줄이 {L2} mm로 늘어났다. 변형률은 몇 %인가?',
  def: { L: 200, L2: 230 }, vary: { L: [100, 400, 10], L2: [410, 600, 10] }, ans: ['(L2-L)/L*100', '%'],
  traps: [['L2/L*100', '늘어난 몫이 아니라 나중 길이로 나눴어요'], ['(L2-L)/L2*100', '나중 길이로 나눴어요'], ['(L2-L)/L', '%로 바꾸지 않았어요']],
  key: 'ε = 늘어난 길이 ÷ 처음 길이.', given: [['처음', '{L} mm'], ['나중', '{L2} mm']], find: 'ε [%]',
  steps: [['δ', '{L2} − {L}', '= {=L2-L} mm'], ['ε', '{=L2-L} ÷ {L} × 100', '= {=(L2-L)/L*100} %']] });
// ── hooke
T({ part: '1-1', unit: 'hooke', subj: '재료역학', q: '탄성계수 E = {E} GPa인 강봉에 응력 {s} MPa가 걸린다. 변형률은 얼마인가?',
  def: { E: 200, s: 100 }, vary: { E: [70, 210, 10], s: [20, 250, 5] }, ans: ['s/(E*1000)', ''],
  traps: [['s/E', 'GPa를 MPa로 바꾸지 않았어요'], ['s*E*1000', '곱했어요'], ['E*1000/s', '뒤집었어요']],
  key: 'σ = Eε → ε = σ/E. 단위를 맞춘다: 1 GPa = 1000 MPa.', given: [['E', '{E} GPa = {=E*1000} MPa'], ['σ', '{s} MPa']], find: 'ε',
  steps: [['단위', '{E} GPa', '= {=E*1000} MPa'], ['ε = σ/E', '{s} ÷ {=E*1000}', '= {=s/(E*1000)}']] });
T({ part: '1-1', unit: 'hooke', subj: '재료역학', q: '길이 {L} m, 단면적 {A} mm²인 강봉(E = 200 GPa)을 {P} kN으로 당긴다. 늘어난 길이는 몇 mm인가?',
  def: { L: 2, A: 400, P: 40 }, vary: { L: [1.5, 5, 0.5], A: [100, 1200, 50], P: [5, 120, 5] }, ans: ['P*1000*L*1000/(A*200000)', 'mm'],
  traps: [['P*1000*L/(A*200000)', '길이를 m 그대로 넣었어요'], ['P*1000/(A*200000)', '길이 L을 곱하지 않았어요(변형률에서 멈춤)'], ['P*1000*L*1000/(A*200)', 'GPa를 MPa로 바꾸지 않았어요']],
  key: 'δ = PL/(AE). N·mm·MPa(N/mm²)로 맞추면 δ가 mm로 나온다.', given: [['P', '{P} kN = {=P*1000} N'], ['L', '{L} m = {=L*1000} mm'], ['A', '{A} mm²'], ['E', '200 GPa = 200000 MPa']], find: 'δ [mm]',
  steps: [['단위 맞추기', 'N · mm · MPa', ''], ['δ = PL/(AE)', '{=P*1000} × {=L*1000} ÷ ({A} × 200000)', '= {=P*1000*L*1000/(A*200000)} mm']] });
T({ part: '1-1', unit: 'hooke', subj: '재료역학', q: '전단탄성계수 G = {G} GPa인 재료에 전단변형률 {g} × 10⁻³ rad이 생겼다. 전단응력은 몇 MPa인가?',
  def: { G: 80, g: 1 }, vary: { G: [25, 85, 5], g: [0.2, 3, 0.1] }, ans: ['G*1000*g*1e-3', 'MPa'],
  traps: [['G*g*1e-3', 'GPa를 MPa로 바꾸지 않았어요'], ['G*1000*g', '10⁻³을 빼먹었어요'], ['G*1000/(g*1e-3)', '나눴어요']],
  key: '전단의 후크 법칙: τ = Gγ.', given: [['G', '{G} GPa'], ['γ', '{g} × 10⁻³']], find: 'τ [MPa]',
  steps: [['단위', '{G} GPa', '= {=G*1000} MPa'], ['τ = Gγ', '{=G*1000} × {g} × 10⁻³', '= {=G*1000*g*1e-3} MPa']] });
// ── poisson
T({ part: '1-1', unit: 'poisson', subj: '재료역학', q: '봉을 당겼더니 세로 변형률이 {e1} × 10⁻⁴, 가로 변형률이 −{e2} × 10⁻⁴였다. 푸아송비는?',
  def: { e1: 10, e2: 3 }, vary: { e1: [10, 16, 1], e2: [2.5, 4.5, 0.5] }, ans: ['e2/e1', ''],
  traps: [['e1/e2', '세로를 가로로 나눴어요'], ['-e2/e1', '부호를 지우지 않았어요(푸아송비는 양수)'], ['(e1-e2)/e1', '세로와 가로 변형률을 더해서 나눴어요']],
  key: 'ν = −ε가로/ε세로 — 가로가 줄어(음수) 부호를 지우면 양수.', given: [['ε세로', '{e1} × 10⁻⁴'], ['ε가로', '−{e2} × 10⁻⁴']], find: 'ν',
  steps: [['비', '{e2} ÷ {e1}', '= {=e2/e1}']] });
T({ part: '1-1', unit: 'poisson', subj: '재료역학', q: 'E = {E} GPa, 푸아송비 ν = {nu}인 재료의 전단탄성계수 G는 약 몇 GPa인가?',
  def: { E: 200, nu: 0.3 }, vary: { E: [70, 210, 10], nu: [0.25, 0.35, 0.01] }, ans: ['E/(2*(1+nu))', 'GPa'],
  traps: [['E/(2*nu)', '1 + ν에서 1을 빼먹었어요'], ['E*2*(1+nu)', '곱했어요'], ['E/(3*(1-2*nu))', '체적탄성계수 K 식을 썼어요']],
  key: 'E = 2G(1 + ν) → G = E/(2(1 + ν)).', given: [['E', '{E} GPa'], ['ν', '{nu}']], find: 'G',
  steps: [['분모', '2 × (1 + {nu})', '= {=2*(1+nu)}'], ['G', '{E} ÷ {=2*(1+nu)}', '≈ {=E/(2*(1+nu))} GPa']] });
T({ part: '1-1', unit: 'poisson', subj: '재료역학', q: '지름 {d} mm인 봉을 당겨 세로 변형률이 {e} × 10⁻³이 되었다. 푸아송비가 {nu}일 때 지름은 몇 mm 줄어드는가?',
  def: { d: 20, e: 1, nu: 0.3 }, vary: { d: [10, 60, 2], e: [0.5, 2, 0.1], nu: [0.25, 0.35, 0.01] }, ans: ['nu*e*1e-3*d', 'mm'],
  traps: [['e*1e-3*d', '푸아송비를 곱하지 않았어요(세로 변형률을 그대로 씀)'], ['e*1e-3*d/nu', '푸아송비로 나눴어요'], ['nu*e*d', '10⁻³을 빼먹었어요']],
  key: 'ε가로 = ν × ε세로, 지름 변화 = ε가로 × d.', given: [['d', '{d} mm'], ['ε세로', '{e} × 10⁻³'], ['ν', '{nu}']], find: 'Δd',
  steps: [['가로 변형률', '{nu} × {e} × 10⁻³', '= {=nu*e*1e-3}'], ['Δd', '× {d}', '= {=nu*e*1e-3*d} mm']] });
// ── safety-factor
T({ part: '1-1', unit: 'safety-factor', subj: '재료역학', q: '인장강도 {su} MPa인 재료를 안전율 {S}로 설계한다. 허용응력은 몇 MPa인가?',
  def: { su: 400, S: 4 }, vary: { su: [200, 800, 10], S: [2, 8, 0.5] }, ans: ['su/S', 'MPa'],
  traps: [['su*S', '안전율을 곱했어요(허용응력은 더 작아야 함)'], ['su-S', '뺐어요'], ['S/su', '뒤집었어요']],
  key: '허용응력 = 기준강도 ÷ 안전율.', given: [['기준강도', '{su} MPa'], ['S', '{S}']], find: 'σa', steps: [['나누기', '{su} ÷ {S}', '= {=su/S} MPa']] });
T({ part: '1-1', unit: 'safety-factor', subj: '재료역학', q: '{P} kN을 당기는 둥근 봉을 허용응력 {sa} MPa로 설계한다. 필요한 최소 지름은 약 몇 mm인가?',
  def: { P: 50, sa: 100 }, vary: { P: [5, 150, 5], sa: [40, 200, 10] }, ans: ['Math.sqrt(4*P*1000/(Math.PI*sa))', 'mm'],
  traps: [['Math.sqrt(P*1000/(Math.PI*sa))', '4를 빼먹었어요(반지름 꼴)'], ['4*P*1000/(Math.PI*sa)', '제곱근을 안 했어요'], ['Math.sqrt(4*P/(Math.PI*sa))', 'kN을 N으로 바꾸지 않았어요']],
  key: '필요 넓이 A = P/σa, 그다음 A = πd²/4 → d = √(4A/π).', given: [['P', '{P} kN = {=P*1000} N'], ['σa', '{sa} MPa']], find: 'd',
  steps: [['넓이', '{=P*1000} ÷ {sa}', '= {=P*1000/sa} mm²'], ['지름', '√(4 × {=P*1000/sa} ÷ π)', '≈ {=Math.sqrt(4*P*1000/(Math.PI*sa))} mm']] });
T({ part: '1-1', unit: 'safety-factor', subj: '재료역학', q: '항복강도 {sy} MPa인 봉에 실제로 {s} MPa의 응력이 걸린다. 안전율은 얼마인가?',
  def: { sy: 300, s: 75 }, vary: { sy: [200, 600, 10], s: [30, 150, 5] }, ans: ['sy/s', ''],
  traps: [['s/sy', '거꾸로 나눴어요(1보다 작음)'], ['sy-s', '뺐어요'], ['sy*s', '곱했어요']],
  key: '안전율 S = 기준강도 ÷ 실제 응력(1보다 커야 안전).', given: [['σy', '{sy} MPa'], ['σ', '{s} MPa']], find: 'S', steps: [['나누기', '{sy} ÷ {s}', '= {=sy/s}']] });

// ═══ 1-2 열·부정정·에너지·용기 ═══
// ── thermal-stress
T({ part: '1-2', unit: 'thermal-stress', subj: '재료역학', q: '양 끝이 벽에 단단히 고정된 강봉(E = 200 GPa, α = 12 × 10⁻⁶ /℃)이 {dT} ℃ 데워졌다. 열응력은 몇 MPa인가?',
  def: { dT: 40 }, vary: { dT: [10, 100, 5] }, ans: ['200000*12e-6*dT', 'MPa'],
  traps: [['200*12e-6*dT', 'GPa를 MPa로 바꾸지 않았어요'], ['200000*12e-6', '온도 변화를 곱하지 않았어요'], ['200000*12e-5*dT', '10⁻⁶을 10⁻⁵로 읽었어요']],
  key: '완전히 막힌 봉: σ = EαΔT(길이·단면적과 무관).', given: [['E', '200 GPa = 200000 MPa'], ['α', '12 × 10⁻⁶ /℃'], ['ΔT', '{dT} ℃']], find: 'σ',
  steps: [['곱하기', '200000 × 12 × 10⁻⁶ × {dT}', '= {=200000*12e-6*dT} MPa']] });
T({ part: '1-2', unit: 'thermal-stress', subj: '재료역학', q: '길이 {L} m인 레일(α = 12 × 10⁻⁶ /℃)이 {dT} ℃ 올랐다. 자유롭게 늘어난다면 몇 mm 늘어나는가?',
  def: { L: 10, dT: 30 }, vary: { L: [2, 30, 1], dT: [10, 60, 5] }, ans: ['12e-6*L*1000*dT', 'mm'],
  traps: [['12e-6*L*dT', '길이를 m 그대로 넣었어요(답이 m)'], ['12e-6*L*1000', '온도 변화를 빼먹었어요'], ['12e-5*L*1000*dT', '10⁻⁶을 10⁻⁵로 읽었어요']],
  key: '열팽창 δ = αLΔT.', given: [['L', '{L} m = {=L*1000} mm'], ['ΔT', '{dT} ℃']], find: 'δ [mm]',
  steps: [['곱하기', '12 × 10⁻⁶ × {=L*1000} × {dT}', '= {=12e-6*L*1000*dT} mm']] });
T({ part: '1-2', unit: 'thermal-stress', subj: '재료역학', q: '길이 {L} m인 강봉(E = 200 GPa, α = 12 × 10⁻⁶ /℃) 끝과 벽 사이에 {g} mm 틈이 있다. {dT} ℃ 데우면 생기는 열응력은 몇 MPa인가?',
  def: { L: 2, g: 0.3, dT: 50 }, vary: { L: [1, 4, 0.5], g: [0.1, 0.4, 0.05], dT: [40, 80, 5] }, ans: ['200000*(12e-6*L*1000*dT-g)/(L*1000)', 'MPa'],
  traps: [['200000*12e-6*dT', '틈을 무시했어요'], ['200000*(12e-6*L*1000*dT+g)/(L*1000)', '틈을 더했어요'], ['200000*(12e-6*L*1000*dT-g)/L', '변형률을 낼 때 길이를 m로 나눴어요']],
  key: '틈만큼은 자유롭게 늘고, 나머지(αLΔT − 틈)만 막힌다 → σ = E × (막힌 늘음)/L.', given: [['L', '{L} m'], ['틈', '{g} mm'], ['ΔT', '{dT} ℃']], find: 'σ',
  steps: [['자유 늘음', '12 × 10⁻⁶ × {=L*1000} × {dT}', '= {=12e-6*L*1000*dT} mm'], ['막힌 몫', '{=12e-6*L*1000*dT} − {g}', '= {=12e-6*L*1000*dT-g} mm'], ['σ', '200000 × {=12e-6*L*1000*dT-g} ÷ {=L*1000}', '= {=200000*(12e-6*L*1000*dT-g)/(L*1000)} MPa']] });
// ── indeterminate-bar
T({ part: '1-2', unit: 'indeterminate-bar', subj: '재료역학', q: '단면적 {A1} mm²인 강관 안에 단면적 {A2} mm²인 강봉을 넣고(같은 재료·길이) 함께 {P} kN으로 누른다. 강봉이 받는 힘은 몇 kN인가?',
  def: { A1: 600, A2: 200, P: 80 }, vary: { A1: [600, 1200, 50], A2: [100, 250, 25], P: [20, 200, 10] }, ans: ['P*A2/(A1+A2)', 'kN'],
  traps: [['P/2', '반씩 나눈다고 봤어요'], ['P*A1/(A1+A2)', '강관 몫을 구했어요'], ['P*A2/A1', '합이 아니라 상대 넓이로 나눴어요']],
  key: '같이 줄어드니(δ 같음) 같은 재료면 힘은 넓이에 비례해 나뉜다.', given: [['강관', '{A1} mm²'], ['강봉', '{A2} mm²'], ['P', '{P} kN']], find: '강봉의 힘',
  steps: [['넓이 비', '{A2} ÷ ({A1} + {A2})', '= {=A2/(A1+A2)}'], ['나눈 몫', '{P} × {=A2/(A1+A2)}', '= {=P*A2/(A1+A2)} kN']] });
T({ part: '1-2', unit: 'indeterminate-bar', subj: '재료역학', q: '양 끝이 고정된 봉의 왼쪽 끝에서 {a} m 지점에 {P} kN을 가했다. 봉 전체 길이가 {L} m라면 오른쪽 벽의 반력은 몇 kN인가?',
  def: { a: 1, P: 30, L: 3 }, vary: { a: [0.5, 1, 0.25], P: [10, 120, 5], L: [2.5, 5, 0.5] }, ans: ['P*a/L', 'kN'],
  traps: [['P*(L-a)/L', '왼쪽 벽 반력을 구했어요'], ['P/2', '반씩 나눴어요'], ['P*L/a', '뒤집었어요']],
  key: '양 끝 고정봉: 하중에 가까운 쪽 벽이 더 많이 받는다 — R오른쪽 = P·a/L.', given: [['a', '{a} m'], ['L', '{L} m'], ['P', '{P} kN']], find: 'R오른쪽',
  steps: [['비례', '{P} × {a} ÷ {L}', '= {=P*a/L} kN']] });
T({ part: '1-2', unit: 'indeterminate-bar', subj: '재료역학', q: '같은 길이·같은 하중을 받는 강봉(E = 200 GPa)과 알루미늄봉(E = 70 GPa)이 같은 단면적으로 나란히 묶여 함께 늘어난다. 강봉의 응력은 알루미늄봉 응력의 몇 배인가?',
  def: { k: 1 }, vary: { k: [1, 1, 1] }, ans: ['200/70', '배'],
  traps: [['70/200', '거꾸로 나눴어요'], ['1', '같은 힘이 걸린다고 봤어요'], ['(200/70)**2', '제곱했어요']],
  key: '함께 늘어나면 변형률이 같다 → σ = Eε는 E에 비례.', given: [['E 강', '200 GPa'], ['E 알루미늄', '70 GPa']], find: '응력 비',
  steps: [['같은 ε', 'σ강/σ알 = E강/E알', ''], ['비', '200 ÷ 70', '≈ {=200/70}배']] });
// ── strain-energy
T({ part: '1-2', unit: 'strain-energy', subj: '재료역학', q: '봉에 {P} kN을 천천히 걸었더니 {d} mm 늘어났다. 저장된 변형에너지는 몇 J인가?',
  def: { P: 20, d: 0.5 }, vary: { P: [2, 80, 2], d: [0.1, 2, 0.05] }, ans: ['P*1000*d/1000/2', 'J'],
  traps: [['P*1000*d/1000', '½을 빼먹었어요'], ['P*d/1000/2', 'kN을 N으로 바꾸지 않았어요(kN·m는 kJ)'], ['P*1000*d/2', 'mm를 m로 바꾸지 않았어요']],
  key: '천천히 걸면 U = ½Pδ (힘-늘음 삼각형 넓이). J = N·m.', given: [['P', '{P} kN = {=P*1000} N'], ['δ', '{d} mm = {=d/1000} m']], find: 'U [J]',
  steps: [['½Pδ', '½ × {=P*1000} × {=d/1000}', '= {=P*1000*d/1000/2} J']] });
T({ part: '1-2', unit: 'strain-energy', subj: '재료역학', q: '응력 {s} MPa가 걸린 강재(E = 200 GPa)의 단위 부피당 변형에너지는 몇 kJ/m³인가? (u = σ²/2E, MPa = MJ/m³)',
  def: { s: 200 }, vary: { s: [50, 300, 10] }, ans: ['s*s/(2*200000)*1000', 'kJ/m³'],
  traps: [['s*s/200000*1000', '2를 빼먹었어요'], ['s/(2*200000)*1000', '응력을 제곱하지 않았어요'], ['s*s/(2*200)*1000', 'GPa를 MPa로 바꾸지 않았어요']],
  key: 'u = σ²/(2E). MPa²/MPa = MPa = MJ/m³.', given: [['σ', '{s} MPa'], ['E', '200000 MPa']], find: 'u',
  steps: [['σ²', '{s}²', '= {=s*s}'], ['÷ 2E', '{=s*s} ÷ 400000', '= {=s*s/400000} MJ/m³'], ['kJ로', '× 1000', '= {=s*s/(2*200000)*1000} kJ/m³']] });
T({ part: '1-2', unit: 'strain-energy', subj: '재료역학', q: '봉에 하중을 갑자기(한꺼번에) 걸면 생기는 최대 응력은 같은 하중을 천천히 걸 때({s} MPa)의 몇 MPa인가?',
  def: { s: 60 }, vary: { s: [20, 150, 5] }, ans: ['2*s', 'MPa'],
  traps: [['s', '갑작스런 하중도 같다고 봤어요'], ['4*s', '네 배로 봤어요'], ['s*Math.sqrt(2)', '√2배로 봤어요']],
  key: '갑자기 건 하중(h = 0 낙하)은 정적 응력의 2배.', given: [['정적 응력', '{s} MPa']], find: '갑작스런 하중의 최대 응력',
  steps: [['충격 계수', 'h = 0이면 1 + √1 = 2', ''], ['곱하기', '2 × {s}', '= {=2*s} MPa']] });
// ── thin-vessel
T({ part: '1-2', unit: 'thin-vessel', subj: '재료역학', q: '안지름 {d} mm, 두께 {t} mm인 원통 압력용기에 내압 {p} MPa가 걸린다. 원주 방향 응력은 몇 MPa인가?',
  def: { d: 1000, t: 10, p: 2 }, vary: { d: [400, 2000, 100], t: [5, 20, 1], p: [0.5, 4, 0.1] }, ans: ['p*d/(2*t)', 'MPa'],
  traps: [['p*d/(4*t)', '축 방향(길이 방향) 응력을 구했어요'], ['p*d/t', '2로 나누지 않았어요'], ['p*d/(2*t)/1000', '단위를 또 바꿨어요']],
  key: '원주(후프) 응력 σ = pd/(2t), 축 방향은 그 절반 pd/(4t).', given: [['d', '{d} mm'], ['t', '{t} mm'], ['p', '{p} MPa']], find: '원주 응력',
  steps: [['pd/2t', '{p} × {d} ÷ (2 × {t})', '= {=p*d/(2*t)} MPa']] });
T({ part: '1-2', unit: 'thin-vessel', subj: '재료역학', q: '안지름 {d} mm 원통 용기가 내압 {p} MPa를 견뎌야 한다. 허용응력이 {sa} MPa일 때 필요한 두께는 몇 mm인가?',
  def: { d: 800, p: 1.5, sa: 100 }, vary: { d: [300, 2000, 50], p: [0.5, 4, 0.1], sa: [60, 160, 10] }, ans: ['p*d/(2*sa)', 'mm'],
  traps: [['p*d/(4*sa)', '축 방향 식으로 설계했어요(원주가 더 위험)'], ['p*d/sa', '2로 나누지 않았어요'], ['2*p*d/sa', '2로 나누지 않고 곱했어요']],
  key: '더 큰 원주 응력으로 설계: t = pd/(2σa).', given: [['d', '{d} mm'], ['p', '{p} MPa'], ['σa', '{sa} MPa']], find: 't',
  steps: [['t = pd/2σa', '{p} × {d} ÷ (2 × {sa})', '= {=p*d/(2*sa)} mm']] });
T({ part: '1-2', unit: 'thin-vessel', subj: '재료역학', q: '안지름 {d} mm, 두께 {t} mm인 구형(공 모양) 탱크에 내압 {p} MPa가 걸린다. 벽의 응력은 몇 MPa인가?',
  def: { d: 2000, t: 12, p: 1.2 }, vary: { d: [800, 4000, 100], t: [6, 30, 1], p: [0.4, 3, 0.1] }, ans: ['p*d/(4*t)', 'MPa'],
  traps: [['p*d/(2*t)', '원통의 원주 응력 식을 썼어요'], ['p*d/t', '나누는 수를 빼먹었어요'], ['p*d/(8*t)', '8로 나눴어요']],
  key: '구는 어느 방향이나 같다: σ = pd/(4t).', given: [['d', '{d} mm'], ['t', '{t} mm'], ['p', '{p} MPa']], find: 'σ',
  steps: [['pd/4t', '{p} × {d} ÷ (4 × {t})', '= {=p*d/(4*t)} MPa']] });

// ═══ 1-3 단면과 비틀림 ═══
// ── section
T({ part: '1-3', unit: 'section', subj: '재료역학', q: '폭 {b} mm, 높이 {h} mm인 직사각형 단면의 중립축에 대한 단면 2차 모멘트 I는 몇 mm⁴인가?',
  def: { b: 60, h: 120 }, vary: { b: [30, 60, 10], h: [80, 240, 10] }, ans: ['b*h**3/12', 'mm⁴'],
  traps: [['h*b**3/12', '폭과 높이를 바꿨어요(세제곱은 높이)'], ['b*h**2/6', '단면계수 Z를 구했어요'], ['b*h**3/3', '밑변 기준(12 대신 3)으로 했어요']],
  key: '직사각형 I = bh³/12 — 굽히는 방향의 길이(높이)가 세제곱.', given: [['b', '{b} mm'], ['h', '{h} mm']], find: 'I',
  steps: [['h³', '{h}³', '= {=h**3}'], ['× b ÷ 12', '', '= {=b*h**3/12} mm⁴']] });
T({ part: '1-3', unit: 'section', subj: '재료역학', q: '지름 {d} mm인 원형 단면의 단면계수 Z는 약 몇 mm³인가?',
  def: { d: 40 }, vary: { d: [10, 120, 2] }, ans: ['Math.PI*d**3/32', 'mm³'],
  traps: [['Math.PI*d**3/16', '극단면계수 Zp를 구했어요'], ['Math.PI*d**4/64', '단면 2차 모멘트 I를 구했어요'], ['Math.PI*d**2/4', '넓이를 구했어요']],
  key: '원형 Z = πd³/32, Zp = πd³/16(비틀림), I = πd⁴/64.', given: [['d', '{d} mm']], find: 'Z',
  steps: [['d³', '{d}³', '= {=d**3}'], ['× π ÷ 32', '', '≈ {=Math.PI*d**3/32} mm³']] });
T({ part: '1-3', unit: 'section', subj: '재료역학', q: '도심축에 대한 I가 {Ic} × 10⁴ mm⁴이고 넓이가 {A} mm²인 단면을, 도심에서 {d} mm 떨어진 축에 대해 계산하면 I는 몇 mm⁴인가?',
  def: { Ic: 30, A: 2000, d: 40 }, vary: { Ic: [20, 40, 5], A: [1500, 3000, 100], d: [30, 50, 5] }, ans: ['Ic*1e4+A*d*d', 'mm⁴'],
  traps: [['Ic*1e4+A*d', 'd를 제곱하지 않았어요'], ['Math.abs(Ic*1e4-A*d*d)', '평행축 정리에서 뺐어요(늘 더한다)'], ['A*d*d', '도심축 I를 빼먹었어요']],
  key: '평행축 정리: I = Ic + Ad².', given: [['Ic', '{Ic} × 10⁴ mm⁴'], ['A', '{A} mm²'], ['d', '{d} mm']], find: 'I',
  steps: [['Ad²', '{A} × {d}²', '= {=A*d*d} mm⁴ = {=A*d*d/1e4} × 10⁴'], ['더하기', '{=Ic*1e4} + {=A*d*d}', '= {=Ic*1e4+A*d*d} mm⁴']] });
// ── torsion
T({ part: '1-3', unit: 'torsion', subj: '재료역학', q: '지름 {d} mm인 축이 토크 {T} N·m를 받는다. 최대 전단응력은 약 몇 MPa인가?',
  def: { d: 50, T: 1000 }, vary: { d: [20, 100, 2], T: [100, 5000, 100] }, ans: ['16*T*1000/(Math.PI*d**3)', 'MPa'],
  traps: [['16*T/(Math.PI*d**3)', 'N·m를 N·mm로 바꾸지 않았어요'], ['32*T*1000/(Math.PI*d**3)', '굽힘 식의 32를 썼어요'], ['16*T*1000/(Math.PI*d**2)', '지름을 세제곱하지 않았어요']],
  key: 'τ = T/Zp = 16T/(πd³). T는 N·mm로.', given: [['d', '{d} mm'], ['T', '{T} N·m = {=T*1000} N·mm']], find: 'τ',
  steps: [['단위', '{T} N·m', '= {=T*1000} N·mm'], ['16T/πd³', '16 × {=T*1000} ÷ (π × {d}³)', '≈ {=16*T*1000/(Math.PI*d**3)} MPa']] });
T({ part: '1-3', unit: 'torsion', subj: '재료역학', q: '{P} kW를 {N} rpm으로 전달하는 축의 토크는 약 몇 N·m인가?',
  def: { P: 10, N: 1000 }, vary: { P: [2, 100, 2], N: [300, 3600, 100] }, ans: ['60*P*1000/(2*Math.PI*N)', 'N·m'],
  traps: [['P*1000/N', '2π/60을 빼먹었어요'], ['60*P/(2*Math.PI*N)', 'kW를 W로 바꾸지 않았어요'], ['2*Math.PI*N*P*1000/60', '토크 대신 곱해 버렸어요']],
  key: 'P = Tω → T = P/ω = 60P/(2πN), P는 W.', given: [['P', '{P} kW = {=P*1000} W'], ['N', '{N} rpm']], find: 'T',
  steps: [['ω', '2π × {N} ÷ 60', '≈ {=2*Math.PI*N/60} rad/s'], ['T = P/ω', '{=P*1000} ÷ {=2*Math.PI*N/60}', '≈ {=60*P*1000/(2*Math.PI*N)} N·m']] });
T({ part: '1-3', unit: 'torsion', subj: '재료역학', q: '토크 {T} N·m를 받는 지름 {d} mm, 길이 {L} m의 축(G = 80 GPa)의 비틀림각은 약 몇 rad인가?',
  def: { T: 500, d: 40, L: 1 }, vary: { T: [100, 2000, 50], d: [25, 80, 5], L: [0.5, 3, 0.5] }, ans: ['T*1000*L*1000/(80000*Math.PI*d**4/32)', 'rad'],
  traps: [['T*1000*L*1000/(80000*Math.PI*d**4/64)', '극관성 Ip 대신 I(πd⁴/64)를 썼어요'], ['T*L/(80000*Math.PI*d**4/32)', 'N·m·m를 N·mm·mm로 바꾸지 않았어요'], ['T*1000*L*1000/(80*Math.PI*d**4/32)', 'GPa를 MPa로 바꾸지 않았어요']],
  key: 'θ = TL/(GIp), Ip = πd⁴/32. N·mm·MPa로 맞춘다.', given: [['T', '{=T*1000} N·mm'], ['L', '{=L*1000} mm'], ['d', '{d} mm'], ['G', '80000 MPa']], find: 'θ [rad]',
  steps: [['Ip', 'π × {d}⁴ ÷ 32', '≈ {=Math.PI*d**4/32} mm⁴'], ['θ', '{=T*1000} × {=L*1000} ÷ (80000 × {=Math.PI*d**4/32})', '≈ {=T*1000*L*1000/(80000*Math.PI*d**4/32)} rad']] });

// ═══ 1-4 보와 반력 ═══
// ── beam-reaction
T({ part: '1-4', unit: 'beam-reaction', subj: '재료역학', q: '길이 {L} m 단순보의 왼쪽 받침에서 {a} m 지점에 {P} kN이 걸린다. 왼쪽 받침의 반력은 몇 kN인가?',
  def: { L: 6, a: 2, P: 12 }, vary: { L: [6, 10, 1], a: [1, 2.5, 0.5], P: [4, 60, 2] }, ans: ['P*(L-a)/L', 'kN'],
  traps: [['P*a/L', '오른쪽 반력을 구했어요'], ['P/2', '반씩 나눴어요'], ['P*L/(L-a)', '뒤집었어요']],
  key: '오른쪽 받침을 축으로: R_A × L = P × (L − a).', given: [['L', '{L} m'], ['a', '{a} m'], ['P', '{P} kN']], find: 'R_A',
  steps: [['돌림 맞추기', 'R_A × {L} = {P} × {=L-a}', ''], ['R_A', '{=P*(L-a)} ÷ {L}', '= {=P*(L-a)/L} kN']] });
T({ part: '1-4', unit: 'beam-reaction', subj: '재료역학', q: '길이 {L} m 단순보 전체에 {w} kN/m의 등분포하중이 걸린다. 한쪽 받침의 반력은 몇 kN인가?',
  def: { L: 8, w: 5 }, vary: { L: [3, 12, 1], w: [1, 20, 1] }, ans: ['w*L/2', 'kN'],
  traps: [['w*L', '합력 전체를 한쪽에 다 줬어요'], ['w/2', '길이를 곱하지 않았어요'], ['w*L*L/2', '합력에 팔 길이까지 곱해 모멘트를 구했어요']],
  key: '분포하중은 합력(w × L)을 가운데에 → 좌우 대칭이면 반씩.', given: [['L', '{L} m'], ['w', '{w} kN/m']], find: 'R',
  steps: [['합력', '{w} × {L}', '= {=w*L} kN'], ['반씩', '÷ 2', '= {=w*L/2} kN']] });
T({ part: '1-4', unit: 'beam-reaction', subj: '재료역학', q: '길이 {L} m 외팔보의 자유단에 {P} kN이 걸린다. 고정단의 반력 모멘트는 몇 kN·m인가?',
  def: { L: 3, P: 8 }, vary: { L: [1.5, 6, 0.5], P: [2, 40, 1] }, ans: ['P*L', 'kN·m'],
  traps: [['P*L/2', '가운데에 걸린 것처럼 반으로 봤어요'], ['P*L*L', '길이를 두 번 곱했어요'], ['P*L/4', '단순보 공식 PL/4를 썼어요']],
  key: '외팔보 고정단은 힘도 모멘트도 받는다: M = P × L.', given: [['L', '{L} m'], ['P', '{P} kN']], find: 'M고정단',
  steps: [['M = PL', '{P} × {L}', '= {=P*L} kN·m']] });
// ── sfd-bmd
T({ part: '1-4', unit: 'sfd-bmd', subj: '재료역학', q: '길이 {L} m 단순보 중앙에 {P} kN이 걸린다. 최대 굽힘모멘트는 몇 kN·m인가?',
  def: { L: 4, P: 10 }, vary: { L: [2, 10, 0.5], P: [2, 50, 1] }, ans: ['P*L/4', 'kN·m'],
  traps: [['P*L/8', '등분포 공식(wL²/8) 꼴로 했어요'], ['P*L', '외팔보 공식을 썼어요'], ['P*L/2', '2로만 나눴어요']],
  key: '단순보 중앙 집중하중: Mmax = PL/4(중앙).', given: [['L', '{L} m'], ['P', '{P} kN']], find: 'Mmax', steps: [['PL/4', '{P} × {L} ÷ 4', '= {=P*L/4} kN·m']] });
T({ part: '1-4', unit: 'sfd-bmd', subj: '재료역학', q: '길이 {L} m 단순보 전체에 {w} kN/m 등분포하중이 걸린다. 최대 굽힘모멘트는 몇 kN·m인가?',
  def: { L: 6, w: 4 }, vary: { L: [2, 12, 1], w: [1, 20, 1] }, ans: ['w*L*L/8', 'kN·m'],
  traps: [['w*L*L/2', '외팔보 등분포 공식을 썼어요'], ['w*L/8', '길이를 한 번만 곱했어요'], ['w*L*L/4', '집중하중 공식(÷4)을 썼어요']],
  key: '단순보 등분포: Mmax = wL²/8(중앙).', given: [['L', '{L} m'], ['w', '{w} kN/m']], find: 'Mmax',
  steps: [['L²', '{L}²', '= {=L*L}'], ['× w ÷ 8', '', '= {=w*L*L/8} kN·m']] });
T({ part: '1-4', unit: 'sfd-bmd', subj: '재료역학', q: '길이 {L} m 외팔보 전체에 {w} kN/m 등분포하중이 걸린다. 고정단의 최대 굽힘모멘트는 몇 kN·m인가?',
  def: { L: 3, w: 6 }, vary: { L: [2.5, 5, 0.5], w: [1, 20, 1] }, ans: ['w*L*L/2', 'kN·m'],
  traps: [['w*L*L/8', '단순보 등분포 공식을 썼어요'], ['w*L', '합력(힘)만 구했어요'], ['w*L*L', '합력이 끝에 걸린 것처럼 봤어요']],
  key: '외팔보 등분포: 합력 wL이 가운데(L/2)에 → M = wL²/2.', given: [['L', '{L} m'], ['w', '{w} kN/m']], find: 'Mmax',
  steps: [['합력', '{w} × {L}', '= {=w*L} kN'], ['× 팔(L/2)', '× {=L/2}', '= {=w*L*L/2} kN·m']] });

// ═══ 1-5 굽힘·처짐 ═══
// ── bending-stress
T({ part: '1-5', unit: 'bending-stress', subj: '재료역학', q: '단면계수 Z = {Z} × 10³ mm³인 보에 굽힘모멘트 {M} kN·m가 걸린다. 최대 굽힘응력은 몇 MPa인가?',
  def: { Z: 50, M: 5 }, vary: { Z: [10, 400, 10], M: [1, 60, 1] }, ans: ['M*1e6/(Z*1e3)', 'MPa'],
  traps: [['M*1e3/(Z*1e3)', 'kN·m를 N·m까지만 바꿨어요'], ['M/(Z*1e3)', '모멘트 단위를 안 바꿨어요'], ['M*1e6*Z*1e3', '곱했어요']],
  key: 'σ = M/Z. kN·m → N·mm는 × 10⁶.', given: [['M', '{M} kN·m = {=M*1e6} N·mm'], ['Z', '{Z} × 10³ mm³']], find: 'σ',
  steps: [['단위', '{M} kN·m', '= {=M*1e6} N·mm'], ['M/Z', '{=M*1e6} ÷ {=Z*1e3}', '= {=M*1e6/(Z*1e3)} MPa']] });
T({ part: '1-5', unit: 'bending-stress', subj: '재료역학', q: '폭 {b} mm, 높이 {h} mm 직사각형 보에 굽힘모멘트 {M} N·m가 걸린다. 최대 굽힘응력은 몇 MPa인가?',
  def: { b: 40, h: 80, M: 2000 }, vary: { b: [20, 60, 10], h: [80, 200, 10], M: [200, 8000, 100] }, ans: ['M*1000/(b*h*h/6)', 'MPa'],
  traps: [['M*1000/(b*b*h/6)', '폭을 제곱했어요(높이를 제곱해야)'], ['M*1000/(b*h**3/12)', 'Z 대신 I로 나눴어요'], ['M/(b*h*h/6)', 'N·m를 N·mm로 바꾸지 않았어요']],
  key: '직사각형 Z = bh²/6, σ = M/Z.', given: [['b', '{b} mm'], ['h', '{h} mm'], ['M', '{=M*1000} N·mm']], find: 'σ',
  steps: [['Z', '{b} × {h}² ÷ 6', '= {=b*h*h/6} mm³'], ['M/Z', '{=M*1000} ÷ {=b*h*h/6}', '= {=M*1000/(b*h*h/6)} MPa']] });
T({ part: '1-5', unit: 'bending-stress', subj: '재료역학', q: '지름 {d} mm 원형 축이 허용 굽힘응력 {sa} MPa까지 견딘다. 견딜 수 있는 굽힘모멘트는 약 몇 N·m인가?',
  def: { d: 50, sa: 80 }, vary: { d: [20, 120, 5], sa: [40, 160, 10] }, ans: ['sa*Math.PI*d**3/32/1000', 'N·m'],
  traps: [['sa*Math.PI*d**3/32', 'N·mm를 N·m로 바꾸지 않았어요'], ['sa*Math.PI*d**3/16/1000', '비틀림의 Zp(÷16)를 썼어요'], ['sa*Math.PI*d*d/4/1000', '넓이를 곱했어요']],
  key: 'M = σa × Z, 원형 Z = πd³/32.', given: [['d', '{d} mm'], ['σa', '{sa} MPa']], find: 'M [N·m]',
  steps: [['Z', 'π × {d}³ ÷ 32', '≈ {=Math.PI*d**3/32} mm³'], ['M', '{sa} × Z', '≈ {=sa*Math.PI*d**3/32} N·mm'], ['N·m로', '÷ 1000', '≈ {=sa*Math.PI*d**3/32/1000} N·m']] });
// ── beam-shear
T({ part: '1-5', unit: 'beam-shear', subj: '재료역학', q: '폭 {b} mm, 높이 {h} mm 직사각형 보에 전단력 {V} kN이 걸린다. 최대 전단응력은 몇 MPa인가?',
  def: { b: 50, h: 100, V: 20 }, vary: { b: [20, 120, 10], h: [40, 240, 10], V: [2, 80, 2] }, ans: ['1.5*V*1000/(b*h)', 'MPa'],
  traps: [['V*1000/(b*h)', '평균 전단응력에서 멈췄어요(1.5배 빠짐)'], ['4/3*V*1000/(b*h)', '원형 단면 계수(4/3)를 썼어요'], ['1.5*V/(b*h)', 'kN을 N으로 바꾸지 않았어요']],
  key: '직사각형 τmax = 1.5 × V/A(중립축).', given: [['b × h', '{b} × {h} mm'], ['V', '{V} kN']], find: 'τmax',
  steps: [['평균', '{=V*1000} ÷ {=b*h}', '= {=V*1000/(b*h)} MPa'], ['× 1.5', '', '= {=1.5*V*1000/(b*h)} MPa']] });
T({ part: '1-5', unit: 'beam-shear', subj: '재료역학', q: '지름 {d} mm 원형 보에 전단력 {V} kN이 걸린다. 최대 전단응력은 약 몇 MPa인가?',
  def: { d: 40, V: 10 }, vary: { d: [20, 100, 5], V: [2, 50, 1] }, ans: ['4/3*V*1000/(Math.PI*d*d/4)', 'MPa'],
  traps: [['V*1000/(Math.PI*d*d/4)', '평균에서 멈췄어요'], ['1.5*V*1000/(Math.PI*d*d/4)', '직사각형 계수(1.5)를 썼어요'], ['4/3*V*1000/(Math.PI*d*d)', '넓이에서 4로 나누지 않았어요']],
  key: '원형 τmax = (4/3) × V/A.', given: [['d', '{d} mm'], ['V', '{V} kN']], find: 'τmax',
  steps: [['A', 'π × {d}² ÷ 4', '≈ {=Math.PI*d*d/4} mm²'], ['평균 × 4/3', '{=V*1000} ÷ A × 4/3', '≈ {=4/3*V*1000/(Math.PI*d*d/4)} MPa']] });
T({ part: '1-5', unit: 'beam-shear', subj: '재료역학', q: '직사각형 보의 최대 전단응력이 {t} MPa였다. 같은 단면의 평균 전단응력은 몇 MPa인가?',
  def: { t: 6 }, vary: { t: [1, 30, 0.5] }, ans: ['t/1.5', 'MPa'],
  traps: [['t*1.5', '1.5를 곱했어요'], ['t*3/4', '원형 계수의 역수를 썼어요'], ['t/2', '2로 나눴어요']],
  key: 'τmax = 1.5 τ평균 → τ평균 = τmax/1.5.', given: [['τmax', '{t} MPa']], find: 'τ평균', steps: [['÷ 1.5', '{t} ÷ 1.5', '= {=t/1.5} MPa']] });
// ── deflection
T({ part: '1-5', unit: 'deflection', subj: '재료역학', q: '길이 {L} m 외팔보 끝에 {P} kN이 걸린다. EI = {EI} kN·m²일 때 끝의 처짐은 몇 mm인가?',
  def: { L: 2, P: 5, EI: 2000 }, vary: { L: [2, 4, 0.5], P: [1, 20, 1], EI: [500, 8000, 100] }, ans: ['P*L**3/(3*EI)*1000', 'mm'],
  traps: [['P*L**3/(48*EI)*1000', '단순보 중앙 공식(÷48)을 썼어요'], ['P*L**2/(2*EI)*1000', '처짐각 공식을 썼어요'], ['P*L**3/(3*EI)', 'm를 mm로 바꾸지 않았어요']],
  key: '외팔보 끝 집중: δ = PL³/(3EI). kN·m 단위면 답이 m → × 1000.', given: [['L', '{L} m'], ['P', '{P} kN'], ['EI', '{EI} kN·m²']], find: 'δ [mm]',
  steps: [['PL³', '{P} × {L}³', '= {=P*L**3}'], ['÷ 3EI', '÷ {=3*EI}', '= {=P*L**3/(3*EI)} m'], ['mm로', '× 1000', '= {=P*L**3/(3*EI)*1000} mm']] });
T({ part: '1-5', unit: 'deflection', subj: '재료역학', q: '길이 {L} m 단순보 중앙에 {P} kN이 걸린다. EI = {EI} kN·m²일 때 중앙 처짐은 몇 mm인가?',
  def: { L: 4, P: 12, EI: 4000 }, vary: { L: [2, 8, 0.5], P: [2, 50, 2], EI: [1000, 10000, 500] }, ans: ['P*L**3/(48*EI)*1000', 'mm'],
  traps: [['P*L**3/(3*EI)*1000', '외팔보 공식을 썼어요'], ['5*P*L**3/(384*EI)*1000', '등분포 공식을 썼어요'], ['P*L**3/(48*EI)', 'm를 mm로 바꾸지 않았어요']],
  key: '단순보 중앙 집중: δ = PL³/(48EI).', given: [['L', '{L} m'], ['P', '{P} kN'], ['EI', '{EI} kN·m²']], find: 'δ',
  steps: [['PL³', '{P} × {L}³', '= {=P*L**3}'], ['÷ 48EI', '÷ {=48*EI}', '= {=P*L**3/(48*EI)} m'], ['mm로', '× 1000', '= {=P*L**3/(48*EI)*1000} mm']] });
T({ part: '1-5', unit: 'deflection', subj: '재료역학', q: '보의 길이만 {k}배로 늘리고 나머지는 그대로 두면, 같은 하중에서 처짐은 몇 배가 되는가? (집중하중)',
  def: { k: 2 }, vary: { k: [1.5, 3, 0.5] }, ans: ['k**3', '배'],
  traps: [['k', '길이에 그냥 비례한다고 봤어요'], ['k**2', '제곱으로 봤어요(처짐각)'], ['k**4', '등분포처럼 4제곱으로 봤어요']],
  key: '집중하중 처짐 ∝ L³ (등분포는 L⁴).', given: [['길이', '{k}배']], find: '처짐 배수', steps: [['L³', '{k}³', '= {=k**3}배']] });
// ── indeterminate-beam
T({ part: '1-5', unit: 'indeterminate-beam', subj: '재료역학', q: '한쪽 끝 고정, 다른 끝 단순지지인 길이 {L} m 보에 {w} kN/m 등분포하중이 걸린다. 단순지지 끝의 반력은 몇 kN인가?',
  def: { L: 8, w: 3 }, vary: { L: [2, 12, 1], w: [1, 20, 1] }, ans: ['3*w*L/8', 'kN'],
  traps: [['w*L/2', '단순보처럼 반씩 나눴어요'], ['5*w*L/8', '고정단 반력(5wL/8)을 구했어요'], ['w*L/8', '3을 빼먹었어요']],
  key: '일단 고정·타단 지지 + 등분포: 지지단 R = 3wL/8, 고정단 5wL/8.', given: [['L', '{L} m'], ['w', '{w} kN/m']], find: '지지단 반력',
  steps: [['3wL/8', '3 × {w} × {L} ÷ 8', '= {=3*w*L/8} kN']] });
T({ part: '1-5', unit: 'indeterminate-beam', subj: '재료역학', q: '양 끝이 고정된 길이 {L} m 보 중앙에 {P} kN이 걸린다. 고정단의 굽힘모멘트 크기는 몇 kN·m인가?',
  def: { L: 4, P: 16 }, vary: { L: [2, 10, 0.5], P: [2, 60, 2] }, ans: ['P*L/8', 'kN·m'],
  traps: [['P*L/4', '단순보 공식을 썼어요'], ['P*L/2', '반 길이를 곱했어요'], ['P*L/12', '등분포 고정단 공식(wL²/12) 꼴로 했어요']],
  key: '양단 고정 중앙 집중: 끝 모멘트 = 중앙 모멘트 = PL/8.', given: [['L', '{L} m'], ['P', '{P} kN']], find: 'M끝', steps: [['PL/8', '{P} × {L} ÷ 8', '= {=P*L/8} kN·m']] });
T({ part: '1-5', unit: 'indeterminate-beam', subj: '재료역학', q: '양 끝 고정보 중앙 집중하중의 처짐은 같은 길이 단순보(중앙 집중) 처짐의 몇 배인가?',
  def: { k: 1 }, vary: { k: [1, 1, 1] }, ans: ['48/192', '배'],
  traps: [['192/48', '거꾸로 나눴어요'], ['1', '같다고 봤어요'], ['0.5', '절반으로 봤어요']],
  key: '단순보 δ = PL³/48EI, 양단 고정 δ = PL³/192EI → 1/4.', given: [['단순보', 'PL³/48EI'], ['양단 고정', 'PL³/192EI']], find: '비',
  steps: [['비', '(1/192) ÷ (1/48)', '= 48/192 = {=48/192}']] });

// ═══ 1-6 조합응력·좌굴 ═══
// ── combined-stress
T({ part: '1-6', unit: 'combined-stress', subj: '재료역학', q: 'σx = {sx} MPa, σy = 0, τxy = {t} MPa인 평면응력에서 최대 주응력은 약 몇 MPa인가?',
  def: { sx: 80, t: 30 }, vary: { sx: [60, 200, 10], t: [10, 80, 5] }, ans: ['sx/2+Math.sqrt((sx/2)**2+t*t)', 'MPa'],
  traps: [['sx+t', '그냥 더했어요'], ['Math.sqrt((sx/2)**2+t*t)', '반지름(최대 전단응력)만 구했어요'], ['sx/2+t', '√ 없이 τ만 더했어요']],
  key: 'σ₁ = (σx + σy)/2 + √(((σx − σy)/2)² + τ²) — 모어원 중심 + 반지름.', given: [['σx', '{sx} MPa'], ['σy', '0'], ['τ', '{t} MPa']], find: 'σ₁',
  steps: [['중심', '{sx} ÷ 2', '= {=sx/2}'], ['반지름', '√({=sx/2}² + {t}²)', '≈ {=Math.sqrt((sx/2)**2+t*t)}'], ['더하기', '', '≈ {=sx/2+Math.sqrt((sx/2)**2+t*t)} MPa']] });
T({ part: '1-6', unit: 'combined-stress', subj: '재료역학', q: '축에 굽힘모멘트 M = {M} N·m와 토크 T = {T} N·m가 함께 걸린다. 상당 비틀림모멘트 Te는 몇 N·m인가?',
  def: { M: 300, T: 600 }, vary: { M: [100, 1000, 50], T: [500, 2000, 50] }, ans: ['Math.sqrt(M*M+T*T)', 'N·m'],
  traps: [['M+T', '그냥 더했어요'], ['(M+Math.sqrt(M*M+T*T))/2', '상당 굽힘모멘트 Me를 구했어요'], ['M*M+T*T', '제곱근을 씌우지 않았어요']],
  key: 'Te = √(M² + T²), Me = (M + Te)/2.', given: [['M', '{M} N·m'], ['T', '{T} N·m']], find: 'Te',
  steps: [['제곱의 합', '{M}² + {T}²', '= {=M*M+T*T}'], ['√', '', '= {=Math.sqrt(M*M+T*T)} N·m']] });
T({ part: '1-6', unit: 'combined-stress', subj: '재료역학', q: '단면적 {A} mm², 단면계수 {Z} mm³인 기둥에 압축력 {P} kN과 굽힘모멘트 {M} N·m가 함께 걸린다. 압축 쪽 최대 응력의 크기는 몇 MPa인가?',
  def: { A: 2000, Z: 40000, P: 20, M: 2000 }, vary: { A: [2000, 5000, 250], Z: [20000, 40000, 5000], P: [10, 40, 5], M: [1500, 3000, 100] }, ans: ['P*1000/A+M*1000/Z', 'MPa'],
  traps: [['P*1000/A', '굽힘을 빼먹었어요'], ['Math.abs(P*1000/A-M*1000/Z)', '압축 쪽인데 굽힘응력을 뺐어요'], ['P/A+M*1000/Z', 'kN을 N으로 바꾸지 않았어요']],
  key: '축력 + 굽힘: σ = P/A ± M/Z, 압축 쪽은 둘이 더해진다.', given: [['P/A', '{=P*1000} ÷ {A}'], ['M/Z', '{=M*1000} ÷ {Z}']], find: '압축 쪽 최대 응력',
  steps: [['P/A', '{=P*1000} ÷ {A}', '= {=P*1000/A} MPa'], ['M/Z', '{=M*1000} ÷ {Z}', '= {=M*1000/Z} MPa'], ['더하기', '', '= {=P*1000/A+M*1000/Z} MPa']] });
// ── buckling
T({ part: '1-6', unit: 'buckling', subj: '재료역학', q: '양 끝이 핀으로 지지된 길이 {L} m 기둥(E = 200 GPa, I = {I} × 10⁴ mm⁴)의 오일러 좌굴하중은 약 몇 kN인가?',
  def: { L: 2, I: 50 }, vary: { L: [1, 5, 0.5], I: [10, 400, 10] }, ans: ['Math.PI**2*200000*I*1e4/(L*1000)**2/1000', 'kN'],
  traps: [['Math.PI**2*200000*I*1e4/(L*1000)**2/4/1000', '일단 고정·자유(n = 1/4)로 봤어요'], ['Math.PI**2*200000*I*1e4/(L*1000)/1000', '길이를 제곱하지 않았어요'], ['Math.PI**2*200*I*1e4/(L*1000)**2/1000', 'GPa를 MPa로 바꾸지 않았어요']],
  key: 'Pcr = nπ²EI/L², 양단 핀 n = 1. N·mm·MPa로 맞추면 N.', given: [['L', '{=L*1000} mm'], ['I', '{=I*1e4} mm⁴'], ['E', '200000 MPa']], find: 'Pcr',
  steps: [['π²EI', 'π² × 200000 × {=I*1e4}', '≈ {=Math.PI**2*200000*I*1e4}'], ['÷ L²', '÷ {=(L*1000)**2}', '≈ {=Math.PI**2*200000*I*1e4/(L*1000)**2} N'], ['kN', '÷ 1000', '≈ {=Math.PI**2*200000*I*1e4/(L*1000)**2/1000} kN']] });
T({ part: '1-6', unit: 'buckling', subj: '재료역학', q: '같은 기둥의 끝 조건을 「양 끝 핀」에서 「양 끝 고정」으로 바꾸면 좌굴하중은 몇 배가 되는가?',
  def: { k: 1 }, vary: { k: [1, 1, 1] }, ans: ['4', '배'],
  traps: [['2', '일단 고정·일단 핀(n = 2)으로 봤어요'], ['0.25', '일단 고정·자유(n = 1/4)로 봤어요'], ['16', '네 배를 또 제곱했어요']],
  key: '끝 조건 계수 n: 양단 핀 1, 일단 고정 자유 1/4, 일단 고정 핀 2, 양단 고정 4.', given: [['핀-핀', 'n = 1'], ['고정-고정', 'n = 4']], find: '배수',
  steps: [['n 비', '4 ÷ 1', '= 4배']] });
T({ part: '1-6', unit: 'buckling', subj: '재료역학', q: '단면 2차 모멘트 I = {I} × 10⁴ mm⁴, 단면적 A = {A} mm²인 기둥의 길이가 {L} m다. 세장비 λ는 약 얼마인가?',
  def: { I: 80, A: 2000, L: 3 }, vary: { I: [20, 300, 10], A: [800, 5000, 200], L: [1, 6, 0.5] }, ans: ['L*1000/Math.sqrt(I*1e4/A)', ''],
  traps: [['L*1000/(I*1e4/A)', '회전반지름에서 제곱근을 빼먹었어요'], ['L/Math.sqrt(I*1e4/A)', '길이를 mm로 바꾸지 않았어요'], ['Math.sqrt(I*1e4/A)/(L*1000)', '뒤집었어요']],
  key: '회전반지름 k = √(I/A), 세장비 λ = L/k.', given: [['I', '{=I*1e4} mm⁴'], ['A', '{A} mm²'], ['L', '{=L*1000} mm']], find: 'λ',
  steps: [['k', '√({=I*1e4} ÷ {A})', '≈ {=Math.sqrt(I*1e4/A)} mm'], ['λ = L/k', '{=L*1000} ÷ k', '≈ {=L*1000/Math.sqrt(I*1e4/A)}']] });

// ═══════════ 1부 · 기계열역학 ═══════════
// ═══ 2-1 일·열·1법칙 ═══
// ── work-heat
T({ part: '2-1', unit: 'work-heat', subj: '기계열역학', q: '압력 {p} kPa를 유지하며 기체의 부피가 {V1} m³에서 {V2} m³로 늘었다. 기체가 한 일은 몇 kJ인가?',
  def: { p: 200, V1: 0.1, V2: 0.4 }, vary: { p: [100, 800, 50], V1: [0.05, 0.2, 0.05], V2: [0.3, 1, 0.05] }, ans: ['p*(V2-V1)', 'kJ'],
  traps: [['p*V2', '처음 부피를 빼지 않았어요'], ['p*(V2-V1)*1000', 'kPa·m³(= kJ)를 또 1000배 했어요'], ['p*(V2+V1)', '부피를 더했어요']],
  key: '정압 경계일 W = pΔV, kPa × m³ = kJ.', given: [['p', '{p} kPa'], ['V₁ → V₂', '{V1} → {V2} m³']], find: 'W',
  steps: [['ΔV', '{V2} − {V1}', '= {=V2-V1} m³'], ['pΔV', '{p} × {=V2-V1}', '= {=p*(V2-V1)} kJ']] });
T({ part: '2-1', unit: 'work-heat', subj: '기계열역학', q: 'p-V 선도에서 기체가 ({V1} m³, {p1} kPa)에서 ({V2} m³, {p2} kPa)로 직선을 따라 팽창했다. 한 일은 몇 kJ인가?',
  def: { V1: 0.2, p1: 300, V2: 0.6, p2: 100 }, vary: { V1: [0.1, 0.3, 0.05], p1: [300, 600, 50], V2: [0.5, 1, 0.1], p2: [100, 250, 50] }, ans: ['(p1+p2)/2*(V2-V1)', 'kJ'],
  traps: [['p1*(V2-V1)', '처음 압력만 썼어요(직사각형)'], ['p2*(V2-V1)', '나중 압력만 썼어요'], ['(p1+p2)*(V2-V1)', '두 압력을 더하고 2로 나누지 않았어요']],
  key: '경계일 = p-V 선 아래 넓이 — 직선이면 사다리꼴.', given: [['1', '{V1} m³, {p1} kPa'], ['2', '{V2} m³, {p2} kPa']], find: 'W',
  steps: [['평균 압력', '({p1} + {p2}) ÷ 2', '= {=(p1+p2)/2} kPa'], ['× ΔV', '× {=V2-V1}', '= {=(p1+p2)/2*(V2-V1)} kJ']] });
T({ part: '2-1', unit: 'work-heat', subj: '기계열역학', q: '피스톤 지름 {d} mm인 실린더에서 압력 {p} kPa로 피스톤을 {s} mm 밀었다. 기체가 한 일은 몇 J인가?',
  def: { d: 100, p: 500, s: 50 }, vary: { d: [50, 200, 10], p: [100, 1000, 50], s: [20, 200, 10] }, ans: ['p*1000*Math.PI*(d/1000)**2/4*s/1000', 'J'],
  traps: [['p*1000*Math.PI*(d/1000)**2*s/1000', '넓이에서 4로 나누지 않았어요'], ['p*Math.PI*(d/1000)**2/4*s/1000', 'kPa를 Pa로 바꾸지 않았어요'], ['p*1000*Math.PI*(d/2000)**2/4*s/1000', '지름을 반지름처럼 또 반으로 나눴어요']],
  key: 'W = F × s = (p × A) × s = p × ΔV. Pa·m³ = J.', given: [['d', '{d} mm'], ['p', '{p} kPa'], ['s', '{s} mm']], find: 'W [J]',
  steps: [['A', 'π × ({d}/1000)² ÷ 4', '≈ {=Math.PI*(d/1000)**2/4} m²'], ['ΔV', 'A × {=s/1000}', '≈ {=Math.PI*(d/1000)**2/4*s/1000} m³'], ['W', '{=p*1000} Pa × ΔV', '≈ {=p*1000*Math.PI*(d/1000)**2/4*s/1000} J']] });
// ── first-law
T({ part: '2-1', unit: 'first-law', subj: '기계열역학', q: '밀폐계에 열 {Q} kJ을 넣었더니 계가 밖으로 일 {W} kJ을 했다. 내부에너지는 몇 kJ 늘었는가?',
  def: { Q: 100, W: 40 }, vary: { Q: [50, 500, 10], W: [10, 45, 5] }, ans: ['Q-W', 'kJ'],
  traps: [['Q+W', '계가 한 일을 더했어요(밖으로 나간 에너지)'], ['W-Q', '부호를 거꾸로 했어요'], ['Q', '일을 빼먹었어요']],
  key: 'Q = ΔU + W → ΔU = Q − W(받은 열 +, 계가 한 일 +).', given: [['Q', '+{Q} kJ'], ['W', '+{W} kJ']], find: 'ΔU',
  steps: [['ΔU = Q − W', '{Q} − {W}', '= {=Q-W} kJ']] });
T({ part: '2-1', unit: 'first-law', subj: '기계열역학', q: '공기 {m} kg(cv = 0.718 kJ/kg·K)을 단단한 용기에서 {dT} ℃ 데웠다. 넣은 열은 몇 kJ인가?',
  def: { m: 2, dT: 50 }, vary: { m: [1.5, 10, 0.5], dT: [10, 200, 10] }, ans: ['m*0.718*dT', 'kJ'],
  traps: [['m*1.005*dT', '정압비열 cp를 썼어요(단단한 용기 = 정적)'], ['0.718*dT', '질량을 곱하지 않았어요'], ['m*0.718*(dT+273)', '온도 차에 273을 더했어요(차이는 ℃ = K)']],
  key: '단단한 용기 → 일 0 → Q = ΔU = mcvΔT.', given: [['m', '{m} kg'], ['cv', '0.718 kJ/kg·K'], ['ΔT', '{dT} K']], find: 'Q',
  steps: [['W = 0', '부피가 그대로', ''], ['Q = mcvΔT', '{m} × 0.718 × {dT}', '= {=m*0.718*dT} kJ']] });
T({ part: '2-1', unit: 'first-law', subj: '기계열역학', q: '기체가 일 {W} kJ을 받아 압축되는 동안 열 {Q} kJ을 밖으로 내보냈다. 내부에너지 변화는 몇 kJ인가?',
  def: { W: 80, Q: 30 }, vary: { W: [50, 300, 10], Q: [5, 45, 5] }, ans: ['W-Q', 'kJ'],
  traps: [['W+Q', '내보낸 열을 더했어요'], ['Q-W', '부호를 뒤집었어요'], ['-W-Q', '받은 일도 빼 버렸어요']],
  key: '받은 일은 W = −{W}, 내보낸 열은 Q = −{Q}. ΔU = Q − W.', given: [['Q', '−{Q} kJ'], ['W', '−{W} kJ']], find: 'ΔU',
  steps: [['부호', 'Q = −{Q}, W = −{W}', ''], ['ΔU', '−{Q} − (−{W})', '= {=W-Q} kJ']] });
// ── calorimetry
T({ part: '2-1', unit: 'calorimetry', subj: '기계열역학', q: '물 {m} kg(c = 4.19 kJ/kg·K)을 {t1} ℃에서 {t2} ℃까지 데우는 데 드는 열은 몇 kJ인가?',
  def: { m: 2, t1: 20, t2: 80 }, vary: { m: [1.5, 10, 0.5], t1: [5, 30, 5], t2: [50, 95, 5] }, ans: ['m*4.19*(t2-t1)', 'kJ'],
  traps: [['m*4.19*t2', '처음 온도를 빼지 않았어요'], ['4.19*(t2-t1)', '질량을 곱하지 않았어요'], ['m*1*(t2-t1)', '비열을 1로 썼어요(kcal 단위 습관)']],
  key: 'Q = mcΔt.', given: [['m', '{m} kg'], ['Δt', '{=t2-t1} K']], find: 'Q',
  steps: [['Δt', '{t2} − {t1}', '= {=t2-t1}'], ['mcΔt', '{m} × 4.19 × {=t2-t1}', '= {=m*4.19*(t2-t1)} kJ']] });
T({ part: '2-1', unit: 'calorimetry', subj: '기계열역학', q: '{t1} ℃ 물 {m1} kg과 {t2} ℃ 물 {m2} kg을 섞었다. 열 손실이 없다면 섞인 물의 온도는 몇 ℃인가?',
  def: { t1: 80, m1: 2, t2: 20, m2: 3 }, vary: { t1: [60, 95, 5], m1: [1, 2.5, 0.5], t2: [5, 30, 5], m2: [3, 6, 0.5] }, ans: ['(m1*t1+m2*t2)/(m1+m2)', '℃'],
  traps: [['(t1+t2)/2', '질량을 무시하고 평균만 냈어요'], ['(m2*t1+m1*t2)/(m1+m2)', '질량을 서로 바꿔 곱했어요'], ['(m1*t1+m2*t2)/m1', '한쪽 질량으로만 나눴어요']],
  key: '얻은 열 = 잃은 열 → 같은 물이면 질량 가중 평균.', given: [['뜨거운 물', '{m1} kg, {t1} ℃'], ['찬 물', '{m2} kg, {t2} ℃']], find: 't',
  steps: [['가중 합', '{m1} × {t1} + {m2} × {t2}', '= {=m1*t1+m2*t2}'], ['÷ 전체 질량', '÷ {=m1+m2}', '= {=(m1*t1+m2*t2)/(m1+m2)} ℃']] });
T({ part: '2-1', unit: 'calorimetry', subj: '기계열역학', q: '0 ℃ 얼음 {m} kg을 0 ℃ 물로 녹이는 데 드는 열은 몇 kJ인가? (융해잠열 334 kJ/kg)',
  def: { m: 2 }, vary: { m: [1.5, 10, 0.5] }, ans: ['m*334', 'kJ'],
  traps: [['334/m', '질량으로 나눴어요'], ['m*4.19', '비열을 곱했어요(온도는 그대로인데)'], ['0', '온도 변화가 0이라 열도 0이라고 봤어요']],
  key: '상이 바뀌는 동안 온도는 그대로 — 잠열 Q = mL.', given: [['m', '{m} kg'], ['L', '334 kJ/kg']], find: 'Q',
  steps: [['Q = mL', '{m} × 334', '= {=m*334} kJ']] });

// ═══ 2-2 이상기체·상태 변화 ═══
// ── ideal-gas
T({ part: '2-2', unit: 'ideal-gas', subj: '기계열역학', q: '부피 {V} m³ 용기 안 공기(R = 0.287 kJ/kg·K)의 압력이 {p} kPa, 온도가 {t} ℃다. 공기의 질량은 약 몇 kg인가?',
  def: { V: 1, p: 200, t: 27 }, vary: { V: [0.2, 5, 0.2], p: [100, 800, 50], t: [10, 100, 5] }, ans: ['p*V/(0.287*(t+273))', 'kg'],
  traps: [['p*V/(0.287*t)', '섭씨를 절대온도로 바꾸지 않았어요'], ['p*V/(8.314*(t+273))', '일반기체상수를 썼어요(공기 R이 아니라)'], ['p*V*0.287*(t+273)', 'RT로 나누지 않고 곱했어요']],
  key: 'pV = mRT → m = pV/(RT), T는 K.', given: [['p', '{p} kPa'], ['V', '{V} m³'], ['T', '{t} ℃ = {=t+273} K']], find: 'm',
  steps: [['T', '{t} + 273', '= {=t+273} K'], ['m', '{p} × {V} ÷ (0.287 × {=t+273})', '≈ {=p*V/(0.287*(t+273))} kg']] });
T({ part: '2-2', unit: 'ideal-gas', subj: '기계열역학', q: '분자량 {M}인 기체의 기체상수 R은 약 몇 kJ/kg·K인가? (일반기체상수 8.314 kJ/kmol·K)',
  def: { M: 32 }, vary: { M: [2, 44, 2] }, ans: ['8.314/M', 'kJ/kg·K'],
  traps: [['8.314*M', '분자량을 곱했어요'], ['M/8.314', '뒤집었어요'], ['8314/M', 'kJ를 J로 바꾼 값을 kJ로 적었어요']],
  key: 'R = R̄/M.', given: [['R̄', '8.314 kJ/kmol·K'], ['M', '{M} kg/kmol']], find: 'R', steps: [['나누기', '8.314 ÷ {M}', '≈ {=8.314/M} kJ/kg·K']] });
T({ part: '2-2', unit: 'ideal-gas', subj: '기계열역학', q: '정압비열 cp = {cp} kJ/kg·K, 기체상수 R = {R} kJ/kg·K인 기체의 비열비 k는 약 얼마인가?',
  def: { cp: 1.005, R: 0.287 }, vary: { cp: [0.9, 1.3, 0.05], R: [0.2, 0.35, 0.01] }, ans: ['cp/(cp-R)', ''],
  traps: [['cp/R', '정적비열 대신 R로 나눴어요'], ['(cp-R)/cp', '뒤집었어요(1보다 작음)'], ['cp/(cp+R)', 'cv = cp + R로 봤어요']],
  key: 'cv = cp − R, k = cp/cv.', given: [['cp', '{cp}'], ['R', '{R}']], find: 'k',
  steps: [['cv', '{cp} − {R}', '= {=cp-R}'], ['k', '{cp} ÷ {=cp-R}', '≈ {=cp/(cp-R)}']] });
// ── gas-process
T({ part: '2-2', unit: 'gas-process', subj: '기계열역학', q: '이상기체를 단열 압축해 부피를 1/{r}로 줄였다(k = 1.4). 처음 온도가 {T1} K라면 나중 온도는 약 몇 K인가?',
  def: { r: 8, T1: 300 }, vary: { r: [4, 12, 1], T1: [280, 350, 10] }, ans: ['T1*r**0.4', 'K'],
  traps: [['T1*r', '등온·이상기체 비례처럼 압축비를 그대로 곱했어요'], ['T1*r**1.4', '지수로 k를 썼어요(k − 1이어야)'], ['T1*r**(0.4/1.4)', '압력비 식의 지수(k−1)/k를 썼어요']],
  key: '단열: T₂/T₁ = (V₁/V₂)^(k−1).', given: [['V₁/V₂', '{r}'], ['T₁', '{T1} K'], ['k', '1.4']], find: 'T₂',
  steps: [['지수', 'k − 1', '= 0.4'], ['T₂', '{T1} × {r}^0.4', '≈ {=T1*r**0.4} K']] });
T({ part: '2-2', unit: 'gas-process', subj: '기계열역학', q: '이상기체 {m} kg(R = 0.287 kJ/kg·K)이 {T} K에서 등온 팽창해 부피가 {r}배가 되었다. 기체가 한 일은 약 몇 kJ인가?',
  def: { m: 1, T: 300, r: 2 }, vary: { m: [0.5, 5, 0.5], T: [280, 600, 20], r: [2, 6, 1] }, ans: ['m*0.287*T*Math.log(r)', 'kJ'],
  traps: [['m*0.287*T*r', '로그를 빼먹었어요'], ['m*0.287*T*Math.log10(r)', '자연로그 대신 상용로그를 썼어요'], ['m*0.287*T*(r-1)', '부피 차이를 곱했어요']],
  key: '등온 W = mRT ln(V₂/V₁) — 자연로그(ln).', given: [['m', '{m} kg'], ['T', '{T} K'], ['V₂/V₁', '{r}']], find: 'W',
  steps: [['mRT', '{m} × 0.287 × {T}', '= {=m*0.287*T} kJ'], ['× ln', '× ln {r} = {=Math.log(r)}', '≈ {=m*0.287*T*Math.log(r)} kJ']] });
T({ part: '2-2', unit: 'gas-process', subj: '기계열역학', q: '폴리트로픽 지수 n = {n}인 과정에서 기체가 (p₁V₁ = {a} kJ)에서 (p₂V₂ = {b} kJ)로 팽창했다. 한 일은 몇 kJ인가?',
  def: { n: 1.3, a: 300, b: 180 }, vary: { n: [1.2, 1.5, 0.1], a: [200, 600, 20], b: [100, 190, 10] }, ans: ['(a-b)/(n-1)', 'kJ'],
  traps: [['(a-b)/n', 'n − 1이 아니라 n으로 나눴어요'], ['(a-b)', '나누지 않았어요'], ['(b-a)/(n-1)', '부호를 거꾸로 했어요(팽창은 +)']],
  key: '폴리트로픽 W = (p₁V₁ − p₂V₂)/(n − 1).', given: [['p₁V₁', '{a} kJ'], ['p₂V₂', '{b} kJ'], ['n', '{n}']], find: 'W',
  steps: [['차이', '{a} − {b}', '= {=a-b}'], ['÷ (n − 1)', '÷ {=n-1}', '= {=(a-b)/(n-1)} kJ']] });

// ═══ 2-3 열린 계 ═══
// ── open-system
T({ part: '2-3', unit: 'open-system', subj: '기계열역학', q: '단열 터빈에 증기가 {m} kg/s로 들어가 엔탈피가 {h1} kJ/kg에서 {h2} kJ/kg로 떨어진다. 터빈 출력은 몇 kW인가?',
  def: { m: 5, h1: 3200, h2: 2500 }, vary: { m: [2, 20, 1], h1: [2900, 3500, 50], h2: [2100, 2700, 50] }, ans: ['m*(h1-h2)', 'kW'],
  traps: [['h1-h2', '질량유량을 곱하지 않았어요'], ['m*h1', '나가는 엔탈피를 빼지 않았어요'], ['m*(h1+h2)', '엔탈피를 더했어요']],
  key: '단열 터빈: w = h₁ − h₂, 출력 = ṁ(h₁ − h₂). kg/s × kJ/kg = kW.', given: [['ṁ', '{m} kg/s'], ['h₁', '{h1}'], ['h₂', '{h2}']], find: 'Ẇ',
  steps: [['Δh', '{h1} − {h2}', '= {=h1-h2} kJ/kg'], ['× ṁ', '× {m}', '= {=m*(h1-h2)} kW']] });
T({ part: '2-3', unit: 'open-system', subj: '기계열역학', q: '단열 노즐에서 엔탈피가 {dh} kJ/kg 줄었다. 들어올 때 속도를 무시하면 나가는 속도는 약 몇 m/s인가?',
  def: { dh: 50 }, vary: { dh: [10, 300, 10] }, ans: ['Math.sqrt(2*dh*1000)', 'm/s'],
  traps: [['Math.sqrt(2*dh)', 'kJ를 J로 바꾸지 않았어요'], ['Math.sqrt(dh*1000)', '2를 빼먹었어요'], ['2*dh*1000', '제곱근을 안 했어요']],
  key: 'Δh = v²/2 → v = √(2Δh), Δh는 J/kg.', given: [['Δh', '{dh} kJ/kg = {=dh*1000} J/kg']], find: 'v₂',
  steps: [['J/kg로', '{dh} × 1000', '= {=dh*1000}'], ['√(2Δh)', '√(2 × {=dh*1000})', '≈ {=Math.sqrt(2*dh*1000)} m/s']] });
T({ part: '2-3', unit: 'open-system', subj: '기계열역학', q: '펌프가 물(v = 0.001 m³/kg)을 {p1} kPa에서 {p2} kPa로 올린다. 유량이 {m} kg/s일 때 필요한 동력은 몇 kW인가? (가역 단열)',
  def: { p1: 100, p2: 5000, m: 10 }, vary: { p1: [200, 600, 50], p2: [3000, 15000, 500], m: [2, 50, 1] }, ans: ['m*0.001*(p2-p1)', 'kW'],
  traps: [['0.001*(p2-p1)', '유량을 곱하지 않았어요'], ['m*(p2-p1)', '비체적을 곱하지 않았어요'], ['m*0.001*p2', '들어오는 압력을 빼지 않았어요']],
  key: '펌프일 w ≈ vΔp, 동력 = ṁ·vΔp. m³/kg × kPa = kJ/kg.', given: [['v', '0.001 m³/kg'], ['Δp', '{=p2-p1} kPa'], ['ṁ', '{m} kg/s']], find: 'Ẇ',
  steps: [['w = vΔp', '0.001 × {=p2-p1}', '= {=0.001*(p2-p1)} kJ/kg'], ['× ṁ', '× {m}', '= {=m*0.001*(p2-p1)} kW']] });

// ═══ 2-4 2법칙·엔트로피 ═══
// ── second-law
T({ part: '2-4', unit: 'second-law', subj: '기계열역학', q: '{TH} ℃ 고열원과 {TL} ℃ 저열원 사이에서 도는 카르노 기관의 열효율은 약 몇 %인가?',
  def: { TH: 527, TL: 27 }, vary: { TH: [400, 900, 25], TL: [0, 60, 5] }, ans: ['(1-(TL+273)/(TH+273))*100', '%'],
  traps: [['(1-TL/TH)*100', '섭씨 그대로 나눴어요'], ['(TL+273)/(TH+273)*100', '1에서 빼지 않았어요'], ['(1-(TL+273)/(TH+273))', '%로 바꾸지 않았어요']],
  key: 'η카르노 = 1 − TL/TH, 반드시 절대온도(K).', given: [['TH', '{=TH+273} K'], ['TL', '{=TL+273} K']], find: 'η',
  steps: [['K로', '{TH} + 273, {TL} + 273', '{=TH+273} K, {=TL+273} K'], ['η', '1 − {=TL+273}/{=TH+273}', '≈ {=(1-(TL+273)/(TH+273))*100} %']] });
T({ part: '2-4', unit: 'second-law', subj: '기계열역학', q: '냉동기가 저온부에서 {QL} kW를 빼내는 데 {W} kW의 동력이 든다. 성능계수(COP)는?',
  def: { QL: 12, W: 4 }, vary: { QL: [3, 30, 1], W: [1, 2.5, 0.5] }, ans: ['QL/W', ''],
  traps: [['(QL+W)/W', '열펌프 COP를 구했어요'], ['W/QL', '뒤집었어요'], ['QL/(QL+W)', '방출열로 나눴어요']],
  key: 'COP냉동 = QL/W, COP열펌프 = QH/W = COP냉동 + 1.', given: [['QL', '{QL} kW'], ['W', '{W} kW']], find: 'COP', steps: [['QL/W', '{QL} ÷ {W}', '= {=QL/W}']] });
T({ part: '2-4', unit: 'second-law', subj: '기계열역학', q: '열기관이 고열원에서 {QH} kJ을 받아 일 {W} kJ을 한다. 저열원으로 버리는 열은 몇 kJ인가?',
  def: { QH: 500, W: 150 }, vary: { QH: [200, 1000, 50], W: [50, 150, 10] }, ans: ['QH-W', 'kJ'],
  traps: [['QH+W', '일을 더했어요'], ['W/QH*100', '효율(%)을 구했어요'], ['QH*W/(QH+W)', '엉뚱한 비례식을 세웠어요']],
  key: '에너지 보존: QH = W + QL.', given: [['QH', '{QH} kJ'], ['W', '{W} kJ']], find: 'QL', steps: [['QL = QH − W', '{QH} − {W}', '= {=QH-W} kJ']] });
// ── entropy
T({ part: '2-4', unit: 'entropy', subj: '기계열역학', q: '{T} ℃로 일정한 온도에서 계가 열 {Q} kJ을 받았다(가역). 엔트로피 변화는 약 몇 kJ/K인가?',
  def: { T: 100, Q: 746 }, vary: { T: [10, 300, 10], Q: [100, 2000, 50] }, ans: ['Q/(T+273)', 'kJ/K'],
  traps: [['Q/T', '섭씨로 나눴어요'], ['Q*(T+273)', '곱했어요'], ['(T+273)/Q', '뒤집었어요']],
  key: '가역 등온 ΔS = Q/T, T는 K.', given: [['Q', '{Q} kJ'], ['T', '{=T+273} K']], find: 'ΔS', steps: [['Q/T', '{Q} ÷ {=T+273}', '≈ {=Q/(T+273)} kJ/K']] });
T({ part: '2-4', unit: 'entropy', subj: '기계열역학', q: '물 {m} kg(c = 4.19 kJ/kg·K)을 {t1} ℃에서 {t2} ℃로 데웠다. 엔트로피 변화는 약 몇 kJ/K인가?',
  def: { m: 1, t1: 20, t2: 80 }, vary: { m: [0.5, 10, 0.5], t1: [5, 30, 5], t2: [50, 100, 5] }, ans: ['m*4.19*Math.log((t2+273)/(t1+273))', 'kJ/K'],
  traps: [['m*4.19*Math.log(t2/t1)', '섭씨 그대로 비를 냈어요'], ['m*4.19*(t2-t1)/(t1+273)', '처음 온도로만 나눴어요(Q/T)'], ['m*4.19*Math.log10((t2+273)/(t1+273))', '상용로그를 썼어요']],
  key: 'ΔS = mc ln(T₂/T₁), 절대온도로.', given: [['m', '{m} kg'], ['T₁ → T₂', '{=t1+273} → {=t2+273} K']], find: 'ΔS',
  steps: [['비', '{=t2+273} ÷ {=t1+273}', '≈ {=(t2+273)/(t1+273)}'], ['mc ln', '{m} × 4.19 × ln(…)', '≈ {=m*4.19*Math.log((t2+273)/(t1+273))} kJ/K']] });
T({ part: '2-4', unit: 'entropy', subj: '기계열역학', q: '열 {Q} kJ이 {TH} K 열원에서 {TL} K 열원으로 그냥 흘러갔다. 전체 엔트로피 생성량은 약 몇 kJ/K인가?',
  def: { Q: 1000, TH: 500, TL: 300 }, vary: { Q: [100, 3000, 100], TH: [450, 550, 50], TL: [300, 400, 10] }, ans: ['Q/TL-Q/TH', 'kJ/K'],
  traps: [['Q/TH-Q/TL', '부호를 뒤집었어요(생성량은 늘 +)'], ['Q/(TH-TL)', '온도 차로 나눴어요'], ['Q/TL', '고열원 쪽 감소를 빼먹었어요']],
  key: '받은 쪽 +Q/TL, 준 쪽 −Q/TH. 합 > 0(비가역).', given: [['Q', '{Q} kJ'], ['TH', '{TH} K'], ['TL', '{TL} K']], find: 'S생성',
  steps: [['저열원', '+{Q}/{TL}', '= {=Q/TL}'], ['고열원', '−{Q}/{TH}', '= −{=Q/TH}'], ['합', '', '≈ {=Q/TL-Q/TH} kJ/K']] });

// ═══ 2-5 가스 사이클 ═══
// ── gas-cycle
T({ part: '2-5', unit: 'gas-cycle', subj: '기계열역학', q: '압축비 {r}인 오토 사이클(k = 1.4)의 이론 열효율은 약 몇 %인가?',
  def: { r: 8 }, vary: { r: [5, 12, 0.5] }, ans: ['(1-(1/r)**0.4)*100', '%'],
  traps: [['(1-1/r)*100', '지수 k − 1을 빼먹었어요'], ['(1-(1/r)**1.4)*100', '지수로 k를 썼어요'], ['(1/r)**0.4*100', '1에서 빼지 않았어요']],
  key: '오토 η = 1 − (1/ε)^(k−1).', given: [['ε', '{r}'], ['k', '1.4']], find: 'η',
  steps: [['(1/ε)^0.4', '(1/{r})^0.4', '≈ {=(1/r)**0.4}'], ['1 − …', '', '≈ {=(1-(1/r)**0.4)*100} %']] });
T({ part: '2-5', unit: 'gas-cycle', subj: '기계열역학', q: '압력비 {rp}인 브레이턴 사이클(k = 1.4)의 이론 열효율은 약 몇 %인가?',
  def: { rp: 10 }, vary: { rp: [4, 20, 1] }, ans: ['(1-(1/rp)**(0.4/1.4))*100', '%'],
  traps: [['(1-(1/rp)**0.4)*100', '부피비 지수(k − 1)를 썼어요 — 압력비는 (k−1)/k'], ['(1-1/rp)*100', '지수를 빼먹었어요'], ['(1/rp)**(0.4/1.4)*100', '1에서 빼지 않았어요']],
  key: '브레이턴 η = 1 − (1/rp)^((k−1)/k).', given: [['rp', '{rp}'], ['k', '1.4']], find: 'η',
  steps: [['지수', '0.4/1.4', '≈ 0.2857'], ['(1/rp)^…', '(1/{rp})^0.2857', '≈ {=(1/rp)**(0.4/1.4)}'], ['1 − …', '', '≈ {=(1-(1/rp)**(0.4/1.4))*100} %']] });
T({ part: '2-5', unit: 'gas-cycle', subj: '기계열역학', q: '행정체적 {Vs} cc, 간극체적 {Vc} cc인 엔진의 압축비는 얼마인가?',
  def: { Vs: 450, Vc: 50 }, vary: { Vs: [200, 600, 25], Vc: [30, 80, 5] }, ans: ['(Vc+Vs)/Vc', ''],
  traps: [['Vs/Vc', '간극체적을 더하지 않았어요'], ['(Vc+Vs)/Vs', '행정체적으로 나눴어요'], ['Vc/(Vc+Vs)', '뒤집었어요']],
  key: 'ε = 실린더 전체 부피/간극체적 = (Vc + Vs)/Vc.', given: [['Vs', '{Vs} cc'], ['Vc', '{Vc} cc']], find: 'ε',
  steps: [['전체', '{Vc} + {Vs}', '= {=Vc+Vs}'], ['÷ Vc', '÷ {Vc}', '= {=(Vc+Vs)/Vc}']] });

// ═══ 2-6 증기·냉동 ═══
// ── steam
T({ part: '2-6', unit: 'steam', subj: '기계열역학', q: '습증기의 건도가 {x}이다. hf = {hf} kJ/kg, hfg = {hfg} kJ/kg일 때 엔탈피는 몇 kJ/kg인가?',
  def: { x: 0.9, hf: 420, hfg: 2260 }, vary: { x: [0.6, 0.84, 0.02], hf: [300, 800, 20], hfg: [1800, 2400, 20] }, ans: ['hf+x*hfg', 'kJ/kg'],
  traps: [['x*hfg', 'hf를 빼먹었어요'], ['hf+hfg', '건도를 곱하지 않았어요(포화증기로 봄)'], ['x*(hf+hfg)', '건도를 전체에 곱했어요']],
  key: 'h = hf + x·hfg.', given: [['x', '{x}'], ['hf', '{hf}'], ['hfg', '{hfg}']], find: 'h',
  steps: [['x·hfg', '{x} × {hfg}', '= {=x*hfg}'], ['+ hf', '+ {hf}', '= {=hf+x*hfg} kJ/kg']] });
T({ part: '2-6', unit: 'steam', subj: '기계열역학', q: '랭킨 사이클에서 터빈일 {wt} kJ/kg, 펌프일 {wp} kJ/kg, 보일러 공급열 {qb} kJ/kg이다. 열효율은 약 몇 %인가?',
  def: { wt: 1000, wp: 30, qb: 3000 }, vary: { wt: [700, 1300, 50], wp: [20, 60, 5], qb: [2700, 3500, 100] }, ans: ['(wt-wp)/qb*100', '%'],
  traps: [['wt/qb*100', '펌프일을 빼지 않았어요'], ['(wt+wp)/qb*100', '펌프일을 더했어요'], ['(qb-wt)/qb*100', '버리는 열의 비율을 구했어요']],
  key: 'η = (wT − wP)/qB.', given: [['wT', '{wt}'], ['wP', '{wp}'], ['qB', '{qb}']], find: 'η',
  steps: [['순일', '{wt} − {wp}', '= {=wt-wp}'], ['÷ qB', '÷ {qb}', '≈ {=(wt-wp)/qb*100} %']] });
T({ part: '2-6', unit: 'steam', subj: '기계열역학', q: '용기에 습증기 {m} kg이 있고 그중 {mv} kg이 증기다. 건도는?',
  def: { m: 5, mv: 4 }, vary: { m: [4, 10, 0.5], mv: [0.5, 1.9, 0.1] }, ans: ['mv/m', ''],
  traps: [['(m-mv)/m', '액체 비율(습도)을 구했어요'], ['mv/(m-mv)', '증기를 액체로 나눴어요'], ['m/mv', '뒤집었어요']],
  key: '건도 x = 증기 질량/전체 질량.', given: [['전체', '{m} kg'], ['증기', '{mv} kg']], find: 'x', steps: [['x', '{mv} ÷ {m}', '= {=mv/m}']] });
// ── refrigeration
T({ part: '2-6', unit: 'refrigeration', subj: '기계열역학', q: '증기 압축 냉동 사이클에서 압축기 입구 h₁ = {h1}, 출구 h₂ = {h2}, 팽창밸브 출구 h₄ = {h4} kJ/kg이다. 성능계수는?',
  def: { h1: 400, h2: 440, h4: 250 }, vary: { h1: [380, 420, 5], h2: [440, 470, 5], h4: [220, 270, 5] }, ans: ['(h1-h4)/(h2-h1)', ''],
  traps: [['(h2-h4)/(h2-h1)', '응축기 방열량으로 나눴어요(열펌프 COP)'], ['(h2-h1)/(h1-h4)', '뒤집었어요'], ['h1/(h2-h1)', 'h₄를 빼지 않았어요']],
  key: '냉동효과 = h₁ − h₄, 압축일 = h₂ − h₁, COP = 냉동효과/압축일.', given: [['h₁', '{h1}'], ['h₂', '{h2}'], ['h₄', '{h4}']], find: 'COP',
  steps: [['냉동효과', '{h1} − {h4}', '= {=h1-h4}'], ['압축일', '{h2} − {h1}', '= {=h2-h1}'], ['COP', '', '≈ {=(h1-h4)/(h2-h1)}']] });
T({ part: '2-6', unit: 'refrigeration', subj: '기계열역학', q: '냉동능력 {RT} RT인 냉동기의 냉동능력은 약 몇 kW인가? (1 RT ≈ 3.86 kW)',
  def: { RT: 10 }, vary: { RT: [1, 50, 1] }, ans: ['RT*3.86', 'kW'],
  traps: [['RT/3.86', '나눴어요'], ['RT*3.86*3600', '시간당으로 또 곱했어요'], ['RT*0.746', '마력 환산값을 썼어요']],
  key: '1 냉동톤(RT) ≈ 3.86 kW.', given: [['RT', '{RT}']], find: 'kW', steps: [['곱하기', '{RT} × 3.86', '≈ {=RT*3.86} kW']] });
T({ part: '2-6', unit: 'refrigeration', subj: '기계열역학', q: '냉동기의 냉동능력이 {QL} kW이고 압축기 동력이 {W} kW다. 응축기에서 버리는 열은 몇 kW인가?',
  def: { QL: 20, W: 5 }, vary: { QL: [5, 60, 1], W: [1.5, 4, 0.5] }, ans: ['QL+W', 'kW'],
  traps: [['QL-W', '동력을 뺐어요'], ['QL', '동력을 빼먹었어요'], ['QL/W', 'COP를 구했어요']],
  key: '응축기 방열 = 빼낸 열 + 넣은 일.', given: [['QL', '{QL} kW'], ['W', '{W} kW']], find: 'QH', steps: [['더하기', '{QL} + {W}', '= {=QL+W} kW']] });

// ═══ 2-7 열전달 ═══
// ── heat-transfer
T({ part: '2-7', unit: 'heat-transfer', subj: '기계열역학', q: '두께 {L} mm, 넓이 {A} m²인 벽(k = {k} W/m·K)의 양쪽 온도 차가 {dT} ℃다. 전도로 흐르는 열은 몇 W인가?',
  def: { L: 200, A: 10, k: 0.8, dT: 20 }, vary: { L: [50, 400, 10], A: [12, 30, 1], k: [0.1, 2, 0.1], dT: [5, 40, 5] }, ans: ['k*A*dT/(L/1000)', 'W'],
  traps: [['k*A*dT/L', '두께를 mm 그대로 넣었어요'], ['k*A*dT/(L/100)', '두께를 cm로 바꿨어요'], ['k*dT/(L/1000)', '넓이를 곱하지 않았어요']],
  key: '푸리에 법칙 Q = kAΔT/L, L은 m.', given: [['k', '{k}'], ['A', '{A} m²'], ['ΔT', '{dT}'], ['L', '{=L/1000} m']], find: 'Q',
  steps: [['L', '{L} mm', '= {=L/1000} m'], ['kAΔT/L', '{k} × {A} × {dT} ÷ {=L/1000}', '= {=k*A*dT/(L/1000)} W']] });
T({ part: '2-7', unit: 'heat-transfer', subj: '기계열역학', q: '대류 열전달계수 h = {h} W/m²·K, 넓이 {A} m²인 표면과 유체의 온도 차가 {dT} ℃다. 대류 열전달량은 몇 W인가?',
  def: { h: 25, A: 2, dT: 30 }, vary: { h: [5, 100, 5], A: [1.5, 10, 0.5], dT: [5, 80, 5] }, ans: ['h*A*dT', 'W'],
  traps: [['h*dT', '넓이를 곱하지 않았어요'], ['h*A/dT', '온도 차로 나눴어요'], ['h*A*(dT+273)', '온도 차에 273을 더했어요(차이는 ℃ = K)']],
  key: '뉴턴 냉각 법칙 Q = hAΔT.', given: [['h', '{h}'], ['A', '{A} m²'], ['ΔT', '{dT} K']], find: 'Q', steps: [['hAΔT', '{h} × {A} × {dT}', '= {=h*A*dT} W']] });
T({ part: '2-7', unit: 'heat-transfer', subj: '기계열역학', q: '넓이 {A} m², 방사율 {e}인 표면이 {T} K이다. 내보내는 복사 에너지는 약 몇 W인가? (σ = 5.67 × 10⁻⁸ W/m²·K⁴)',
  def: { A: 1, e: 0.8, T: 500 }, vary: { A: [0.5, 5, 0.5], e: [0.3, 0.95, 0.05], T: [350, 1000, 50] }, ans: ['e*5.67e-8*A*T**4', 'W'],
  traps: [['5.67e-8*A*T**4', '방사율을 곱하지 않았어요(흑체로 봄)'], ['e*5.67e-8*A*T', '온도를 네제곱하지 않았어요'], ['e*5.67e-8*A*T**2', '제곱만 했어요']],
  key: '슈테판-볼츠만 Q = εσAT⁴, T는 K.', given: [['ε', '{e}'], ['A', '{A} m²'], ['T', '{T} K']], find: 'Q',
  steps: [['T⁴', '{T}⁴', '= {=T**4}'], ['εσA × T⁴', '{e} × 5.67 × 10⁻⁸ × {A} × T⁴', '≈ {=e*5.67e-8*A*T**4} W']] });


// ═══════════ 1부 · 기계유체역학 ═══════════
// ═══ 3-1 유체의 성질 ═══
// ── density
T({ part: '3-1', unit: 'density', subj: '기계유체역학', q: '부피 {V} L인 기름의 질량이 {m} kg이다. 이 기름의 비중은?',
  def: { V: 20, m: 17 }, vary: { V: [20, 50, 5], m: [12, 18, 0.5] }, ans: ['m/V', ''],
  traps: [['m/V*1000', '밀도(kg/m³)에서 멈췄어요'], ['V/m', '뒤집었어요'], ['m', '부피로 나누지 않았어요']],
  key: 'ρ = m/V, 비중 s = ρ/ρ물(1000 kg/m³). 1 L = 0.001 m³.', given: [['V', '{V} L = {=V/1000} m³'], ['m', '{m} kg']], find: 's',
  steps: [['ρ', '{m} ÷ {=V/1000}', '= {=m/V*1000} kg/m³'], ['÷ 1000', '', '= {=m/V}']] });
T({ part: '3-1', unit: 'density', subj: '기계유체역학', q: '비중 {s}인 액체의 비중량은 약 몇 kN/m³인가?',
  def: { s: 0.8 }, vary: { s: [0.6, 0.95, 0.05] }, ans: ['s*9.8', 'kN/m³'],
  traps: [['s*1000', '밀도(kg/m³)를 구했어요'], ['s*9800', 'N/m³ 값을 kN으로 적었어요'], ['9.8/s', '비중으로 나눴어요']],
  key: 'γ = ρg = s × 1000 × 9.8 N/m³ = 9.8s kN/m³.', given: [['s', '{s}']], find: 'γ',
  steps: [['ρ', '{s} × 1000', '= {=s*1000} kg/m³'], ['× g', '× 9.8 ÷ 1000', '= {=s*9.8} kN/m³']] });
T({ part: '3-1', unit: 'density', subj: '기계유체역학', q: '밀도 {r} kg/m³인 기체의 비체적은 몇 m³/kg인가?',
  def: { r: 1.25 }, vary: { r: [1.5, 8, 0.25] }, ans: ['1/r', 'm³/kg'],
  traps: [['r', '밀도를 그대로 썼어요'], ['r/1000', '물 기준 비중처럼 나눴어요'], ['1/(r*9.8)', 'g로 또 나눴어요']],
  key: '비체적 v = 1/ρ.', given: [['ρ', '{r} kg/m³']], find: 'v', steps: [['역수', '1 ÷ {r}', '= {=1/r} m³/kg']] });
// ── viscosity
T({ part: '3-1', unit: 'viscosity', subj: '기계유체역학', q: '간격 {h} mm인 두 평판 사이에 점성계수 {mu} Pa·s인 기름이 있다. 위 판을 {V} m/s로 움직이면 판에 걸리는 전단응력은 몇 Pa인가?',
  def: { h: 2, mu: 0.4, V: 1 }, vary: { h: [0.5, 5, 0.5], mu: [0.05, 0.9, 0.05], V: [0.5, 5, 0.5] }, ans: ['mu*V/(h/1000)', 'Pa'],
  traps: [['mu*V/h', '간격을 mm 그대로 넣었어요'], ['mu*V*h/1000', '간격을 곱했어요'], ['V/(h/1000)', '점성계수를 곱하지 않았어요(속도 기울기만)']],
  key: '뉴턴 점성법칙 τ = μ(du/dy) = μV/h.', given: [['μ', '{mu} Pa·s'], ['V', '{V} m/s'], ['h', '{=h/1000} m']], find: 'τ',
  steps: [['기울기', '{V} ÷ {=h/1000}', '= {=V/(h/1000)} 1/s'], ['× μ', '× {mu}', '= {=mu*V/(h/1000)} Pa']] });
T({ part: '3-1', unit: 'viscosity', subj: '기계유체역학', q: '점성계수 {mu} Pa·s, 밀도 {r} kg/m³인 기름의 동점성계수는 몇 cSt인가? (1 St = 1 cm²/s)',
  def: { mu: 0.09, r: 900 }, vary: { mu: [0.02, 0.5, 0.01], r: [800, 950, 10] }, ans: ['mu/r*1e6', 'cSt'],
  traps: [['mu/r', 'm²/s에서 멈췄어요'], ['mu*r', '곱했어요'], ['mu/r*1e4', 'St까지만 바꿨어요(cSt는 ×100 더)']],
  key: 'ν = μ/ρ [m²/s]. 1 m²/s = 10⁴ St = 10⁶ cSt.', given: [['μ', '{mu}'], ['ρ', '{r}']], find: 'ν [cSt]',
  steps: [['μ/ρ', '{mu} ÷ {r}', '= {=mu/r} m²/s'], ['cSt로', '× 10⁶', '= {=mu/r*1e6} cSt']] });
T({ part: '3-1', unit: 'viscosity', subj: '기계유체역학', q: '점성계수가 {P} P(푸아즈)인 기름의 점성계수는 몇 Pa·s인가?',
  def: { P: 3 }, vary: { P: [0.5, 20, 0.5] }, ans: ['P*0.1', 'Pa·s'],
  traps: [['P*10', '10을 곱했어요'], ['P*0.01', '센티푸아즈처럼 바꿨어요'], ['P*0.001', 'mPa·s처럼 바꿨어요']],
  key: '1 P = 0.1 Pa·s(1 cP = 1 mPa·s).', given: [['μ', '{P} P']], find: 'μ [Pa·s]', steps: [['× 0.1', '{P} × 0.1', '= {=P*0.1} Pa·s']] });
// ── surface-tension
T({ part: '3-1', unit: 'surface-tension', subj: '기계유체역학', q: '지름 {d} mm인 물방울의 안팎 압력 차는 몇 Pa인가? (표면장력 0.073 N/m)',
  def: { d: 2 }, vary: { d: [0.5, 5, 0.5] }, ans: ['4*0.073/(d/1000)', 'Pa'],
  traps: [['8*0.073/(d/1000)', '비누방울 식(막이 둘)을 썼어요'], ['2*0.073/(d/1000)', '지름이 아니라 반지름 식에 지름을 넣었어요'], ['4*0.073/d', '지름을 mm 그대로 넣었어요']],
  key: '물방울 Δp = 4σ/d(= 2σ/r), 비누방울은 표면이 둘이라 8σ/d.', given: [['σ', '0.073 N/m'], ['d', '{=d/1000} m']], find: 'Δp',
  steps: [['4σ/d', '4 × 0.073 ÷ {=d/1000}', '= {=4*0.073/(d/1000)} Pa']] });
T({ part: '3-1', unit: 'surface-tension', subj: '기계유체역학', q: '안지름 {d} mm 유리관을 물에 세웠다(σ = 0.073 N/m, 접촉각 0°). 물이 올라가는 높이는 약 몇 mm인가?',
  def: { d: 1 }, vary: { d: [0.5, 4, 0.25] }, ans: ['4*0.073/(9800*d/1000)*1000', 'mm'],
  traps: [['4*0.073/(9800*d/1000)', 'm를 mm로 바꾸지 않았어요'], ['2*0.073/(9800*d/1000)*1000', '4 대신 2를 썼어요(반지름 식에 지름)'], ['4*0.073/(1000*d/1000)*1000', 'γ 대신 ρ(1000)를 넣었어요']],
  key: '모세관 h = 4σcosθ/(γd) — 관이 가늘수록 높이 오른다.', given: [['σ', '0.073'], ['γ', '9800 N/m³'], ['d', '{=d/1000} m']], find: 'h',
  steps: [['h', '4 × 0.073 ÷ (9800 × {=d/1000})', '≈ {=4*0.073/(9800*d/1000)} m'], ['mm', '× 1000', '≈ {=4*0.073/(9800*d/1000)*1000} mm']] });
T({ part: '3-1', unit: 'surface-tension', subj: '기계유체역학', q: '지름 {d} mm인 비누방울(σ = {s} N/m)의 안팎 압력 차는 몇 Pa인가?',
  def: { d: 20, s: 0.03 }, vary: { d: [5, 60, 5], s: [0.02, 0.05, 0.005] }, ans: ['8*s/(d/1000)', 'Pa'],
  traps: [['4*s/(d/1000)', '물방울 식(막 하나)을 썼어요'], ['8*s/d', '지름을 mm 그대로 넣었어요'], ['16*s/(d/1000)', '반지름으로 바꾸면서 두 배를 또 했어요']],
  key: '비누방울은 안·바깥 두 표면: Δp = 8σ/d.', given: [['σ', '{s}'], ['d', '{=d/1000} m']], find: 'Δp',
  steps: [['8σ/d', '8 × {s} ÷ {=d/1000}', '= {=8*s/(d/1000)} Pa']] });
// ── compressibility
T({ part: '3-1', unit: 'compressibility', subj: '기계유체역학', q: '액체에 압력을 {dp} MPa 더했더니 부피가 {pc} % 줄었다. 체적탄성계수는 몇 MPa인가?',
  def: { dp: 2, pc: 0.1 }, vary: { dp: [2, 20, 1], pc: [0.05, 0.5, 0.05] }, ans: ['dp/(pc/100)', 'MPa'],
  traps: [['dp/pc', '%를 소수로 바꾸지 않았어요'], ['(pc/100)/dp', '압축률(1/K)을 구했어요'], ['dp*(pc/100)', '곱했어요']],
  key: 'K = −Δp/(ΔV/V).', given: [['Δp', '{dp} MPa'], ['ΔV/V', '−{pc} % = −{=pc/100}']], find: 'K',
  steps: [['소수', '{pc} %', '= {=pc/100}'], ['K', '{dp} ÷ {=pc/100}', '= {=dp/(pc/100)} MPa']] });
T({ part: '3-1', unit: 'compressibility', subj: '기계유체역학', q: '체적탄성계수 {K} GPa인 물에 압력을 {dp} MPa 더하면 부피는 몇 % 줄어드는가?',
  def: { K: 2.2, dp: 10 }, vary: { K: [1.5, 2.5, 0.1], dp: [2, 50, 2] }, ans: ['dp/(K*1000)*100', '%'],
  traps: [['dp/K*100', 'GPa를 MPa로 바꾸지 않았어요'], ['dp/(K*1000)', '%로 바꾸지 않았어요'], ['K*1000/dp', '뒤집었어요']],
  key: 'ΔV/V = Δp/K.', given: [['K', '{K} GPa = {=K*1000} MPa'], ['Δp', '{dp} MPa']], find: '부피 감소율',
  steps: [['Δp/K', '{dp} ÷ {=K*1000}', '= {=dp/(K*1000)}'], ['%', '× 100', '= {=dp/(K*1000)*100} %']] });
T({ part: '3-1', unit: 'compressibility', subj: '기계유체역학', q: '체적탄성계수가 {K} GPa인 액체의 압축률은 몇 1/GPa인가?',
  def: { K: 2 }, vary: { K: [1.2, 5, 0.1] }, ans: ['1/K', '1/GPa'],
  traps: [['K', '역수를 내지 않았어요'], ['1/(K*1000)', 'GPa를 MPa로 바꾼 값의 역수를 적었어요'], ['2/K', '2를 곱했어요']],
  key: '압축률 β = 1/K — 잘 눌릴수록 K는 작고 β는 크다.', given: [['K', '{K} GPa']], find: 'β',
  steps: [['역수', '1 ÷ {K}', '= {=1/K} 1/GPa']] });

// ═══ 3-2 정수역학 ═══
// ── hydrostatic
T({ part: '3-2', unit: 'hydrostatic', subj: '기계유체역학', q: '물속 {h} m 깊이의 게이지 압력은 약 몇 kPa인가?',
  def: { h: 5 }, vary: { h: [2, 50, 1] }, ans: ['9.8*h', 'kPa'],
  traps: [['9.8*h+101.3', '대기압을 더해 절대압을 구했어요'], ['1000*h', '밀도만 곱했어요(g 빠짐)'], ['9800*h', 'Pa 값을 kPa로 적었어요']],
  key: 'p = γh, 물 γ = 9.8 kN/m³.', given: [['h', '{h} m']], find: 'p게이지', steps: [['γh', '9.8 × {h}', '= {=9.8*h} kPa']] });
T({ part: '3-2', unit: 'hydrostatic', subj: '기계유체역학', q: '게이지 압력이 {pg} kPa이고 대기압이 101.3 kPa이다. 절대 압력은 몇 kPa인가?',
  def: { pg: 250 }, vary: { pg: [50, 900, 10] }, ans: ['pg+101.3', 'kPa'],
  traps: [['pg-101.3', '대기압을 뺐어요'], ['pg', '그대로 썼어요'], ['pg*101.3', '곱했어요']],
  key: '절대압 = 대기압 + 게이지압.', given: [['게이지', '{pg} kPa'], ['대기', '101.3 kPa']], find: '절대압', steps: [['더하기', '{pg} + 101.3', '= {=pg+101.3} kPa']] });
T({ part: '3-2', unit: 'hydrostatic', subj: '기계유체역학', q: '비중 {s}인 기름 속 {h} m 깊이의 게이지 압력은 약 몇 kPa인가?',
  def: { s: 0.85, h: 4 }, vary: { s: [0.6, 0.95, 0.05], h: [2, 20, 1] }, ans: ['s*9.8*h', 'kPa'],
  traps: [['9.8*h', '물로 계산했어요(비중을 안 곱함)'], ['9.8*h/s', '비중으로 나눴어요'], ['s*h', 'g를 빼먹었어요']],
  key: 'p = γh = s × 9.8 × h [kPa].', given: [['s', '{s}'], ['h', '{h} m']], find: 'p', steps: [['γ', '{s} × 9.8', '= {=s*9.8} kN/m³'], ['× h', '× {h}', '= {=s*9.8*h} kPa']] });
// ── plane-force
T({ part: '3-2', unit: 'plane-force', subj: '기계유체역학', q: '물탱크 옆벽에 폭 {b} m, 높이 {H} m인 직사각형 수문이 있고 윗변이 수면에 닿아 있다. 수문이 받는 힘은 몇 kN인가?',
  def: { b: 2, H: 3 }, vary: { b: [2, 5, 0.5], H: [1.5, 6, 0.5] }, ans: ['9.8*(H/2)*b*H', 'kN'],
  traps: [['9.8*H*b*H', '도심 깊이 대신 바닥 깊이를 썼어요'], ['9.8*(H/2)*H', '폭을 곱하지 않았어요'], ['9.8*(H/3)*b*H', '압력중심 깊이(2H/3의 나머지)를 썼어요']],
  key: 'F = γ × h̄(도심 깊이) × A.', given: [['b × H', '{b} × {H} m'], ['h̄', '{=H/2} m']], find: 'F',
  steps: [['A', '{b} × {H}', '= {=b*H} m²'], ['F', '9.8 × {=H/2} × {=b*H}', '= {=9.8*(H/2)*b*H} kN']] });
T({ part: '3-2', unit: 'plane-force', subj: '기계유체역학', q: '윗변이 수면에 닿은 높이 {H} m 직사각형 수직 수문의 압력중심은 수면에서 몇 m 깊이에 있는가?',
  def: { H: 3 }, vary: { H: [1.5, 9, 0.5] }, ans: ['2*H/3', 'm'],
  traps: [['H/2', '도심(가운데)을 답했어요'], ['H/3', '바닥에서 잰 높이를 답했어요'], ['H', '바닥을 답했어요']],
  key: 'yp = ȳ + Ic/(ȳA) → 수면에 닿은 직사각형은 2H/3.', given: [['H', '{H} m']], find: 'yp',
  steps: [['ȳ', '{H} ÷ 2', '= {=H/2}'], ['Ic/(ȳA)', 'H/6', '= {=H/6}'], ['더하기', '', '= {=2*H/3} m']] });
T({ part: '3-2', unit: 'plane-force', subj: '기계유체역학', q: '물속 수평 바닥에 지름 {d} m인 원형 뚜껑이 수심 {h} m에 있다. 뚜껑이 받는 물의 힘은 약 몇 kN인가?',
  def: { d: 1.5, h: 4 }, vary: { d: [1.2, 2, 0.1], h: [2, 15, 1] }, ans: ['9.8*h*Math.PI*d*d/4', 'kN'],
  traps: [['9.8*h*Math.PI*d*d', '넓이에서 4로 나누지 않았어요'], ['9.8*(h/2)*Math.PI*d*d/4', '수평면인데 깊이를 반으로 봤어요'], ['9.8*h*Math.PI*d', '지름을 제곱하지 않았어요']],
  key: '수평면은 어디나 같은 깊이 — F = γhA.', given: [['h', '{h} m'], ['d', '{d} m']], find: 'F',
  steps: [['A', 'π × {d}² ÷ 4', '≈ {=Math.PI*d*d/4} m²'], ['F', '9.8 × {h} × A', '≈ {=9.8*h*Math.PI*d*d/4} kN']] });
// ── buoyancy
T({ part: '3-2', unit: 'buoyancy', subj: '기계유체역학', q: '부피 {V} m³인 물체가 물에 완전히 잠겨 있다. 부력은 약 몇 kN인가?',
  def: { V: 0.5 }, vary: { V: [0.2, 5, 0.1] }, ans: ['9.8*V', 'kN'],
  traps: [['1000*V', '밀도만 곱했어요(질량 kg)'], ['9.8*V/2', '반만 잠긴 것처럼 했어요'], ['9800*V', 'N 값을 kN으로 적었어요']],
  key: '부력 = γ물 × 잠긴 부피.', given: [['V', '{V} m³']], find: 'FB', steps: [['γV', '9.8 × {V}', '= {=9.8*V} kN']] });
T({ part: '3-2', unit: 'buoyancy', subj: '기계유체역학', q: '비중 {s}인 나무토막이 물에 떠 있다. 전체 부피의 몇 %가 물에 잠기는가?',
  def: { s: 0.6 }, vary: { s: [0.55, 0.9, 0.05] }, ans: ['s*100', '%'],
  traps: [['(1-s)*100', '물 밖으로 나온 비율을 구했어요'], ['100/s', '뒤집었어요'], ['s', '%로 바꾸지 않았어요']],
  key: '뜬 물체: 무게 = 부력 → ρ물체V = ρ물V잠김 → V잠김/V = 비중.', given: [['s', '{s}']], find: '잠긴 비율', steps: [['= 비중', '{s} × 100', '= {=s*100} %']] });
T({ part: '3-2', unit: 'buoyancy', subj: '기계유체역학', q: '공기 중 무게 {W} N인 돌을 물속에 매달았더니 {Ww} N으로 재어졌다. 돌의 부피는 약 몇 L인가?',
  def: { W: 80, Ww: 30 }, vary: { W: [75, 120, 5], Ww: [10, 35, 1] }, ans: ['(W-Ww)/9800*1000', 'L'],
  traps: [['W/9800*1000', '공기 중 무게 전체를 부력으로 봤어요'], ['(W-Ww)/9800', 'm³에서 멈췄어요(L로 바꾸지 않음)'], ['Ww/9800*1000', '물속 무게를 부력으로 봤어요']],
  key: '줄어든 무게 = 부력 = γ물 V.', given: [['공기 중', '{W} N'], ['물속', '{Ww} N']], find: 'V',
  steps: [['부력', '{W} − {Ww}', '= {=W-Ww} N'], ['V', '÷ 9800', '= {=(W-Ww)/9800} m³ = {=(W-Ww)/9800*1000} L']] });
// ── rigid-motion
T({ part: '3-2', unit: 'rigid-motion', subj: '기계유체역학', q: '물 깊이 {h} m인 탱크가 위로 {a} m/s²로 가속한다. 바닥의 게이지 압력은 약 몇 kPa인가?',
  def: { h: 2, a: 4.9 }, vary: { h: [1, 6, 0.5], a: [1, 8, 0.5] }, ans: ['(9.8+a)*h', 'kPa'],
  traps: [['9.8*h', '가속을 무시했어요'], ['(9.8-a)*h', '위로 가속인데 뺐어요(아래로 가속일 때)'], ['a*h', '중력을 빼먹었어요']],
  key: '위로 가속: p = ρ(g + a)h.', given: [['h', '{h} m'], ['a', '{a} m/s² 위로']], find: 'p',
  steps: [['g + a', '9.8 + {a}', '= {=9.8+a}'], ['ρ(g + a)h', '1000 × {=9.8+a} × {h} ÷ 1000', '= {=(9.8+a)*h} kPa']] });
T({ part: '3-2', unit: 'rigid-motion', subj: '기계유체역학', q: '반지름 {r} m인 원통 용기의 물을 {w} rad/s로 돌린다. 벽과 중심의 수면 높이 차는 약 몇 m인가?',
  def: { r: 0.3, w: 10 }, vary: { r: [0.1, 0.45, 0.05], w: [5, 20, 1] }, ans: ['w*w*r*r/(2*9.8)', 'm'],
  traps: [['w*w*r*r/9.8', '2로 나누지 않았어요'], ['w*r*r/(2*9.8)', 'ω를 제곱하지 않았어요'], ['w*w*r/(2*9.8)', 'r을 제곱하지 않았어요']],
  key: '회전 수면 h = ω²r²/(2g) — 포물면.', given: [['r', '{r} m'], ['ω', '{w} rad/s']], find: 'h',
  steps: [['ω²r²', '{w}² × {r}²', '= {=w*w*r*r}'], ['÷ 2g', '÷ 19.6', '≈ {=w*w*r*r/(2*9.8)} m']] });
T({ part: '3-2', unit: 'rigid-motion', subj: '기계유체역학', q: '물이 담긴 트럭이 수평으로 {a} m/s²로 가속한다. 수면의 기울기(tan θ)는?',
  def: { a: 2.45 }, vary: { a: [1, 8, 0.25] }, ans: ['a/9.8', ''],
  traps: [['9.8/a', '뒤집었어요'], ['a/(9.8+a)', '수직 가속 식을 섞었어요'], ['a', 'g로 나누지 않았어요']],
  key: '수평 가속: tan θ = a/g.', given: [['a', '{a} m/s²']], find: 'tan θ', steps: [['a/g', '{a} ÷ 9.8', '≈ {=a/9.8}']] });

// ═══ 3-3 흐름의 기본 식 ═══
// ── continuity
T({ part: '3-3', unit: 'continuity', subj: '기계유체역학', q: '지름 {d1} mm 관에서 {V1} m/s로 흐르던 물이 지름 {d2} mm 관으로 들어간다. 그곳의 유속은 몇 m/s인가?',
  def: { d1: 200, V1: 2, d2: 100 }, vary: { d1: [150, 300, 10], V1: [0.5, 5, 0.5], d2: [50, 120, 10] }, ans: ['V1*(d1/d2)**2', 'm/s'],
  traps: [['V1*d1/d2', '지름 비를 제곱하지 않았어요'], ['V1*(d2/d1)**2', '비를 뒤집었어요(가늘면 빨라져야)'], ['V1*(d1/d2)**3', '세제곱했어요']],
  key: 'A₁V₁ = A₂V₂ → V₂ = V₁(d₁/d₂)².', given: [['d₁', '{d1} mm'], ['V₁', '{V1} m/s'], ['d₂', '{d2} mm']], find: 'V₂',
  steps: [['비', '({d1}/{d2})²', '= {=(d1/d2)**2}'], ['V₂', '{V1} × 비', '= {=V1*(d1/d2)**2} m/s']] });
T({ part: '3-3', unit: 'continuity', subj: '기계유체역학', q: '지름 {d} mm 관에 물이 {V} m/s로 흐른다. 유량은 약 몇 L/s인가?',
  def: { d: 100, V: 2 }, vary: { d: [25, 300, 25], V: [0.5, 5, 0.5] }, ans: ['Math.PI*(d/1000)**2/4*V*1000', 'L/s'],
  traps: [['Math.PI*(d/1000)**2/4*V', 'm³/s에서 멈췄어요'], ['Math.PI*(d/1000)**2*V*1000', '4로 나누지 않았어요'], ['Math.PI*(d/2000)**2/4*V*1000', '반지름을 넣고 또 4로 나눴어요']],
  key: 'Q = AV, A = πd²/4. 1 m³ = 1000 L.', given: [['d', '{=d/1000} m'], ['V', '{V} m/s']], find: 'Q',
  steps: [['A', 'π × {=d/1000}² ÷ 4', '≈ {=Math.PI*(d/1000)**2/4} m²'], ['Q', 'A × {V} × 1000', '≈ {=Math.PI*(d/1000)**2/4*V*1000} L/s']] });
T({ part: '3-3', unit: 'continuity', subj: '기계유체역학', q: '단면적 {A} cm²인 관에 밀도 {r} kg/m³인 기체가 {V} m/s로 흐른다. 질량유량은 몇 kg/s인가?',
  def: { A: 50, r: 1.2, V: 20 }, vary: { A: [10, 200, 10], r: [1.5, 8, 0.5], V: [5, 60, 5] }, ans: ['r*A/1e4*V', 'kg/s'],
  traps: [['r*A*V', 'cm²를 m²로 바꾸지 않았어요'], ['A/1e4*V', '밀도를 곱하지 않았어요(부피유량)'], ['r*A/100*V', 'cm²를 m²로 바꿀 때 100으로만 나눴어요']],
  key: 'ṁ = ρAV, 1 cm² = 10⁻⁴ m².', given: [['A', '{A} cm² = {=A/1e4} m²'], ['ρ', '{r}'], ['V', '{V}']], find: 'ṁ',
  steps: [['ρAV', '{r} × {=A/1e4} × {V}', '= {=r*A/1e4*V} kg/s']] });
// ── bernoulli
T({ part: '3-3', unit: 'bernoulli', subj: '기계유체역학', q: '수면에서 {h} m 아래에 뚫린 작은 구멍으로 물이 흘러나온다. 유출 속도는 약 몇 m/s인가?',
  def: { h: 5 }, vary: { h: [1.5, 30, 0.5] }, ans: ['Math.sqrt(2*9.8*h)', 'm/s'],
  traps: [['2*9.8*h', '제곱근을 안 했어요'], ['Math.sqrt(9.8*h)', '2를 빼먹었어요'], ['Math.sqrt(2*h)', 'g를 빼먹었어요']],
  key: '토리첼리 V = √(2gh).', given: [['h', '{h} m']], find: 'V', steps: [['2gh', '2 × 9.8 × {h}', '= {=2*9.8*h}'], ['√', '', '≈ {=Math.sqrt(2*9.8*h)} m/s']] });
T({ part: '3-3', unit: 'bernoulli', subj: '기계유체역학', q: '물이 흐르는 수평관에서 유속이 {V1} m/s → {V2} m/s로 빨라졌다. 압력은 약 몇 kPa 떨어지는가?',
  def: { V1: 2, V2: 6 }, vary: { V1: [1, 3, 0.5], V2: [4, 12, 0.5] }, ans: ['1000*(V2*V2-V1*V1)/2/1000', 'kPa'],
  traps: [['1000*(V2-V1)**2/2/1000', '속도 차를 제곱했어요(제곱의 차여야)'], ['1000*(V2*V2-V1*V1)/1000', '½을 빼먹었어요'], ['1000*(V2*V2-V1*V1)/2', 'Pa 값을 kPa로 적었어요']],
  key: '수평: p₁ − p₂ = ρ(V₂² − V₁²)/2.', given: [['V₁', '{V1}'], ['V₂', '{V2}'], ['ρ', '1000']], find: 'Δp',
  steps: [['V₂² − V₁²', '{=V2*V2} − {=V1*V1}', '= {=V2*V2-V1*V1}'], ['× ρ/2', '× 500', '= {=1000*(V2*V2-V1*V1)/2} Pa = {=1000*(V2*V2-V1*V1)/2/1000} kPa']] });
T({ part: '3-3', unit: 'bernoulli', subj: '기계유체역학', q: '물이 {V} m/s로 흐를 때 속도수두는 약 몇 m인가?',
  def: { V: 4 }, vary: { V: [1.5, 15, 0.5] }, ans: ['V*V/(2*9.8)', 'm'],
  traps: [['V*V/9.8', '2를 빼먹었어요'], ['V/(2*9.8)', '속도를 제곱하지 않았어요'], ['V*V/2', 'g로 나누지 않았어요(동압/ρ)']],
  key: '속도수두 = V²/(2g).', given: [['V', '{V} m/s']], find: 'V²/2g', steps: [['V²/2g', '{V}² ÷ 19.6', '≈ {=V*V/(2*9.8)} m']] });
// ── flow-measure
T({ part: '3-3', unit: 'flow-measure', subj: '기계유체역학', q: '물 흐름에 넣은 피토관의 정체압과 정압의 수두 차가 {dh} cm다. 유속은 약 몇 m/s인가?',
  def: { dh: 20 }, vary: { dh: [5, 150, 5] }, ans: ['Math.sqrt(2*9.8*dh/100)', 'm/s'],
  traps: [['Math.sqrt(2*9.8*dh)', 'cm를 m로 바꾸지 않았어요'], ['Math.sqrt(9.8*dh/100)', '2를 빼먹었어요'], ['2*9.8*dh/100', '제곱근을 안 했어요']],
  key: '피토관 V = √(2gΔh).', given: [['Δh', '{dh} cm = {=dh/100} m']], find: 'V', steps: [['√(2gΔh)', '√(2 × 9.8 × {=dh/100})', '≈ {=Math.sqrt(2*9.8*dh/100)} m/s']] });
T({ part: '3-3', unit: 'flow-measure', subj: '기계유체역학', q: '물이 흐르는 관에 꽂은 피토관이 수은 U자관(비중 13.6)에 이어져 있고 수은 높이 차가 {h} mm다. 유속은 약 몇 m/s인가?',
  def: { h: 50 }, vary: { h: [10, 200, 10] }, ans: ['Math.sqrt(2*9.8*h/1000*(13.6-1))', 'm/s'],
  traps: [['Math.sqrt(2*9.8*h/1000*13.6)', '13.6에서 1을 빼지 않았어요(관 속도 물)'], ['Math.sqrt(2*9.8*h/1000)', '수은 비중을 무시했어요'], ['Math.sqrt(2*9.8*h*(13.6-1))', 'mm를 m로 바꾸지 않았어요']],
  key: '액주계: V = √(2gh(s₀/s − 1)).', given: [['h', '{=h/1000} m'], ['s₀/s', '13.6/1']], find: 'V',
  steps: [['수두', '{=h/1000} × 12.6', '= {=h/1000*12.6} m(물 기준)'], ['V', '√(2 × 9.8 × …)', '≈ {=Math.sqrt(2*9.8*h/1000*(13.6-1))} m/s']] });
T({ part: '3-3', unit: 'flow-measure', subj: '기계유체역학', q: '오리피스(단면적 {A} cm², 유량계수 {C})에 수두 {h} m가 걸린다. 유량은 약 몇 L/s인가?',
  def: { A: 20, C: 0.62, h: 2 }, vary: { A: [5, 100, 5], C: [0.6, 0.7, 0.01], h: [0.5, 8, 0.5] }, ans: ['C*A/1e4*Math.sqrt(2*9.8*h)*1000', 'L/s'],
  traps: [['A/1e4*Math.sqrt(2*9.8*h)*1000', '유량계수를 곱하지 않았어요(이론 유량)'], ['C*A/1e4*Math.sqrt(2*9.8*h)', 'm³/s에서 멈췄어요'], ['C*A/1e4*2*9.8*h*1000', '제곱근을 안 했어요']],
  key: 'Q = C·A·√(2gh).', given: [['A', '{=A/1e4} m²'], ['C', '{C}'], ['h', '{h} m']], find: 'Q',
  steps: [['V이론', '√(2 × 9.8 × {h})', '≈ {=Math.sqrt(2*9.8*h)} m/s'], ['Q', '{C} × {=A/1e4} × V × 1000', '≈ {=C*A/1e4*Math.sqrt(2*9.8*h)*1000} L/s']] });
// ── momentum
T({ part: '3-3', unit: 'momentum', subj: '기계유체역학', q: '지름 {d} mm 노즐에서 {V} m/s로 나온 물 분류가 고정된 평판에 수직으로 부딪친다. 판이 받는 힘은 약 몇 N인가?',
  def: { d: 50, V: 20 }, vary: { d: [10, 100, 5], V: [5, 40, 1] }, ans: ['1000*Math.PI*(d/1000)**2/4*V*V', 'N'],
  traps: [['1000*Math.PI*(d/1000)**2/4*V', '속도를 한 번만 곱했어요(질량유량)'], ['1000*Math.PI*(d/1000)**2/4*V*V/2', '½을 붙였어요(에너지 식과 혼동)'], ['1000*Math.PI*(d/1000)**2*V*V', '넓이에서 4로 나누지 않았어요']],
  key: '고정 평판 수직: F = ρQV = ρAV².', given: [['d', '{=d/1000} m'], ['V', '{V} m/s']], find: 'F',
  steps: [['Q', 'A × {V}', '≈ {=Math.PI*(d/1000)**2/4*V} m³/s'], ['ρQV', '1000 × Q × {V}', '≈ {=1000*Math.PI*(d/1000)**2/4*V*V} N']] });
T({ part: '3-3', unit: 'momentum', subj: '기계유체역학', q: '유량 {Q} L/s, 속도 {V} m/s인 물 분류가 {u} m/s로 같은 방향으로 물러나는 평판에 수직으로 부딪친다. 판이 받는 힘은 몇 N인가? (분류 단면적 일정)',
  def: { Q: 10, V: 20, u: 5 }, vary: { Q: [2, 40, 2], V: [10, 40, 2], u: [2, 8, 1] }, ans: ['1000*(Q/1000/V)*(V-u)**2', 'N'],
  traps: [['1000*Q/1000*V', '판이 고정된 것처럼 계산했어요'], ['1000*Q/1000*(V-u)', '상대속도를 한 번만 썼어요(유량은 그대로라고 봄)'], ['1000*(Q/1000/V)*(V+u)**2', '속도를 더했어요(다가오는 판)']],
  key: '이동판: 부딪히는 유량도 상대속도로 → F = ρA(V − u)².', given: [['A', 'Q/V = {=Q/1000/V} m²'], ['V − u', '{=V-u} m/s']], find: 'F',
  steps: [['A', '{=Q/1000} ÷ {V}', '= {=Q/1000/V} m²'], ['F', '1000 × A × {=V-u}²', '= {=1000*(Q/1000/V)*(V-u)**2} N']] });
T({ part: '3-3', unit: 'momentum', subj: '기계유체역학', q: '유량 {Q} L/s, 속도 {V} m/s인 물 분류가 고정 날개에서 정반대 방향(180°)으로 꺾여 나간다. 날개가 받는 힘은 몇 N인가?',
  def: { Q: 5, V: 10 }, vary: { Q: [1, 30, 1], V: [4, 30, 1] }, ans: ['2*1000*Q/1000*V', 'N'],
  traps: [['1000*Q/1000*V', '평판처럼 한 번만 셌어요(180°는 두 배)'], ['0', '속력이 같으니 변화가 없다고 봤어요(방향이 바뀜)'], ['2*1000*Q*V', 'L/s를 m³/s로 바꾸지 않았어요']],
  key: 'F = ρQ(V₁ − V₂), 되돌아오면 V₂ = −V → F = 2ρQV.', given: [['Q', '{=Q/1000} m³/s'], ['V', '{V} m/s']], find: 'F',
  steps: [['속도 변화', '{V} − (−{V})', '= {=2*V}'], ['ρQΔV', '1000 × {=Q/1000} × {=2*V}', '= {=2*1000*Q/1000*V} N']] });
// ── potential-flow
T({ part: '3-3', unit: 'potential-flow', subj: '기계유체역학', q: '순환 Γ = {G} m²/s인 자유와류의 중심에서 {r} m 떨어진 곳의 속도는 약 몇 m/s인가?',
  def: { G: 6, r: 1.5 }, vary: { G: [2, 30, 1], r: [1.2, 3, 0.1] }, ans: ['G/(2*Math.PI*r)', 'm/s'],
  traps: [['G/r', '2π를 빼먹었어요'], ['G/(2*Math.PI*r*r)', 'r을 제곱했어요'], ['G*2*Math.PI*r', '곱했어요']],
  key: '자유와류 V = Γ/(2πr) — 중심에 가까울수록 빠르다.', given: [['Γ', '{G}'], ['r', '{r} m']], find: 'V', steps: [['Γ/2πr', '{G} ÷ (2π × {r})', '≈ {=G/(2*Math.PI*r)} m/s']] });
T({ part: '3-3', unit: 'potential-flow', subj: '기계유체역학', q: '유동함수가 ψ = {a}xy인 흐름에서 점 (x, y) = ({x}, {y})의 x방향 속도 u는? (u = ∂ψ/∂y)',
  def: { a: 2, x: 4, y: 2 }, vary: { a: [2, 6, 1], x: [4, 7, 1], y: [2, 3, 1] }, ans: ['a*x', ''],
  traps: [['a*y', 'x로 미분했어요(그건 −v)'], ['-a*y', 'v를 구했어요'], ['a*x*y', '미분하지 않았어요']],
  key: 'u = ∂ψ/∂y, v = −∂ψ/∂x.', given: [['ψ', '{a}xy'], ['점', '({x}, {y})']], find: 'u', steps: [['∂ψ/∂y', '{a}x', ''], ['대입', '{a} × {x}', '= {=a*x}']] });
T({ part: '3-3', unit: 'potential-flow', subj: '기계유체역학', q: '반지름 {R} m인 원을 따라 접선 방향 속도가 {V} m/s로 일정하게 돈다. 이 원을 따라 잰 순환 Γ는 약 몇 m²/s인가?',
  def: { R: 0.5, V: 4 }, vary: { R: [0.2, 0.9, 0.1], V: [1, 20, 1] }, ans: ['2*Math.PI*R*V', 'm²/s'],
  traps: [['Math.PI*R*V', '반 바퀴만 셌어요'], ['Math.PI*R*R*V', '둘레 대신 넓이를 곱했어요'], ['V/(2*Math.PI*R)', '나눴어요']],
  key: 'Γ = ∮V·ds = V × 둘레(2πR).', given: [['R', '{R}'], ['V', '{V}']], find: 'Γ', steps: [['둘레 × V', '2π × {R} × {V}', '≈ {=2*Math.PI*R*V} m²/s']] });

// ═══ 3-4 관 속 흐름 ═══
// ── reynolds
T({ part: '3-4', unit: 'reynolds', subj: '기계유체역학', q: '지름 {d} mm 관에 동점성계수 {nu} × 10⁻⁶ m²/s인 물이 {V} m/s로 흐른다. 레이놀즈수는?',
  def: { d: 50, nu: 1, V: 0.5 }, vary: { d: [10, 100, 5], nu: [1.5, 5, 0.5], V: [0.1, 2, 0.1] }, ans: ['V*(d/1000)/(nu*1e-6)', ''],
  traps: [['V*d/(nu*1e-6)', '지름을 mm 그대로 넣었어요'], ['V*(d/1000)/nu', '10⁻⁶을 빼먹었어요'], ['(nu*1e-6)/(V*(d/1000))', '뒤집었어요']],
  key: 'Re = Vd/ν(= ρVd/μ).', given: [['V', '{V} m/s'], ['d', '{=d/1000} m'], ['ν', '{nu} × 10⁻⁶ m²/s']], find: 'Re',
  steps: [['Vd', '{V} × {=d/1000}', '= {=V*d/1000}'], ['÷ ν', '÷ {nu} × 10⁻⁶', '= {=V*(d/1000)/(nu*1e-6)}']] });
T({ part: '3-4', unit: 'reynolds', subj: '기계유체역학', q: '밀도 {r} kg/m³, 점성계수 {mu} Pa·s인 기름이 지름 {d} mm 관을 {V} m/s로 흐른다. 레이놀즈수는?',
  def: { r: 900, mu: 0.09, d: 100, V: 2 }, vary: { r: [800, 950, 10], mu: [0.02, 0.2, 0.01], d: [20, 200, 10], V: [0.5, 5, 0.5] }, ans: ['r*V*(d/1000)/mu', ''],
  traps: [['V*(d/1000)/mu', '밀도를 곱하지 않았어요'], ['r*V*d/mu', '지름을 mm 그대로 넣었어요'], ['mu/(r*V*(d/1000))', '뒤집었어요']],
  key: 'Re = ρVd/μ.', given: [['ρ', '{r}'], ['μ', '{mu}'], ['d', '{=d/1000} m'], ['V', '{V}']], find: 'Re',
  steps: [['ρVd', '{r} × {V} × {=d/1000}', '= {=r*V*d/1000}'], ['÷ μ', '÷ {mu}', '= {=r*V*(d/1000)/mu}']] });
T({ part: '3-4', unit: 'reynolds', subj: '기계유체역학', q: '지름 {d} mm 관에서 동점성계수 {nu} × 10⁻⁶ m²/s인 유체가 층류를 유지할 수 있는 최대 평균 유속은 약 몇 m/s인가? (임계 Re = 2100)',
  def: { d: 20, nu: 10 }, vary: { d: [10, 100, 5], nu: [2, 50, 2] }, ans: ['2100*nu*1e-6/(d/1000)', 'm/s'],
  traps: [['2100*nu*1e-6/d', '지름을 mm 그대로 넣었어요'], ['4000*nu*1e-6/(d/1000)', '난류 기준 4000을 썼어요'], ['2100*(d/1000)/(nu*1e-6)', '뒤집었어요']],
  key: 'Re = Vd/ν → V = Re·ν/d.', given: [['d', '{=d/1000} m'], ['ν', '{nu} × 10⁻⁶']], find: 'V',
  steps: [['V = 2100ν/d', '2100 × {nu} × 10⁻⁶ ÷ {=d/1000}', '≈ {=2100*nu*1e-6/(d/1000)} m/s']] });
// ── laminar-pipe
T({ part: '3-4', unit: 'laminar-pipe', subj: '기계유체역학', q: '원관 층류에서 평균 유속이 {V} m/s다. 관 중심의 최대 유속은 몇 m/s인가?',
  def: { V: 1.5 }, vary: { V: [0.1, 3, 0.1] }, ans: ['2*V', 'm/s'],
  traps: [['V', '어디서나 같다고 봤어요'], ['1.5*V', '평판 사이 흐름(1.5배)과 헷갈렸어요'], ['V/2', '반으로 나눴어요']],
  key: '원관 층류: Vmax = 2Vavg(포물선 분포).', given: [['Vavg', '{V} m/s']], find: 'Vmax', steps: [['× 2', '2 × {V}', '= {=2*V} m/s']] });
T({ part: '3-4', unit: 'laminar-pipe', subj: '기계유체역학', q: '지름 {d} mm, 길이 {L} m 관에 점성계수 {mu} Pa·s인 기름이 층류로 흐르고 압력 강하가 {dp} kPa다. 유량은 약 몇 L/s인가?',
  def: { d: 20, L: 10, mu: 0.1, dp: 50 }, vary: { d: [10, 40, 2], L: [5, 50, 5], mu: [0.05, 0.5, 0.05], dp: [10, 200, 10] }, ans: ['Math.PI*dp*1000*(d/1000)**4/(128*mu*L)*1000', 'L/s'],
  traps: [['Math.PI*dp*1000*(d/1000)**4/(128*mu*L)', 'm³/s에서 멈췄어요'], ['Math.PI*dp*1000*(d/1000)**4/(8*mu*L)*1000', '반지름 식의 8을 지름에 썼어요'], ['Math.PI*dp*1000*(d/2000)**4/(128*mu*L)*1000', '지름 자리에 반지름을 넣었어요']],
  key: '하겐-푸아죄유 Q = πΔp d⁴/(128μL)(반지름이면 πΔp r⁴/(8μL)).', given: [['Δp', '{=dp*1000} Pa'], ['d', '{=d/1000} m'], ['μ', '{mu}'], ['L', '{L} m']], find: 'Q',
  steps: [['d⁴', '{=d/1000}⁴', '= {=(d/1000)**4}'], ['Q', 'π × {=dp*1000} × d⁴ ÷ (128 × {mu} × {L})', '≈ {=Math.PI*dp*1000*(d/1000)**4/(128*mu*L)} m³/s'], ['L/s', '× 1000', '≈ {=Math.PI*dp*1000*(d/1000)**4/(128*mu*L)*1000} L/s']] });
T({ part: '3-4', unit: 'laminar-pipe', subj: '기계유체역학', q: '반지름 {R} mm 원관 층류에서 벽 전단응력이 {tw} Pa다. 중심에서 {r} mm 떨어진 곳의 전단응력은 몇 Pa인가?',
  def: { R: 50, tw: 8, r: 15 }, vary: { R: [40, 100, 5], tw: [2, 30, 1], r: [5, 15, 5] }, ans: ['tw*r/R', 'Pa'],
  traps: [['tw', '어디서나 같다고 봤어요'], ['tw*(r/R)**2', '제곱으로 줄어든다고 봤어요(속도 분포와 혼동)'], ['tw*(1-r/R)', '벽에서 잰 거리로 비례시켰어요']],
  key: '층류 전단응력은 중심 0에서 벽까지 직선으로 커진다: τ = τw·r/R.', given: [['R', '{R} mm'], ['τw', '{tw} Pa'], ['r', '{r} mm']], find: 'τ',
  steps: [['비', '{r} ÷ {R}', '= {=r/R}'], ['× τw', '× {tw}', '= {=tw*r/R} Pa']] });
// ── pipe-loss
T({ part: '3-4', unit: 'pipe-loss', subj: '기계유체역학', q: '길이 {L} m, 지름 {d} mm 관에 물이 {V} m/s로 흐르고 마찰계수 f = {f}다. 마찰 손실수두는 약 몇 m인가?',
  def: { L: 100, d: 100, V: 2, f: 0.02 }, vary: { L: [20, 500, 10], d: [50, 300, 10], V: [1.5, 4, 0.5], f: [0.015, 0.04, 0.005] }, ans: ['f*L/(d/1000)*V*V/(2*9.8)', 'm'],
  traps: [['f*L/d*V*V/(2*9.8)', '지름을 mm 그대로 넣었어요'], ['f*L/(d/1000)*V/(2*9.8)', '속도를 제곱하지 않았어요'], ['f*L/(d/1000)*V*V/9.8', '2g의 2를 빼먹었어요']],
  key: '달시-바이스바흐 hL = f(L/d)(V²/2g).', given: [['L', '{L} m'], ['d', '{=d/1000} m'], ['V', '{V}'], ['f', '{f}']], find: 'hL',
  steps: [['L/d', '{L} ÷ {=d/1000}', '= {=L/(d/1000)}'], ['V²/2g', '{V}² ÷ 19.6', '≈ {=V*V/(2*9.8)}'], ['hL', 'f × L/d × V²/2g', '≈ {=f*L/(d/1000)*V*V/(2*9.8)} m']] });
T({ part: '3-4', unit: 'pipe-loss', subj: '기계유체역학', q: '원관 층류에서 레이놀즈수가 {Re}다. 달시 마찰계수 f는?',
  def: { Re: 800 }, vary: { Re: [300, 900, 50] }, ans: ['64/Re', ''],
  traps: [['16/Re', '패닝 마찰계수(달시의 1/4)를 구했어요'], ['0.3164/Re**0.25', '난류 블라시우스 식을 썼어요'], ['Re/64', '뒤집었어요']],
  key: '층류 f = 64/Re(패닝은 16/Re).', given: [['Re', '{Re}']], find: 'f', steps: [['64/Re', '64 ÷ {Re}', '= {=64/Re}']] });
T({ part: '3-4', unit: 'pipe-loss', subj: '기계유체역학', q: '같은 관에서 유속만 {k}배로 늘리면(f 일정) 마찰 손실수두는 몇 배가 되는가?',
  def: { k: 2 }, vary: { k: [1.5, 4, 0.5] }, ans: ['k*k', '배'],
  traps: [['k', '속도에 그냥 비례한다고 봤어요(층류 관점)'], ['k**3', '세제곱(동력)과 헷갈렸어요'], ['Math.sqrt(k)', '제곱근으로 봤어요']],
  key: 'hL ∝ V²(f 일정).', given: [['V', '{k}배']], find: 'hL 배수', steps: [['V²', '{k}²', '= {=k*k}배']] });
// ── minor-loss
T({ part: '3-4', unit: 'minor-loss', subj: '기계유체역학', q: '손실계수 K = {K}인 밸브에 물이 {V} m/s로 흐른다. 부차적 손실수두는 약 몇 m인가?',
  def: { K: 5, V: 2 }, vary: { K: [1.5, 10, 0.5], V: [1.5, 5, 0.5] }, ans: ['K*V*V/(2*9.8)', 'm'],
  traps: [['K*V/(2*9.8)', '속도를 제곱하지 않았어요'], ['K*V*V/9.8', '2를 빼먹었어요'], ['K*V*V/2', 'g로 나누지 않았어요']],
  key: 'hL = K(V²/2g).', given: [['K', '{K}'], ['V', '{V} m/s']], find: 'hL', steps: [['V²/2g', '{V}² ÷ 19.6', '≈ {=V*V/(2*9.8)}'], ['× K', '× {K}', '≈ {=K*V*V/(2*9.8)} m']] });
T({ part: '3-4', unit: 'minor-loss', subj: '기계유체역학', q: '관이 급히 넓어져 유속이 {V1} m/s에서 {V2} m/s로 줄었다. 급확대 손실수두는 약 몇 m인가?',
  def: { V1: 6, V2: 1.5 }, vary: { V1: [5, 8, 0.5], V2: [1, 2.5, 0.5] }, ans: ['(V1-V2)**2/(2*9.8)', 'm'],
  traps: [['(V1*V1-V2*V2)/(2*9.8)', '제곱의 차를 썼어요(속도 차의 제곱이어야)'], ['V1*V1/(2*9.8)', '출구 손실처럼 V₁만 썼어요'], ['(V1-V2)/(2*9.8)', '제곱하지 않았어요']],
  key: '급확대 hL = (V₁ − V₂)²/2g.', given: [['V₁', '{V1}'], ['V₂', '{V2}']], find: 'hL', steps: [['차', '{V1} − {V2}', '= {=V1-V2}'], ['²/2g', '', '≈ {=(V1-V2)**2/(2*9.8)} m']] });
T({ part: '3-4', unit: 'minor-loss', subj: '기계유체역학', q: '폭 {b} m, 높이 {h} m인 직사각형 관이 물로 꽉 차 흐른다. 수력반경은 몇 m인가?',
  def: { b: 0.4, h: 0.2 }, vary: { b: [0.3, 1, 0.1], h: [0.1, 0.25, 0.05] }, ans: ['b*h/(2*(b+h))', 'm'],
  traps: [['b*h/(b+h)', '둘레를 반만 셌어요'], ['4*b*h/(2*(b+h))', '수력지름(4Rh)을 구했어요'], ['2*(b+h)/(b*h)', '뒤집었어요']],
  key: '수력반경 Rh = A/P(젖은 둘레), 수력지름 = 4Rh.', given: [['A', '{=b*h} m²'], ['P', '{=2*(b+h)} m']], find: 'Rh',
  steps: [['A', '{b} × {h}', '= {=b*h}'], ['P', '2 × ({b} + {h})', '= {=2*(b+h)}'], ['A/P', '', '= {=b*h/(2*(b+h))} m']] });

// ═══ 3-5 상사 ═══
// ── similarity
T({ part: '3-5', unit: 'similarity', subj: '기계유체역학', q: '실물 길이의 1/{n} 모형으로 같은 유체 속에서 레이놀즈 상사를 맞춘다. 실물 속도가 {V} m/s라면 모형 속도는 몇 m/s인가?',
  def: { n: 10, V: 2 }, vary: { n: [4, 25, 1], V: [0.5, 5, 0.5] }, ans: ['V*n', 'm/s'],
  traps: [['V/n', '모형이니 느리다고 봤어요'], ['V*Math.sqrt(n)', '프루드 상사처럼 했어요'], ['V/Math.sqrt(n)', '프루드 상사(모형 쪽)를 썼어요']],
  key: '레이놀즈 상사: VL/ν 같음 → 같은 유체면 V ∝ 1/L.', given: [['축척', '1/{n}'], ['V실물', '{V}']], find: 'V모형', steps: [['V × n', '{V} × {n}', '= {=V*n} m/s']] });
T({ part: '3-5', unit: 'similarity', subj: '기계유체역학', q: '배의 1/{n} 모형으로 프루드 상사를 맞춘다. 실물 속도가 {V} m/s라면 모형 속도는 약 몇 m/s인가?',
  def: { n: 25, V: 10 }, vary: { n: [4, 64, 1], V: [2, 20, 1] }, ans: ['V/Math.sqrt(n)', 'm/s'],
  traps: [['V/n', '축척비를 그대로 나눴어요'], ['V*Math.sqrt(n)', '거꾸로 곱했어요'], ['V/n**2', '제곱으로 나눴어요']],
  key: '프루드 상사: V/√(gL) 같음 → V ∝ √L.', given: [['축척', '1/{n}'], ['V실물', '{V}']], find: 'V모형', steps: [['÷ √n', '{V} ÷ √{n}', '≈ {=V/Math.sqrt(n)} m/s']] });
T({ part: '3-5', unit: 'similarity', subj: '기계유체역학', q: '어떤 현상에 관계된 변수가 {k}개이고 기본 차원(M·L·T)이 3개다. 버킹엄 π 정리로 얻는 무차원수는 몇 개인가?',
  def: { k: 7 }, vary: { k: [4, 10, 1] }, ans: ['k-3', '개'],
  traps: [['k', '빼지 않았어요'], ['k+3', '더했어요'], ['k-2', '기본 차원을 2개로 셌어요']],
  key: 'π 개수 = 변수 수 − 기본 차원 수.', given: [['변수', '{k}'], ['기본 차원', '3']], find: 'π 개수', steps: [['빼기', '{k} − 3', '= {=k-3}']] });

// ═══ 3-6 외부 흐름·개수로·압축성·유체기계 ═══
// ── drag-lift
T({ part: '3-6', unit: 'drag-lift', subj: '기계유체역학', q: '정면 면적 {A} m², 항력계수 {C}인 자동차가 {V} m/s로 달린다(공기 밀도 1.2 kg/m³). 항력은 몇 N인가?',
  def: { A: 2, C: 0.3, V: 30 }, vary: { A: [1.5, 3, 0.1], C: [0.25, 0.5, 0.05], V: [10, 40, 2] }, ans: ['C*1.2*V*V*A/2', 'N'],
  traps: [['C*1.2*V*V*A', '½을 빼먹었어요'], ['C*1.2*V*A/2', '속도를 제곱하지 않았어요'], ['C*1.2*V**3*A/2', '세제곱했어요(항력 동력)']],
  key: 'D = CD·(ρV²/2)·A.', given: [['CD', '{C}'], ['ρ', '1.2'], ['V', '{V}'], ['A', '{A}']], find: 'D',
  steps: [['동압', '1.2 × {V}² ÷ 2', '= {=1.2*V*V/2} Pa'], ['× CD·A', '× {C} × {A}', '= {=C*1.2*V*V*A/2} N']] });
T({ part: '3-6', unit: 'drag-lift', subj: '기계유체역학', q: '항력 {D} N을 받으며 {V} m/s로 달리는 물체가 항력을 이기는 데 드는 동력은 몇 kW인가?',
  def: { D: 500, V: 30 }, vary: { D: [100, 2000, 50], V: [5, 50, 5] }, ans: ['D*V/1000', 'kW'],
  traps: [['D*V', 'W 값을 kW로 적었어요'], ['D/V/1000', '나눴어요'], ['D*V*V/1000', '속도를 제곱했어요']],
  key: '동력 = 힘 × 속도.', given: [['D', '{D} N'], ['V', '{V} m/s']], find: 'P', steps: [['DV', '{D} × {V}', '= {=D*V} W = {=D*V/1000} kW']] });
T({ part: '3-6', unit: 'drag-lift', subj: '기계유체역학', q: '지름 {d} mm인 작은 구가 점성계수 {mu} Pa·s인 기름 속을 {V} mm/s로 천천히 움직인다(스토크스 영역). 항력은 몇 mN인가?',
  def: { d: 2, mu: 0.5, V: 10 }, vary: { d: [1, 5, 0.5], mu: [0.2, 2, 0.1], V: [2, 30, 2] }, ans: ['3*Math.PI*mu*(V/1000)*(d/1000)*1000', 'mN'],
  traps: [['3*Math.PI*mu*V*d*1000', 'mm 단위를 그대로 넣었어요'], ['6*Math.PI*mu*(V/1000)*(d/1000)*1000', '반지름 식의 6π에 지름을 넣었어요'], ['3*Math.PI*mu*(V/1000)*(d/1000)', 'N에서 멈췄어요']],
  key: '스토크스 D = 3πμVd(= 6πμVr), Re < 1.', given: [['μ', '{mu}'], ['V', '{=V/1000} m/s'], ['d', '{=d/1000} m']], find: 'D [mN]',
  steps: [['3πμVd', '3π × {mu} × {=V/1000} × {=d/1000}', '≈ {=3*Math.PI*mu*(V/1000)*(d/1000)} N'], ['mN', '× 1000', '≈ {=3*Math.PI*mu*(V/1000)*(d/1000)*1000} mN']] });
// ── open-channel
T({ part: '3-6', unit: 'open-channel', subj: '기계유체역학', q: '수심 {h} m인 개수로에서 물이 {V} m/s로 흐른다. 프루드수는 약 얼마인가?',
  def: { h: 1, V: 4 }, vary: { h: [0.2, 3, 0.1], V: [0.5, 8, 0.5] }, ans: ['V/Math.sqrt(9.8*h)', ''],
  traps: [['V/(9.8*h)', '제곱근을 빼먹었어요'], ['V/Math.sqrt(h)', 'g를 빼먹었어요'], ['Math.sqrt(9.8*h)/V', '뒤집었어요']],
  key: 'Fr = V/√(gh) — 1보다 크면 사류, 작으면 상류.', given: [['h', '{h} m'], ['V', '{V} m/s']], find: 'Fr',
  steps: [['√(gh)', '√(9.8 × {h})', '≈ {=Math.sqrt(9.8*h)} m/s'], ['V ÷', '{V} ÷ …', '≈ {=V/Math.sqrt(9.8*h)}']] });
T({ part: '3-6', unit: 'open-channel', subj: '기계유체역학', q: '수심 {h} m, 유속 {V} m/s인 개수로 흐름의 비에너지는 약 몇 m인가?',
  def: { h: 1.2, V: 3 }, vary: { h: [0.3, 3, 0.1], V: [1.5, 6, 0.5] }, ans: ['h+V*V/(2*9.8)', 'm'],
  traps: [['V*V/(2*9.8)', '수심을 빼먹었어요'], ['h+V*V/9.8', '2를 빼먹었어요'], ['h+V/(2*9.8)', '속도를 제곱하지 않았어요']],
  key: '비에너지 E = h + V²/(2g)(바닥 기준).', given: [['h', '{h}'], ['V', '{V}']], find: 'E', steps: [['V²/2g', '{V}² ÷ 19.6', '≈ {=V*V/(2*9.8)}'], ['+ h', '+ {h}', '≈ {=h+V*V/(2*9.8)} m']] });
T({ part: '3-6', unit: 'open-channel', subj: '기계유체역학', q: '폭 {b} m 직사각형 수로에 물이 깊이 {h} m로 흐른다. 수력반경은 몇 m인가?',
  def: { b: 4, h: 1 }, vary: { b: [2, 8, 0.5], h: [0.3, 1.5, 0.1] }, ans: ['b*h/(b+2*h)', 'm'],
  traps: [['b*h/(2*(b+h))', '수면까지 젖은 둘레에 넣었어요(닫힌 관처럼)'], ['h', '수심을 그대로 썼어요'], ['b*h/(b+h)', '옆벽을 하나만 셌어요']],
  key: '개수로 젖은 둘레 = 바닥 + 양옆(수면은 빼기): P = b + 2h.', given: [['A', '{=b*h}'], ['P', '{b} + 2 × {h}']], find: 'Rh',
  steps: [['A', '{b} × {h}', '= {=b*h} m²'], ['P', '{b} + {=2*h}', '= {=b+2*h} m'], ['A/P', '', '= {=b*h/(b+2*h)} m']] });
// ── compressible
T({ part: '3-6', unit: 'compressible', subj: '기계유체역학', q: '온도 {t} ℃인 공기(k = 1.4, R = 287 J/kg·K) 속 음속은 약 몇 m/s인가?',
  def: { t: 15 }, vary: { t: [5, 100, 5] }, ans: ['Math.sqrt(1.4*287*(t+273))', 'm/s'],
  traps: [['Math.sqrt(1.4*287*t)', '섭씨 그대로 넣었어요'], ['Math.sqrt(1.4*0.287*(t+273))', 'R을 kJ 단위로 넣었어요'], ['Math.sqrt(287*(t+273))', 'k를 빼먹었어요']],
  key: 'c = √(kRT), R은 J/kg·K, T는 K.', given: [['T', '{=t+273} K']], find: 'c', steps: [['kRT', '1.4 × 287 × {=t+273}', '= {=1.4*287*(t+273)}'], ['√', '', '≈ {=Math.sqrt(1.4*287*(t+273))} m/s']] });
T({ part: '3-6', unit: 'compressible', subj: '기계유체역학', q: '음속이 {c} m/s인 공기 속을 비행기가 {V} m/s로 난다. 마하수는?',
  def: { c: 340, V: 680 }, vary: { c: [300, 350, 5], V: [400, 1000, 20] }, ans: ['V/c', ''],
  traps: [['c/V', '뒤집었어요'], ['V*c', '곱했어요'], ['V/c*3.6', 'km/h 환산을 섞었어요']],
  key: 'Ma = V/c.', given: [['V', '{V}'], ['c', '{c}']], find: 'Ma', steps: [['V/c', '{V} ÷ {c}', '≈ {=V/c}']] });
T({ part: '3-6', unit: 'compressible', subj: '기계유체역학', q: '절대온도가 {k}배가 되면 기체 속 음속은 몇 배가 되는가?',
  def: { k: 4 }, vary: { k: [1.5, 9, 0.5] }, ans: ['Math.sqrt(k)', '배'],
  traps: [['k', '온도에 그냥 비례한다고 봤어요'], ['k*k', '제곱으로 봤어요'], ['1', '변하지 않는다고 봤어요']],
  key: 'c = √(kRT) ∝ √T.', given: [['T', '{k}배']], find: 'c 배수', steps: [['√', '√{k}', '≈ {=Math.sqrt(k)}배']] });
// ── fluid-machine
T({ part: '3-6', unit: 'fluid-machine', subj: '기계유체역학', q: '펌프가 물 {Q} m³/min을 양정 {H} m로 올린다. 효율이 {eta} %라면 필요한 축동력은 약 몇 kW인가?',
  def: { Q: 1.2, H: 30, eta: 75 }, vary: { Q: [0.3, 6, 0.1], H: [5, 80, 5], eta: [60, 90, 5] }, ans: ['9.8*(Q/60)*H/(eta/100)', 'kW'],
  traps: [['9.8*(Q/60)*H*(eta/100)', '효율을 곱했어요(나눠야 — 축동력이 더 큼)'], ['9.8*Q*H/(eta/100)', 'm³/min을 m³/s로 바꾸지 않았어요'], ['9.8*(Q/60)*H', '효율을 빼먹었어요(수동력)']],
  key: '수동력 = γQH, 축동력 = γQH/η. Q는 m³/s.', given: [['Q', '{Q} m³/min = {=Q/60} m³/s'], ['H', '{H} m'], ['η', '{eta} %']], find: 'P축',
  steps: [['수동력', '9.8 × {=Q/60} × {H}', '≈ {=9.8*(Q/60)*H} kW'], ['÷ η', '÷ {=eta/100}', '≈ {=9.8*(Q/60)*H/(eta/100)} kW']] });
T({ part: '3-6', unit: 'fluid-machine', subj: '기계유체역학', q: '같은 펌프의 회전수를 {N1} rpm에서 {N2} rpm으로 올리면 양정은 몇 배가 되는가?',
  def: { N1: 1200, N2: 1800 }, vary: { N1: [900, 1500, 100], N2: [1600, 3600, 100] }, ans: ['(N2/N1)**2', '배'],
  traps: [['N2/N1', '유량 법칙(1제곱)을 썼어요'], ['(N2/N1)**3', '동력 법칙(3제곱)을 썼어요'], ['(N1/N2)**2', '비를 뒤집었어요']],
  key: '상사법칙: Q ∝ N, H ∝ N², P ∝ N³.', given: [['N₁', '{N1}'], ['N₂', '{N2}']], find: 'H 배수', steps: [['비', '{N2}/{N1}', '= {=N2/N1}'], ['²', '', '= {=(N2/N1)**2}배']] });
T({ part: '3-6', unit: 'fluid-machine', subj: '기계유체역학', q: '회전수를 {k}배로 올리면 같은 펌프의 축동력은 몇 배가 되는가?',
  def: { k: 1.5 }, vary: { k: [1.2, 3, 0.1] }, ans: ['k**3', '배'],
  traps: [['k', '1제곱으로 봤어요'], ['k*k', '양정 법칙(2제곱)을 썼어요'], ['k**4', '네제곱으로 봤어요']],
  key: '동력 ∝ N³.', given: [['N', '{k}배']], find: 'P 배수', steps: [['³', '{k}³', '≈ {=k**3}배']] });

// ═══ 4-4 유압의 원리 ═══
// ── pascal
T({ part: '4-4', unit: 'pascal', subj: '기계재료 및 유압기기', q: '유압 잭의 작은 피스톤 지름은 {d1} mm, 큰 피스톤 지름은 {d2} mm이다. 작은 피스톤을 {F1} N으로 누르면 큰 피스톤은 몇 N을 들어 올리는가?',
  def: { d1: 20, d2: 100, F1: 200 }, vary: { d1: [10, 40, 5], d2: [60, 200, 10], F1: [50, 500, 50] }, ans: ['F1*(d2/d1)**2', 'N'],
  traps: [['F1*d2/d1', '지름 비만 곱했어요 — 힘은 넓이 비(지름 비의 제곱)로 커진다'], ['F1*(d1/d2)**2', '넓이 비를 뒤집었어요(큰 쪽이 더 작은 힘이 됨)'], ['F1', '힘이 그대로 전해진다고 봤어요 — 그대로 전해지는 건 압력']],
  key: '압력이 같다: F₁/A₁ = F₂/A₂ → F₂ = F₁ × (d₂/d₁)².', given: [['d₁', '{d1} mm'], ['d₂', '{d2} mm'], ['F₁', '{F1} N']], find: 'F₂',
  steps: [['지름 비', '{d2} ÷ {d1}', '= {=d2/d1}'], ['넓이 비', '({=d2/d1})²', '= {=(d2/d1)**2}'], ['F₂', '{F1} × {=(d2/d1)**2}', '= {=F1*(d2/d1)**2} N']] });
T({ part: '4-4', unit: 'pascal', subj: '기계재료 및 유압기기', q: '안지름 {D} mm인 유압 실린더에 {p} MPa의 기름이 들어간다. 피스톤이 미는 힘은 약 몇 kN인가?',
  def: { D: 80, p: 7 }, vary: { D: [40, 160, 10], p: [2, 21, 1] }, ans: ['p*Math.PI*D*D/4/1000', 'kN'],
  traps: [['p*Math.PI*D*D/1000', '넓이에서 ÷ 4를 빼먹었어요(지름을 반지름 자리에)'], ['p*Math.PI*D*D/4', 'N을 kN으로 바꾸지 않았어요'], ['p*D*D/1000', 'π/4를 빼먹었어요(정사각형 넓이)']],
  key: 'F = p × A. MPa = N/mm²이라 넓이를 mm²로 넣으면 바로 N이 나온다.', given: [['D', '{D} mm'], ['p', '{p} MPa = {p} N/mm²']], find: 'F [kN]',
  steps: [['A', 'π × {D}² ÷ 4', '≈ {=Math.PI*D*D/4} mm²'], ['F', '{p} × {=Math.PI*D*D/4}', '≈ {=p*Math.PI*D*D/4} N'], ['kN', '÷ 1000', '≈ {=p*Math.PI*D*D/4/1000} kN']] });
T({ part: '4-4', unit: 'pascal', subj: '기계재료 및 유압기기', q: '유압 잭의 작은 피스톤(지름 {d1} mm)을 {x1} mm 눌러 내렸다. 큰 피스톤(지름 {d2} mm)은 몇 mm 올라가는가?',
  def: { d1: 20, d2: 80, x1: 160 }, vary: { d1: [10, 40, 5], d2: [60, 200, 10], x1: [50, 300, 10] }, ans: ['x1*(d1/d2)**2', 'mm'],
  traps: [['x1*d1/d2', '지름 비만 곱했어요 — 밀려간 기름 부피(넓이 × 거리)가 같다'], ['x1*(d2/d1)**2', '힘처럼 거리도 커진다고 봤어요'], ['x1', '같은 거리만큼 움직인다고 봤어요']],
  key: '밀어낸 기름 부피가 같다: A₁x₁ = A₂x₂. 힘을 얻은 만큼 거리를 잃는다(일은 같다).', given: [['d₁', '{d1} mm'], ['d₂', '{d2} mm'], ['x₁', '{x1} mm']], find: 'x₂',
  steps: [['넓이 비', '({d1}/{d2})²', '= {=(d1/d2)**2}'], ['x₂', '{x1} × {=(d1/d2)**2}', '= {=x1*(d1/d2)**2} mm']] });

// ═══ 5-5 운동학 ═══
// ── kinematics
T({ part: '5-5', unit: 'kinematics', subj: '기계제작법 및 기계동력학', q: '공을 수평에서 {th}° 위로 {v0} m/s로 던졌다. 공이 올라가는 최고 높이는 약 몇 m인가? (g = 9.8 m/s²)',
  def: { th: 40, v0: 20 }, vary: { th: [32, 68, 4], v0: [5, 30, 1] }, ans: ['(v0*Math.sin(th*Math.PI/180))**2/(2*9.8)', 'm'],
  traps: [['v0*v0*Math.sin(th*Math.PI/180)/(2*9.8)', 'sinθ를 제곱하지 않았어요 — 제곱하는 건 수직 속도 전체'], ['v0*v0/(2*9.8)', '각도를 무시하고 똑바로 위로 던진 것처럼 풀었어요'], ['(v0*Math.sin(th*Math.PI/180))**2/9.8', '2를 빼먹었어요']],
  key: '최고 높이는 수직 성분만 본다: vᵧ = v₀sinθ, H = vᵧ²/(2g).', given: [['v₀', '{v0} m/s'], ['θ', '{th}°']], find: 'H',
  steps: [['vᵧ', '{v0} × sin{th}°', '≈ {=v0*Math.sin(th*Math.PI/180)} m/s'], ['H', 'vᵧ² ÷ (2 × 9.8)', '≈ {=(v0*Math.sin(th*Math.PI/180))**2/(2*9.8)} m']] });
T({ part: '5-5', unit: 'kinematics', subj: '기계제작법 및 기계동력학', q: '{v0} m/s로 달리던 수레가 {a} m/s²로 {t}초 동안 가속했다. 그동안 간 거리는 몇 m인가?',
  def: { v0: 5, a: 2, t: 4 }, vary: { v0: [2, 10, 1], a: [1, 4, 0.5], t: [3, 10, 1] }, ans: ['v0*t+0.5*a*t*t', 'm'],
  traps: [['v0*t+a*t*t', '½을 빼먹었어요(나중 속도 × 시간과 같은 값)'], ['v0*t', '가속을 무시했어요'], ['v0*t+0.5*a*t', 't를 제곱하지 않았어요']],
  key: '등가속도: s = v₀t + ½at².', given: [['v₀', '{v0} m/s'], ['a', '{a} m/s²'], ['t', '{t} s']], find: 's',
  steps: [['v₀t', '{v0} × {t}', '= {=v0*t} m'], ['½at²', '0.5 × {a} × {t}²', '= {=0.5*a*t*t} m'], ['합', '', '= {=v0*t+0.5*a*t*t} m']] });
T({ part: '5-5', unit: 'kinematics', subj: '기계제작법 및 기계동력학', q: '높이 {h} m인 절벽 끝에서 돌을 수평으로 {v0} m/s로 던졌다. 돌은 절벽에서 수평으로 약 몇 m 떨어진 곳에 닿는가? (g = 9.8 m/s²)',
  def: { h: 20, v0: 10 }, vary: { h: [10, 80, 5], v0: [3, 25, 1] }, ans: ['v0*Math.sqrt(2*h/9.8)', 'm'],
  traps: [['v0*Math.sqrt(h/9.8)', '2를 빼먹었어요(h = ½gt²)'], ['v0*2*h/9.8', '제곱근을 빼먹었어요'], ['v0*Math.sqrt(2*h*9.8)', 'g로 나눠야 할 것을 곱했어요(바닥 속도 식과 섞임)']],
  key: '수평은 일정 속도, 수직은 자유낙하: t = √(2h/g), x = v₀t.', given: [['h', '{h} m'], ['v₀', '{v0} m/s']], find: 'x',
  steps: [['t', '√(2 × {h} ÷ 9.8)', '≈ {=Math.sqrt(2*h/9.8)} s'], ['x', '{v0} × t', '≈ {=v0*Math.sqrt(2*h/9.8)} m']] });
// ── circular-motion
T({ part: '5-5', unit: 'circular-motion', subj: '기계제작법 및 기계동력학', q: '반지름 {r} m인 원을 {v} m/s로 도는 물체의 구심가속도는 몇 m/s²인가?',
  def: { r: 5, v: 10 }, vary: { r: [1.5, 20, 0.5], v: [3, 30, 1] }, ans: ['v*v/r', 'm/s²'],
  traps: [['v/r', '속도를 제곱하지 않았어요(그건 각속도 ω)'], ['v*v*r', '반지름으로 나눠야 할 것을 곱했어요'], ['v*v/(2*r)', '운동에너지 식의 ½을 섞었어요']],
  key: 'aₙ = v²/r = rω². 방향만 바뀌어도 가속도가 있다.', given: [['r', '{r} m'], ['v', '{v} m/s']], find: 'aₙ',
  steps: [['v²', '{v}²', '= {=v*v}'], ['÷ r', '÷ {r}', '≈ {=v*v/r} m/s²']] });
T({ part: '5-5', unit: 'circular-motion', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg인 추를 반지름 {r} m로 {N} rpm 돌린다. 줄이 당겨야 하는 구심력은 약 몇 N인가?',
  def: { m: 2, r: 0.5, N: 120 }, vary: { m: [0.5, 10, 0.5], r: [0.2, 2, 0.1], N: [60, 600, 30] }, ans: ['m*r*(2*Math.PI*N/60)**2', 'N'],
  traps: [['m*r*N*N', 'rpm을 rad/s로 바꾸지 않았어요'], ['m*r*(2*Math.PI*N/60)', 'ω를 제곱하지 않았어요'], ['m*r*(2*Math.PI*N)**2', '÷ 60을 빼먹었어요(분당을 초당으로)']],
  key: 'F = mrω², ω = 2πN/60 [rad/s].', given: [['m', '{m} kg'], ['r', '{r} m'], ['N', '{N} rpm']], find: 'F',
  steps: [['ω', '2π × {N} ÷ 60', '≈ {=2*Math.PI*N/60} rad/s'], ['F', '{m} × {r} × ω²', '≈ {=m*r*(2*Math.PI*N/60)**2} N']] });
T({ part: '5-5', unit: 'circular-motion', subj: '기계제작법 및 기계동력학', q: '지름 {D} mm인 바퀴가 {N} rpm으로 돈다. 바퀴 둘레의 속도는 약 몇 m/s인가?',
  def: { D: 300, N: 1200 }, vary: { D: [100, 800, 50], N: [300, 3000, 100] }, ans: ['Math.PI*D*N/60000', 'm/s'],
  traps: [['Math.PI*D*N/60', 'mm를 m로 바꾸지 않았어요'], ['2*Math.PI*D*N/60000', '지름을 반지름처럼 2π에 곱했어요'], ['Math.PI*D*N/1000', '÷ 60을 빼먹었어요(m/min)']],
  key: 'v = πDN/60(D는 m) — mm로 받으면 ÷ 1000을 더해 πDN/60000.', given: [['D', '{D} mm = {=D/1000} m'], ['N', '{N} rpm']], find: 'v',
  steps: [['한 바퀴', 'π × {=D/1000}', '≈ {=Math.PI*D/1000} m'], ['× 초당 회전', '× {N} ÷ 60', '≈ {=Math.PI*D*N/60000} m/s']] });

// ═══ 5-6 질점의 동역학 ═══
// ── particle-dynamics
T({ part: '5-6', unit: 'particle-dynamics', subj: '기계제작법 및 기계동력학', q: '경사각 {th}°인 비탈에서 상자가 미끄러져 내려간다. 마찰계수가 {mu}일 때 상자의 가속도는 약 몇 m/s²인가? (g = 9.8 m/s²)',
  def: { th: 30, mu: 0.2 }, vary: { th: [25, 60, 5], mu: [0.1, 0.3, 0.05] }, ans: ['9.8*(Math.sin(th*Math.PI/180)-mu*Math.cos(th*Math.PI/180))', 'm/s²'],
  traps: [['9.8*Math.sin(th*Math.PI/180)', '마찰을 빼먹었어요'], ['9.8*(Math.sin(th*Math.PI/180)-mu)', '수직항력을 mg로 봤어요(cosθ를 빼먹음)'], ['9.8*(Math.sin(th*Math.PI/180)+mu*Math.cos(th*Math.PI/180))', '마찰을 운동 방향으로 더했어요']],
  key: '비탈 방향: mg sinθ − μmg cosθ = ma → a = g(sinθ − μcosθ).', given: [['θ', '{th}°'], ['μ', '{mu}']], find: 'a',
  steps: [['sinθ', 'sin{th}°', '≈ {=Math.sin(th*Math.PI/180)}'], ['μcosθ', '{mu} × cos{th}°', '≈ {=mu*Math.cos(th*Math.PI/180)}'], ['a', '9.8 × (차)', '≈ {=9.8*(Math.sin(th*Math.PI/180)-mu*Math.cos(th*Math.PI/180))} m/s²']] });
T({ part: '5-6', unit: 'particle-dynamics', subj: '기계제작법 및 기계동력학', q: '{V} km/h로 달리던 차가 급제동했다. 타이어와 길의 마찰계수가 {mu}라면 멈출 때까지 약 몇 m 미끄러지는가? (g = 9.8 m/s²)',
  def: { V: 72, mu: 0.5 }, vary: { V: [30, 120, 10], mu: [0.3, 0.9, 0.1] }, ans: ['(V/3.6)**2/(2*mu*9.8)', 'm'],
  traps: [['V*V/(2*mu*9.8)', 'km/h를 m/s로 바꾸지 않았어요'], ['(V/3.6)**2/(mu*9.8)', '2를 빼먹었어요'], ['(V/3.6)/(2*mu*9.8)', '속도를 제곱하지 않았어요']],
  key: '마찰 감속도 a = μg, 제동거리 s = v²/(2μg). km/h ÷ 3.6 = m/s.', given: [['V', '{V} km/h = {=V/3.6} m/s'], ['μ', '{mu}']], find: 's',
  steps: [['v', '{V} ÷ 3.6', '≈ {=V/3.6} m/s'], ['s', 'v² ÷ (2 × {mu} × 9.8)', '≈ {=(V/3.6)**2/(2*mu*9.8)} m']] });
T({ part: '5-6', unit: 'particle-dynamics', subj: '기계제작법 및 기계동력학', q: '마찰 없는 도르래에 줄을 걸고 한쪽에 {m1} kg, 다른 쪽에 {m2} kg을 달았다. 놓았을 때 가속도는 약 몇 m/s²인가? (g = 9.8 m/s²)',
  def: { m1: 6, m2: 2 }, vary: { m1: [4, 20, 1], m2: [1, 3, 1] }, ans: ['(m1-m2)*9.8/(m1+m2)', 'm/s²'],
  traps: [['(m1-m2)*9.8/m1', '무거운 쪽 질량만으로 나눴어요 — 둘이 같이 움직인다'], ['(m1-m2)*9.8', '질량으로 나누지 않았어요'], ['(m1-m2)/(m1+m2)', 'g를 빼먹었어요']],
  key: '끄는 힘 = 무게 차 (m₁ − m₂)g, 움직이는 질량 = m₁ + m₂.', given: [['m₁', '{m1} kg'], ['m₂', '{m2} kg']], find: 'a',
  steps: [['무게 차', '({m1} − {m2}) × 9.8', '= {=(m1-m2)*9.8} N'], ['÷ 전체 질량', '÷ {=m1+m2}', '≈ {=(m1-m2)*9.8/(m1+m2)} m/s²']] });
// ── energy-momentum
T({ part: '5-6', unit: 'energy-momentum', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg인 공이 {v} m/s로 굴러와 스프링 상수 {k} N/m인 용수철에 부딪쳤다. 용수철은 최대 약 몇 cm 줄어드는가? (마찰 없음)',
  def: { m: 2, v: 3, k: 800 }, vary: { m: [0.5, 5, 0.5], v: [1, 4, 0.5], k: [200, 2000, 100] }, ans: ['v*Math.sqrt(m/k)*100', 'cm'],
  traps: [['m*v*v/k*100', '제곱근을 빼먹었어요'], ['v*Math.sqrt(m/(2*k))*100', '½을 한쪽에서만 지웠어요'], ['v*Math.sqrt(k/m)*100', 'm과 k를 뒤집었어요']],
  key: '운동에너지가 탄성에너지로: ½mv² = ½kx² → x = v√(m/k).', given: [['m', '{m} kg'], ['v', '{v} m/s'], ['k', '{k} N/m']], find: 'x [cm]',
  steps: [['½mv²', '0.5 × {m} × {v}²', '= {=0.5*m*v*v} J'], ['x', '√(2 × 에너지 ÷ {k})', '≈ {=v*Math.sqrt(m/k)} m'], ['cm', '× 100', '≈ {=v*Math.sqrt(m/k)*100} cm']] });
T({ part: '5-6', unit: 'energy-momentum', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg인 공이 {v1} m/s로 벽에 맞고 반대로 {v2} m/s로 튀어 나왔다. 닿아 있던 시간이 {t} ms라면 벽이 공에 준 평균 힘은 약 몇 N인가?',
  def: { m: 0.4, v1: 20, v2: 5, t: 10 }, vary: { m: [0.1, 1, 0.1], v1: [10, 40, 2], v2: [2, 8, 1], t: [5, 30, 5] }, ans: ['m*(v1+v2)/(t/1000)', 'N'],
  traps: [['m*(v1-v2)/(t/1000)', '방향(부호)을 무시하고 속도를 뺐어요'], ['m*(v1+v2)/t', 'ms를 s로 바꾸지 않았어요'], ['m*v1/(t/1000)', '튀어 나온 속도를 빼먹었어요(멈춘 것처럼)']],
  key: '충격량 = 운동량 변화: FΔt = m(v₂′ − v₁). 반대 방향이면 크기가 더해진다.', given: [['m', '{m} kg'], ['속도 변화', '{v1} → −{v2} m/s'], ['Δt', '{t} ms = {=t/1000} s']], find: 'F',
  steps: [['Δv', '{v1} + {v2}', '= {=v1+v2} m/s'], ['mΔv', '{m} × {=v1+v2}', '= {=m*(v1+v2)} N·s'], ['÷ Δt', '÷ {=t/1000}', '≈ {=m*(v1+v2)/(t/1000)} N']] });
T({ part: '5-6', unit: 'energy-momentum', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg인 수레를 {v1} m/s에서 {v2} m/s로 빨라지게 했다. 수레에 해 준 일은 몇 J인가? (마찰 없음)',
  def: { m: 50, v1: 4, v2: 10 }, vary: { m: [10, 200, 10], v1: [4, 6, 1], v2: [10, 20, 1] }, ans: ['0.5*m*(v2*v2-v1*v1)', 'J'],
  traps: [['0.5*m*(v2-v1)**2', '속도 차를 먼저 빼고 제곱했어요 — 에너지끼리 빼야 한다'], ['m*(v2*v2-v1*v1)', '½을 빼먹었어요'], ['0.5*m*v2*v2', '처음 운동에너지를 빼지 않았어요']],
  key: '일-에너지 원리: W = ½mv₂² − ½mv₁².', given: [['m', '{m} kg'], ['v₁', '{v1} m/s'], ['v₂', '{v2} m/s']], find: 'W',
  steps: [['나중', '½ × {m} × {v2}²', '= {=0.5*m*v2*v2} J'], ['처음', '½ × {m} × {v1}²', '= {=0.5*m*v1*v1} J'], ['차', '', '= {=0.5*m*(v2*v2-v1*v1)} J']] });
// ── collision
T({ part: '5-6', unit: 'collision', subj: '기계제작법 및 기계동력학', q: '{v1} m/s로 달리던 {m1} kg 수레가 서 있던 {m2} kg 수레에 부딪쳐 한 덩어리가 되었다. 충돌 직후 속도는 약 몇 m/s인가?',
  def: { m1: 4, m2: 14, v1: 8 }, vary: { m1: [1, 5, 1], m2: [14, 30, 2], v1: [2, 20, 1] }, ans: ['m1*v1/(m1+m2)', 'm/s'],
  traps: [['m1*v1/m2', '부딪힌 쪽 질량만으로 나눴어요 — 붙어서 같이 간다'], ['v1/2', '질량을 무시하고 반으로 나눴어요'], ['v1*Math.sqrt(m1/(m1+m2))', '운동에너지가 보존된다고 풀었어요 — 붙는 충돌은 에너지를 잃는다']],
  key: '완전 비탄성 충돌(e = 0): 운동량만 보존 — m₁v₁ = (m₁ + m₂)v′.', given: [['m₁', '{m1} kg, {v1} m/s'], ['m₂', '{m2} kg, 정지']], find: 'v′',
  steps: [['운동량', '{m1} × {v1}', '= {=m1*v1} kg·m/s'], ['÷ 전체 질량', '÷ {=m1+m2}', '≈ {=m1*v1/(m1+m2)} m/s']] });
T({ part: '5-6', unit: 'collision', subj: '기계제작법 및 기계동력학', q: '공을 {h} m 높이에서 떨어뜨렸더니 바닥에 맞고 {h2} m까지 튀어 올랐다. 반발계수는 약 얼마인가?',
  def: { h: 4, h2: 1 }, vary: { h: [2, 6, 0.5], h2: [0.3, 1.8, 0.1] }, ans: ['Math.sqrt(h2/h)', ''],
  traps: [['h2/h', '높이 비를 그대로 썼어요 — 반발계수는 속도 비'], ['Math.sqrt(h/h2)', '비를 뒤집었어요(1보다 커짐)'], ['(h2/h)**2', '제곱근 대신 제곱했어요']],
  key: 'e = (튀어 오른 속도)/(맞을 때 속도), v = √(2gh) → e = √(h₂/h₁).', given: [['h₁', '{h} m'], ['h₂', '{h2} m']], find: 'e',
  steps: [['높이 비', '{h2} ÷ {h}', '= {=h2/h}'], ['√', '', '≈ {=Math.sqrt(h2/h)}']] });
T({ part: '5-6', unit: 'collision', subj: '기계제작법 및 기계동력학', q: '{m1} kg 공이 {v1} m/s로 서 있던 {m2} kg 공에 정면으로 부딪쳤다. 반발계수가 {e}라면 맞은 공은 약 몇 m/s로 튀어 나가는가?',
  def: { m1: 2, m2: 6, v1: 8, e: 0.5 }, vary: { m1: [1, 4, 1], m2: [5, 10, 1], v1: [2, 20, 1], e: [0.2, 0.8, 0.1] }, ans: ['m1*v1*(1+e)/(m1+m2)', 'm/s'],
  traps: [['m1*v1/(m1+m2)', '반발을 무시하고 붙는 충돌로 풀었어요'], ['m1*v1*(1+e)/m2', '맞은 공 질량만으로 나눴어요'], ['m1*v1*(1-e)/(m1+m2)', '반발을 (1 − e)로 넣었어요 — 튀어 나가는 쪽은 1 + e']],
  key: '운동량 보존 m₁v₁ = m₁v₁′ + m₂v₂′ 와 반발 v₂′ − v₁′ = e·v₁를 함께 풀면 v₂′ = (1 + e)m₁v₁/(m₁ + m₂).', given: [['m₁', '{m1} kg, {v1} m/s'], ['m₂', '{m2} kg, 정지'], ['e', '{e}']], find: "v₂′",
  steps: [['(1 + e)m₁v₁', '{=1+e} × {m1} × {v1}', '= {=(1+e)*m1*v1}'], ['÷ (m₁ + m₂)', '÷ {=m1+m2}', '≈ {=m1*v1*(1+e)/(m1+m2)} m/s']] });

// ═══ 5-7 강체 ═══
// ── rigid-body
T({ part: '5-7', unit: 'rigid-body', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg, 지름 {D} m인 속이 찬 원판의 중심축에 대한 질량관성모멘트는 몇 kg·m²인가?',
  def: { m: 20, D: 0.6 }, vary: { m: [5, 100, 5], D: [0.2, 1.6, 0.1] }, ans: ['0.5*m*(D/2)**2', 'kg·m²'],
  traps: [['0.5*m*D*D', '지름을 반지름 자리에 넣었어요'], ['m*(D/2)**2', '얇은 고리 식(mr²)을 썼어요'], ['0.4*m*(D/2)**2', '구 식(2mr²/5)을 썼어요']],
  key: '원판 I = ½mr², 고리 mr², 구 ⅖mr² — 질량이 바깥에 있을수록 크다.', given: [['m', '{m} kg'], ['r', '{D} ÷ 2 = {=D/2} m']], find: 'I',
  steps: [['r²', '{=D/2}²', '= {=(D/2)**2} m²'], ['½mr²', '0.5 × {m} × {=(D/2)**2}', '= {=0.5*m*(D/2)**2} kg·m²']] });
T({ part: '5-7', unit: 'rigid-body', subj: '기계제작법 및 기계동력학', q: '관성모멘트가 {I} kg·m²인 플라이휠이 {N} rpm으로 돈다. 저장된 회전 운동에너지는 약 몇 kJ인가?',
  def: { I: 10, N: 600 }, vary: { I: [2, 50, 2], N: [200, 3000, 100] }, ans: ['0.5*I*(2*Math.PI*N/60)**2/1000', 'kJ'],
  traps: [['0.5*I*N*N/1000', 'rpm을 rad/s로 바꾸지 않았어요'], ['I*(2*Math.PI*N/60)**2/1000', '½을 빼먹었어요'], ['0.5*I*(2*Math.PI*N)**2/1000', '÷ 60을 빼먹었어요']],
  key: 'E = ½Iω², ω = 2πN/60.', given: [['I', '{I} kg·m²'], ['N', '{N} rpm']], find: 'E [kJ]',
  steps: [['ω', '2π × {N} ÷ 60', '≈ {=2*Math.PI*N/60} rad/s'], ['½Iω²', '0.5 × {I} × ω²', '≈ {=0.5*I*(2*Math.PI*N/60)**2} J'], ['kJ', '÷ 1000', '≈ {=0.5*I*(2*Math.PI*N/60)**2/1000} kJ']] });
T({ part: '5-7', unit: 'rigid-body', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg, 반지름 {r} m인 속이 찬 원판에 {T} N·m의 토크를 걸었다. 각가속도는 약 몇 rad/s²인가?',
  def: { m: 8, r: 0.4, T: 20 }, vary: { m: [2, 40, 2], r: [0.1, 0.45, 0.05], T: [5, 100, 5] }, ans: ['T/(0.5*m*r*r)', 'rad/s²'],
  traps: [['T/(m*r*r)', '원판을 고리(mr²)로 봤어요'], ['T/(0.5*m*r)', '반지름을 제곱하지 않았어요'], ['T/(0.4*m*r*r)', '구 식(⅖mr²)을 썼어요']],
  key: '회전의 뉴턴 법칙: T = Iα, 원판 I = ½mr².', given: [['m', '{m} kg'], ['r', '{r} m'], ['T', '{T} N·m']], find: 'α',
  steps: [['I', '0.5 × {m} × {r}²', '= {=0.5*m*r*r} kg·m²'], ['α', '{T} ÷ I', '≈ {=T/(0.5*m*r*r)} rad/s²']] });

// ═══ 5-8 진동 ═══
// ── vibration
T({ part: '5-8', unit: 'vibration', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg인 추를 스프링 상수 {k} N/m인 스프링에 달았다. 고유진동수는 약 몇 Hz인가?',
  def: { m: 5, k: 2000 }, vary: { m: [1, 10, 1], k: [500, 10000, 500] }, ans: ['Math.sqrt(k/m)/(2*Math.PI)', 'Hz'],
  traps: [['Math.sqrt(k/m)', 'ωₙ(rad/s)을 그대로 Hz라고 했어요'], ['Math.sqrt(m/k)/(2*Math.PI)', 'k와 m을 뒤집었어요'], ['k/m/(2*Math.PI)', '제곱근을 빼먹었어요']],
  key: 'ωₙ = √(k/m) [rad/s], fₙ = ωₙ/(2π) [Hz].', given: [['m', '{m} kg'], ['k', '{k} N/m']], find: 'fₙ',
  steps: [['ωₙ', '√({k} ÷ {m})', '≈ {=Math.sqrt(k/m)} rad/s'], ['fₙ', '÷ 2π', '≈ {=Math.sqrt(k/m)/(2*Math.PI)} Hz']] });
T({ part: '5-8', unit: 'vibration', subj: '기계제작법 및 기계동력학', q: '기계를 스프링 위에 올렸더니 스프링이 {d} mm 눌렸다(정적 처짐). 이 계의 고유진동수는 약 몇 Hz인가? (g = 9.8 m/s²)',
  def: { d: 5 }, vary: { d: [1, 30, 1] }, ans: ['Math.sqrt(9.8/(d/1000))/(2*Math.PI)', 'Hz'],
  traps: [['Math.sqrt(9.8/d)/(2*Math.PI)', 'mm를 m로 바꾸지 않았어요'], ['Math.sqrt(9.8/(d/1000))', '2π로 나누지 않았어요(ωₙ)'], ['Math.sqrt((d/1000)/9.8)/(2*Math.PI)', 'g와 δ를 뒤집었어요']],
  key: 'kδ = mg → k/m = g/δ, fₙ = (1/2π)√(g/δ).', given: [['δ', '{d} mm = {=d/1000} m']], find: 'fₙ',
  steps: [['g/δ', '9.8 ÷ {=d/1000}', '= {=9.8/(d/1000)}'], ['ωₙ', '√', '≈ {=Math.sqrt(9.8/(d/1000))} rad/s'], ['fₙ', '÷ 2π', '≈ {=Math.sqrt(9.8/(d/1000))/(2*Math.PI)} Hz']] });
T({ part: '5-8', unit: 'vibration', subj: '기계제작법 및 기계동력학', q: '스프링 상수 {k1} N/m와 {k2} N/m인 스프링을 직렬로 잇고 {m} kg 추를 달았다. 진동 주기는 약 몇 초인가?',
  def: { k1: 600, k2: 300, m: 4 }, vary: { k1: [200, 2000, 100], k2: [200, 2000, 100], m: [1, 10, 1] }, ans: ['2*Math.PI*Math.sqrt(m/(k1*k2/(k1+k2)))', 's'],
  traps: [['2*Math.PI*Math.sqrt(m/(k1+k2))', '직렬인데 병렬처럼 더했어요'], ['Math.sqrt(m/(k1*k2/(k1+k2)))', '2π를 빼먹었어요'], ['2*Math.PI*Math.sqrt((k1*k2/(k1+k2))/m)', 'm과 k를 뒤집었어요']],
  key: '직렬 1/k = 1/k₁ + 1/k₂(더 무르다), T = 2π√(m/k).', given: [['k₁', '{k1} N/m'], ['k₂', '{k2} N/m'], ['m', '{m} kg']], find: 'T',
  steps: [['k', '{k1} × {k2} ÷ ({k1} + {k2})', '= {=k1*k2/(k1+k2)} N/m'], ['T', '2π√({m} ÷ k)', '≈ {=2*Math.PI*Math.sqrt(m/(k1*k2/(k1+k2)))} s']] });
// ── damped-vib
T({ part: '5-8', unit: 'damped-vib', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg, 스프링 상수 {k} N/m, 감쇠계수 {c} N·s/m인 진동계의 감쇠비는 약 얼마인가?',
  def: { m: 10, k: 4000, c: 80 }, vary: { m: [3, 20, 1], k: [2000, 20000, 1000], c: [20, 120, 10] }, ans: ['c/(2*Math.sqrt(m*k))', ''],
  traps: [['c/Math.sqrt(m*k)', '2를 빼먹었어요(임계감쇠 cᴄ = 2√(mk))'], ['c/(2*m*k)', '제곱근을 빼먹었어요'], ['c/(2*Math.sqrt(k/m))', '√(mk) 대신 ωₙ = √(k/m)을 썼어요']],
  key: 'ζ = c/cᴄ, 임계감쇠계수 cᴄ = 2√(mk) = 2mωₙ.', given: [['m', '{m} kg'], ['k', '{k} N/m'], ['c', '{c} N·s/m']], find: 'ζ',
  steps: [['cᴄ', '2√({m} × {k})', '≈ {=2*Math.sqrt(m*k)} N·s/m'], ['ζ', '{c} ÷ cᴄ', '≈ {=c/(2*Math.sqrt(m*k))}']] });
T({ part: '5-8', unit: 'damped-vib', subj: '기계제작법 및 기계동력학', q: '감쇠 진동을 기록했더니 이웃한 두 봉우리의 진폭이 {x1} mm, {x2} mm였다. 대수감소율은 약 얼마인가?',
  def: { x1: 20, x2: 8 }, vary: { x1: [10, 30, 1], x2: [4, 9, 0.5] }, ans: ['Math.log(x1/x2)', ''],
  traps: [['x1/x2', '자연로그를 빼먹었어요'], ['Math.log10(x1/x2)', '상용로그(log)를 썼어요 — ln이어야'], ['Math.log(x2/x1)', '비를 뒤집었어요(음수)']],
  key: 'δ = ln(x₁/x₂) — 계산기 ln 키.', given: [['x₁', '{x1} mm'], ['x₂', '{x2} mm']], find: 'δ',
  steps: [['비', '{x1} ÷ {x2}', '= {=x1/x2}'], ['ln', '', '≈ {=Math.log(x1/x2)}']] });
T({ part: '5-8', unit: 'damped-vib', subj: '기계제작법 및 기계동력학', q: '고유각진동수가 {wn} rad/s이고 감쇠비가 {z}인 진동계의 감쇠 고유각진동수는 약 몇 rad/s인가?',
  def: { wn: 40, z: 0.4 }, vary: { wn: [10, 100, 5], z: [0.25, 0.5, 0.05] }, ans: ['wn*Math.sqrt(1-z*z)', 'rad/s'],
  traps: [['wn*(1-z*z)', '제곱근을 빼먹었어요'], ['wn*Math.sqrt(1-z)', 'ζ를 제곱하지 않았어요'], ['wn*Math.sqrt(1+z*z)', '부호를 바꿨어요 — 감쇠는 진동을 느리게 한다']],
  key: 'ω_d = ωₙ√(1 − ζ²) — 감쇠가 있으면 조금 느려진다.', given: [['ωₙ', '{wn} rad/s'], ['ζ', '{z}']], find: 'ω_d',
  steps: [['1 − ζ²', '1 − {z}²', '= {=1-z*z}'], ['√ × ωₙ', '', '≈ {=wn*Math.sqrt(1-z*z)} rad/s']] });
// ── forced-vib
T({ part: '5-8', unit: 'forced-vib', subj: '기계제작법 및 기계동력학', q: '고유진동수 {fn} Hz인 방진 받침 위의 기계가 {f} Hz로 떨린다. 감쇠를 무시하면 바닥으로 전해지는 힘의 비(전달률)는 약 얼마인가?',
  def: { fn: 10, f: 30 }, vary: { fn: [8, 15, 1], f: [25, 60, 5] }, ans: ['1/((f/fn)**2-1)', ''],
  traps: [['1/(f/fn-1)', '진동수비를 제곱하지 않았어요'], ['1/((f/fn)**2+1)', '부호를 바꿨어요'], ['(f/fn)**2-1', '분수를 뒤집었어요']],
  key: '무감쇠 전달률 TR = 1/|1 − r²|, r = f/fₙ. r > √2이면 1보다 작다(절연).', given: [['fₙ', '{fn} Hz'], ['f', '{f} Hz']], find: 'TR',
  steps: [['r', '{f} ÷ {fn}', '= {=f/fn}'], ['r² − 1', '', '= {=(f/fn)**2-1}'], ['TR', '1 ÷ …', '≈ {=1/((f/fn)**2-1)}']] });
T({ part: '5-8', unit: 'forced-vib', subj: '기계제작법 및 기계동력학', q: '고유진동수가 {fn} Hz인 방진 받침이 진동을 줄여 주려면(전달률 < 1) 기계의 떨림 진동수는 최소 몇 Hz보다 커야 하는가?',
  def: { fn: 8 }, vary: { fn: [3, 30, 1] }, ans: ['Math.sqrt(2)*fn', 'Hz'],
  traps: [['fn', '공진점을 경계로 봤어요 — 공진을 넘겨도 √2배까지는 오히려 커진다'], ['2*fn', '√2 대신 2배로 봤어요'], ['fn/Math.sqrt(2)', '√2로 나눴어요']],
  key: '진동수비 r = f/fₙ > √2일 때 전달률 < 1.', given: [['fₙ', '{fn} Hz']], find: 'f 하한',
  steps: [['√2 × fₙ', '1.414 × {fn}', '≈ {=Math.sqrt(2)*fn} Hz']] });
T({ part: '5-8', unit: 'forced-vib', subj: '기계제작법 및 기계동력학', q: '질량 {m} kg인 모터가 스프링 상수 {k} N/m인 받침 위에 있다. 모터가 몇 rpm으로 돌 때 공진하는가?',
  def: { m: 50, k: 200000 }, vary: { m: [10, 200, 10], k: [50000, 1000000, 50000] }, ans: ['60*Math.sqrt(k/m)/(2*Math.PI)', 'rpm'],
  traps: [['Math.sqrt(k/m)', 'rad/s를 rpm으로 바꾸지 않았어요'], ['Math.sqrt(k/m)/(2*Math.PI)', 'Hz에서 멈췄어요(× 60 빼먹음)'], ['60*Math.sqrt(k/m)', '2π로 나누지 않았어요']],
  key: '공진 = 떨림 진동수가 고유진동수와 같을 때. N = 60ωₙ/(2π).', given: [['m', '{m} kg'], ['k', '{k} N/m']], find: 'N',
  steps: [['ωₙ', '√({k} ÷ {m})', '≈ {=Math.sqrt(k/m)} rad/s'], ['Hz', '÷ 2π', '≈ {=Math.sqrt(k/m)/(2*Math.PI)} Hz'], ['rpm', '× 60', '≈ {=60*Math.sqrt(k/m)/(2*Math.PI)} rpm']] });

// ═══ 6-2 축 ═══
// ── shaft
T({ part: '6-2', unit: 'shaft', subj: '기계설계', q: '{T} N·m의 비틀림 모멘트만 받는 속이 찬 축이 있다. 허용 전단응력이 {tau} MPa라면 지름은 최소 약 몇 mm인가?',
  def: { T: 500, tau: 40 }, vary: { T: [100, 3000, 100], tau: [20, 60, 5] }, ans: ['Math.cbrt(16*T*1000/(Math.PI*tau))', 'mm'],
  traps: [['Math.cbrt(16*T/(Math.PI*tau))', 'N·m를 N·mm로 바꾸지 않았어요'], ['Math.cbrt(32*T*1000/(Math.PI*tau))', '굽힘 식(32)을 썼어요 — 비틀림은 16'], ['Math.sqrt(16*T*1000/(Math.PI*tau))', '세제곱근 대신 제곱근을 썼어요']],
  key: 'τ = 16T/(πd³) → d = ∛(16T/(πτ)). MPa = N/mm²이니 T는 N·mm로.', given: [['T', '{T} N·m = {=T*1000} N·mm'], ['τa', '{tau} MPa']], find: 'd',
  steps: [['16T/(πτ)', '16 × {=T*1000} ÷ (π × {tau})', '≈ {=16*T*1000/(Math.PI*tau)} mm³'], ['∛', '', '≈ {=Math.cbrt(16*T*1000/(Math.PI*tau))} mm']] });
T({ part: '6-2', unit: 'shaft', subj: '기계설계', q: '축에 굽힘 모멘트 {M} kN·m와 비틀림 모멘트 {T} kN·m가 함께 걸린다. 상당 비틀림 모멘트는 약 몇 kN·m인가?',
  def: { M: 3, T: 4 }, vary: { M: [3, 10, 0.5], T: [3, 10, 0.5] }, ans: ['Math.sqrt(M*M+T*T)', 'kN·m'],
  traps: [['M+T', '그냥 더했어요 — 직각삼각형의 빗변처럼 합친다'], ['(M+Math.sqrt(M*M+T*T))/2', '상당 굽힘 모멘트를 구했어요'], ['M*M+T*T', '제곱근을 빼먹었어요']],
  key: 'Tₑ = √(M² + T²)(전단 기준), Mₑ = ½(M + Tₑ)(굽힘 기준).', given: [['M', '{M} kN·m'], ['T', '{T} kN·m']], find: 'Tₑ',
  steps: [['M² + T²', '{M}² + {T}²', '= {=M*M+T*T}'], ['√', '', '≈ {=Math.sqrt(M*M+T*T)} kN·m']] });
T({ part: '6-2', unit: 'shaft', subj: '기계설계', q: '{P} kW를 {N} rpm으로 전하는 속이 찬 축의 허용 전단응력이 {tau} MPa이다. 지름은 최소 약 몇 mm인가? (비틀림만 고려)',
  def: { P: 20, N: 600, tau: 30 }, vary: { P: [5, 100, 5], N: [300, 3000, 100], tau: [20, 50, 5] }, ans: ['Math.cbrt(16*(60*P*1000/(2*Math.PI*N))*1000/(Math.PI*tau))', 'mm'],
  traps: [['Math.cbrt(16*(P*1e6/N)/(Math.PI*tau))', 'ω 대신 rpm으로 나눴어요(T = P/N)'], ['Math.cbrt(16*(60*P/(2*Math.PI*N))*1000/(Math.PI*tau))', 'kW를 W로 바꾸지 않았어요'], ['Math.cbrt(32*(60*P*1000/(2*Math.PI*N))*1000/(Math.PI*tau))', '굽힘 식(32)을 썼어요']],
  key: 'T = P/ω = 60P/(2πN), 그다음 d = ∛(16T/(πτ)).', given: [['P', '{P} kW'], ['N', '{N} rpm'], ['τa', '{tau} MPa']], find: 'd',
  steps: [['T', '60 × {=P*1000} ÷ (2π × {N})', '≈ {=60*P*1000/(2*Math.PI*N)} N·m'], ['N·mm', '× 1000', '≈ {=60*P*1e6/(2*Math.PI*N)} N·mm'], ['d', '∛(16T ÷ (π × {tau}))', '≈ {=Math.cbrt(16*(60*P*1000/(2*Math.PI*N))*1000/(Math.PI*tau))} mm']] });

// ═══ 6-3 전동 장치 ═══
// ── friction-drive
T({ part: '6-3', unit: 'friction-drive', subj: '기계설계', q: '지름 {D1} mm 원동 마찰차가 {N1} rpm으로 돌며 지름 {D2} mm 종동차를 돌린다. 미끄럼이 없다면 종동차는 몇 rpm으로 도는가?',
  def: { D1: 200, N1: 900, D2: 450 }, vary: { D1: [100, 300, 20], N1: [300, 1800, 100], D2: [350, 800, 50] }, ans: ['N1*D1/D2', 'rpm'],
  traps: [['N1*D2/D1', '지름 비를 뒤집었어요 — 큰 바퀴가 더 천천히 돈다'], ['N1', '같은 속도로 돈다고 봤어요(같은 건 둘레 속도)'], ['N1*(D1/D2)**2', '지름 비를 제곱했어요']],
  key: '맞닿은 둘레 속도가 같다: πD₁N₁ = πD₂N₂ → N₂ = N₁D₁/D₂.', given: [['D₁', '{D1} mm, {N1} rpm'], ['D₂', '{D2} mm']], find: 'N₂',
  steps: [['지름 비', '{D1} ÷ {D2}', '≈ {=D1/D2}'], ['N₂', '{N1} × 비', '≈ {=N1*D1/D2} rpm']] });
T({ part: '6-3', unit: 'friction-drive', subj: '기계설계', q: '지름 {D} mm 원통 마찰차를 {P} N으로 맞눌러 {N} rpm으로 돌린다. 마찰계수가 {mu}라면 전할 수 있는 동력은 약 몇 kW인가?',
  def: { D: 300, P: 2000, N: 600, mu: 0.25 }, vary: { D: [100, 600, 50], P: [500, 5000, 250], N: [200, 1800, 100], mu: [0.15, 0.35, 0.05] }, ans: ['mu*P*Math.PI*D*N/60000/1000', 'kW'],
  traps: [['P*Math.PI*D*N/60000/1000', '마찰계수를 빼먹었어요 — 누르는 힘이 그대로 돌리는 힘이 되진 않는다'], ['mu*P*Math.PI*D*N/1000/1000', '÷ 60을 빼먹었어요(m/min을 m/s처럼)'], ['mu*P*Math.PI*D*N/60000', 'W를 kW로 바꾸지 않았어요']],
  key: '돌리는 힘 = μP, 동력 = 힘 × 둘레 속도, v = πDN/60000 [m/s].', given: [['D', '{D} mm'], ['P', '{P} N'], ['N', '{N} rpm'], ['μ', '{mu}']], find: 'H [kW]',
  steps: [['μP', '{mu} × {P}', '= {=mu*P} N'], ['v', 'π × {D} × {N} ÷ 60000', '≈ {=Math.PI*D*N/60000} m/s'], ['H', 'μP × v ÷ 1000', '≈ {=mu*P*Math.PI*D*N/60000/1000} kW']] });
T({ part: '6-3', unit: 'friction-drive', subj: '기계설계', q: '바깥끼리 맞닿은 원통 마찰차 두 개의 축 사이가 {C} mm이다. 원동차는 {N1} rpm, 종동차는 {N2} rpm으로 돌게 하려면 원동차 지름은 몇 mm여야 하는가?',
  def: { C: 300, N1: 900, N2: 300 }, vary: { C: [150, 600, 50], N1: [600, 1200, 100], N2: [200, 500, 50] }, ans: ['2*C*N2/(N1+N2)', 'mm'],
  traps: [['2*C*N1/(N1+N2)', '원동차와 종동차를 바꿨어요(이건 종동차 지름)'], ['C*N2/(N1+N2)', '축 사이를 지름의 합으로 봤어요 — 반지름의 합']],
  key: '외접: C = (D₁ + D₂)/2, D₁/D₂ = N₂/N₁ → D₁ = 2C·N₂/(N₁ + N₂).', given: [['C', '{C} mm'], ['N₁', '{N1} rpm'], ['N₂', '{N2} rpm']], find: 'D₁',
  steps: [['D₁ + D₂', '2 × {C}', '= {=2*C} mm'], ['나누기', 'N₂ : N₁ = {N2} : {N1}', ''], ['D₁', '{=2*C} × {N2} ÷ {=N1+N2}', '= {=2*C*N2/(N1+N2)} mm']] });

// ═══ 6-4 제동·스프링 ═══
// ── brake
T({ part: '6-4', unit: 'brake', subj: '기계설계', q: '지름 {D} mm 브레이크 드럼에 블록을 {W} N으로 누른다. 마찰계수가 {mu}일 때 제동 토크는 약 몇 N·m인가?',
  def: { D: 400, W: 1500, mu: 0.3 }, vary: { D: [200, 800, 50], W: [500, 5000, 250], mu: [0.2, 0.45, 0.05] }, ans: ['mu*W*D/2000', 'N·m'],
  traps: [['W*D/2000', '마찰계수를 빼먹었어요(누르는 힘 ≠ 제동력)'], ['mu*W*D/1000', '지름을 반지름처럼 곱했어요'], ['mu*W*D/2', 'mm를 m로 바꾸지 않았어요(N·mm)']],
  key: '제동력 f = μW, 제동 토크 = f × D/2.', given: [['D', '{D} mm'], ['W', '{W} N'], ['μ', '{mu}']], find: 'T',
  steps: [['f', '{mu} × {W}', '= {=mu*W} N'], ['× 반지름', '× {=D/2000} m', '= {=mu*W*D/2000} N·m']] });
T({ part: '6-4', unit: 'brake', subj: '기계설계', q: '블록 브레이크 레버의 힌지에서 블록까지 {b} mm, 손잡이 끝까지 {a} mm이다. 손잡이를 {F} N으로 누르고 마찰계수가 {mu}라면 드럼 둘레의 제동력은 약 몇 N인가? (블록 마찰력의 모멘트는 무시)',
  def: { a: 900, b: 150, F: 100, mu: 0.3 }, vary: { a: [600, 1200, 50], b: [100, 300, 25], F: [50, 300, 10], mu: [0.2, 0.5, 0.05] }, ans: ['mu*F*a/b', 'N'],
  traps: [['F*a/b', '누르는 힘을 그대로 제동력이라 했어요(μ 빼먹음)'], ['mu*F*b/a', '지렛대 비를 뒤집었어요'], ['mu*F', '지렛대를 무시했어요']],
  key: '힌지에 대한 모멘트 평형: F·a = W·b → W = Fa/b, 제동력 f = μW.', given: [['a', '{a} mm'], ['b', '{b} mm'], ['F', '{F} N'], ['μ', '{mu}']], find: 'f',
  steps: [['W', '{F} × {a} ÷ {b}', '= {=F*a/b} N'], ['f', '{mu} × W', '= {=mu*F*a/b} N']] });
T({ part: '6-4', unit: 'brake', subj: '기계설계', q: '밴드 브레이크의 밴드가 드럼을 {th}° 감고 있고 마찰계수는 {mu}이다. 긴장측 장력이 {T1} N이라면 제동력은 약 몇 N인가?',
  def: { th: 240, mu: 0.3, T1: 2000 }, vary: { th: [180, 270, 15], mu: [0.25, 0.4, 0.05], T1: [500, 5000, 250] }, ans: ['T1*(1-Math.exp(-mu*th*Math.PI/180))', 'N'],
  traps: [['T1*(1-Math.exp(-mu*th))', '감긴 각을 라디안으로 바꾸지 않았어요'], ['T1*(Math.exp(mu*th*Math.PI/180)-1)', '긴장측을 이완측처럼 다뤘어요'], ['T1*Math.exp(-mu*th*Math.PI/180)', '이완측 장력 T₂를 제동력이라 했어요']],
  key: '장력비 T₁/T₂ = e^(μθ)(θ는 rad), 제동력 = T₁ − T₂ = T₁(1 − e^(−μθ)).', given: [['θ', '{th}° = {=th*Math.PI/180} rad'], ['μ', '{mu}'], ['T₁', '{T1} N']], find: 'f',
  steps: [['e^(μθ)', 'e^({mu} × {=th*Math.PI/180})', '≈ {=Math.exp(mu*th*Math.PI/180)}'], ['T₂', '{T1} ÷ e^(μθ)', '≈ {=T1*Math.exp(-mu*th*Math.PI/180)} N'], ['f', 'T₁ − T₂', '≈ {=T1*(1-Math.exp(-mu*th*Math.PI/180))} N']] });
// ── spring
T({ part: '6-4', unit: 'spring', subj: '기계설계', q: '코일 평균지름 {D} mm, 소선 지름 {d} mm, 유효 감김 수 {n}인 코일 스프링에 {P} N을 걸었다. 가로탄성계수가 80 GPa이면 처짐은 약 몇 mm인가?',
  def: { D: 40, d: 5, n: 10, P: 300 }, vary: { D: [20, 60, 5], d: [3, 8, 0.5], n: [5, 15, 1], P: [100, 600, 50] }, ans: ['8*n*P*D**3/(80000*d**4)', 'mm'],
  traps: [['8*n*P*D**3/(80*d**4)', 'GPa를 MPa(N/mm²)로 바꾸지 않았어요'], ['8*n*P*D**2/(80000*d**4)', 'D를 세제곱하지 않았어요'], ['8*n*P*D**3/(80000*d**3)', 'd를 네제곱하지 않았어요']],
  key: 'δ = 8nPD³/(Gd⁴). G는 N/mm²(MPa)로: 80 GPa = 80000 MPa.', given: [['D', '{D} mm'], ['d', '{d} mm'], ['n', '{n}'], ['P', '{P} N'], ['G', '80000 MPa']], find: 'δ',
  steps: [['8nPD³', '8 × {n} × {P} × {D}³', '= {=8*n*P*D**3}'], ['Gd⁴', '80000 × {d}⁴', '= {=80000*d**4}'], ['δ', '나누기', '≈ {=8*n*P*D**3/(80000*d**4)} mm']] });
T({ part: '6-4', unit: 'spring', subj: '기계설계', q: '코일 평균지름 {D} mm, 소선 지름 {d} mm인 코일 스프링에 {P} N을 걸었다. 소선에 생기는 비틀림 응력은 약 몇 MPa인가? (응력 수정계수 무시)',
  def: { D: 40, d: 5, P: 300 }, vary: { D: [20, 60, 5], d: [3, 8, 0.5], P: [100, 600, 50] }, ans: ['8*P*D/(Math.PI*d**3)', 'MPa'],
  traps: [['16*P*D/(Math.PI*d**3)', '토크를 P × D로 봤어요 — 팔 길이는 반지름 D/2'], ['8*P*D/(Math.PI*d*d)', 'd를 세제곱하지 않았어요'], ['4*P*D/(Math.PI*d**3)', 'D를 두 번 반으로 나눴어요']],
  key: '소선이 받는 토크 T = P·D/2, τ = 16T/(πd³) = 8PD/(πd³).', given: [['D', '{D} mm'], ['d', '{d} mm'], ['P', '{P} N']], find: 'τ',
  steps: [['T', '{P} × {D} ÷ 2', '= {=P*D/2} N·mm'], ['τ', '16T ÷ (π × {d}³)', '≈ {=8*P*D/(Math.PI*d**3)} MPa']] });
T({ part: '6-4', unit: 'spring', subj: '기계설계', q: '코일 평균지름 {D} mm, 소선 지름 {d} mm, 유효 감김 수 {n}인 코일 스프링의 스프링 상수는 약 몇 N/mm인가? (가로탄성계수 80 GPa)',
  def: { D: 40, d: 5, n: 10 }, vary: { D: [20, 60, 5], d: [3, 8, 0.5], n: [5, 15, 1] }, ans: ['80000*d**4/(8*n*D**3)', 'N/mm'],
  traps: [['80*d**4/(8*n*D**3)', 'GPa를 MPa로 바꾸지 않았어요'], ['80000*d**3/(8*n*D**3)', 'd를 네제곱하지 않았어요'], ['80000*d**4/(8*n*D**2)', 'D를 세제곱하지 않았어요']],
  key: 'k = P/δ = Gd⁴/(8nD³) — 소선이 굵을수록 단단하고, 코일이 클수록·감김이 많을수록 무르다.', given: [['D', '{D} mm'], ['d', '{d} mm'], ['n', '{n}'], ['G', '80000 MPa']], find: 'k',
  steps: [['Gd⁴', '80000 × {d}⁴', '= {=80000*d**4}'], ['8nD³', '8 × {n} × {D}³', '= {=8*n*D**3}'], ['k', '나누기', '≈ {=80000*d**4/(8*n*D**3)} N/mm']] });

// ═══ 진명 틀 — 개념형·혼합 개념 42개 × (name · ox · pair) ═══
// ── 0-4
TN({ part: '0-4', unit: 'force-vector', subj: '기초', form: 'name' }); TN({ part: '0-4', unit: 'force-vector', subj: '기초', form: 'ox' }); TN({ part: '0-4', unit: 'force-vector', subj: '기초', form: 'pair' });
// ── 0-8
TN({ part: '0-8', unit: 'dimension', subj: '기초', form: 'name' }); TN({ part: '0-8', unit: 'dimension', subj: '기초', form: 'ox' }); TN({ part: '0-8', unit: 'dimension', subj: '기초', form: 'pair' });
// ── 1-1
TN({ part: '1-1', unit: 'stress-strain-diagram', subj: '재료역학', form: 'name' }); TN({ part: '1-1', unit: 'stress-strain-diagram', subj: '재료역학', form: 'ox' }); TN({ part: '1-1', unit: 'stress-strain-diagram', subj: '재료역학', form: 'pair' });
// ── 2-1
TN({ part: '2-1', unit: 'thermo-system', subj: '기계열역학', form: 'name' }); TN({ part: '2-1', unit: 'thermo-system', subj: '기계열역학', form: 'ox' }); TN({ part: '2-1', unit: 'thermo-system', subj: '기계열역학', form: 'pair' });
// ── 2-4
TN({ part: '2-4', unit: 'thermo-relations', subj: '기계열역학', form: 'name' }); TN({ part: '2-4', unit: 'thermo-relations', subj: '기계열역학', form: 'ox' }); TN({ part: '2-4', unit: 'thermo-relations', subj: '기계열역학', form: 'pair' });
// ── 3-3
TN({ part: '3-3', unit: 'flow-kinematics', subj: '기계유체역학', form: 'name' }); TN({ part: '3-3', unit: 'flow-kinematics', subj: '기계유체역학', form: 'ox' }); TN({ part: '3-3', unit: 'flow-kinematics', subj: '기계유체역학', form: 'pair' });
// ── 3-6
TN({ part: '3-6', unit: 'boundary-layer', subj: '기계유체역학', form: 'name' }); TN({ part: '3-6', unit: 'boundary-layer', subj: '기계유체역학', form: 'ox' }); TN({ part: '3-6', unit: 'boundary-layer', subj: '기계유체역학', form: 'pair' });
// ── 4-1
TN({ part: '4-1', unit: 'crystal', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-1', unit: 'crystal', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-1', unit: 'crystal', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-1', unit: 'mech-property', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-1', unit: 'mech-property', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-1', unit: 'mech-property', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-1', unit: 'material-test', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-1', unit: 'material-test', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-1', unit: 'material-test', subj: '기계재료 및 유압기기', form: 'pair' });
// ── 4-2
TN({ part: '4-2', unit: 'fe-c', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-2', unit: 'fe-c', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-2', unit: 'fe-c', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-2', unit: 'heat-treat', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-2', unit: 'heat-treat', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-2', unit: 'heat-treat', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-2', unit: 'surface-hardening', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-2', unit: 'surface-hardening', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-2', unit: 'surface-hardening', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-2', unit: 'cast-iron', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-2', unit: 'cast-iron', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-2', unit: 'cast-iron', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-2', unit: 'alloy-steel', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-2', unit: 'alloy-steel', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-2', unit: 'alloy-steel', subj: '기계재료 및 유압기기', form: 'pair' });
// ── 4-3
TN({ part: '4-3', unit: 'nonferrous', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-3', unit: 'nonferrous', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-3', unit: 'nonferrous', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-3', unit: 'nonmetal', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-3', unit: 'nonmetal', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-3', unit: 'nonmetal', subj: '기계재료 및 유압기기', form: 'pair' });
// ── 4-4
TN({ part: '4-4', unit: 'hydraulic-fluid', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-4', unit: 'hydraulic-fluid', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-4', unit: 'hydraulic-fluid', subj: '기계재료 및 유압기기', form: 'pair' });
// ── 4-5
TN({ part: '4-5', unit: 'hyd-pump', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-5', unit: 'hyd-pump', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-5', unit: 'hyd-pump', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-5', unit: 'hyd-valve', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-5', unit: 'hyd-valve', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-5', unit: 'hyd-valve', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-5', unit: 'actuator', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-5', unit: 'actuator', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-5', unit: 'actuator', subj: '기계재료 및 유압기기', form: 'pair' });
TN({ part: '4-5', unit: 'hyd-accessory', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-5', unit: 'hyd-accessory', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-5', unit: 'hyd-accessory', subj: '기계재료 및 유압기기', form: 'pair' });
// ── 4-6
TN({ part: '4-6', unit: 'hyd-circuit', subj: '기계재료 및 유압기기', form: 'name' }); TN({ part: '4-6', unit: 'hyd-circuit', subj: '기계재료 및 유압기기', form: 'ox' }); TN({ part: '4-6', unit: 'hyd-circuit', subj: '기계재료 및 유압기기', form: 'pair' });
// ── 5-1
TN({ part: '5-1', unit: 'casting', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-1', unit: 'casting', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-1', unit: 'casting', subj: '기계제작법 및 기계동력학', form: 'pair' });
// ── 5-2
TN({ part: '5-2', unit: 'forming', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-2', unit: 'forming', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-2', unit: 'forming', subj: '기계제작법 및 기계동력학', form: 'pair' });
TN({ part: '5-2', unit: 'press', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-2', unit: 'press', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-2', unit: 'press', subj: '기계제작법 및 기계동력학', form: 'pair' });
TN({ part: '5-2', unit: 'welding', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-2', unit: 'welding', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-2', unit: 'welding', subj: '기계제작법 및 기계동력학', form: 'pair' });
// ── 5-3
TN({ part: '5-3', unit: 'cutting', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-3', unit: 'cutting', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-3', unit: 'cutting', subj: '기계제작법 및 기계동력학', form: 'pair' });
TN({ part: '5-3', unit: 'machine-tool', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-3', unit: 'machine-tool', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-3', unit: 'machine-tool', subj: '기계제작법 및 기계동력학', form: 'pair' });
TN({ part: '5-3', unit: 'grinding', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-3', unit: 'grinding', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-3', unit: 'grinding', subj: '기계제작법 및 기계동력학', form: 'pair' });
TN({ part: '5-3', unit: 'nontraditional', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-3', unit: 'nontraditional', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-3', unit: 'nontraditional', subj: '기계제작법 및 기계동력학', form: 'pair' });
// ── 5-4
TN({ part: '5-4', unit: 'measuring', subj: '기계제작법 및 기계동력학', form: 'name' }); TN({ part: '5-4', unit: 'measuring', subj: '기계제작법 및 기계동력학', form: 'ox' }); TN({ part: '5-4', unit: 'measuring', subj: '기계제작법 및 기계동력학', form: 'pair' });
// ── 6-1
TN({ part: '6-1', unit: 'fatigue', subj: '기계설계', form: 'name' }); TN({ part: '6-1', unit: 'fatigue', subj: '기계설계', form: 'ox' }); TN({ part: '6-1', unit: 'fatigue', subj: '기계설계', form: 'pair' });
TN({ part: '6-1', unit: 'tolerance', subj: '기계설계', form: 'name' }); TN({ part: '6-1', unit: 'tolerance', subj: '기계설계', form: 'ox' }); TN({ part: '6-1', unit: 'tolerance', subj: '기계설계', form: 'pair' });
TN({ part: '6-1', unit: 'screw', subj: '기계설계', form: 'name' }); TN({ part: '6-1', unit: 'screw', subj: '기계설계', form: 'ox' }); TN({ part: '6-1', unit: 'screw', subj: '기계설계', form: 'pair' });
TN({ part: '6-1', unit: 'key-pin', subj: '기계설계', form: 'name' }); TN({ part: '6-1', unit: 'key-pin', subj: '기계설계', form: 'ox' }); TN({ part: '6-1', unit: 'key-pin', subj: '기계설계', form: 'pair' });
TN({ part: '6-1', unit: 'joint', subj: '기계설계', form: 'name' }); TN({ part: '6-1', unit: 'joint', subj: '기계설계', form: 'ox' }); TN({ part: '6-1', unit: 'joint', subj: '기계설계', form: 'pair' });
// ── 6-2
TN({ part: '6-2', unit: 'coupling', subj: '기계설계', form: 'name' }); TN({ part: '6-2', unit: 'coupling', subj: '기계설계', form: 'ox' }); TN({ part: '6-2', unit: 'coupling', subj: '기계설계', form: 'pair' });
TN({ part: '6-2', unit: 'bearing', subj: '기계설계', form: 'name' }); TN({ part: '6-2', unit: 'bearing', subj: '기계설계', form: 'ox' }); TN({ part: '6-2', unit: 'bearing', subj: '기계설계', form: 'pair' });
// ── 6-3
TN({ part: '6-3', unit: 'gear', subj: '기계설계', form: 'name' }); TN({ part: '6-3', unit: 'gear', subj: '기계설계', form: 'ox' }); TN({ part: '6-3', unit: 'gear', subj: '기계설계', form: 'pair' });
TN({ part: '6-3', unit: 'belt-chain', subj: '기계설계', form: 'name' }); TN({ part: '6-3', unit: 'belt-chain', subj: '기계설계', form: 'ox' }); TN({ part: '6-3', unit: 'belt-chain', subj: '기계설계', form: 'pair' });
// ── 6-4
TN({ part: '6-4', unit: 'pipe-fitting', subj: '기계설계', form: 'name' }); TN({ part: '6-4', unit: 'pipe-fitting', subj: '기계설계', form: 'ox' }); TN({ part: '6-4', unit: 'pipe-fitting', subj: '기계설계', form: 'pair' });

// ═══ 혼합 개념 계산 틀 — 재료·유압 / 제작 / 설계 (15개념 × 3) ═══
// ── material-test
T({ part: '4-1', unit: 'material-test', subj: '기계재료 및 유압기기', q: '인장 시험편의 표점거리가 {L0} mm였는데 끊어진 뒤 맞대어 재니 {L1} mm였다. 연신율은 몇 %인가?',
  def: { L0: 50, L1: 64 }, vary: { L0: [40, 60, 5], L1: [62, 90, 2] }, ans: ['(L1-L0)/L0*100', '%'],
  traps: [['(L1-L0)/L1*100', '늘어난 뒤 길이로 나눴어요 — 기준은 처음 길이'], ['L1/L0*100', '나중 길이의 비율 그대로예요(100%를 빼야)'], ['(L1-L0)/L0', '100을 곱하지 않았어요']],
  key: '연신율 = (L₁ − L₀)/L₀ × 100.', given: [['L₀', '{L0} mm'], ['L₁', '{L1} mm']], find: 'δ',
  steps: [['늘어난 길이', '{L1} − {L0}', '= {=L1-L0} mm'], ['÷ L₀ × 100', '', '= {=(L1-L0)/L0*100} %']] });
T({ part: '4-1', unit: 'material-test', subj: '기계재료 및 유압기기', q: '지름 {d0} mm인 시험편이 끊어진 곳의 지름이 {d1} mm였다. 단면수축률은 약 몇 %인가?',
  def: { d0: 14, d1: 9 }, vary: { d0: [12, 20, 1], d1: [6, 11, 0.5] }, ans: ['(1-(d1/d0)**2)*100', '%'],
  traps: [['(d0-d1)/d0*100', '지름으로만 계산했어요 — 넓이(지름의 제곱)로'], ['(d0*d0-d1*d1)/(d1*d1)*100', '줄어든 뒤 넓이로 나눴어요'], ['(1-(d1/d0)**2)', '100을 곱하지 않았어요']],
  key: '단면수축률 = (A₀ − A₁)/A₀ × 100 = (1 − (d₁/d₀)²) × 100.', given: [['d₀', '{d0} mm'], ['d₁', '{d1} mm']], find: 'φ',
  steps: [['넓이 비', '({d1}/{d0})²', '≈ {=(d1/d0)**2}'], ['1 − 비', '× 100', '≈ {=(1-(d1/d0)**2)*100} %']] });
T({ part: '4-1', unit: 'material-test', subj: '기계재료 및 유압기기', q: '지름 {D} mm 강구로 {P} kgf를 눌렀더니 압흔 지름이 {d} mm였다. 브리넬 경도(HB)는 약 얼마인가?',
  def: { D: 10, P: 3000, d: 4 }, vary: { P: [500, 3000, 250], d: [2.5, 5, 0.25] }, ans: ['2*P/(Math.PI*D*(D-Math.sqrt(D*D-d*d)))', ''],
  traps: [['P/(Math.PI*D*(D-Math.sqrt(D*D-d*d)))', '2를 빼먹었어요(깊이 h = (D − √(D² − d²))/2)'], ['P/(Math.PI*D*d)', '깊이 대신 압흔 지름을 넣었어요']],
  key: 'HB = P/(πDh), 압흔 깊이 h = (D − √(D² − d²))/2 → HB = 2P/(πD(D − √(D² − d²))).', given: [['D', '{D} mm'], ['P', '{P} kgf'], ['d', '{d} mm']], find: 'HB',
  steps: [['h', '({D} − √({D}² − {d}²)) ÷ 2', '≈ {=(D-Math.sqrt(D*D-d*d))/2} mm'], ['HB', '{P} ÷ (π × {D} × h)', '≈ {=2*P/(Math.PI*D*(D-Math.sqrt(D*D-d*d)))}']] });
// ── hyd-pump
T({ part: '4-5', unit: 'hyd-pump', subj: '기계재료 및 유압기기', q: '1회전에 {q} cc를 밀어내는 유압 펌프가 {N} rpm으로 돈다. 이론 토출량은 몇 L/min인가?',
  def: { q: 20, N: 1500 }, vary: { q: [5, 80, 5], N: [600, 3000, 100] }, ans: ['q*N/1000', 'L/min'],
  traps: [['q*N', 'cc를 L로 바꾸지 않았어요'], ['q*N/1000/60', '초당으로 바꿨어요(L/s)'], ['q*N/1e6', 'm³로 바꿨어요']],
  key: 'Q = q × N, 1 L = 1000 cc.', given: [['q', '{q} cc/rev'], ['N', '{N} rpm']], find: 'Q',
  steps: [['q × N', '{q} × {N}', '= {=q*N} cc/min'], ['L', '÷ 1000', '= {=q*N/1000} L/min']] });
T({ part: '4-5', unit: 'hyd-pump', subj: '기계재료 및 유압기기', q: '용적효율 {ev} %, 기계효율 {em} %인 유압 펌프의 전효율은 몇 %인가?',
  def: { ev: 90, em: 85 }, vary: { ev: [80, 98, 1], em: [70, 95, 1] }, ans: ['ev*em/100', '%'],
  traps: [['(ev+em)/2', '두 효율을 평균 냈어요 — 곱해야'], ['ev*em', '% 끼리 곱하고 100으로 나누지 않았어요']],
  key: '전효율 = 용적효율 × 기계효율.', given: [['ηv', '{ev} %'], ['ηm', '{em} %']], find: 'η',
  steps: [['곱', '{=ev/100} × {=em/100}', '= {=ev*em/10000}'], ['%', '× 100', '= {=ev*em/100} %']] });
T({ part: '4-5', unit: 'hyd-pump', subj: '기계재료 및 유압기기', q: '토출 압력 {p} MPa, 토출량 {Q} L/min인 유압 펌프의 전효율이 {eta} %이다. 펌프를 돌리는 데 드는 동력은 약 몇 kW인가?',
  def: { p: 7, Q: 30, eta: 80 }, vary: { p: [2, 21, 1], Q: [10, 120, 5], eta: [60, 90, 5] }, ans: ['p*Q/60/(eta/100)', 'kW'],
  traps: [['p*Q/60*(eta/100)', '효율을 곱했어요(나눠야 — 드는 동력이 더 큼)'], ['p*Q/(eta/100)', '÷ 60을 빼먹었어요(분당을 초당으로)'], ['p*Q/60', '효율을 빼먹었어요(유체 동력)']],
  key: 'L = pQ/η. MPa × L/min ÷ 60 = kW(10⁶ × 10⁻³ ÷ 60 ÷ 10³).', given: [['p', '{p} MPa'], ['Q', '{Q} L/min'], ['η', '{eta} %']], find: 'L',
  steps: [['pQ/60', '{p} × {Q} ÷ 60', '= {=p*Q/60} kW'], ['÷ η', '÷ {=eta/100}', '≈ {=p*Q/60/(eta/100)} kW']] });
// ── actuator
T({ part: '4-5', unit: 'actuator', subj: '기계재료 및 유압기기', q: '안지름 {D} mm인 유압 실린더에 기름이 {Q} L/min 들어간다. 피스톤은 몇 m/min으로 움직이는가?',
  def: { D: 50, Q: 20 }, vary: { D: [30, 120, 10], Q: [5, 60, 5] }, ans: ['(Q/1000)/(Math.PI*(D/1000)**2/4)', 'm/min'],
  traps: [['(Q/1000)/(Math.PI*(D/1000)**2)', '넓이에서 ÷ 4를 빼먹었어요'], ['Q/(Math.PI*(D/1000)**2/4)', 'L를 m³로 바꾸지 않았어요'], ['(Q/1000)/(Math.PI*(D/1000)**2/4)/60', '초당(m/s)으로 바꿨어요']],
  key: 'v = Q/A. L → m³(÷ 1000), mm → m(÷ 1000).', given: [['D', '{D} mm = {=D/1000} m'], ['Q', '{Q} L/min = {=Q/1000} m³/min']], find: 'v',
  steps: [['A', 'π × {=D/1000}² ÷ 4', '≈ {=Math.PI*(D/1000)**2/4} m²'], ['v', 'Q ÷ A', '≈ {=(Q/1000)/(Math.PI*(D/1000)**2/4)} m/min']] });
T({ part: '4-5', unit: 'actuator', subj: '기계재료 및 유압기기', q: '피스톤 지름 {D} mm, 로드 지름 {d} mm인 실린더의 로드 쪽에 {p} MPa를 걸어 당긴다. 당기는 힘은 약 몇 kN인가?',
  def: { D: 120, d: 40, p: 10 }, vary: { D: [110, 160, 10], d: [30, 50, 5], p: [3, 21, 1] }, ans: ['p*Math.PI*(D*D-d*d)/4/1000', 'kN'],
  traps: [['p*Math.PI*D*D/4/1000', '로드 넓이를 빼지 않았어요(미는 쪽 넓이)'], ['p*Math.PI*(D-d)**2/4/1000', '지름 차를 제곱했어요 — 넓이 차여야'], ['p*Math.PI*d*d/4/1000', '로드 넓이만 썼어요']],
  key: '로드 쪽 넓이 = π(D² − d²)/4 — 고리 모양.', given: [['D', '{D} mm'], ['d', '{d} mm'], ['p', '{p} MPa']], find: 'F',
  steps: [['A', 'π({D}² − {d}²) ÷ 4', '≈ {=Math.PI*(D*D-d*d)/4} mm²'], ['F', '{p} × A ÷ 1000', '≈ {=p*Math.PI*(D*D-d*d)/4/1000} kN']] });
T({ part: '4-5', unit: 'actuator', subj: '기계재료 및 유압기기', q: '1회전 배제용적이 {q} cc인 유압 모터에 {p} MPa를 걸었다. 이론 토크는 약 몇 N·m인가?',
  def: { q: 50, p: 14 }, vary: { q: [10, 200, 10], p: [3, 21, 1] }, ans: ['p*q/(2*Math.PI)', 'N·m'],
  traps: [['p*q', '2π로 나누지 않았어요(1회전 = 2π rad)'], ['p*q*1000/(2*Math.PI)', 'N·mm 값을 N·m라고 했어요'], ['p*q/Math.PI', '2π 대신 π로 나눴어요']],
  key: 'T = pq/(2π). MPa × cc = N/mm² × 10³ mm³ = 1 N·m.', given: [['q', '{q} cc/rev'], ['p', '{p} MPa']], find: 'T',
  steps: [['pq', '{p} × {q}', '= {=p*q} N·m(1회전 일)'], ['÷ 2π', '', '≈ {=p*q/(2*Math.PI)} N·m']] });
// ── press
T({ part: '5-2', unit: 'press', subj: '기계제작법 및 기계동력학', q: '두께 {t} mm 강판에서 지름 {d} mm 원판을 펀칭한다. 전단강도가 {tau} MPa이면 필요한 힘은 약 몇 kN인가?',
  def: { t: 2, d: 50, tau: 300 }, vary: { t: [1, 4, 0.5], d: [30, 120, 5], tau: [200, 500, 25] }, ans: ['Math.PI*d*t*tau/1000', 'kN'],
  traps: [['Math.PI*d*d/4*tau/1000', '원판 넓이로 곱했어요 — 잘리는 면은 둘레 × 두께'], ['Math.PI*d*t*tau', 'N을 kN으로 바꾸지 않았어요'], ['d*t*tau/1000', '둘레 대신 지름을 썼어요(π 빠뜨림)']],
  key: '전단면 = 둘레 × 두께 = πdt, P = τ × πdt.', given: [['d', '{d} mm'], ['t', '{t} mm'], ['τ', '{tau} MPa']], find: 'P',
  steps: [['전단면', 'π × {d} × {t}', '≈ {=Math.PI*d*t} mm²'], ['P', '× {tau} ÷ 1000', '≈ {=Math.PI*d*t*tau/1000} kN']] });
T({ part: '5-2', unit: 'press', subj: '기계제작법 및 기계동력학', q: '두께 {t} mm 판에 가로 {a} mm, 세로 {b} mm 네모 구멍을 뚫는다. 전단강도 {tau} MPa이면 필요한 힘은 약 몇 kN인가?',
  def: { t: 3, a: 40, b: 20, tau: 350 }, vary: { t: [1, 3, 0.5], a: [30, 80, 5], b: [20, 50, 5], tau: [200, 500, 25] }, ans: ['2*(a+b)*t*tau/1000', 'kN'],
  traps: [['a*b*tau/1000', '구멍 넓이로 곱했어요 — 잘리는 면은 둘레 × 두께'], ['(a+b)*t*tau/1000', '둘레를 반만 셌어요'], ['2*(a+b)*t*tau', 'N을 kN으로 바꾸지 않았어요']],
  key: '전단면 = 둘레 2(a + b) × 두께 t.', given: [['a × b', '{a} × {b} mm'], ['t', '{t} mm'], ['τ', '{tau} MPa']], find: 'P',
  steps: [['둘레', '2 × ({a} + {b})', '= {=2*(a+b)} mm'], ['P', '× {t} × {tau} ÷ 1000', '= {=2*(a+b)*t*tau/1000} kN']] });
T({ part: '5-2', unit: 'press', subj: '기계제작법 및 기계동력학', q: '지름 {D} mm 블랭크를 지름 {d} mm 펀치로 원통 드로잉한다. 드로잉률은 얼마인가?',
  def: { D: 100, d: 55 }, vary: { D: [80, 200, 10], d: [40, 75, 5] }, ans: ['d/D', ''],
  traps: [['D/d', '뒤집었어요(드로잉비)'], ['(d/D)**2', '넓이 비로 봤어요']],
  key: '드로잉률 m = d/D(작을수록 깊게 — 한 번에 너무 작으면 찢어짐).', given: [['D', '{D} mm'], ['d', '{d} mm']], find: 'm',
  steps: [['d/D', '{d} ÷ {D}', '≈ {=d/D}']] });
// ── cutting
T({ part: '5-3', unit: 'cutting', subj: '기계제작법 및 기계동력학', q: '지름 {D} mm 공작물을 선반에서 {N} rpm으로 깎는다. 절삭속도는 약 몇 m/min인가?',
  def: { D: 80, N: 600 }, vary: { D: [20, 200, 10], N: [100, 2000, 50] }, ans: ['Math.PI*D*N/1000', 'm/min'],
  traps: [['Math.PI*D*N', 'mm를 m로 바꾸지 않았어요'], ['D*N/1000', 'π를 빠뜨렸어요(지름 ≠ 둘레)'], ['Math.PI*D*N/1000/60', '초당(m/s)으로 바꿨어요']],
  key: 'V = πDN/1000 [m/min].', given: [['D', '{D} mm'], ['N', '{N} rpm']], find: 'V',
  steps: [['πDN', 'π × {D} × {N}', '≈ {=Math.PI*D*N} mm/min'], ['m', '÷ 1000', '≈ {=Math.PI*D*N/1000} m/min']] });
T({ part: '5-3', unit: 'cutting', subj: '기계제작법 및 기계동력학', q: '테일러 공구수명식 VTⁿ = C에서 n = {n}, C = {C}이다. 절삭속도 {V} m/min으로 깎으면 공구수명은 약 몇 분인가?',
  def: { n: 0.25, C: 200, V: 100 }, vary: { n: [0.2, 0.4, 0.05], C: [150, 300, 10], V: [60, 140, 10] }, ans: ['(C/V)**(1/n)', 'min'],
  traps: [['(C/V)**n', '1/n 대신 n제곱했어요'], ['(V/C)**(1/n)', 'C/V를 뒤집었어요']],
  key: 'T = (C/V)^(1/n) — 속도를 조금만 올려도 수명이 크게 준다.', given: [['n', '{n}'], ['C', '{C}'], ['V', '{V} m/min']], find: 'T',
  steps: [['C/V', '{C} ÷ {V}', '= {=C/V}'], ['^(1/n)', '^{=1/n}', '≈ {=(C/V)**(1/n)} min']] });
T({ part: '5-3', unit: 'cutting', subj: '기계제작법 및 기계동력학', q: '주분력 {F} N, 절삭속도 {V} m/min으로 깎는다. 기계효율이 {eta} %면 필요한 동력은 약 몇 kW인가?',
  def: { F: 1500, V: 120, eta: 80 }, vary: { F: [300, 5000, 100], V: [30, 300, 10], eta: [60, 90, 5] }, ans: ['F*V/60/1000/(eta/100)', 'kW'],
  traps: [['F*V/1000/(eta/100)', 'm/min을 m/s로 바꾸지 않았어요'], ['F*V/60/1000*(eta/100)', '효율을 곱했어요'], ['F*V/60/(eta/100)', 'W를 kW로 바꾸지 않았어요']],
  key: '절삭 동력 = F × V(m/s) ÷ η.', given: [['F', '{F} N'], ['V', '{V} m/min = {=V/60} m/s'], ['η', '{eta} %']], find: 'H',
  steps: [['FV', '{F} × {=V/60}', '= {=F*V/60} W'], ['÷ η, kW', '', '≈ {=F*V/60/1000/(eta/100)} kW']] });
// ── machine-tool
T({ part: '5-3', unit: 'machine-tool', subj: '기계제작법 및 기계동력학', q: '길이 {L} mm를 이송 {f} mm/rev, {N} rpm으로 한 번 선삭한다. 걸리는 시간은 약 몇 분인가?',
  def: { L: 200, f: 0.2, N: 500 }, vary: { L: [50, 500, 10], f: [0.1, 0.5, 0.05], N: [200, 1500, 50] }, ans: ['L/(f*N)', 'min'],
  traps: [['L*f/N', '이송을 곱했어요'], ['L/(f*N)*60', '초로 바꿨어요'], ['L/N', '이송을 빼먹었어요(1회전에 1 mm로 봄)']],
  key: '1분에 나아가는 길이 = f × N → T = L/(fN).', given: [['L', '{L} mm'], ['f', '{f} mm/rev'], ['N', '{N} rpm']], find: 'T',
  steps: [['fN', '{f} × {N}', '= {=f*N} mm/min'], ['L ÷', '{L} ÷ {=f*N}', '≈ {=L/(f*N)} min']] });
T({ part: '5-3', unit: 'machine-tool', subj: '기계제작법 및 기계동력학', q: '지름 {D} mm 드릴로 절삭속도 {V} m/min을 내려면 몇 rpm으로 돌려야 하는가?',
  def: { D: 10, V: 25 }, vary: { D: [3, 30, 1], V: [10, 60, 5] }, ans: ['1000*V/(Math.PI*D)', 'rpm'],
  traps: [['V/(Math.PI*D)', 'm를 mm로 바꾸지 않았어요(× 1000)'], ['1000*V/D', 'π를 빠뜨렸어요'], ['1000*V*Math.PI/D', 'π를 곱했어요(나눠야)']],
  key: 'N = 1000V/(πD).', given: [['D', '{D} mm'], ['V', '{V} m/min']], find: 'N',
  steps: [['1000V', '1000 × {V}', '= {=1000*V} mm/min'], ['÷ πD', '÷ (π × {D})', '≈ {=1000*V/(Math.PI*D)} rpm']] });
T({ part: '5-3', unit: 'machine-tool', subj: '기계제작법 및 기계동력학', q: '날 수 {z}개인 밀링 커터가 {N} rpm으로 돌고, 날 하나당 이송이 {fz} mm이다. 테이블 이송 속도는 몇 mm/min인가?',
  def: { z: 6, N: 300, fz: 0.1 }, vary: { z: [2, 12, 1], N: [100, 900, 50], fz: [0.05, 0.3, 0.05] }, ans: ['fz*z*N', 'mm/min'],
  traps: [['fz*N', '날 수를 빼먹었어요'], ['fz*z', '회전수를 빼먹었어요(1회전 이송)'], ['fz*z*N/1000', 'm/min으로 바꿨어요']],
  key: 'f = fz × z × N.', given: [['z', '{z}'], ['N', '{N} rpm'], ['fz', '{fz} mm/날']], find: 'f',
  steps: [['1회전', '{fz} × {z}', '= {=fz*z} mm/rev'], ['× N', '× {N}', '= {=fz*z*N} mm/min']] });
// ── measuring
T({ part: '5-4', unit: 'measuring', subj: '기계제작법 및 기계동력학', q: '피치 0.5 mm, 딤블 50등분인 마이크로미터에서 슬리브 눈금이 {S} mm, 딤블 눈금이 {k}이다. 읽은 값은 몇 mm인가?',
  def: { S: 2.5, k: 23 }, vary: { S: [0.5, 3, 0.5], k: [20, 49, 1] }, ans: ['S+k*0.01', 'mm'],
  traps: [['S+k*0.1', '딤블 한 눈금을 0.1 mm로 봤어요'], ['S+k*0.02', '피치를 1 mm로 봤어요'], ['S+k*0.001', '딤블 한 눈금을 0.001 mm로 봤어요']],
  key: '최소 눈금 = 피치 ÷ 등분 = 0.5 ÷ 50 = 0.01 mm.', given: [['슬리브', '{S} mm'], ['딤블', '{k}']], find: '측정값',
  steps: [['딤블', '{k} × 0.01', '= {=k*0.01} mm'], ['합', '{S} + …', '= {=S+k*0.01} mm']] });
T({ part: '5-4', unit: 'measuring', subj: '기계제작법 및 기계동력학', q: '길이 100 mm 사인바의 한쪽 롤러 아래에 높이 {H} mm 블록 게이지를 받쳤다. 사인바의 각도는 약 몇 도인가?',
  def: { H: 50 }, vary: { H: [30, 65, 5] }, ans: ['Math.asin(H/100)*180/Math.PI', '°'],
  traps: [['Math.atan(H/100)*180/Math.PI', '탄젠트로 풀었어요 — 사인바는 빗변이 L'], ['Math.asin(H/100)', '라디안 그대로 적었어요'], ['Math.acos(H/100)*180/Math.PI', '코사인으로 풀었어요']],
  key: 'sinθ = H/L.', given: [['L', '100 mm'], ['H', '{H} mm']], find: 'θ',
  steps: [['H/L', '{H} ÷ 100', '= {=H/100}'], ['sin⁻¹', '', '≈ {=Math.asin(H/100)*180/Math.PI}°']] });
T({ part: '5-4', unit: 'measuring', subj: '기계제작법 및 기계동력학', q: '피치 {p} mm 미터 나사를 지름 {w} mm 삼침으로 재었더니 M = {M} mm였다. 유효지름은 약 몇 mm인가?',
  def: { p: 2, w: 1.2, M: 20 }, vary: { p: [1, 3, 0.5], w: [0.8, 2, 0.1], M: [12, 25, 0.5] }, ans: ['M-3*w+0.866*p', 'mm'],
  traps: [['M-3*w-0.866*p', '피치 항의 부호를 바꿨어요'], ['M-2*w+0.866*p', '침 지름을 두 번만 뺐어요'], ['M-3*w', '피치 항을 빼먹었어요']],
  key: '미터 나사 삼침법: d₂ = M − 3w + 0.866p.', given: [['M', '{M} mm'], ['w', '{w} mm'], ['p', '{p} mm']], find: 'd₂',
  steps: [['M − 3w', '{M} − 3 × {w}', '= {=M-3*w} mm'], ['+ 0.866p', '+ 0.866 × {p}', '≈ {=M-3*w+0.866*p} mm']] });
// ── fatigue
T({ part: '6-1', unit: 'fatigue', subj: '기계설계', q: '노치가 있는 판의 최소 단면이 폭 {b} mm, 두께 {t} mm이고 {P} kN으로 당긴다. 형상계수가 {al}이면 노치 바닥의 최대 응력은 약 몇 MPa인가?',
  def: { b: 40, t: 10, P: 60, al: 2.2 }, vary: { b: [20, 80, 5], t: [5, 20, 1], P: [10, 150, 5], al: [1.4, 3, 0.1] }, ans: ['al*P*1000/(b*t)', 'MPa'],
  traps: [['P*1000/(b*t)', '형상계수를 빼먹었어요(공칭응력)'], ['al*P/(b*t)', 'kN을 N으로 바꾸지 않았어요'], ['P*1000/(b*t)/al', '형상계수로 나눴어요']],
  key: 'σmax = α × σn, σn = P/(최소 단면).', given: [['A', '{b} × {t} mm²'], ['P', '{P} kN'], ['α', '{al}']], find: 'σmax',
  steps: [['σn', '{=P*1000} ÷ {=b*t}', '= {=P*1000/(b*t)} MPa'], ['× α', '× {al}', '= {=al*P*1000/(b*t)} MPa']] });
T({ part: '6-1', unit: 'fatigue', subj: '기계설계', q: '평균응력 {sm} MPa, 응력 진폭 {sa} MPa를 받는 부재의 피로한도가 {se} MPa, 인장강도가 {su} MPa이다. 굿맨 선으로 본 안전율은 약 얼마인가?',
  def: { sm: 120, sa: 60, se: 200, su: 600 }, vary: { sm: [130, 200, 10], sa: [40, 80, 10], se: [150, 300, 10], su: [400, 800, 50] }, ans: ['1/(sa/se+sm/su)', ''],
  traps: [['se/sa', '평균응력을 무시했어요'], ['1/(sa/su+sm/se)', '진폭과 평균의 짝을 바꿨어요']],
  key: '굿맨: σa/σe + σm/σu = 1/S.', given: [['σm', '{sm} MPa'], ['σa', '{sa} MPa'], ['σe', '{se} MPa'], ['σu', '{su} MPa']], find: 'S',
  steps: [['σa/σe', '{sa} ÷ {se}', '≈ {=sa/se}'], ['σm/σu', '{sm} ÷ {su}', '≈ {=sm/su}'], ['S', '1 ÷ 합', '≈ {=1/(sa/se+sm/su)}']] });
T({ part: '6-1', unit: 'fatigue', subj: '기계설계', q: '항복강도 {sy} MPa인 둥근 봉이 {P} kN의 인장을 받는다. 안전율 {S}로 설계하면 지름은 최소 약 몇 mm인가?',
  def: { sy: 240, P: 50, S: 3 }, vary: { sy: [200, 500, 20], P: [10, 200, 10], S: [2.5, 3.5, 0.5] }, ans: ['Math.sqrt(4*P*1000*S/(Math.PI*sy))', 'mm'],
  traps: [['Math.sqrt(4*P*1000/(Math.PI*sy))', '안전율을 빼먹었어요'], ['Math.sqrt(4*P*1000/(Math.PI*sy*S))', '안전율을 거꾸로 썼어요(허용응력 = 강도 ÷ S)'], ['Math.sqrt(P*1000*S/(Math.PI*sy))', '4를 빼먹었어요(πd²/4)']],
  key: '허용응력 σa = σY/S, d = √(4P/(πσa)).', given: [['σY', '{sy} MPa'], ['P', '{P} kN'], ['S', '{S}']], find: 'd',
  steps: [['σa', '{sy} ÷ {S}', '= {=sy/S} MPa'], ['A', '{=P*1000} ÷ σa', '= {=P*1000*S/sy} mm²'], ['d', '√(4A/π)', '≈ {=Math.sqrt(4*P*1000*S/(Math.PI*sy))} mm']] });
// ── tolerance
T({ part: '6-1', unit: 'tolerance', subj: '기계설계', q: '구멍은 위 치수허용차 +{a} μm, 아래 0이고, 축은 위 −{b} μm, 아래 −{c} μm이다. 최대 틈새는 몇 μm인가?',
  def: { a: 25, b: 9, c: 45 }, vary: { a: [10, 40, 1], b: [5, 20, 1], c: [41, 60, 1] }, ans: ['a+c', 'μm'],
  traps: [['a+b', '축의 위 치수허용차를 썼어요(그건 최소 틈새 쪽)'], ['a-c', '음수 부호를 그대로 뺐어요'], ['b', '최소 틈새를 구했어요']],
  key: '최대 틈새 = 구멍 최대 − 축 최소 = ES − ei.', given: [['구멍', '+{a} / 0 μm'], ['축', '−{b} / −{c} μm']], find: '최대 틈새',
  steps: [['구멍 최대', '+{a}', ''], ['− 축 최소', '{a} − (−{c})', '= {=a+c} μm']] });
T({ part: '6-1', unit: 'tolerance', subj: '기계설계', q: '구멍은 +{a} μm / 0, 축은 +{c} μm / +{b} μm인 억지 끼워맞춤이다. 최소 죔새는 몇 μm인가?',
  def: { a: 21, b: 35, c: 56 }, vary: { a: [5, 20, 1], b: [25, 45, 1], c: [50, 70, 1] }, ans: ['b-a', 'μm'],
  traps: [['c', '최대 죔새를 구했어요'], ['b', '구멍의 허용차를 빼먹었어요']],
  key: '최소 죔새 = 축 최소 − 구멍 최대 = ei − ES.', given: [['구멍', '+{a} / 0 μm'], ['축', '+{c} / +{b} μm']], find: '최소 죔새',
  steps: [['축 최소 − 구멍 최대', '{b} − {a}', '= {=b-a} μm']] });
T({ part: '6-1', unit: 'tolerance', subj: '기계설계', q: '치수가 「50, 위 +{u} mm, 아래 −{l} mm」로 적혀 있다. 치수 공차는 몇 μm인가?',
  def: { u: 0.03, l: 0.015 }, vary: { u: [0.025, 0.05, 0.005], l: [0.005, 0.02, 0.005] }, ans: ['(u+l)*1000', 'μm'],
  traps: [['Math.abs(u-l)*1000', '아래 허용차의 부호를 무시하고 뺐어요'], ['(u+l)', 'mm를 μm로 바꾸지 않았어요'], ['u*1000', '위 허용차만 봤어요']],
  key: '공차 = 위 치수허용차 − 아래 치수허용차 = u − (−l).', given: [['위', '+{u} mm'], ['아래', '−{l} mm']], find: '공차',
  steps: [['차', '{u} − (−{l})', '= {=u+l} mm'], ['μm', '× 1000', '= {=(u+l)*1000} μm']] });
// ── screw
T({ part: '6-1', unit: 'screw', subj: '기계설계', q: '피치 {p} mm인 {n}줄 나사를 {k}바퀴 돌리면 몇 mm 나아가는가?',
  def: { p: 2, n: 2, k: 6 }, vary: { p: [0.5, 4, 0.5], n: [2, 4, 1], k: [5, 20, 1] }, ans: ['k*n*p', 'mm'],
  traps: [['k*p', '줄 수를 빼먹었어요(리드 = 줄 수 × 피치)'], ['n*p', '돌린 바퀴 수를 빼먹었어요']],
  key: '리드 L = n × p — 한 바퀴에 나아가는 거리.', given: [['p', '{p} mm'], ['n', '{n}줄'], ['회전', '{k}바퀴']], find: '이동 거리',
  steps: [['리드', '{n} × {p}', '= {=n*p} mm'], ['× 바퀴', '× {k}', '= {=k*n*p} mm']] });
T({ part: '6-1', unit: 'screw', subj: '기계설계', q: '리드각 {a}°, 마찰각 {r}°인 사각 나사로 짐을 올린다. 나사의 효율은 약 몇 %인가?',
  def: { a: 5, r: 8 }, vary: { a: [3, 8, 0.5], r: [5, 12, 1] }, ans: ['Math.tan(a*Math.PI/180)/Math.tan((a+r)*Math.PI/180)*100', '%'],
  traps: [['Math.tan((a+r)*Math.PI/180)/Math.tan(a*Math.PI/180)*100', '분수를 뒤집었어요(100%를 넘음)'], ['Math.tan(a*Math.PI/180)/Math.tan(r*Math.PI/180)*100', '분모에 마찰각만 넣었어요(α + ρ여야)']],
  key: 'η = tanα/tan(α + ρ).', given: [['α', '{a}°'], ['ρ', '{r}°']], find: 'η',
  steps: [['tanα', 'tan{a}°', '≈ {=Math.tan(a*Math.PI/180)}'], ['tan(α + ρ)', 'tan{=a+r}°', '≈ {=Math.tan((a+r)*Math.PI/180)}'], ['η', '나누기 × 100', '≈ {=Math.tan(a*Math.PI/180)/Math.tan((a+r)*Math.PI/180)*100} %']] });
T({ part: '6-1', unit: 'screw', subj: '기계설계', q: '축방향 하중 {W} kN만 받는 아이볼트의 허용 인장응력이 {sa} MPa이다. 바깥지름은 약 몇 mm면 되는가? (d = √(2W/σa))',
  def: { W: 20, sa: 60 }, vary: { W: [2, 60, 2], sa: [40, 100, 10] }, ans: ['Math.sqrt(2*W*1000/sa)', 'mm'],
  traps: [['Math.sqrt(2*W/sa)', 'kN을 N으로 바꾸지 않았어요'], ['2*W*1000/sa', '제곱근을 빼먹었어요'], ['Math.sqrt(W*1000/sa)', '2를 빼먹었어요']],
  key: '축하중만 받는 볼트: d = √(2W/σa) — 골지름이 바깥지름의 약 0.8배라는 데서 온 식.', given: [['W', '{W} kN = {=W*1000} N'], ['σa', '{sa} MPa']], find: 'd',
  steps: [['2W/σa', '2 × {=W*1000} ÷ {sa}', '≈ {=2*W*1000/sa} mm²'], ['√', '', '≈ {=Math.sqrt(2*W*1000/sa)} mm']] });
// ── key-pin
T({ part: '6-1', unit: 'key-pin', subj: '기계설계', q: '지름 {d} mm 축이 {T} N·m를 전한다. 폭 {b} mm, 길이 {l} mm인 묻힘 키에 생기는 전단응력은 약 몇 MPa인가?',
  def: { d: 50, T: 400, b: 12, l: 60 }, vary: { d: [30, 100, 5], T: [100, 2000, 50], b: [8, 25, 1], l: [30, 120, 5] }, ans: ['2*T*1000/(b*l*d)', 'MPa'],
  traps: [['T*1000/(b*l*d)', '2를 빼먹었어요(키에 걸리는 힘 = T ÷ (d/2))'], ['2*T/(b*l*d)', 'N·m를 N·mm로 바꾸지 않았어요'], ['2*T*1000/(b*d)', '키 길이를 빼먹었어요']],
  key: '키에 걸리는 힘 W = 2T/d, τ = W/(b·l).', given: [['d', '{d} mm'], ['T', '{T} N·m = {=T*1000} N·mm'], ['b × l', '{b} × {l} mm']], find: 'τ',
  steps: [['W', '2 × {=T*1000} ÷ {d}', '= {=2*T*1000/d} N'], ['τ', '÷ ({b} × {l})', '≈ {=2*T*1000/(b*l*d)} MPa']] });
T({ part: '6-1', unit: 'key-pin', subj: '기계설계', q: '지름 {d} mm 축이 {T} N·m를 전한다. 높이 {h} mm, 길이 {l} mm인 묻힘 키 옆면의 면압은 약 몇 MPa인가? (키 높이의 절반이 축에 묻힘)',
  def: { d: 50, T: 400, h: 8, l: 60 }, vary: { d: [30, 100, 5], T: [100, 2000, 50], h: [6, 16, 1], l: [30, 120, 5] }, ans: ['4*T*1000/(h*l*d)', 'MPa'],
  traps: [['2*T*1000/(h*l*d)', '닿는 높이를 h 전체로 봤어요 — 반만 닿는다'], ['4*T/(h*l*d)', 'N·m를 N·mm로 바꾸지 않았어요'], ['8*T*1000/(h*l*d)', '닿는 높이를 h/4로 봤어요']],
  key: 'W = 2T/d, 닿는 넓이 = (h/2) × l → σc = 4T/(hld).', given: [['d', '{d} mm'], ['T', '{=T*1000} N·mm'], ['h × l', '{h} × {l} mm']], find: 'σc',
  steps: [['W', '2T ÷ d', '= {=2*T*1000/d} N'], ['σc', 'W ÷ ({h}/2 × {l})', '≈ {=4*T*1000/(h*l*d)} MPa']] });
T({ part: '6-1', unit: 'key-pin', subj: '기계설계', q: '지름 {d} mm 핀이 두 군데에서 잘리는(2면 전단) 이음에 {P} kN이 걸린다. 핀의 전단응력은 약 몇 MPa인가?',
  def: { d: 16, P: 20 }, vary: { d: [8, 30, 1], P: [5, 80, 5] }, ans: ['2*P*1000/(Math.PI*d*d)', 'MPa'],
  traps: [['4*P*1000/(Math.PI*d*d)', '한 면 전단으로 봤어요'], ['2*P/(Math.PI*d*d)', 'kN을 N으로 바꾸지 않았어요'], ['P*1000/(2*Math.PI*d*d)', '넓이를 πd²로 봤어요(÷ 4 빠뜨림)']],
  key: '2면 전단: τ = P/(2 × πd²/4).', given: [['d', '{d} mm'], ['P', '{P} kN']], find: 'τ',
  steps: [['A', 'π × {d}² ÷ 4', '≈ {=Math.PI*d*d/4} mm²'], ['τ', '{=P*1000} ÷ (2A)', '≈ {=2*P*1000/(Math.PI*d*d)} MPa']] });
// ── joint
T({ part: '6-1', unit: 'joint', subj: '기계설계', q: '지름 {d} mm 리벳 {n}개로 이은 겹치기 이음(1면 전단)에 {P} kN이 걸린다. 리벳 하나의 전단응력은 약 몇 MPa인가?',
  def: { d: 16, n: 4, P: 40 }, vary: { d: [10, 25, 1], n: [2, 8, 1], P: [10, 120, 5] }, ans: ['4*P*1000/(n*Math.PI*d*d)', 'MPa'],
  traps: [['4*P*1000/(Math.PI*d*d)', '리벳 수로 나누지 않았어요'], ['2*P*1000/(n*Math.PI*d*d)', '2면 전단으로 봤어요'], ['4*P/(n*Math.PI*d*d)', 'kN을 N으로 바꾸지 않았어요']],
  key: 'τ = P/(n × πd²/4).', given: [['d', '{d} mm'], ['n', '{n}개'], ['P', '{P} kN']], find: 'τ',
  steps: [['리벳 하나', '{=P*1000} ÷ {n}', '= {=P*1000/n} N'], ['τ', '÷ (π{d}²/4)', '≈ {=4*P*1000/(n*Math.PI*d*d)} MPa']] });
T({ part: '6-1', unit: 'joint', subj: '기계설계', q: '피치 {p} mm, 리벳 구멍 지름 {d} mm인 리벳 이음의 강판 효율은 약 몇 %인가?',
  def: { p: 70, d: 20 }, vary: { p: [65, 100, 5], d: [12, 30, 1] }, ans: ['(p-d)/p*100', '%'],
  traps: [['d/p*100', '구멍이 차지하는 비율을 구했어요'], ['(p-d)/d*100', '구멍 지름으로 나눴어요'], ['(p-d)/p', '100을 곱하지 않았어요']],
  key: '강판 효율 = 구멍 뚫린 판의 강도 ÷ 안 뚫린 판 = (p − d)/p.', given: [['p', '{p} mm'], ['d', '{d} mm']], find: 'ηt',
  steps: [['p − d', '{p} − {d}', '= {=p-d} mm'], ['÷ p', '× 100', '≈ {=(p-d)/p*100} %']] });
T({ part: '6-1', unit: 'joint', subj: '기계설계', q: '두께 {t} mm 판을 길이 {l} mm 맞대기 용접했다. {P} kN으로 당기면 용접부 인장응력은 약 몇 MPa인가?',
  def: { t: 10, l: 150, P: 120 }, vary: { t: [5, 25, 1], l: [50, 300, 10], P: [20, 400, 10] }, ans: ['P*1000/(t*l)', 'MPa'],
  traps: [['P/(t*l)', 'kN을 N으로 바꾸지 않았어요'], ['P*1000/(0.707*t*l)', '필릿 용접의 목두께(0.707t)를 썼어요'], ['P*1000/(2*t*l)', '용접면을 두 개로 셌어요']],
  key: '맞대기 용접: σ = P/(t × l), 목두께 = 판 두께.', given: [['t', '{t} mm'], ['l', '{l} mm'], ['P', '{P} kN']], find: 'σ',
  steps: [['A', '{t} × {l}', '= {=t*l} mm²'], ['σ', '{=P*1000} ÷ A', '= {=P*1000/(t*l)} MPa']] });
// ── bearing
T({ part: '6-2', unit: 'bearing', subj: '기계설계', q: '기본 동정격하중 {C} kN인 볼 베어링이 {P} kN을 받으며 {N} rpm으로 돈다. 정격 수명은 약 몇 시간인가?',
  def: { C: 30, P: 3, N: 1000 }, vary: { C: [10, 60, 2], P: [1, 8, 0.5], N: [300, 3000, 100] }, ans: ['1e6/(60*N)*(C/P)**3', 'h'],
  traps: [['1e6/(60*N)*(C/P)**(10/3)', '롤러 베어링 지수(10/3)를 썼어요'], ['1e6/N*(C/P)**3', '분을 시간으로 바꾸지 않았어요(÷ 60)'], ['1e6/(60*N)*(C/P)', '하중비를 세제곱하지 않았어요']],
  key: '볼 베어링 L₁₀ = (C/P)³ × 10⁶ 회전, Lh = L₁₀/(60N).', given: [['C', '{C} kN'], ['P', '{P} kN'], ['N', '{N} rpm']], find: 'Lh',
  steps: [['(C/P)³', '({C}/{P})³', '≈ {=(C/P)**3}'], ['× 10⁶ ÷ 60N', '', '≈ {=1e6/(60*N)*(C/P)**3} h']] });
T({ part: '6-2', unit: 'bearing', subj: '기계설계', q: '기본 동정격하중 {C} kN인 롤러 베어링이 {P} kN을 받으며 {N} rpm으로 돈다. 정격 수명은 약 몇 시간인가?',
  def: { C: 50, P: 5, N: 600 }, vary: { C: [20, 100, 5], P: [2, 12, 1], N: [300, 3000, 100] }, ans: ['1e6/(60*N)*(C/P)**(10/3)', 'h'],
  traps: [['1e6/(60*N)*(C/P)**3', '볼 베어링 지수(3)를 썼어요'], ['1e6/N*(C/P)**(10/3)', '분을 시간으로 바꾸지 않았어요(÷ 60)'], ['1e6/(60*N)*(P/C)**(10/3)', '하중비를 뒤집었어요']],
  key: '롤러 베어링 L₁₀ = (C/P)^(10/3) × 10⁶ 회전.', given: [['C', '{C} kN'], ['P', '{P} kN'], ['N', '{N} rpm']], find: 'Lh',
  steps: [['(C/P)^(10/3)', '({C}/{P})^3.333', '≈ {=(C/P)**(10/3)}'], ['× 10⁶ ÷ 60N', '', '≈ {=1e6/(60*N)*(C/P)**(10/3)} h']] });
T({ part: '6-2', unit: 'bearing', subj: '기계설계', q: '지름 {d} mm, 길이 {l} mm인 미끄럼 베어링(저널)에 {W} kN이 걸린다. 베어링 압력은 약 몇 MPa인가?',
  def: { d: 60, l: 90, W: 12 }, vary: { d: [30, 120, 5], l: [30, 180, 10], W: [2, 50, 1] }, ans: ['W*1000/(d*l)', 'MPa'],
  traps: [['W*1000/(Math.PI*d*l)', '둘레 넓이(πdl)로 나눴어요 — 투영 넓이 d × l'], ['W/(d*l)', 'kN을 N으로 바꾸지 않았어요']],
  key: '베어링 압력 p = W/(d × l) — 투영 넓이.', given: [['d', '{d} mm'], ['l', '{l} mm'], ['W', '{W} kN']], find: 'p',
  steps: [['투영 넓이', '{d} × {l}', '= {=d*l} mm²'], ['p', '{=W*1000} ÷ …', '≈ {=W*1000/(d*l)} MPa']] });
// ── gear
T({ part: '6-3', unit: 'gear', subj: '기계설계', q: '모듈 {m}, 잇수 {Z}인 표준 스퍼 기어의 피치원 지름은 몇 mm인가?',
  def: { m: 3, Z: 40 }, vary: { m: [1.5, 8, 0.5], Z: [12, 80, 1] }, ans: ['m*Z', 'mm'],
  traps: [['m*Z/2', '반지름을 구했어요'], ['m*(Z+2)', '이끝원 지름을 구했어요'], ['Z/m', '모듈로 나눴어요']],
  key: 'D = mZ, 이끝원 = m(Z + 2).', given: [['m', '{m}'], ['Z', '{Z}']], find: 'D',
  steps: [['mZ', '{m} × {Z}', '= {=m*Z} mm']] });
T({ part: '6-3', unit: 'gear', subj: '기계설계', q: '모듈 {m}인 표준 스퍼 기어 한 쌍의 잇수가 {Z1}, {Z2}이다(바깥끼리 맞물림). 중심거리는 몇 mm인가?',
  def: { m: 4, Z1: 20, Z2: 50 }, vary: { m: [1.5, 8, 0.5], Z1: [12, 30, 1], Z2: [35, 100, 1] }, ans: ['m*(Z1+Z2)/2', 'mm'],
  traps: [['m*(Z1+Z2)', '2로 나누지 않았어요(지름의 합)'], ['m*(Z2-Z1)/2', '안쪽으로 맞물리는(내접) 식을 썼어요']],
  key: 'C = (D₁ + D₂)/2 = m(Z₁ + Z₂)/2.', given: [['m', '{m}'], ['Z₁', '{Z1}'], ['Z₂', '{Z2}']], find: 'C',
  steps: [['지름 합', '{m} × ({Z1} + {Z2})', '= {=m*(Z1+Z2)} mm'], ['÷ 2', '', '= {=m*(Z1+Z2)/2} mm']] });
T({ part: '6-3', unit: 'gear', subj: '기계설계', q: '{N1} rpm으로 도는 잇수 {Z1} 기어가 잇수 {Z2} 기어를 돌리고, 그 축의 잇수 {Z3} 기어가 잇수 {Z4} 기어를 돌린다. 마지막 기어는 약 몇 rpm인가?',
  def: { N1: 1200, Z1: 20, Z2: 60, Z3: 25, Z4: 75 }, vary: { N1: [600, 3000, 100], Z1: [15, 30, 1], Z2: [40, 60, 5], Z3: [15, 30, 1], Z4: [65, 90, 5] }, ans: ['N1*(Z1/Z2)*(Z3/Z4)', 'rpm'],
  traps: [['N1*Z1/Z4', '가운데 두 기어를 빼먹었어요(같은 축이라 속도비가 이어진다)'], ['N1*(Z2/Z1)*(Z4/Z3)', '잇수 비를 뒤집었어요'], ['N1*(Z1/Z2)', '첫 단만 계산했어요']],
  key: '기어열 속도비 = (구동 잇수의 곱)/(피동 잇수의 곱).', given: [['N₁', '{N1} rpm'], ['잇수', '{Z1} → {Z2} = {Z3} → {Z4}']], find: 'N₄',
  steps: [['1단', '{N1} × {Z1}/{Z2}', '= {=N1*Z1/Z2} rpm'], ['2단', '× {Z3}/{Z4}', '≈ {=N1*(Z1/Z2)*(Z3/Z4)} rpm']] });
// ── belt-chain
T({ part: '6-3', unit: 'belt-chain', subj: '기계설계', q: '벨트의 긴장측 장력이 {T1} N, 이완측이 {T2} N, 속도가 {v} m/s이다. 전하는 동력은 약 몇 kW인가?',
  def: { T1: 1500, T2: 600, v: 10 }, vary: { T1: [800, 4000, 100], T2: [100, 700, 50], v: [3, 30, 1] }, ans: ['(T1-T2)*v/1000', 'kW'],
  traps: [['T1*v/1000', '긴장측 장력만 썼어요 — 동력은 유효장력(차)으로'], ['(T1+T2)*v/1000', '두 장력을 더했어요'], ['(T1-T2)*v', 'W를 kW로 바꾸지 않았어요']],
  key: 'H = (T₁ − T₂)v.', given: [['T₁', '{T1} N'], ['T₂', '{T2} N'], ['v', '{v} m/s']], find: 'H',
  steps: [['유효장력', '{T1} − {T2}', '= {=T1-T2} N'], ['× v', '× {v} ÷ 1000', '= {=(T1-T2)*v/1000} kW']] });
T({ part: '6-3', unit: 'belt-chain', subj: '기계설계', q: '피치 {p} mm 체인이 잇수 {Z}개 스프로킷에 걸려 {N} rpm으로 돈다. 체인 속도는 약 몇 m/s인가?',
  def: { p: 15.88, Z: 20, N: 600 }, vary: { Z: [12, 40, 1], N: [100, 1500, 50] }, ans: ['p*Z*N/60000', 'm/s'],
  traps: [['p*Z*N/60', 'mm를 m로 바꾸지 않았어요'], ['p*Z*N/1000', '분을 초로 바꾸지 않았어요(m/min)'], ['Math.PI*p*Z*N/60000', 'π를 곱했어요 — 한 바퀴에 지나가는 체인 = 피치 × 잇수']],
  key: 'v = pZN/(60 × 1000) [m/s].', given: [['p', '{p} mm'], ['Z', '{Z}'], ['N', '{N} rpm']], find: 'v',
  steps: [['한 바퀴', '{p} × {Z}', '= {=p*Z} mm'], ['× N ÷ 60000', '', '≈ {=p*Z*N/60000} m/s']] });
T({ part: '6-3', unit: 'belt-chain', subj: '기계설계', q: '지름 {D1} mm, {D2} mm 풀리의 축 사이가 {C} mm이다. 바로 걸기(평행 걸기) 벨트의 길이는 약 몇 mm인가?',
  def: { D1: 150, D2: 600, C: 600 }, vary: { D1: [100, 150, 10], D2: [500, 800, 50], C: [400, 700, 50] }, ans: ['2*C+Math.PI*(D1+D2)/2+(D2-D1)**2/(4*C)', 'mm'],
  traps: [['2*C+Math.PI*(D1+D2)/2+(D2+D1)**2/(4*C)', '엇걸기 식을 썼어요'], ['2*C+Math.PI*(D1+D2)+(D2-D1)**2/(4*C)', '두 풀리 둘레를 다 더했어요 — 반 바퀴씩만 감긴다'], ['C+Math.PI*(D1+D2)/2+(D2-D1)**2/(4*C)', '축 사이 길이를 한 번만 셌어요']],
  key: '바로 걸기 L = 2C + π(D₁ + D₂)/2 + (D₂ − D₁)²/(4C).', given: [['D₁', '{D1} mm'], ['D₂', '{D2} mm'], ['C', '{C} mm']], find: 'L',
  steps: [['2C', '2 × {C}', '= {=2*C}'], ['π(D₁ + D₂)/2', '', '≈ {=Math.PI*(D1+D2)/2}'], ['(D₂ − D₁)²/4C', '', '≈ {=(D2-D1)**2/(4*C)}'], ['합', '', '≈ {=2*C+Math.PI*(D1+D2)/2+(D2-D1)**2/(4*C)} mm']] });

// ═══ 0부 5단 보스 문제(2026.12.01) — 0부는 중학 산수에서 출발해 기초를 다지는 곳이라, 보스도 생활 속 상황으로 새로 만든 문제다.
//  1부 용어(응력·탄성계수·엔트로피…)를 쓰지 않고, 그 마디까지 배운 것만으로 여러 단계를 거쳐 풀게 한다(한 문제가 묻는 새 것은 하나).
//  장벽은 data/bosses.js(키 연습-470 ~ 491, 이 순서 그대로). 계단 5단 = 보스, plan.js의 split이 이 키를 가리킨다.
(function () {
  const QS = window.QS;
  const B5 = o => { const n = Math.max(0, ...QS.filter(q => q.r === '연습').map(q => q.n)) + 1; QS.push({ r: '연습', n, step: 5, subj: '기초', kind: 'calc', ...o }); };
  B5({ part: '0-1', unit: 'arith', q: '12.5 m 밧줄에서 3/5를 잘라 썼다. 남은 밧줄을 4명이 똑같이 나눠 가지면 한 사람 몫은 몇 m인가?',
    ch: ['1.875 m', '1.25 m', '3.125 m', '7.5 m'], a: 2, calc: '(12.5-12.5*3/5)/4',
    exp: { given: [['밧줄', '12.5 m'], ['쓴 몫', '3/5'], ['나눌 사람', '4명']], find: '한 사람 몫', key: '「3/5를 썼다」 = 전체 × 3/5를 뺀다. 남은 것을 나누는 건 그다음.',
      steps: [['쓴 길이', '12.5 × 3/5', '= 7.5 m'], ['남은 길이', '12.5 − 7.5', '= 5 m'], ['한 사람 몫', '5 ÷ 4', '= 1.25 m']],
      wrong: { 1: '쓴 길이(7.5 m)를 4명이 나눴어요.', 3: '처음 길이를 그대로 나눴어요.', 4: '쓴 길이에서 멈췄어요.' } } });
  B5({ part: '0-1', unit: 'unit-si', q: '바닥에 닿는 넓이가 50 mm²인 받침 하나가 1.5 kN을 버틴다. 1 mm²마다 몇 N을 받는가? 이 값은 몇 MPa인가? (1 MPa = 1 N/mm²)',
    ch: ['0.03 MPa', '30 MPa', '3 MPa', '30000 MPa'], a: 2, calc: '1500/50',
    exp: { given: [['넓이', '50 mm²'], ['힘', '1.5 kN']], find: 'N/mm² = MPa', key: '힘을 N으로, 넓이를 mm²로 맞추면 나눈 값이 바로 MPa.',
      steps: [['kN → N', '1.5 × 1000', '= 1500 N'], ['1 mm²마다', '1500 ÷ 50', '= 30 N/mm² = 30 MPa']],
      wrong: { 1: 'kN을 N으로 바꾸지 않았어요.', 3: '자릿수를 하나 덜 옮겼어요.', 4: '1000을 한 번 더 곱했어요.' } } });
  B5({ part: '0-1', unit: 'pow10', q: '개미 한 마리의 질량은 3 mg이다. 개미 2 × 10⁶ 마리를 모으면 모두 몇 kg인가? (1 mg = 10⁻⁶ kg)',
    ch: ['6 × 10⁻³ kg', '6 kg', '6 × 10³ kg', '6 × 10⁶ kg'], a: 2, calc: '3e-6*2e6',
    exp: { given: [['한 마리', '3 mg'], ['마리 수', '2 × 10⁶']], find: '모두 몇 kg', key: '10의 거듭제곱끼리 곱하면 지수를 더한다: 10⁻⁶ × 10⁶ = 10⁰ = 1.',
      steps: [['mg → kg', '3 × 10⁻⁶', 'kg'], ['곱하기', '3 × 2 = 6, 10⁻⁶ × 10⁶ = 1', '= 6 kg']],
      wrong: { 1: '10⁻⁶ 대신 10⁻⁹를 곱했어요(접두어 한 단계 더).', 3: 'mg을 10⁻³ kg으로 봤어요(그건 g).', 4: 'mg을 kg으로 바꾸지 않았어요.' } } });
  B5({ part: '0-2', unit: 'algebra-move', q: '택시 요금은 기본 4000원에 1 km마다 1200원이 붙는다. 요금이 13600원 나왔다면 몇 km를 탔는가?',
    ch: ['8 km', '11.3 km', '14.7 km', '9600 km'], a: 1, calc: '(13600-4000)/1200',
    exp: { given: [['기본', '4000원'], ['1 km마다', '1200원'], ['요금', '13600원']], find: '거리 x', key: '13600 = 4000 + 1200x — 기본요금을 먼저 넘기고(빼고), 그다음 1200으로 나눈다.',
      steps: [['기본요금 넘기기', '13600 − 4000', '= 9600원'], ['나누기', '9600 ÷ 1200', '= 8 km']],
      wrong: { 2: '기본요금을 빼지 않고 나눴어요.', 3: '기본요금을 더했어요(이항할 때 부호를 바꾸지 않음).', 4: '1200으로 나누지 않았어요.' } } });
  B5({ part: '0-2', unit: 'fraction', q: '물탱크를 관 A 하나로는 3시간, 관 B 하나로는 6시간에 채운다. 두 관을 함께 열면 몇 시간에 차는가?',
    ch: ['2시간', '4.5시간', '9시간', '0.5시간'], a: 1, calc: '1/(1/3+1/6)',
    exp: { given: [['A', '3시간에 한 통'], ['B', '6시간에 한 통']], find: '함께 걸리는 시간', key: '1시간에 채우는 양을 더한다: 1/3 + 1/6. 통분해 더한 뒤 뒤집으면 걸리는 시간.',
      steps: [['1시간에 채우는 양', '1/3 + 1/6 = 2/6 + 1/6', '= 1/2통'], ['뒤집기', '1 ÷ 1/2', '= 2시간']],
      wrong: { 2: '두 시간의 평균을 냈어요.', 3: '두 시간을 그냥 더했어요.', 4: '1시간에 채우는 양에서 멈췄어요 — 뒤집어야 시간.' } } });
  B5({ part: '0-2', unit: 'power-root', q: '넓이가 144 m²인 정사각형 마당이 있다. 한쪽 모서리에서 맞은편 모서리까지 대각선으로 걸으면 몇 m인가?',
    ch: ['12 m', '16.97 m', '24 m', '72 m'], a: 2, calc: 'Math.sqrt(144)*Math.sqrt(2)',
    exp: { given: [['넓이', '144 m²']], find: '대각선', key: '한 변 = √넓이. 정사각형 대각선 = 한 변 × √2(√(a² + a²)).',
      steps: [['한 변', '√144', '= 12 m'], ['대각선', '12 × √2', '≈ 16.97 m']],
      wrong: { 1: '한 변에서 멈췄어요.', 3: '√2 대신 2를 곱했어요.', 4: '제곱근 대신 2로 나눴어요.' } } });
  B5({ part: '0-2', unit: 'proportion', q: '지름 20 cm 피자가 8000원이다. 같은 두께의 지름 30 cm 피자 값을 넓이에 비례해 매기면 얼마인가?',
    ch: ['12000원', '18000원', '27000원', '10000원'], a: 2, calc: '8000*(30/20)**2',
    exp: { given: [['작은 피자', '지름 20 cm, 8000원'], ['큰 피자', '지름 30 cm']], find: '큰 피자 값', key: '넓이는 지름의 제곱에 비례 — 지름이 1.5배면 넓이는 2.25배.',
      steps: [['지름 비', '30 ÷ 20', '= 1.5배'], ['넓이 비', '1.5²', '= 2.25배'], ['값', '8000 × 2.25', '= 18000원']],
      wrong: { 1: '지름에 그냥 비례한다고 봤어요.', 3: '세제곱으로 봤어요(부피일 때).', 4: '넓이가 늘어난 몫(1.25배)만 곱했어요 — 원래 넓이까지 2.25배.' } } });
  B5({ part: '0-2', unit: 'log-exp', q: '세균이 20분마다 2배로 는다. 처음 100마리가 51200마리가 되려면 몇 분이 걸리는가?',
    ch: ['180분', '9분', '160분', '10240분'], a: 1, calc: 'Math.log(51200/100)/Math.log(2)*20',
    exp: { given: [['처음', '100마리'], ['나중', '51200마리'], ['2배', '20분마다']], find: '걸리는 시간', key: '2를 몇 번 곱해야 512가 되나 = log₂512 = ln512 ÷ ln2.',
      steps: [['몇 배', '51200 ÷ 100', '= 512배'], ['몇 번', 'ln512 ÷ ln2', '= 9번'], ['시간', '9 × 20', '= 180분']],
      wrong: { 2: '횟수에서 멈췄어요.', 3: '한 번 덜 셌어요(2⁸ = 256).', 4: '512배를 그대로 시간에 곱했어요.' } } });
  B5({ part: '0-3', unit: 'circle', q: '지름 600 mm 바퀴가 미끄러지지 않고 50바퀴 굴렀다. 몇 m를 갔는가?',
    ch: ['47.1 m', '94.2 m', '188.5 m', '30 m'], a: 2, calc: 'Math.PI*600*50/1000',
    exp: { given: [['d', '600 mm'], ['바퀴 수', '50']], find: '간 거리', key: '한 바퀴에 가는 거리 = 둘레 = πd.',
      steps: [['둘레', 'π × 600', '≈ 1885 mm'], ['50바퀴', '× 50 ÷ 1000', '≈ 94.2 m']],
      wrong: { 1: '지름 대신 반지름으로 둘레를 구했어요.', 3: '2πd로 두 배를 했어요.', 4: 'π를 빠뜨렸어요.' } } });
  B5({ part: '0-3', unit: 'volume', q: '지름 0.4 m, 높이 0.5 m인 원통 물통에 물을 가득 채우면 몇 L가 들어가는가? (1 m³ = 1000 L)',
    ch: ['62.8 L', '251.3 L', '15.7 L', '0.0628 L'], a: 1, calc: 'Math.PI*0.4**2/4*0.5*1000',
    exp: { given: [['d', '0.4 m'], ['h', '0.5 m']], find: '들어가는 물 [L]', key: '원기둥 부피 = 밑넓이 × 높이 = πd²/4 × h.',
      steps: [['V', 'π × 0.4² ÷ 4 × 0.5', '≈ 0.0628 m³'], ['L', '× 1000', '≈ 62.8 L']],
      wrong: { 2: '밑넓이에서 ÷ 4를 빼먹었어요.', 3: '지름을 반으로 나눠 넣고 또 ÷ 4를 했어요.', 4: 'm³를 L로 바꾸지 않았어요.' } } });
  B5({ part: '0-3', unit: 'trig', q: '연을 날리는데 실이 50 m 풀렸고, 실이 땅과 30°를 이룬다. 손이 땅에서 1.5 m 높이에 있으면 연은 땅에서 몇 m 높이에 있는가?',
    ch: ['26.5 m', '44.8 m', '25 m', '30.4 m'], a: 1, calc: '50*Math.sin(Math.PI/6)+1.5',
    exp: { given: [['실', '50 m'], ['각', '30°'], ['손 높이', '1.5 m']], find: '연의 높이', key: '높이 = 빗변 × sinθ. 손 높이를 더하는 것을 잊지 않기.',
      steps: [['손에서 연까지 높이', '50 × sin30°', '= 25 m'], ['땅에서', '25 + 1.5', '= 26.5 m']],
      wrong: { 2: 'cos로 구했어요(그건 수평 거리).', 3: '손 높이를 더하지 않았어요.', 4: 'tan으로 구했어요.' } } });
  B5({ part: '0-3', unit: 'angle-rad', q: '날개 반지름이 0.2 m인 선풍기가 1200 rpm으로 돈다. 날개 끝은 몇 m/s로 움직이는가?',
    ch: ['25.1 m/s', '240 m/s', '4 m/s', '50.3 m/s'], a: 1, calc: '0.2*2*Math.PI*1200/60',
    exp: { given: [['r', '0.2 m'], ['N', '1200 rpm']], find: 'v', key: 'ω = 2πN/60 [rad/s], v = rω.',
      steps: [['ω', '2π × 1200 ÷ 60', '≈ 125.7 rad/s'], ['v', '0.2 × ω', '≈ 25.1 m/s']],
      wrong: { 2: 'rpm을 rad/s로 바꾸지 않았어요.', 3: '2π를 빠뜨렸어요(초당 회전수만).', 4: '반지름 대신 지름을 곱했어요.' } } });
  B5({ part: '0-4', unit: 'mass-weight', q: '20 kg 쌀 포대 3개를 수레에 실었다. 수레가 받치는 무게는 몇 N인가? (g = 9.8 m/s²)',
    ch: ['60 N', '588 N', '6.12 N', '5880 N'], a: 2, calc: '20*3*9.8',
    exp: { given: [['한 포대', '20 kg'], ['포대 수', '3']], find: '무게 [N]', key: '무게 = 질량 × g. kg은 질량, N은 힘.',
      steps: [['질량', '20 × 3', '= 60 kg'], ['무게', '60 × 9.8', '= 588 N']],
      wrong: { 1: 'kg 값을 그대로 N이라 했어요.', 3: 'g로 나눴어요.', 4: '자릿수를 하나 더 옮겼어요.' } } });
  B5({ part: '0-4', unit: 'force-resolve', q: '두 사람이 수레 하나를 끈다. 한 명은 앞으로 300 N, 다른 한 명은 앞에서 60° 옆으로 비껴 200 N으로 끈다. 두 힘을 합친 크기는 약 몇 N인가?',
    ch: ['264.6 N', '360.6 N', '435.9 N', '500 N'], a: 3, calc: 'Math.sqrt((300+200*Math.cos(Math.PI/3))**2+(200*Math.sin(Math.PI/3))**2)',
    exp: { given: [['F₁', '300 N, 앞'], ['F₂', '200 N, 60°']], find: 'R', key: '비스듬한 힘을 앞·옆으로 쪼개 같은 방향끼리 더한 뒤 피타고라스로 합친다.',
      steps: [['F₂ 앞 성분', '200 × cos60°', '= 100 N'], ['F₂ 옆 성분', '200 × sin60°', '≈ 173.2 N'], ['앞 합', '300 + 100', '= 400 N'], ['R', '√(400² + 173.2²)', '≈ 435.9 N']],
      wrong: { 1: '두 힘이 서로 벌어지는 쪽(빼기)으로 계산했어요.', 2: '두 힘이 직각이라고 봤어요.', 4: '방향을 무시하고 그냥 더했어요.' } } });
  B5({ part: '0-4', unit: 'friction', q: '질량 20 kg 상자가 마찰계수 0.3인 바닥에 놓여 있다. 상자를 밀기 시작하려면 마찰력을 이겨야 한다. 마찰력은 약 몇 N인가? (g = 9.8 m/s²)',
    ch: ['6 N', '58.8 N', '196 N', '653 N'], a: 2, calc: '0.3*20*9.8',
    exp: { given: [['m', '20 kg'], ['μ', '0.3']], find: '마찰력', key: '마찰력 = μ × 누르는 힘(수직항력). 평평한 바닥이면 수직항력 = 무게 mg.',
      steps: [['누르는 힘', '20 × 9.8', '= 196 N'], ['μN', '0.3 × 196', '= 58.8 N']],
      wrong: { 1: '무게 대신 질량을 곱했어요(g 빠뜨림).', 3: '마찰계수를 곱하지 않았어요.', 4: '마찰계수로 나눴어요.' } } });
  B5({ part: '0-6', unit: 'work-energy', q: '질량 2 kg 공을 5 m 높이에서 떨어뜨렸다. 땅에 닿기 직전 속도는 약 몇 m/s인가? (g = 9.8 m/s², 공기 저항 없음)',
    ch: ['7 m/s', '9.9 m/s', '98 m/s', '49 m/s'], a: 2, calc: 'Math.sqrt(2*9.8*5)',
    exp: { given: [['m', '2 kg'], ['h', '5 m']], find: 'v', key: '위치에너지 mgh가 모두 운동에너지 ½mv²로 바뀐다.',
      steps: [['위치에너지', '2 × 9.8 × 5', '= 98 J'], ['½mv² = 98', 'v = √(2 × 98 ÷ 2)', '≈ 9.9 m/s']],
      wrong: { 1: '½을 한쪽에서만 지웠어요.', 3: '에너지 값을 그대로 속도라 했어요.', 4: '제곱근을 빼먹었어요.' } } });
  B5({ part: '0-6', unit: 'pressure', q: '안지름 20 mm 주사기의 피스톤을 30 N으로 누른다. 주사기 안 압력은 약 몇 kPa인가?',
    ch: ['23.9 kPa', '95.5 kPa', '0.0955 kPa', '382 kPa'], a: 2, calc: '30/(Math.PI*0.02**2/4)/1000',
    exp: { given: [['d', '20 mm = 0.02 m'], ['F', '30 N']], find: 'p [kPa]', key: 'p = F/A, Pa = N/m² — 넓이를 m²로 바꿔 넣는다.',
      steps: [['A', 'π × 20² ÷ 4', '≈ 314.2 mm²'], ['m²', '÷ 10⁶', '≈ 0.0003142 m²'], ['p', '30 ÷ A', '≈ 95493 Pa ≈ 95.5 kPa']],
      wrong: { 1: '넓이에서 ÷ 4를 빼먹었어요.', 3: 'mm²로 나눈 값(MPa)을 kPa라 했어요.', 4: '지름을 반으로 나눠 넣었어요.' } } });
  B5({ part: '0-7', unit: 'speed-accel', q: '멈춰 있던 수레가 2 m/s²로 5초 동안 빨라졌다. 그동안 간 거리는 몇 m인가?',
    ch: ['10 m', '25 m', '50 m', '5 m'], a: 2, calc: '0.5*2*5**2',
    exp: { given: [['v₀', '0'], ['a', '2 m/s²'], ['t', '5 s']], find: 's', key: 's = v₀t + ½at² — 나중 속도 × 시간이 아니라 평균 속도 × 시간.',
      steps: [['나중 속도', '0 + 2 × 5', '= 10 m/s'], ['s', '½ × 2 × 5²', '= 25 m']],
      wrong: { 1: '나중 속도를 거리라 했어요.', 3: '½을 빼먹었어요.', 4: '시간을 제곱하지 않았어요.' } } });
  B5({ part: '0-7', unit: 'newton-law', q: '질량 50 kg 수레를 200 N으로 끄는데 바퀴에 마찰력 40 N이 걸린다. 멈춰 있던 수레가 4초 뒤 내는 속도는 몇 m/s인가?',
    ch: ['3.2 m/s', '12.8 m/s', '16 m/s', '19.2 m/s'], a: 2, calc: '(200-40)/50*4',
    exp: { given: [['m', '50 kg'], ['F', '200 N'], ['마찰', '40 N'], ['t', '4 s']], find: 'v', key: 'F = ma의 F는 알짜힘(합력) — 끄는 힘에서 마찰을 뺀다.',
      steps: [['알짜힘', '200 − 40', '= 160 N'], ['a', '160 ÷ 50', '= 3.2 m/s²'], ['v', '3.2 × 4', '= 12.8 m/s']],
      wrong: { 1: '가속도에서 멈췄어요.', 3: '마찰을 무시했어요.', 4: '마찰을 더했어요.' } } });
  B5({ part: '0-8', unit: 'graph-slope', q: '자전거 속도 그래프가 (2초, 4 m/s)와 (6초, 16 m/s)를 잇는 곧은 선이다. 이 동안의 가속도는 몇 m/s²인가?',
    ch: ['2.67 m/s²', '3 m/s²', '0.333 m/s²', '12 m/s²'], a: 2, calc: '(16-4)/(6-2)',
    exp: { given: [['점 1', '(2 s, 4 m/s)'], ['점 2', '(6 s, 16 m/s)']], find: 'a', key: '기울기 = 세로 변화 ÷ 가로 변화. 속도-시간 그래프의 기울기 = 가속도.',
      steps: [['Δv', '16 − 4', '= 12 m/s'], ['Δt', '6 − 2', '= 4 s'], ['a', '12 ÷ 4', '= 3 m/s²']],
      wrong: { 1: '원점에서 잰 비(16 ÷ 6)를 썼어요.', 3: '가로 ÷ 세로로 뒤집었어요.', 4: '시간으로 나누지 않았어요.' } } });
  B5({ part: '0-8', unit: 'graph-area', q: '자전거 속도가 0초에서 4초까지 0에서 8 m/s로 곧게 늘고, 그 뒤 10초까지 8 m/s로 일정하다. 10초 동안 간 거리는 몇 m인가?',
    ch: ['80 m', '64 m', '48 m', '96 m'], a: 2, calc: '4*8/2+6*8',
    exp: { given: [['0~4 s', '0 → 8 m/s'], ['4~10 s', '8 m/s']], find: 's', key: '속도-시간 그래프 아래 넓이 = 간 거리. 삼각형은 ½ × 밑 × 높이.',
      steps: [['삼각형', '½ × 4 × 8', '= 16 m'], ['직사각형', '6 × 8', '= 48 m'], ['합', '', '= 64 m']],
      wrong: { 1: '삼각형을 직사각형처럼(½ 빠뜨림) 셌어요.', 3: '처음 4초를 빼먹었어요.', 4: '삼각형을 두 배로 셌어요.' } } });
  B5({ part: '0-8', unit: 'calculator', q: '가로 3.2 m, 세로 4.7 m인 방의 한 모서리에서 맞은편 모서리까지 대각선으로 두 번 왕복했다. 모두 몇 m를 걸었는가?',
    ch: ['22.74 m', '31.6 m', '101.2 m', '5.69 m'], a: 1, calc: 'Math.sqrt(3.2**2+4.7**2)*4',
    exp: { given: [['가로', '3.2 m'], ['세로', '4.7 m'], ['왕복', '2번 = 대각선 4번']], find: '걸은 거리', key: '계산기에서 √ 안은 괄호로 묶는다: √(3.2² + 4.7²). 괄호가 빠지면 √가 3.2²에만 걸린다.',
      steps: [['제곱의 합', '3.2² + 4.7²', '= 32.33'], ['대각선', '√32.33', '≈ 5.686 m'], ['두 번 왕복', '× 4', '≈ 22.74 m']],
      wrong: { 2: '대각선 대신 가로와 세로를 따라 걸었어요(그냥 더함).', 3: '√ 괄호를 빠뜨려 √가 3.2²에만 걸렸어요.', 4: '왕복 횟수를 곱하지 않았어요.' } } });
})();

// ═══ 0부 5단 보스 문제 2차(2026.12.01) — 0부에는 기출을 내지 않는다(주인님: 0부에 기출이 나오면 어렵다). 실제 기출이 보스였던 9개념도 새로 만든 문제로(연습-492 ~ 500).
//  그 기출들은 plan.js에서 1부 복습 칸으로 옮겼다(tools/plan_stairs.py).
(function () {
  const QS = window.QS;
  const B5 = o => { const n = Math.max(0, ...QS.filter(q => q.r === '연습').map(q => q.n)) + 1; QS.push({ r: '연습', n, step: 5, subj: '기초', kind: 'calc', ...o }); };
  B5({ part: '0-1', unit: 'unit-prefix', q: '다리 표지판에 「최대 하중 2.5 MN」이라고 적혀 있다. 무게 45 kN인 트럭 한 대의 몇 배까지 버티는가?',
    ch: ['0.0556배', '55.6배', '55600배', '5.56배'], a: 2, calc: '2.5e6/45e3',
    exp: { given: [['다리', '2.5 MN'], ['트럭', '45 kN']], find: '몇 배', key: '단위가 다르면 나누기 전에 같은 단위로: M = 10⁶, k = 10³.',
      steps: [['MN → N', '2.5 × 10⁶', '= 2500000 N'], ['kN → N', '45 × 1000', '= 45000 N'], ['몇 배', '2500000 ÷ 45000', '≈ 55.6배']],
      wrong: { 1: 'M를 k(10³)로 봤어요.', 3: 'kN을 N으로 바꾸지 않았어요.', 4: '자릿수를 하나 잘못 셌어요.' } } });
  B5({ part: '0-1', unit: 'unit-convert', q: '가로 1.2 m, 세로 80 cm인 유리판이 있다. 넓이는 몇 mm²인가?',
    ch: ['9600 mm²', '96000 mm²', '960000 mm²', '96 mm²'], a: 3, calc: '1200*800',
    exp: { given: [['가로', '1.2 m'], ['세로', '80 cm']], find: '넓이 [mm²]', key: '넓이를 구하기 전에 길이를 같은 단위(mm)로 맞춘다. 1 m = 1000 mm, 1 cm = 10 mm.',
      steps: [['가로', '1.2 × 1000', '= 1200 mm'], ['세로', '80 × 10', '= 800 mm'], ['넓이', '1200 × 800', '= 960000 mm²']],
      wrong: { 1: '둘 다 cm 숫자(120 × 80)로 곱하고 mm²라 했어요.', 2: '세로 cm를 mm로 바꾸지 않았어요.', 4: '단위를 하나도 바꾸지 않았어요.' } } });
  B5({ part: '0-4', unit: 'force-vector', kind: 'concept', q: '다음 중 크기와 방향을 모두 가진 것(벡터)은 몇 개인가? ㉠ 사과의 질량 ㉡ 북동쪽으로 부는 5 m/s 바람 ㉢ 방의 온도 ㉣ 밧줄이 당기는 힘 ㉤ 운동장을 달린 거리',
    ch: ['1개', '2개', '3개', '4개'], a: 2,
    exp: { given: [['보기', '㉠ ~ ㉤']], find: '벡터의 개수', key: '「어느 쪽으로?」를 물을 수 있으면 벡터. 질량·온도·거리는 크기만.',
      steps: [['벡터', '㉡ 바람의 속도(방향 있음), ㉣ 힘', ''], ['스칼라', '㉠ 질량, ㉢ 온도, ㉤ 거리(방향 없음)', '= 2개']],
      wrong: { 1: '바람의 속도나 힘 하나를 빼먹었어요.', 3: '거리를 벡터로 셌어요 — 방향을 붙이면 변위.', 4: '질량이나 온도까지 셌어요.' } } });
  B5({ part: '0-5', unit: 'moment', q: '길이 0.3 m 스패너 끝을 수직으로 80 N 눌러 볼트를 돌렸다. 같은 세기로 돌리려고 끝에서 0.2 m 지점(볼트에서 0.2 m)을 잡으면 몇 N으로 눌러야 하는가?',
    ch: ['53.3 N', '120 N', '80 N', '4.8 N'], a: 2, calc: '80*0.3/0.2',
    exp: { given: [['F₁', '80 N'], ['x₁', '0.3 m'], ['x₂', '0.2 m']], find: 'F₂', key: '돌리는 세기 = 모멘트 M = F × x. 팔이 짧아지면 힘이 커져야 한다.',
      steps: [['M', '80 × 0.3', '= 24 N·m'], ['F₂', '24 ÷ 0.2', '= 120 N']],
      wrong: { 1: '거리 비를 뒤집었어요(짧게 잡으면 더 세게).', 3: '힘이 그대로라고 봤어요.', 4: '모멘트에 거리를 곱했어요.' } } });
  B5({ part: '0-5', unit: 'equilibrium', q: '시소 가운데에서 왼쪽 2 m에 30 kg 아이가 앉았다. 오른쪽 1.5 m에 앉아 시소가 수평이 되려면 그 아이는 몇 kg이어야 하는가? (g = 9.8 m/s²)',
    ch: ['22.5 kg', '40 kg', '392 kg', '30 kg'], a: 2, calc: '30*2/1.5',
    exp: { given: [['왼쪽', '30 kg, 2 m'], ['오른쪽', '? kg, 1.5 m']], find: '오른쪽 아이 질량', key: '수평 = 양쪽 모멘트가 같다(ΣM = 0): W₁ × a = W₂ × b.',
      steps: [['왼쪽 무게', '30 × 9.8', '= 294 N'], ['오른쪽 무게', '294 × 2 ÷ 1.5', '= 392 N'], ['질량', '392 ÷ 9.8', '= 40 kg']],
      wrong: { 1: '거리 비를 뒤집었어요.', 3: 'N 값을 그대로 kg이라 했어요.', 4: '거리를 무시했어요.' } } });
  B5({ part: '0-5', unit: 'centroid', q: '가로 100 mm, 두께 20 mm인 바닥판 위 가운데에 두께 10 mm, 높이 100 mm인 판을 세워 붙였다. 이 ㅗ자 모양의 무게중심은 바닥에서 몇 mm 높이에 있는가?',
    ch: ['23.3 mm', '30 mm', '40 mm', '45 mm'], a: 2, calc: '(100*20*10+10*100*(20+50))/(100*20+10*100)',
    exp: { given: [['바닥판', '100 × 20 mm'], ['세운 판', '10 × 100 mm']], find: 'ȳ', key: '조각마다 넓이 × 중심 높이를 더해 전체 넓이로 나눈다. 세운 판의 중심은 바닥판 위에서 잰다.',
      steps: [['바닥판', 'A₁ = 2000 mm², y₁ = 10 mm', ''], ['세운 판', 'A₂ = 1000 mm², y₂ = 20 + 50 = 70 mm', ''], ['ȳ', '(2000 × 10 + 1000 × 70) ÷ 3000', '= 30 mm']],
      wrong: { 1: '세운 판의 중심을 바닥판 위가 아니라 맨 아래에서 쟀어요.', 3: '넓이를 무시하고 두 중심의 평균을 냈어요.', 4: '전체 넓이 대신 바닥판 넓이로 나눴어요.' } } });
  B5({ part: '0-6', unit: 'power', q: '엘리베이터가 600 kg을 20 m 올리는 데 30초 걸린다. 모터 효율이 80 %라면 모터에 넣어야 하는 전력은 몇 W인가? (g = 9.8 m/s²)',
    ch: ['3136 W', '3920 W', '4900 W', '147000 W'], a: 3, calc: '600*9.8*20/30/0.8',
    exp: { given: [['m', '600 kg'], ['h', '20 m'], ['t', '30 s'], ['효율', '80 %']], find: '넣는 전력', key: '나오는 일률 = 일 ÷ 시간, 넣는 것 = 나오는 것 ÷ 효율(넣는 쪽이 더 크다).',
      steps: [['무게', '600 × 9.8', '= 5880 N'], ['일', '5880 × 20', '= 117600 J'], ['나오는 일률', '÷ 30', '= 3920 W'], ['넣는 전력', '÷ 0.8', '= 4900 W']],
      wrong: { 1: '효율을 곱했어요(나눠야).', 2: '효율을 빼먹었어요.', 4: '시간으로 나누지 않았어요.' } } });
  B5({ part: '0-6', unit: 'temperature', q: '주전자에 물 1.5 kg을 넣고 20 ℃에서 100 ℃까지 끓였다. 물의 비열이 4186 J/(kg·K)이면 물이 받은 열은 약 몇 kJ인가?',
    ch: ['502 kJ', '628 kJ', '2342 kJ', '502320 kJ'], a: 1, calc: '1.5*4186*80/1000',
    exp: { given: [['m', '1.5 kg'], ['온도', '20 → 100 ℃'], ['c', '4186 J/(kg·K)']], find: 'Q [kJ]', key: 'Q = mcΔT. 온도 차는 ℃로 재도 K로 재도 같다(80 ℃ 차 = 80 K 차).',
      steps: [['K로', '20 + 273 = 293 K, 100 + 273 = 373 K', ''], ['ΔT', '373 − 293', '= 80 K'], ['Q', '1.5 × 4186 × 80', '= 502320 J ≈ 502 kJ']],
      wrong: { 2: '처음 온도를 빼지 않았어요(100 ℃ 그대로).', 3: '나중 온도를 K로 바꾼 값(373)을 그대로 곱했어요.', 4: 'J을 kJ로 바꾸지 않았어요.' } } });
  B5({ part: '0-8', unit: 'dimension', kind: 'concept', q: '다음 중 물리량과 단위의 짝이 맞는 것은 몇 개인가? ㉠ 힘 N = kg·m/s² ㉡ 압력 Pa = N/m ㉢ 일 J = N·m ㉣ 동력 W = J·s ㉤ 속도 m/s',
    ch: ['2개', '3개', '4개', '5개'], a: 2,
    exp: { given: [['보기', '㉠ ~ ㉤']], find: '맞는 짝의 개수', key: '정의에서 단위를 다시 만들어 본다: 힘 = 질량 × 가속도, 압력 = 힘 ÷ 넓이, 일 = 힘 × 거리, 동력 = 일 ÷ 시간.',
      steps: [['맞음', '㉠ N = kg·m/s², ㉢ J = N·m, ㉤ m/s', ''], ['틀림', '㉡ Pa = N/m² (넓이), ㉣ W = J/s (나누기)', '= 3개']],
      wrong: { 1: '맞는 짝 하나를 놓쳤어요.', 3: '압력(N/m²)이나 동력(J/s) 중 하나를 맞다고 봤어요.', 4: '틀린 짝까지 모두 셌어요.' } } });
})();

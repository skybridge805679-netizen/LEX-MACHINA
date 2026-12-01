// 보스 페이즈(계단 5단 분해 기출) — 손으로 쓴 것. 식별형 보기 쪼개기는 data/bosses-ox.js(자동 생성).
// docs/배틀-설계.md §3·§4-2. 키 = data/plan.js의 split 문항.
//  계산 보스: {concept, test?, phases:[{say, card, solve?, in:{기호: 값 또는 식}, as, unit}], final:{value, answer, expect?, choiceExpr?}}
//    · phase = 영창 카드 한 장. in의 식은 앞 페이즈의 as 이름과 test 값을 쓸 수 있다(spell.js 문법).
//    · solve가 있으면 그 기호에 대해 역상 영창(수치로 풂), 없으면 좌변을 구한다.
//    · final.value가 정답 보기(answer)의 숫자와 맞는지 점검 도구가 다시 계산한다(1% 또는 보기 자릿수 반올림).
//      보기가 식이면 choiceExpr(정답 보기를 spell 문법으로)와 test 값으로 견준다. 보기에 숫자가 여럿이면 expect.
//  보기 쪼개기 보스(손으로): {concept, ask:'true'|'false'|'count', phases:[{type:'ox', text, truth, note}], final:{type:'choice', answer}}
window.BOSSES = {
// ═══ 0부 ═══
// ── 0부 5단 보스(생활 속 상황으로 새로 만든 연습 문제, data/drills-t.js 끝). 카드가 없는 산수·식 다루기 개념은 값 장벽(expr)으로
//  값 장벽: {say, expr, in?, as, unit} — expr을 in 값과 앞 장벽 결과(as)로 계산, 플레이어는 값과 단위로 직접 친다(재영창 땐 in 숫자가 흔들린다)
'연습-470': { concept: 'arith', phases: [
  { say: '잘라 쓴 길이', expr: 'L*a/b', in: { L: 12.5, a: 3, b: 5 }, as: 'u', unit: 'm' },
  { say: '남은 길이', expr: 'L-u', in: { L: 12.5 }, as: 'r', unit: 'm' },
  { say: '한 사람 몫', expr: 'r/n', in: { n: 4 }, as: 'x', unit: 'm' }],
  final: { value: 'x', answer: 2 } },
'연습-471': { concept: 'unit-si', phases: [
  { say: 'kN을 N으로', card: 'cv-kilo', in: { xk: 1.5 }, as: 'F', unit: 'N' },
  { say: 'N ÷ mm² = MPa', card: 'cv-mpa', in: { F: 'F', A: 50 }, as: 'sig', unit: 'MPa' }],
  final: { value: 'sig', answer: 2 } },
'연습-472': { concept: 'pow10', phases: [
  { say: '한 마리 질량을 kg으로(mg = 10⁻⁶ kg)', expr: 'mg/10^6', in: { mg: 3 }, as: 'm1', unit: 'kg' },
  { say: '모두 몇 kg', expr: 'm1*k*10^6', in: { k: 2 }, as: 'M', unit: 'kg' }],
  final: { value: 'M', answer: 2 } },
'연습-473': { concept: 'algebra-move', phases: [
  { say: '기본요금을 넘긴(뺀) 금액', expr: 'P-B', in: { P: 13600, B: 4000 }, as: 'r', unit: '원' },
  { say: '1 km 요금으로 나눈 거리', expr: 'r/c', in: { c: 1200 }, as: 'x', unit: 'km' }],
  final: { value: 'x', answer: 1 } },
'연습-474': { concept: 'fraction', phases: [
  { say: '두 관이 1시간에 채우는 양(통)', expr: '1/a+1/b', in: { a: 3, b: 6 }, as: 'r', unit: '' },
  { say: '뒤집어 걸리는 시간', expr: '1/r', as: 't', unit: 'h' }],
  final: { value: 't', answer: 1 } },
'연습-475': { concept: 'power-root', phases: [
  { say: '한 변 = √넓이', expr: 'sqrt(A)', in: { A: 144 }, as: 'a', unit: 'm' },
  { say: '대각선 = 한 변 × √2', expr: 'a*sqrt(2)', as: 'd', unit: 'm' }],
  final: { value: 'd', answer: 2 } },
'연습-476': { concept: 'proportion', phases: [
  { say: '지름은 몇 배', expr: 'D2/D1', in: { D2: 30, D1: 20 }, as: 'k', unit: '' },
  { say: '넓이는 몇 배', expr: 'k^2', as: 'k2', unit: '' },
  { say: '큰 피자 값', expr: 'P*k2', in: { P: 8000 }, as: 'X', unit: '원' }],
  final: { value: 'X', answer: 2 } },
'연습-477': { concept: 'log-exp', phases: [
  { say: '몇 배로 늘었나', expr: 'N/N0', in: { N: 51200, N0: 100 }, as: 'r', unit: '' },
  { say: '2를 몇 번 곱했나(ln r ÷ ln 2)', expr: 'ln(r)/ln(2)', as: 'n', unit: '' },
  { say: '걸린 시간', expr: 'n*T', in: { T: 20 }, as: 't', unit: '' }],
  final: { value: 't', answer: 1 } },
'연습-478': { concept: 'circle', phases: [
  { say: '바퀴 둘레', card: 'sp-circum', in: { d: 600 }, as: 'C', unit: 'mm' },
  { say: '50바퀴 간 거리(m)', expr: 'C*n/1000', in: { n: 50 }, as: 's', unit: 'm' }],
  final: { value: 's', answer: 2 } },
'연습-479': { concept: 'volume', phases: [
  { say: '물통 부피', card: 'sp-cylvol', in: { d: 0.4, h: 0.5 }, as: 'V', unit: 'm³' },
  { say: 'L로', expr: 'V*1000', as: 'VL', unit: 'L' }],
  final: { value: 'VL', answer: 1 } },
'연습-480': { concept: 'trig', phases: [
  { say: '손에서 연까지 높이', card: 'sp-sin', in: { c: 50, th: 'pi/6' }, as: 'y', unit: 'm' },
  { say: '땅에서 연까지', expr: 'y+hh', in: { hh: 1.5 }, as: 'H', unit: 'm' }],
  final: { value: 'H', answer: 1 } },
'연습-481': { concept: 'angle-rad', phases: [
  { say: '각속도', card: 'sp-omega', in: { N: 1200 }, as: 'w', unit: 'rad/s' },
  { say: '날개 끝 속도', card: 'sp-tanv', in: { r: 0.2, w: 'w' }, as: 'v', unit: 'm/s' }],
  final: { value: 'v', answer: 1 } },
'연습-482': { concept: 'mass-weight', phases: [
  { say: '포대 질량의 합', expr: 'm*n', in: { m: 20, n: 3 }, as: 'M', unit: 'kg' },
  { say: '무게 W = mg', card: 'sp-weight', in: { m: 'M', g: 9.8 }, as: 'W', unit: 'N' }],
  final: { value: 'W', answer: 2 } },
'연습-483': { concept: 'force-resolve', phases: [
  { say: '비스듬한 힘의 앞 성분', card: 'sp-fx', in: { F: 200, th: 'pi/3' }, as: 'Fx', unit: 'N' },
  { say: '비스듬한 힘의 옆 성분', card: 'sp-fy', in: { F: 200, th: 'pi/3' }, as: 'Fy', unit: 'N' },
  { say: '앞 성분의 합', expr: 'F1+Fx', in: { F1: 300 }, as: 'Rx', unit: 'N' },
  { say: '합친 힘', card: 'sp-resultant', in: { Fx: 'Rx', Fy: 'Fy' }, as: 'R', unit: 'N' }],
  final: { value: 'R', answer: 3 } },
'연습-484': { concept: 'friction', phases: [
  { say: '바닥이 받치는 힘(= 무게)', card: 'sp-weight', in: { m: 20, g: 9.8 }, as: 'Nn', unit: 'N' },
  { say: '마찰력', card: 'sp-friction', in: { mu: 0.3, Nn: 'Nn' }, as: 'Ff', unit: 'N' }],
  final: { value: 'Ff', answer: 2 } },
'연습-485': { concept: 'work-energy', phases: [
  { say: '떨어지기 전 위치에너지', card: 'sp-pe', in: { m: 2, g: 9.8, h: 5 }, as: 'Ep', unit: 'J' },
  { say: '그 에너지가 모두 운동에너지로 — 속도', card: 'sp-ke', solve: 'v', in: { Ek: 'Ep', m: 2 }, as: 'v', unit: 'm/s' }],
  final: { value: 'v', answer: 2 } },
'연습-486': { concept: 'pressure', phases: [
  { say: '피스톤 넓이', card: 'sp-circle', in: { d: 20 }, as: 'Amm', unit: 'mm²' },
  { say: 'm²로', expr: 'Amm/10^6', as: 'A', unit: 'm²' },
  { say: '압력', card: 'sp-pressure', in: { F: 30, A: 'A' }, as: 'p', unit: 'Pa' },
  { say: 'kPa로', expr: 'p/1000', as: 'pk', unit: 'kPa' }],
  final: { value: 'pk', answer: 2 } },
'연습-487': { concept: 'speed-accel', phases: [
  { say: '5초 뒤 속도', card: 'sp-v-at', in: { v0: 0, a: 2, t: 5 }, as: 'v', unit: 'm/s' },
  { say: '5초 동안 간 거리', card: 'sp-s-at', in: { v0: 0, a: 2, t: 5 }, as: 's', unit: 'm' }],
  final: { value: 's', answer: 2 } },
'연습-488': { concept: 'newton-law', phases: [
  { say: '알짜힘(끄는 힘 − 마찰)', expr: 'F-f', in: { F: 200, f: 40 }, as: 'Fn', unit: 'N' },
  { say: '가속도', card: 'sp-fma', solve: 'a', in: { F: 'Fn', m: 50 }, as: 'a', unit: 'm/s²' },
  { say: '4초 뒤 속도', card: 'sp-v-at', in: { v0: 0, a: 'a', t: 4 }, as: 'v', unit: 'm/s' }],
  final: { value: 'v', answer: 2 } },
'연습-489': { concept: 'graph-slope', phases: [
  { say: '세로 변화 Δv', expr: 'v2-v1', in: { v2: 16, v1: 4 }, as: 'dv', unit: 'm/s' },
  { say: '가로 변화 Δt', expr: 't2-t1', in: { t2: 6, t1: 2 }, as: 'dt', unit: 's' },
  { say: '기울기 = 가속도', expr: 'dv/dt', as: 'a', unit: 'm/s²' }],
  final: { value: 'a', answer: 2 } },
'연습-490': { concept: 'graph-area', phases: [
  { say: '처음 4초 — 삼각형 넓이', expr: 't1*v/2', in: { t1: 4, v: 8 }, as: 's1', unit: 'm' },
  { say: '나머지 6초 — 직사각형 넓이', expr: 't2*v', in: { t2: 6, v: 8 }, as: 's2', unit: 'm' },
  { say: '모두 더한 거리', expr: 's1+s2', as: 's', unit: 'm' }],
  final: { value: 's', answer: 2 } },
'연습-491': { concept: 'calculator', phases: [
  { say: '가로² + 세로²', expr: 'a^2+b^2', in: { a: 3.2, b: 4.7 }, as: 'q', unit: '' },
  { say: '대각선 = √(가로² + 세로²)', expr: 'sqrt(q)', as: 'd', unit: 'm' },
  { say: '두 번 왕복(대각선 4번)', expr: 'd*4', as: 'L', unit: 'm' }],
  final: { value: 'L', answer: 1 } },
// ── 0부 5단 보스 2차: 실제 기출이 보스였던 9개념도 새로 만든 문제로(0부에는 기출을 내지 않는다 — 그 기출은 1부 복습으로)
'연습-492': { concept: 'unit-prefix', phases: [
  { say: 'MN을 N으로', card: 'cv-mega', in: { xM: 2.5 }, as: 'B', unit: 'N' },
  { say: 'kN을 N으로', card: 'cv-kilo', in: { xk: 45 }, as: 'T', unit: 'N' },
  { say: '몇 배', expr: 'B/T', as: 'k', unit: '' }],
  final: { value: 'k', answer: 2 } },
'연습-493': { concept: 'unit-convert', phases: [
  { say: '가로를 mm로', card: 'cv-len', in: { Lm: 1.2 }, as: 'a', unit: 'mm' },
  { say: '세로를 mm로(1 cm = 10 mm)', expr: 'c*10', in: { c: 80 }, as: 'b', unit: 'mm' },
  { say: '넓이', expr: 'a*b', as: 'A', unit: 'mm²' }],
  final: { value: 'A', answer: 3 } },
'연습-494': { concept: 'force-vector', ask: 'count', phases: [
  { type: 'ox', text: '㉠ 사과의 질량', truth: false, note: '질량은 크기만 — 「어느 쪽으로?」를 물을 수 없어요.' },
  { type: 'ox', text: '㉡ 북동쪽으로 부는 5 m/s 바람', truth: true, note: '속도는 빠르기 + 방향 — 벡터예요.' },
  { type: 'ox', text: '㉢ 방의 온도', truth: false, note: '온도는 크기만 있는 스칼라예요.' },
  { type: 'ox', text: '㉣ 밧줄이 당기는 힘', truth: true, note: '힘은 세기 + 당기는 쪽 — 벡터예요.' },
  { type: 'ox', text: '㉤ 운동장을 달린 거리', truth: false, note: '거리는 크기만. 방향을 붙이면 변위(벡터)예요.' }],
  final: { type: 'choice', answer: 2 } },
'연습-495': { concept: 'moment', phases: [
  { say: '끝을 누를 때 모멘트', card: 'sp-moment', in: { F: 80, x: 0.3 }, as: 'M', unit: 'N·m' },
  { say: '0.2 m에서 같은 모멘트를 내는 힘', card: 'sp-moment', solve: 'F', in: { M: 'M', x: 0.2 }, as: 'F2', unit: 'N' }],
  final: { value: 'F2', answer: 2 } },
'연습-496': { concept: 'equilibrium', phases: [
  { say: '왼쪽 아이 무게', card: 'sp-weight', in: { m: 30, g: 9.8 }, as: 'W1', unit: 'N' },
  { say: '오른쪽에서 버텨야 할 무게(모멘트 평형)', card: 'sp-lever', in: { F1: 'W1', a: 2, b: 1.5 }, as: 'W2', unit: 'N' },
  { say: '질량으로', card: 'sp-weight', solve: 'm', in: { W: 'W2', g: 9.8 }, as: 'm2', unit: 'kg' }],
  final: { value: 'm2', answer: 2 } },
'연습-497': { concept: 'centroid', phases: [
  { say: '바닥판 넓이', expr: 'w*t', in: { w: 100, t: 20 }, as: 'A1', unit: 'mm²' },
  { say: '바닥판 중심 높이', expr: 't/2', in: { t: 20 }, as: 'y1', unit: 'mm' },
  { say: '세운 판 넓이', expr: 's*h', in: { s: 10, h: 100 }, as: 'A2', unit: 'mm²' },
  { say: '세운 판 중심 높이(바닥판 위부터)', expr: 't+h/2', in: { t: 20, h: 100 }, as: 'y2', unit: 'mm' },
  { say: '무게중심 높이', card: 'sp-centroid', in: { A1: 'A1', y1: 'y1', A2: 'A2', y2: 'y2' }, as: 'yb', unit: 'mm' }],
  final: { value: 'yb', answer: 2 } },
'연습-498': { concept: 'power', phases: [
  { say: '짐의 무게', card: 'sp-weight', in: { m: 600, g: 9.8 }, as: 'Wt', unit: 'N' },
  { say: '들어 올리는 일', card: 'sp-work', in: { F: 'Wt', s: 20 }, as: 'Wk', unit: 'J' },
  { say: '나오는 일률', card: 'sp-power', in: { W: 'Wk', t: 30 }, as: 'Po', unit: 'W' },
  { say: '넣어야 하는 전력(효율로 나눔)', card: 'sp-eff', solve: 'Pin', in: { eta: 0.8, Pout: 'Po' }, as: 'Pi', unit: 'W' }],
  final: { value: 'Pi', answer: 3 } },
'연습-499': { concept: 'temperature', phases: [
  { say: '처음 온도를 K로', card: 'cv-kelvin', in: { t: 20 }, as: 'T1', unit: 'K' },
  { say: '나중 온도를 K로', card: 'cv-kelvin', in: { t: 100 }, as: 'T2', unit: 'K' },
  { say: '온도 차', expr: 'T2-T1', as: 'dT', unit: 'K' },
  { say: '받은 열', card: 'sp-heat', in: { m: 1.5, c: 4186, dT: 'dT' }, as: 'Q', unit: 'J' }],
  final: { value: 'Q/1000', answer: 1 } },
'연습-500': { concept: 'dimension', ask: 'count', phases: [
  { type: 'ox', text: '㉠ 힘 N = kg·m/s²', truth: true, note: '힘 = 질량 × 가속도 → kg × m/s².' },
  { type: 'ox', text: '㉡ 압력 Pa = N/m', truth: false, note: '압력 = 힘 ÷ 넓이 → N/m².' },
  { type: 'ox', text: '㉢ 일 J = N·m', truth: true, note: '일 = 힘 × 거리.' },
  { type: 'ox', text: '㉣ 동력 W = J·s', truth: false, note: '동력 = 일 ÷ 시간 → J/s.' },
  { type: 'ox', text: '㉤ 속도 m/s', truth: true, note: '속도 = 거리 ÷ 시간.' }],
  final: { type: 'choice', answer: 2 } },
// ═══ 1 재료역학 ═══
'2025-3-18': { concept: 'stress', phases: [
  { say: '단면적 2 cm²를 mm²로', card: 'cv-area', in: { Acm: 2 }, as: 'A', unit: 'mm²' },
  { say: '탄성계수 200 GPa를 MPa로', card: 'cv-kilo', in: { xk: 200 }, as: 'E', unit: 'MPa' },
  { say: '두 막대가 함께 늘어난 길이 = 틈 10 mm (길이 합 3000 mm) → 하중', card: 'sp-elong', solve: 'P', in: { dL: 10, L: 3000, A: 'A', E: 'E' }, as: 'P', unit: 'N' }],
  final: { value: 'P/1000', answer: 4 } },
'2024-1-2': { concept: 'strain', phases: [
  { say: '1 kPa와 80 GPa를 Pa로', card: 'cv-kilo', in: { xk: 1 }, as: 'tau', unit: 'Pa' },
  { say: '전단 후크 법칙을 γ에 대해', card: 'sp-hooke-shear', solve: 'gam', in: { tau: 'tau', G: '80*10^9' }, as: 'gam', unit: '' }],
  final: { value: 'gam', answer: 3 } },
'2026-1-12': { concept: 'hooke', phases: [
  { say: '지름 20 mm 단면적', card: 'sp-circle', in: { d: 20 }, as: 'A', unit: 'mm²' },
  { say: '늘어난 길이', card: 'sp-elong', in: { P: 50000, L: 1000, A: 'A', E: 210000 }, as: 'dL', unit: 'mm' }],
  final: { value: 'dL', answer: 2 } },
'2026-1-10': { concept: 'poisson', phases: [
  { say: '단면적(지름 2 cm = 20 mm)', card: 'sp-circle', in: { d: 20 }, as: 'A', unit: 'mm²' },
  { say: '수직응력', card: 'sp-stress', in: { P: 2000, A: 'A' }, as: 'sig', unit: 'MPa' },
  { say: '세로 변형률', card: 'sp-hooke', solve: 'eps', in: { sig: 'sig', E: 30000 }, as: 'el', unit: '' },
  { say: '가로 변형률 = ν × 세로', card: 'sp-poisson', solve: 'et', in: { nu: 0.3, el: 'el' }, as: 'et', unit: '' },
  { say: '지름 감소량 = 가로 변형률 × 지름', card: 'sp-strain', solve: 'dL', in: { eps: 'et', L: 20 }, as: 'dd', unit: 'mm' }],
  final: { value: 'dd', answer: 2 } },
'2026-1-11': { concept: 'safety-factor', phases: [
  { say: '허용응력', card: 'sp-allow', in: { su: 400, S: 5 }, as: 'sa', unit: 'MPa' },
  { say: '필요한 지름', card: 'sp-dia-axial', in: { P: 30000, sa: 'sa' }, as: 'd', unit: 'mm' }],
  final: { value: 'd/10', answer: 3 } },
'2024-1-5': { concept: 'thermal-stress', phases: [
  { say: '길이 10 m를 mm로', card: 'cv-len', in: { Lm: 10 }, as: 'L', unit: 'mm' },
  { say: '열팽창 식을 α에 대해', card: 'sp-thexp', solve: 'al', in: { dL: 1, L: 'L', dT: 10 }, as: 'al', unit: '1/℃' }],
  final: { value: 'al', answer: 4 } },
'2026-1-19': { concept: 'indeterminate-bar', test: { P: 7, A1: 1.3, A2: 2.1, A3: 0.7, E1: 3, E2: 5, E3: 2 }, phases: [
  { say: '모두 같이 늘어난다 → 재료 1이 맡는 하중(나머지 둘을 한 덩어리로)', card: 'sp-share', in: { P: 'P', A1: 'A1', E1: 'E1', A2: 1, E2: 'A2*E2+A3*E3' }, as: 'P1', unit: 'N' },
  { say: '재료 1의 응력', card: 'sp-stress', in: { P: 'P1', A: 'A1' }, as: 's1', unit: 'MPa' }],
  final: { value: 's1', answer: 1, choiceExpr: 'P*E1/(A1*E1+A2*E2+A3*E3)' } },
'2025-2-16': { concept: 'strain-energy', phases: [
  { say: '응력·탄성계수를 Pa로 맞춰 단위 부피당 에너지', card: 'sp-resil', in: { sig: '200*10^6', E: '210*10^9' }, as: 'u', unit: 'J/m³' }],
  final: { value: 'u', answer: 2 } },
'2024-1-1': { concept: 'thin-vessel', phases: [
  { say: '1000 kPa를 Pa로', card: 'cv-kilo', in: { xk: 1000 }, as: 'pPa', unit: 'Pa' },
  { say: 'Pa를 MPa(= N/mm²)로', card: 'cv-mega', solve: 'xM', in: { x: 'pPa' }, as: 'p', unit: 'MPa' },
  { say: '안지름 2 m를 mm로', card: 'cv-len', in: { Lm: 2 }, as: 'd', unit: 'mm' },
  { say: '안전계수 2로 허용응력', card: 'sp-allow', in: { su: 200, S: 2 }, as: 'sa', unit: 'MPa' },
  { say: '원주응력 식을 두께에 대해', card: 'sp-hoop', solve: 't', in: { sig: 'sa', p: 'p', d: 'd' }, as: 't', unit: 'mm' }],
  final: { value: 't', answer: 3 } },
'2026-1-15': { concept: 'section', test: { b: 3, h: 5 }, phases: [
  { say: '도심축에 대한 상승 모멘트는 대칭이라 0, 도심은 (b/2, h/2) → 평행축 정리', card: 'sp-Ixy-par', in: { Ixyc: 0, A: 'b*h', xc: 'b/2', yc: 'h/2' }, as: 'Ixy', unit: 'mm⁴' }],
  final: { value: 'Ixy', answer: 1, choiceExpr: 'b^2*h^2/4' } },
'2025-1-6': { concept: 'torsion', phases: [
  { say: '100 rpm을 각속도로', card: 'sp-omega', in: { N: 100 }, as: 'w', unit: 'rad/s' },
  { say: '토크 = 동력 / 각속도', card: 'sp-power-tw', solve: 'T', in: { P: 30000, w: 'w' }, as: 'T', unit: 'N·m' },
  { say: '극관성모멘트(지름 0.07 m)', card: 'sp-Ip', in: { d: 0.07 }, as: 'Ip', unit: 'm⁴' },
  { say: '비틀림각', card: 'sp-twist', in: { T: 'T', L: 1, G: '83*10^9', Ip: 'Ip' }, as: 'th', unit: 'rad' }],
  final: { value: 'th', answer: 3 } },
'2025-3-14': { concept: 'beam-reaction', phases: [
  { say: '집중하중 10 kN이 A 반력에 주는 몫(B에서 10 m, 지간 10 m)', card: 'sp-reaction', in: { P: 10, b: 10, L: 10 }, as: 'R1', unit: 'kN' },
  { say: '우력 4 kN·m가 주는 몫 = 모멘트 / 지간', card: 'sp-moment', solve: 'F', in: { M: 4, x: 10 }, as: 'R2', unit: 'kN' }],
  final: { value: 'R1+R2', answer: 4 } },
'2025-1-14': { concept: 'sfd-bmd', phases: [
  { say: '대칭이라 두 반력은 전체 하중(5 + 5 + 2 × 2 = 14 kN)의 절반', card: 'sp-reaction-c', in: { P: 14 }, as: 'R', unit: 'kN' },
  { say: '지점 위 모멘트 = 돌출부 끝 하중 5 kN × 1 m', card: 'sp-M-cant-P', in: { P: 5, L: 1 }, as: 'M', unit: 'kN·m' }],
  final: { value: 'M', answer: 2 } },
'2026-1-16': { concept: 'bending-stress', phases: [
  { say: '사각형 단면계수', card: 'sp-Z-rect', in: { b: 120, h: 160 }, as: 'Z', unit: 'mm³' },
  { say: '굽힘응력(20.5 kN·m = 20.5 × 10⁶ N·mm)', card: 'sp-bending', in: { M: '20.5*10^6', Z: 'Z' }, as: 'sig', unit: 'MPa' }],
  final: { value: 'sig', answer: 4 } },
'2025-3-15': { concept: 'beam-shear', phases: [
  { say: '가운데 판(20 × 10 cm)의 I', card: 'sp-I-rect', in: { b: 20, h: 10 }, as: 'I1', unit: 'cm⁴' },
  { say: '옆 판 하나(4 × 10 cm)의 자기 도심 I', card: 'sp-I-rect', in: { b: 4, h: 10 }, as: 'I2', unit: 'cm⁴' },
  { say: '옆 판을 중립축으로 옮기기(넓이 40 cm², 거리 10 cm)', card: 'sp-parallel', in: { Ic: 'I2', A: 40, dd: 10 }, as: 'I3', unit: 'cm⁴' },
  { say: 'a-b 위쪽 넓이의 1차 모멘트', card: 'sp-firstmoment', in: { Ap: '4*10', yp: 10 }, as: 'Q', unit: 'cm³' },
  { say: '전단응력 = VQ/(Ib), I = I₁ + 2I₃, 폭 4 cm', card: 'sp-shearflow', in: { V: 40000, Qs: 'Q', I: 'I1+2*I3', b: 4 }, as: 'tau', unit: 'N/cm²' }],
  final: { value: 'tau/100', answer: 3 } },
'2025-3-4': { concept: 'deflection', test: { P: 2, l: 3, E: 5, I: 7 }, phases: [
  { say: '끝 하중 P의 처짐', card: 'sp-d-cant-P', in: { P: 'P', L: 'l', E: 'E', I: 'I' }, as: 'y1', unit: '' },
  { say: '가운데(a = ℓ/2) 하중 P가 끝에 만드는 처짐', card: 'sp-d-cant-Pa', in: { P: 'P', a: 'l/2', L: 'l', E: 'E', I: 'I' }, as: 'y2', unit: '' }],
  final: { value: 'y1+y2', answer: 3, choiceExpr: '7*P*l^3/(16*E*I)' } },
'2026-1-2': { concept: 'indeterminate-beam', test: { w: 2, L: 3 }, phases: [
  { say: 'B 지지 반력(처짐 0 조건)', card: 'sp-propped-R', in: { w: 'w', L: 'L' }, as: 'RB', unit: '' },
  { say: '분포하중이 A에 만드는 모멘트', card: 'sp-M-cant-w', in: { w: 'w', L: 'L' }, as: 'Mw', unit: '' },
  { say: 'B 반력이 A에 만드는 반대 모멘트', card: 'sp-moment', in: { F: 'RB', x: 'L' }, as: 'MR', unit: '' }],
  final: { value: 'Mw-MR', answer: 2, choiceExpr: 'w*L^2/8' } },
'2025-3-3': { concept: 'combined-stress', phases: [
  { say: '고정단 굽힘모멘트(3.6 kN × 1 m)', card: 'sp-M-cant-P', in: { P: 3.6, L: 1 }, as: 'M', unit: 'kN·m' },
  { say: '상당 비틀림 모멘트', card: 'sp-Te', in: { M: 'M', T: 1.8 }, as: 'Te', unit: 'kN·m' },
  { say: '최대 전단응력(Te를 N·mm로, 지름 100 mm)', card: 'sp-torsion-d', in: { T: 'Te*10^6', d: 100 }, as: 'tau', unit: 'MPa' }],
  final: { value: 'tau', answer: 2 } },
'2025-3-5': { concept: 'buckling', phases: [
  { say: '약한 쪽 축의 I(높이 50 mm 쪽으로 휜다)', card: 'sp-I-rect', in: { b: 100, h: 50 }, as: 'I', unit: 'mm⁴' },
  { say: '양단 핀(n = 1) 오일러 좌굴하중', card: 'sp-euler', in: { n: 1, E: 100000, I: 'I', L: 4000 }, as: 'P', unit: 'N' }],
  final: { value: 'P/1000', answer: 2 } },
'2026-1-55': { concept: 'laminar-pipe', phases: [
  { say: '레이놀즈수로 층류인지 확인', card: 'sp-Re', in: { rho: 1000, v: 0.9, d: 0.003, mu: 0.0015 }, as: 'Re', unit: '' },
  { say: '관 단면적', card: 'sp-circle', in: { d: 0.003 }, as: 'A', unit: 'm²' },
  { say: '유량', card: 'sp-Q', in: { A: 'A', v: 0.9 }, as: 'Q', unit: 'm³/s' },
  { say: '하겐-푸아죄유를 압력 강하에 대해', card: 'sp-hp', solve: 'dp', in: { Q: 'Q', d: 0.003, mu: 0.0015, L: 9 }, as: 'dp', unit: 'Pa' },
  { say: '필요 동력 = 압력 강하 × 유량(= 힘 × 속도)', card: 'sp-power-fv', in: { F: 'dp*A', v: 0.9 }, as: 'P', unit: 'W' }],
  final: { value: 'P', answer: 2 } },
// ═══ 2 기계열역학 ═══
'2026-1-39': { concept: 'work-heat', phases: [
  { say: '직선 변화 → 사다리꼴 넓이(P₁ 800 → P₂ 350 kPa, V₁ 0.27 → V₂ 0.80 m³)', card: 'sp-Wlin', in: { p1: 800, p2: 350, V1: 0.27, V2: 0.80 }, as: 'W', unit: 'kJ' }],
  final: { value: 'W', answer: 1 } },
'2025-3-32': { concept: 'first-law', phases: [
  { say: '받은 열 −15 W, 계가 한 일 = −(13 V × 25 A)(전기로 일을 받음) → 내부에너지 변화율', card: 'sp-1st', solve: 'dU', in: { Q: -15, W: '-13*25' }, as: 'dU', unit: 'W' }],
  final: { value: 'dU', answer: 1 } },
'2026-1-22': { concept: 'calorimetry', phases: [
  { say: 'A·B 혼합(40 ℃)에서 B의 비열을 A 기준으로', card: 'sp-mix', solve: 'c2', in: { tm: 40, m1: 1, c1: 1, t1: 50, m2: 1, t2: 25 }, as: 'cB', unit: '× c_A' },
  { say: 'A·C 혼합(30 ℃)에서 C의 비열', card: 'sp-mix', solve: 'c2', in: { tm: 30, m1: 1, c1: 1, t1: 50, m2: 1, t2: 10 }, as: 'cC', unit: '× c_A' },
  { say: 'B·C를 같은 질량으로 섞은 온도', card: 'sp-mix', in: { m1: 1, c1: 'cB', t1: 25, m2: 1, c2: 'cC', t2: 10 }, as: 't', unit: '℃' }],
  final: { value: 't', answer: 1 } },
'2025-3-35': { concept: 'ideal-gas', phases: [
  { say: 'u의 t 계수 = cᵥ(0.28), Pv의 t 계수 = R(0.560) → 마이어 관계로 cₚ', card: 'sp-mayer', solve: 'cp', in: { R: 0.56, cv: 0.28 }, as: 'cp', unit: 'kJ/(kg·K)' }],
  final: { value: 'cp', answer: 1 } },
'2026-1-29': { concept: 'gas-process', phases: [
  { say: '처음 온도(상태식)', card: 'sp-ideal', solve: 'T', in: { p: 100, m: 1, R: 0.287, V: 1 }, as: 'T1', unit: 'K' },
  { say: '폴리트로픽 압축 뒤 온도', card: 'sp-poly-TV', in: { T1: 'T1', V1: 1, V2: 0.5, n: 1.3 }, as: 'T2', unit: 'K' },
  { say: '내부에너지 변화', card: 'sp-dU', in: { m: 1, cv: 0.718, dT: 'T2-T1' }, as: 'dU', unit: 'kJ' }],
  final: { value: 'dU', answer: 4 } },
'2025-3-22': { concept: 'open-system', phases: [
  { say: '정상유동 에너지식을 열에 대해(단위 질량당 일 = 260 kW ÷ 0.4 kg/s, J/kg로)', card: 'sp-sfee', solve: 'q', in: { w: '260000/0.4', h2: 2500000, h1: 3000000, v2: 120, v1: 720 }, as: 'q', unit: 'J/kg' }],
  final: { value: '-q*0.4/1000', answer: 2 } },
'2025-2-23': { concept: 'second-law', phases: [
  { say: '두 온도를 K로', card: 'cv-kelvin', in: { t: 75 }, as: 'TH', unit: 'K' },
  { say: '', card: 'cv-kelvin', in: { t: -15 }, as: 'TL', unit: 'K' },
  { say: '카르노 냉동기 COP', card: 'sp-copRc', in: { TL: 'TL', TH: 'TH' }, as: 'r', unit: '' },
  { say: '열펌프 = 냉동기 + 1', card: 'sp-cop-rel', in: { r: 'r' }, as: 'hp', unit: '' }],
  final: { value: 'hp', answer: 2 } },
'2026-1-31': { concept: 'entropy', phases: [
  { say: '① 0 ℃에서 녹기', card: 'sp-ds-iso', in: { Q: 336, T: 273 }, as: 's1', unit: 'kJ/K' },
  { say: '② 물 0 → 100 ℃ 가열', card: 'sp-ds-c', in: { m: 1, c: 4.186, T2: 373, T1: 273 }, as: 's2', unit: 'kJ/K' },
  { say: '③ 100 ℃에서 끓기', card: 'sp-ds-iso', in: { Q: 2264, T: 373 }, as: 's3', unit: 'kJ/K' }],
  final: { value: 's1+s2+s3', answer: 1 } },
'2025-3-23': { concept: 'gas-cycle', phases: [
  { say: '정압 가열량(cₚ = 1로 두고 비만 본다)', card: 'sp-heat', in: { m: 1, c: 1, dT: '1060-200' }, as: 'QH', unit: '× cₚ' },
  { say: '정압 방열량', card: 'sp-heat', in: { m: 1, c: 1, dT: '160-30' }, as: 'QL', unit: '× cₚ' },
  { say: '열효율', card: 'sp-eta', in: { QL: 'QL', QH: 'QH' }, as: 'eta', unit: '' }],
  final: { value: 'eta*100', answer: 2 } },
'2025-2-39': { concept: 'steam', phases: [
  { say: '등엔트로피: 출구 엔트로피 = 입구 6.7428 → 건도', card: 'sp-quality-s', solve: 'x', in: { s: 6.7428, sf: 0.9439, sfg: 6.8247 }, as: 'x', unit: '' },
  { say: '출구 엔탈피', card: 'sp-quality-h', in: { hf: 289.2, x: 'x', hfg: 2336.1 }, as: 'h2', unit: 'kJ/kg' },
  { say: '터빈 일', card: 'sp-turbine', in: { h1: 3115.3, h2: 'h2' }, as: 'w', unit: 'kJ/kg' }],
  final: { value: 'w', answer: 3 } },
'2025-3-37': { concept: 'refrigeration', phases: [
  { say: '냉동기 COP(h₁ 180, h₂ 210, h₄ 50)', card: 'sp-cop-h', in: { h1: 180, h4: 50, h2: 210 }, as: 'r', unit: '' },
  { say: '열펌프 COP = 냉동기 + 1', card: 'sp-cop-rel', in: { r: 'r' }, as: 'hp', unit: '' }],
  final: { value: 'hp/r', answer: 2 } },
'2025-1-23': { concept: 'heat-transfer', phases: [
  { say: '대류 열전달(유리 표면 25 ℃, 바깥 10 ℃)', card: 'sp-newtoncool', in: { h: 50, A: 2, dT: '25-10' }, as: 'Q', unit: 'W' }],
  final: { value: 'Q', answer: 3 } },
// ═══ 3 기계유체역학 ═══
'2025-1-60': { concept: 'density', phases: [
  { say: '무게 247 kN이 부피 30 m³에 → 질량(÷g)', card: 'sp-weight', solve: 'm', in: { W: 247000, g: 9.81 }, as: 'm', unit: 'kg' },
  { say: '밀도 = 질량 / 부피를 물과 견주어 비중', card: 'sp-sg', in: { rho: 'm/30', rhow: 1000 }, as: 's', unit: '' }],
  final: { value: 's', answer: 3 } },
'2025-3-60': { concept: 'viscosity', phases: [
  { say: '1800 rpm을 각속도로', card: 'sp-omega', in: { N: 1800 }, as: 'w', unit: 'rad/s' },
  { say: '축 표면 속도(반지름 0.015 m)', card: 'sp-tanv', in: { r: 0.015, w: 'w' }, as: 'U', unit: 'm/s' },
  { say: '틈새(0.3 mm) 윤활유의 전단응력', card: 'sp-newtonvisc', in: { mu: 0.51, U: 'U', hh: 0.0003 }, as: 'tau', unit: 'Pa' },
  { say: '축 둘레 넓이(2πRL)에 걸리는 힘', card: 'sp-pressure', solve: 'F', in: { p: 'tau', A: '2*pi*0.015*0.1' }, as: 'F', unit: 'N' },
  { say: '토크 = 힘 × 반지름', card: 'sp-moment', in: { F: 'F', x: 0.015 }, as: 'T', unit: 'N·m' },
  { say: '동력 = 토크 × 각속도', card: 'sp-power-tw', in: { T: 'T', w: 'w' }, as: 'P', unit: 'W' }],
  final: { value: 'P', answer: 2 } },
'2024-1-57': { concept: 'surface-tension', test: { sg: 0.07, g: 9800 }, phases: [
  { say: '지름 1의 상승 높이(나머지 조건은 같게)', card: 'sp-capillary', in: { sig: 'sg', th: 0, gam: 'g', d: 1 }, as: 'h1', unit: '' },
  { say: '지름 2', card: 'sp-capillary', in: { sig: 'sg', th: 0, gam: 'g', d: 2 }, as: 'h2', unit: '' },
  { say: '지름 3', card: 'sp-capillary', in: { sig: 'sg', th: 0, gam: 'g', d: 3 }, as: 'h3', unit: '' }],
  final: { value: 'h1/h3', answer: 4, expect: '6/2' } },
'2026-1-49': { concept: 'compressibility', ask: 'true', phases: [
  { type: 'ox', text: '㉠ 속도', truth: false, note: '[LT⁻¹] — 질량이 없다' },
  { type: 'ox', text: '㉡ 가속도', truth: false, note: '[LT⁻²]' },
  { type: 'ox', text: '㉢ 동점성계수', truth: false, note: 'ν = μ/ρ = (ML⁻¹T⁻¹)/(ML⁻³) = [L²T⁻¹] — 질량이 약분된다' },
  { type: 'ox', text: '㉣ 체적탄성계수', truth: true, note: '압력과 같은 차원 [ML⁻¹T⁻²]' }],
  final: { type: 'choice', answer: 4 } },
'2025-3-54': { concept: 'hydrostatic', phases: [
  { say: '대기압 710 mmHg를 Pa로(수은 비중량 133 322 N/m³ × 0.71 m)', card: 'sp-hydro', in: { p0: 0, gam: 133322, h: 0.71 }, as: 'pat', unit: 'Pa' },
  { say: '게이지 압력 = 절대 − 대기(kPa)', card: 'sp-pabs', solve: 'pg', in: { pa: 50, p0: 'pat/1000' }, as: 'pg', unit: 'kPa' }],
  final: { value: '-pg', answer: 3 } },
'2025-3-48': { concept: 'plane-force', phases: [
  { say: '수문(폭 3 m × 높이 2 m)의 도심축 I', card: 'sp-I-rect', in: { b: 3, h: 2 }, as: 'Ic', unit: 'm⁴' },
  { say: '압력중심(도심 깊이 1 m, 넓이 6 m²)', card: 'sp-cp', in: { yc: 1, Ic: 'Ic', A: 6 }, as: 'yp', unit: 'm' }],
  final: { value: 'yp', answer: 3 } },
'2025-3-55': { concept: 'buoyancy', phases: [
  { say: '잠긴 비율 = 해빙 비중 / 바닷물 비중', card: 'sp-float', in: { rhob: 0.917, rhof: 1.025 }, as: 'r', unit: '' },
  { say: '전체 부피 = 40 ÷ (1 − r), 잠긴 부피의 부력 = 해빙 무게', card: 'sp-buoy', in: { gam: '1025*9.81', Vs: '40/(1-r)*r' }, as: 'W', unit: 'N' }],
  final: { value: 'W/1000', answer: 4 } },
'2025-3-42': { concept: 'rigid-motion', phases: [
  { say: '300 rpm을 각속도로', card: 'sp-omega', in: { N: 300 }, as: 'w', unit: 'rad/s' },
  { say: '수면 높이차(반지름 0.1 m)', card: 'sp-rotfs', in: { w: 'w', r: 0.1, g: 9.81 }, as: 'H', unit: 'm' }],
  final: { value: 'H*100', answer: 2 } },
'2024-1-54': { concept: 'continuity', phases: [
  { say: '노즐 단면적(지름 2 cm)', card: 'sp-circle', in: { d: 0.02 }, as: 'A', unit: 'm²' },
  { say: '질량 유량(휘발유 밀도 900)', card: 'sp-mdot', in: { rho: 900, A: 'A', v: 0.5 }, as: 'm', unit: 'kg/s' }],
  final: { value: '20/m', answer: 4 } },
'2025-3-49': { concept: 'bernoulli', phases: [
  { say: '물 1.1 m가 아래 기름에 주는 압력', card: 'sp-hydro', in: { p0: 0, gam: 9810, h: 1.1 }, as: 'pw', unit: 'Pa' },
  { say: '그 압력을 기름(비중 1.3) 높이로 바꾸기', card: 'sp-hydro', solve: 'h', in: { p: 'pw', p0: 0, gam: '1.3*9810' }, as: 'he', unit: 'm' },
  { say: '토리첼리(기름 0.5 m + 환산 높이)', card: 'sp-torricelli', in: { g: 9.81, h: '0.5+he' }, as: 'v', unit: 'm/s' }],
  final: { value: 'v', answer: 2 } },
'2024-1-43': { concept: 'flow-measure', phases: [
  { say: '액주계 10 mm(물)가 읽은 압력차', card: 'sp-hydro', in: { p0: 0, gam: 9810, h: 0.01 }, as: 'dp', unit: 'Pa' },
  { say: '정체점 압력차 = ½ρV²', card: 'sp-bern-dp', solve: 'v2', in: { dp: 'dp', rho: 1.22, v1: 0 }, as: 'v', unit: 'm/s' }],
  final: { value: 'v', answer: 2 } },
'2025-2-59': { concept: 'momentum', test: { rho: 1.3, Q: 0.7, A1: 2.1, A2: 0.9 }, phases: [
  { say: '단면 1의 속도', card: 'sp-Q', solve: 'v', in: { Q: 'Q', A: 'A1' }, as: 'v1', unit: '' },
  { say: '단면 2(출구)의 속도', card: 'sp-Q', solve: 'v', in: { Q: 'Q', A: 'A2' }, as: 'v2', unit: '' },
  { say: '베르누이로 단면 1의 게이지 압력(출구는 대기압)', card: 'sp-bern-dp', in: { rho: 'rho', v2: 'v2', v1: 'v1' }, as: 'p1', unit: '' },
  { say: '운동량 변화에 드는 힘', card: 'sp-momentum', in: { rho: 'rho', Q: 'Q', v2: 'v2', v1: 'v1' }, as: 'Fm', unit: '' }],
  final: { value: 'p1*A1-Fm', answer: 4, choiceExpr: 'rho*A1*Q^2/2*((A1-A2)/(A1*A2))^2' } },
'2024-1-49': { concept: 'potential-flow', test: { K: 1.7, r: 2.3 }, phases: [
  { say: 'φ = Kθ → 원주 방향 속도 V = K/r, 자유와류 식을 순환에 대해', card: 'sp-vortex', solve: 'Gam', in: { v: 'K/r', r: 'r' }, as: 'G', unit: '' }],
  final: { value: 'G', answer: 4, choiceExpr: '2*pi*K' } },
'2025-3-41': { concept: 'reynolds', phases: [
  { say: '임계 레이놀즈수 식을 속도에 대해(cm 단위 그대로)', card: 'sp-Re-nu', solve: 'v', in: { Re: 2100, d: 1, nu: 0.01787 }, as: 'v', unit: 'cm/s' }],
  final: { value: 'v', answer: 1 } },
'2025-3-56': { concept: 'pipe-loss', phases: [
  { say: '관 단면적(지름 0.1 m)', card: 'sp-circle', in: { d: 0.1 }, as: 'A', unit: 'm²' },
  { say: '유속(2.3 m³/min ÷ 60)', card: 'sp-Q', solve: 'v', in: { Q: '2.3/60', A: 'A' }, as: 'v', unit: 'm/s' },
  { say: '달시-바이스바흐 손실수두', card: 'sp-darcy', in: { f: 0.01, L: 15, d: 0.1, v: 'v', g: 9.81 }, as: 'hL', unit: 'm' }],
  final: { value: 'hL', answer: 2 } },
'2025-3-51': { concept: 'minor-loss', test: { H: 4.2, g: 9.8, K1: 0.5, K2: 1, f: 0.02, l: 30, d: 0.2 }, phases: [
  { say: '수면차 H = (입구 + 관마찰 + 출구) 손실 → 손실계수를 모아 속도에 대해', card: 'sp-minor', solve: 'v', in: { hL: 'H', K: 'K1+f*l/d+K2', g: 'g' }, as: 'V', unit: '' }],
  final: { value: 'V', answer: 4, choiceExpr: 'sqrt(2*g*H/(K1+f*l/d+K2))' } },
'2026-1-50': { concept: 'similarity', test: { F1: 1.7 }, phases: [
  { say: 'Π₂ = B/(CD²)가 모형 1, 원형 4/(1·2²) = 1로 같다 → Π₁ = F/(AB²)도 같다 → F는 AB²에 비례', card: 'sp-similar', in: { Xm: 'F1', Sp: '2*4^2', Sm: '1*1^2' }, as: 'F', unit: '' }],
  final: { value: 'F', answer: 3, choiceExpr: '32*F1' } },
'2025-2-58': { concept: 'drag-lift', phases: [
  { say: '입자 부피(지름 0.1 mm)', card: 'sp-sphvol', in: { d: '10^-4' }, as: 'V', unit: 'm³' },
  { say: '무게 − 부력 = (7000 − 800)·g·부피', card: 'sp-buoy', in: { gam: '(7000-800)*9.81', Vs: 'V' }, as: 'Fn', unit: 'N' },
  { say: '종속도에서 그 힘 = 스토크스 항력 → 점성계수', card: 'sp-stokes', solve: 'mu', in: { D: 'Fn', v: 0.01, d: '10^-4' }, as: 'mu', unit: 'kg/(m·s)' }],
  final: { value: 'mu', answer: 1 } },
'2025-3-50': { concept: 'open-channel', phases: [
  { say: '피토관 수주차 20 mm', card: 'sp-pitot', in: { g: 9.81, dh: 0.02 }, as: 'v', unit: 'm/s' }],
  final: { value: 'v', answer: 2 } },
'2026-1-53': { concept: 'compressible', phases: [
  { say: '25 ℃를 K로', card: 'cv-kelvin', in: { t: 25 }, as: 'T', unit: 'K' },
  { say: '음속', card: 'sp-sound', in: { k: 1.4, R: 287, T: 'T' }, as: 'c', unit: 'm/s' }],
  final: { value: 'c', answer: 2 } },
'2026-1-57': { concept: 'fluid-machine', phases: [
  { say: '관 단면적(지름 0.4 m)', card: 'sp-circle', in: { d: 0.4 }, as: 'A', unit: 'm²' },
  { say: '유량', card: 'sp-Q', in: { A: 'A', v: 0.5 }, as: 'Q', unit: 'm³/s' },
  { say: '층류(Re ≈ 77) 압력 강하 — 하겐-푸아죄유', card: 'sp-hp', solve: 'dp', in: { Q: 'Q', d: 0.4, mu: 2.3, L: 100 }, as: 'dp', unit: 'Pa' },
  { say: '펌프 동력(양정 = Δp/γ, 효율 1)', card: 'sp-pumpP', in: { gam: '890*9.81', Q: 'Q', H: 'dp/(890*9.81)', eta: 1 }, as: 'P', unit: 'W' }],
  final: { value: 'P/1000', answer: 2 } },
// ═══ 4 기계재료 및 유압기기 ═══
'P6-30': { concept: 'material-test', phases: [
  { say: '브리넬 경도 식을 압입 깊이에 대해(하중 600 N, 강구 5 mm, HB 10 N/mm²)', card: 'sp-brinell', solve: 'h', in: { HB: 10, P: 600, D: 5 }, as: 'h', unit: 'mm' }],
  final: { value: 'h', answer: 4, expect: '12/pi' } },
'2026-1-79': { concept: 'pascal', ask: 'false', phases: [
  { type: 'ox', text: '자동 제어가 가능하다.', truth: true, note: '전기·전자 제어와 잘 묶인다' },
  { type: 'ox', text: '유압 에너지원을 축적할 수 있다.', truth: true, note: '축압기(어큐뮬레이터)에 저장한다' },
  { type: 'ox', text: '힘과 속도를 무단으로 조절할 수 있다.', truth: true, note: '압력·유량 밸브로 연속 조절' },
  { type: 'ox', text: '온도 변화에 대해 안정적이고 고압에서 누유의 위험이 없다.', truth: false, note: '반대 — 온도가 바뀌면 점도가 바뀌고, 고압일수록 누유 위험이 크다' }],
  final: { type: 'choice', answer: 4 } },
'2026-1-78': { concept: 'hyd-pump', phases: [
  { say: '토출량 = 배제량 × 회전수 → 회전수(25 L/min = 25000 cc/min)', card: 'sp-pumpQ', solve: 'N', in: { Q: 25000, q: 40 }, as: 'N', unit: 'rpm' }],
  final: { value: 'N', answer: 2 } },
'2024-1-70': { concept: 'actuator', phases: [
  { say: '피스톤 넓이(내경 45 mm)', card: 'sp-circle', in: { d: 45 }, as: 'A', unit: 'mm²' },
  { say: '힘 = 압력 × 넓이를 압력에 대해', card: 'sp-cylF', solve: 'p', in: { F: 3000, A: 'A' }, as: 'p', unit: 'MPa' }],
  final: { value: 'p', answer: 1 } },
'2025-1-63': { concept: 'hyd-accessory', ask: 'false', phases: [
  { type: 'ox', text: '누설유량을 보충해 주는 펌프 대용 역할을 한다.', truth: true, note: '저장한 기름으로 누설을 메운다' },
  { type: 'ox', text: '어큐뮬레이터에 부속쇠 등을 용접하거나 가공, 구멍 뚫기 등을 해서는 안 된다.', truth: true, note: '고압 용기라 가공 금지' },
  { type: 'ox', text: '어큐뮬레이터를 운반, 결합, 분리 등을 할 때는 봉입가스를 유지하여야 한다.', truth: false, note: '반대 — 운반·분리 전에는 봉입가스를 빼야 안전하다' },
  { type: 'ox', text: '유압 펌프에 발생하는 맥동을 흡수하여 이상 압력을 억제하여 진동이나 소음을 방지한다.', truth: true, note: '맥동·충격 흡수' }],
  final: { type: 'choice', answer: 3 } },
'2025-1-65': { concept: 'hyd-circuit', ask: 'true', phases: [
  { type: 'ox', text: '공기압 모터', truth: false, note: '공기압 기호는 속이 빈(흰) 삼각형' },
  { type: 'ox', text: '요동형 액추에이터', truth: false, note: '요동형은 원이 아니라 반원·부채꼴 모양' },
  { type: 'ox', text: '정용량형 펌프·모터', truth: true, note: '원 안에 검은 삼각형이 안팎 두 방향, 비스듬한 화살표 없음' },
  { type: 'ox', text: '가변용량형 펌프·모터', truth: false, note: '가변이면 원을 가로지르는 비스듬한 화살표가 있다' }],
  final: { type: 'choice', answer: 3 } },

// ═══ 5 기계제작법 및 기계동력학 ═══
'P6-37': { concept: 'forming', ask: 'true', phases: [
  { type: 'ox', text: '㉠ 솔기결함', truth: true, note: '인발 결함' },
  { type: 'ox', text: '㉡ 파이프결함', truth: false, note: '압출 결함(가운데가 빔)' },
  { type: 'ox', text: '㉢ 세브론결함', truth: true, note: '인발(압출에도) — 속이 화살촉 모양으로 갈라짐' },
  { type: 'ox', text: '㉣ 표면균열', truth: false, note: '압출 결함으로 분류' }],
  final: { type: 'choice', answer: 4 } },
'2025-3-94': { concept: 'press', phases: [
  { say: '펀칭력(지름 1000 mm, 두께 4 mm, 전단저항 245.25 MPa)', card: 'sp-punch', in: { d: 1000, t: 4, tau: 245.25 }, as: 'F', unit: 'N' },
  { say: '슬라이드가 하는 일률 = 힘 × 속도(5 m/min ÷ 60)', card: 'sp-power-fv', in: { F: 'F', v: '5/60' }, as: 'Po', unit: 'W' },
  { say: '기계효율 65 %로 들여야 할 동력', card: 'sp-eff', solve: 'Pin', in: { eta: 0.65, Pout: 'Po' }, as: 'Pi', unit: 'W' }],
  final: { value: 'Pi/1000', answer: 3 } },
'2025-3-86': { concept: 'cutting', phases: [
  { say: '이론 표면거칠기(이송 0.05, 노즈 0.2)', card: 'sp-rough', in: { f: 0.05, r: 0.2 }, as: 'h', unit: 'mm' }],
  final: { value: 'h', answer: 3 } },
'2025-2-88': { concept: 'machine-tool', phases: [
  { say: '1인치당 4산 → 피치(인치)를 mm로', card: 'cv-inch', in: { Lin: '1/4' }, as: 'pw', unit: 'mm' },
  { say: '변환 기어비 = 깎을 피치 / 어미나사 피치', card: 'sp-changegear', in: { pw: 'pw', pl: 6 }, as: 'r', unit: '' }],
  final: { value: 'r', answer: 3, expect: '127/120' } },
'2025-1-82': { concept: 'measuring', ask: 'false', phases: [
  { type: 'ox', text: '실린더 게이지 — 진직도 측정', truth: false, note: '실린더 게이지는 구멍 안지름을 재는 비교 측정기' },
  { type: 'ox', text: '오토콜리메이터 — 진직도 측정', truth: true, note: '미소 각도 차이로 진직도·평면도' },
  { type: 'ox', text: '측미 현미경 — 진직도 측정', truth: true, note: '기준선과의 어긋남을 확대해 본다' },
  { type: 'ox', text: '정밀 수준기 — 진직도 측정', truth: true, note: '구간마다 기울기를 이어 진직도' }],
  final: { type: 'choice', answer: 1 } },
'2025-3-99': { concept: 'kinematics', phases: [
  { say: '2초 뒤 수직 속도(처음 360 m/s, 30°)', card: 'sp-proj-vy', in: { v0: 360, th: 'pi/6', g: 9.81, t: 2 }, as: 'vy', unit: 'm/s' }],
  final: { value: 'vy', answer: 3 } },
'2025-3-92': { concept: 'circular-motion', phases: [
  { say: '원주 속도 식을 회전수에 대해(지름 1 m, 4 m/s)', card: 'sp-rimv', solve: 'N', in: { v: 4, D: 1 }, as: 'N', unit: 'rpm' }],
  final: { value: 'N', answer: 1 } },
'2025-1-98': { concept: 'particle-dynamics', phases: [
  { say: '속도에 비례하는 저항(c = 1000)으로 멈출 때까지 거리(10 t, 100 m/s)', card: 'sp-dragstop', in: { m: 10000, v0: 100, c: 1000 }, as: 's', unit: 'm' }],
  final: { value: 's', answer: 4 } },
'2025-3-83': { concept: 'energy-momentum', test: { x: 0.7 }, phases: [
  { say: '처음 운동 에너지(100 kg, 3 m/s)', card: 'sp-ke', in: { m: 100, v: 3 }, as: 'E0', unit: 'J' },
  { say: '위치 x에서 스프링 에너지(k = 400)', card: 'sp-springE', in: { k: 400, x: 'x' }, as: 'Es', unit: 'J' },
  { say: '남은 운동 에너지로 속도', card: 'sp-ke', solve: 'v', in: { Ek: 'E0-Es', m: 100 }, as: 'v', unit: 'm/s' }],
  final: { value: 'v', answer: 3, choiceExpr: 'sqrt(9-4*x^2)' } },
'2025-2-87': { concept: 'collision', ask: 'true', phases: [
  { type: 'ox', text: 'A와 B 모두 정지한다.', truth: false, note: '운동량 mv가 사라진다 — 보존 위반' },
  { type: 'ox', text: 'A와 B 모두 v의 속도를 가진다.', truth: false, note: '운동량이 2mv로 늘어난다' },
  { type: 'ox', text: 'A와 B 모두 v/2의 속도를 가진다.', truth: false, note: '완전비탄성(e = 0)일 때의 결과' },
  { type: 'ox', text: 'A는 정지하고 B는 v의 속도를 가진다.', truth: true, note: '질량이 같고 e = 1이면 속도를 맞바꾼다' }],
  final: { type: 'choice', answer: 4 } },
'2025-2-86': { concept: 'rigid-body', phases: [
  { say: '가는 막대 중심축 관성모멘트(3 kg, 1 m)', card: 'sp-I-rod', in: { m: 3, L: 1 }, as: 'I', unit: 'kg·m²' }],
  final: { value: 'I', answer: 2 } },
'2025-3-96': { concept: 'vibration', phases: [
  { say: '직렬 스프링(20, 30 N/cm)', card: 'sp-kser', in: { k1: 20, k2: 30 }, as: 'k', unit: 'N/cm' }],
  final: { value: 'k', answer: 2 } },
'2025-3-89': { concept: 'damped-vib', phases: [
  { say: 'ωn을 1로 두고 감쇠 고유진동수(ζ = 0.12)', card: 'sp-wd', in: { wn: 1, z: 0.12 }, as: 'wd', unit: '× ωn' }],
  final: { value: '(1-wd)*100', answer: 1 } },
'2025-2-94': { concept: 'forced-vib', ask: 'true', phases: [
  { type: 'ox', text: 'ω/ωn < 2', truth: false, note: '√2와 2 사이는 절연되지만 √2 아래는 증폭된다' },
  { type: 'ox', text: 'ω/ωn > √2', truth: true, note: '전달률 TR < 1 ⇔ r > √2' },
  { type: 'ox', text: 'ω/ωn > 2', truth: false, note: '참이지만 충분조건일 뿐, 경계는 √2' },
  { type: 'ox', text: 'ω/ωn < √2', truth: false, note: '이 범위에선 TR > 1(공진 쪽)' }],
  final: { type: 'choice', answer: 2 } },
// ═══ 6 기계설계 ═══
'P4-5': { concept: 'fatigue', phases: [
  { say: '응력집중계수 2 → 평균(공칭) 응력 = 최대 8 MPa ÷ 2', card: 'sp-kt', solve: 'sn', in: { Kt: 2, sp: 8 }, as: 'sn', unit: 'MPa' },
  { say: '그 응력으로 19.2 kN을 버티는 순단면적', card: 'sp-stress', solve: 'A', in: { sig: 'sn', P: 19200 }, as: 'A', unit: 'mm²' }],
  final: { value: '(200-A/30)/10', answer: 4 } },
'P12-46': { concept: 'tolerance', phases: [
  { say: '최대 죔새 = 축 최대(50.03) − 구멍 최소(49.99)', card: 'sp-interf', in: { smax: 50.03, Hmin: 49.99 }, as: 'i', unit: 'mm' }],
  final: { value: 'i', answer: 2 } },
'P12-33': { concept: 'screw', phases: [
  { say: '골지름 단면이 6 kN을 허용응력 80 MPa로 버틴다(문제는 π = 3 — 계산기 π로 하면 9.8 → 가장 가까운 10)', card: 'sp-dia-axial', in: { P: 6000, sa: 80 }, as: 'd', unit: 'mm' }],
  final: { value: 'd', answer: 1 } },
'P5-26': { concept: 'key-pin', phases: [
  { say: '너클핀은 두 면이 잘린다(이중 전단) → 핀 단면적', card: 'sp-shear2', solve: 'A', in: { tau: 3, P: 450 }, as: 'A', unit: 'mm²' },
  { say: '단면적에서 지름(문제는 π = 3)', card: 'sp-circle', solve: 'd', in: { A: 'A' }, as: 'd', unit: 'mm' }],
  final: { value: 'd', answer: 2 } },
'P1-39': { concept: 'shaft', phases: [
  { say: '비틀림 강성 기준 연강 중실축(바하 공식, 25 PS · 400 rpm)', card: 'sp-bach', in: { H: 25, N: 400 }, as: 'd', unit: 'mm' }],
  final: { value: 'd', answer: 5 } },
'P6-26': { concept: 'coupling', phases: [
  { say: '단판 클러치 토크 식을 평균 지름에 대해', card: 'sp-clutch', solve: 'Dm', in: { T: 80000, mu: 0.2, P: 4000 }, as: 'Dm', unit: 'mm' }],
  final: { value: '2*Dm-150', answer: 2 } },
'P9-32': { concept: 'bearing', phases: [
  { say: '저널 압력 식을 하중에 대해(지름 5 · 길이 100 mm, 6 MPa)', card: 'sp-journal', solve: 'W', in: { p: 6, d: 5, l: 100 }, as: 'W', unit: 'N' }],
  final: { value: 'W', answer: 3 } },
'P10-45': { concept: 'friction-drive', ask: 'false', phases: [
  { type: 'ox', text: '구름접촉에 의해 동력을 전달하는 기계요소를 말한다.', truth: true, note: '맞닿은 바퀴의 마찰로' },
  { type: 'ox', text: '회전 속도가 너무 커서 기어를 사용할 수 없을 때 사용한다.', truth: true, note: '고속에서 기어 대신' },
  { type: 'ox', text: '속도비가 일정하지 않은 경우 또는 무단변속이 필요한 경우에 사용한다.', truth: true, note: '원판·원추 마찰차로 무단변속' },
  { type: 'ox', text: '과부하 시 약간의 미끄럼으로 손상을 방지할 수 있다.', truth: true, note: '미끄러지며 보호' },
  { type: 'ox', text: '한 마찰차로부터 동력을 전달받는 것을 원동차, 다른 마찰차에게 전달하는 것을 종동차라고 한다.', truth: false, note: '뒤바뀌었다 — 동력을 주는 쪽이 원동차, 받는 쪽이 종동차' }],
  final: { type: 'choice', answer: 5 } },
'P3-31': { concept: 'belt-chain', phases: [
  { say: '장력비 1.6 → 긴장측 장력', card: 'sp-beltratio', in: { kr: 1.6, T2: 500 }, as: 'T1', unit: 'N' },
  { say: '긴장측이 버틸 두께(폭 100 mm, 1 MPa, 이음효율 0.8)', card: 'sp-belt-t', solve: 't', in: { T1: 'T1', sa: 1, b: 100, eta: 0.8 }, as: 't', unit: 'mm' }],
  final: { value: 't', answer: 2 } },
'P11-44': { concept: 'brake', phases: [
  { say: '힌지 모멘트 평형으로 블록을 누르는 힘(F 2000, a 4000, b 2100, c 400, μ 0.25)', card: 'sp-blockbrake', in: { F: 2000, a: 4000, b: 2100, mu: 0.25, c: 400 }, as: 'Q', unit: 'N' },
  { say: '제동력 = 마찰력', card: 'sp-friction', in: { mu: 0.25, Nn: 'Q' }, as: 'f', unit: 'N' }],
  final: { value: 'f', answer: 1 } },
'2025-2-9': { concept: 'spring', test: { P: 2, R: 3, G: 5, d: 0.7 }, phases: [
  { say: '소선 단면의 극관성모멘트', card: 'sp-Ip', in: { d: 'd' }, as: 'Ip', unit: '' },
  { say: '한 권 = 길이 2πR 막대가 토크 PR로 비틀림', card: 'sp-twist', in: { T: 'P*R', L: '2*pi*R', G: 'G', Ip: 'Ip' }, as: 'phi', unit: 'rad' }],
  final: { value: 'phi', answer: 4, choiceExpr: '64*P*R^2/(G*d^4)' } },
};

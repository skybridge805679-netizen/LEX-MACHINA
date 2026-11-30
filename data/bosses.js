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
'P9-37': { concept: 'unit-prefix', ask: 'true', phases: [
  { type: 'ox', text: '10⁻¹⁵ − 나노', truth: false, note: '나노(n)는 10⁻⁹. 10⁻¹⁵는 펨토(f)' },
  { type: 'ox', text: '10²⁴ − 페타', truth: false, note: '페타(P)는 10¹⁵. 10²⁴는 요타(Y)' },
  { type: 'ox', text: '10⁻⁹ − 피코', truth: false, note: '피코(p)는 10⁻¹². 10⁻⁹는 나노' },
  { type: 'ox', text: '10²¹ − 엑사', truth: false, note: '엑사(E)는 10¹⁸. 10²¹은 제타(Z)' },
  { type: 'ox', text: '10⁻¹⁸ − 아토', truth: true, note: 'm 10⁻³ → μ 10⁻⁶ → n 10⁻⁹ → p 10⁻¹² → f 10⁻¹⁵ → a 10⁻¹⁸' }],
  final: { type: 'choice', answer: 5 } },
'2026-1-38': { concept: 'unit-convert', phases: [
  { say: '① 400 N·cm를 N·m(= J)로', card: 'cv-cm', in: { Lcm: 400 }, as: 'E1', unit: 'J' },
  { say: '② 4 cal을 J로(③ 40 J은 그대로, ④ 4000 Pa·m³ = 4000 N·m = 4000 J)', card: 'cv-cal', in: { Ecal: 4 }, as: 'E2', unit: 'J' }],
  final: { value: 'E1', answer: 1, expect: '4' } },
'2025-2-10': { concept: 'moment', phases: [
  { say: '힘의 작용선까지의 수직 거리(막대 4 m, 30°)', card: 'sp-sin', in: { c: 4, th: 'pi/6' }, as: 'arm', unit: 'm' },
  { say: 'O점 모멘트', card: 'sp-moment', in: { F: 200, x: 'arm' }, as: 'M', unit: 'N·m' }],
  final: { value: 'M', answer: 2 } },
'2026-1-18': { concept: 'equilibrium', phases: [
  { say: 'B점: 두 부재 힘의 세로 성분이 하중 100 N을 나눠 든다 → 한 부재의 세로 성분 50 N', card: 'sp-fy', solve: 'F', in: { Fy: 50, th: 'pi/3' }, as: 'F', unit: 'N' }],
  final: { value: 'F', answer: 1, expect: '100/sqrt(3)' } },
'2025-2-4': { concept: 'centroid', phases: [
  { say: '두 직사각형의 넓이와 도심을 넣어 합성 도심', card: 'sp-centroid', in: { A1: '80*20', y1: 10, A2: '40*60', y2: '20+30' }, as: 'y', unit: 'mm' }],
  final: { value: 'y', answer: 2 } },
'2025-3-40': { concept: 'power', phases: [
  { say: '연료가 내는 열(매시간 20 kg × 43470 kJ/kg ÷ 3600 s)', card: 'sp-power', in: { W: '20*43470', t: 3600 }, as: 'Qin', unit: 'kW' },
  { say: '열효율 = 출력 / 들어온 열', card: 'sp-eff', in: { Pout: 74, Pin: 'Qin' }, as: 'eta', unit: '' }],
  final: { value: 'eta*100', answer: 3 } },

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
};

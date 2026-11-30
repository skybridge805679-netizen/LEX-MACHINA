// LAB 목표 — 개념마다 「현장 장치」 한 판(학습-장치-설계 ①: 예측 → 실험(목표 맞추기) → 정리, 두 번째부터 계산 도전).
//  장치(lab)는 engine/lab.js의 KIT(저울 scale · 지렛대 lever · 힘 화살표 vector · 그래프 graph · 봉 bar · 보 beam).
//  {lab, set:{고정값}, ask:목표 문장, target:{key, val, tol(상대)} | {key, lo, hi}, solve:{key:손잡이, val:목표를 이루는 값},
//   calc:계산 도전 물음, unit:계산값 단위, guess:{q, ch, a(1부터)}, explain:정리 한 줄}
//  맵 이벤트 {kind:'lab', concept} 또는 명령 ['lab', 개념]. 기록 records.lab[개념] = {done, guess, calc, at}.
window.LAB_GOALS = {
  'mass-weight': { lab: 'scale', ask: '저울 눈금이 정확히 1 kN(1000 N)을 가리키도록 짐을 올리세요.',
    target: { key: 'W', val: 1000, tol: 0.012 }, solve: { key: 'm', val: 1000 / 9.8 }, calc: '몇 kg을 올리면 1 kN이 될까요?', unit: 'kg',
    guess: { q: '짐의 질량을 두 배로 늘리면 저울이 가리키는 무게(N)는?', ch: ['그대로', '두 배', '네 배', '절반'], a: 2 },
    explain: '무게는 질량 × 9.8. 질량이 두 배면 무게도 두 배예요. 1 kN이 되려면 약 102 kg — 「kg」과 「N」은 9.8배 차이가 나요.' },
  'moment': { lab: 'lever', ask: '왼쪽 40 N 짐과 균형이 맞도록 30 N 추의 자리를 옮기세요.',
    target: { key: 'net', val: 0, abs: 0.6 }, solve: { key: 'd', val: 0.8 }, calc: '30 N 추를 받침점에서 몇 m에 걸어야 할까요?', unit: 'm',
    guess: { q: '같은 추를 받침점에서 두 배 먼 곳에 걸면, 돌리는 힘(모멘트)은?', ch: ['그대로', '두 배', '절반', '네 배'], a: 2 },
    explain: '돌리는 힘 = 힘 × 팔 길이. 40 N × 0.6 m = 24 N·m이니, 30 N은 0.8 m에 걸어야 맞아요. 가벼운 쪽은 멀리.' },
  'force-resolve': { lab: 'vector', ask: '100 N으로 끄는 줄의 각도를 바꿔, 수레를 앞으로 끄는 몫(Fx)이 50 N이 되게 하세요.',
    target: { key: 'Fx', val: 50, tol: 0.02 }, solve: { key: 'th', val: 60 }, calc: '줄을 바닥에서 몇 도로 세우면 될까요?', unit: '°',
    guess: { q: '줄을 더 세우면(각도를 키우면) 수레를 앞으로 끄는 몫은?', ch: ['커진다', '줄어든다', '그대로', '0이 된다'], a: 2 },
    explain: '앞으로 끄는 몫 = F cosθ. 줄을 세울수록 cos이 작아져 앞으로 가는 몫은 줄고, 위로 드는 몫(F sinθ)이 커져요. cos 60° = 0.5.' },
  'speed-accel': { lab: 'graph', ask: '멈춰 있던 수레가 3초 동안 정확히 18 m를 가도록 가속도를 정하세요.',
    target: { key: 's', val: 18, tol: 0.01 }, solve: { key: 'a', val: 4 }, calc: '가속도를 몇 m/s²로 하면 될까요?', unit: 'm/s²',
    guess: { q: '가속도를 두 배로 하면 같은 3초 동안 간 거리는?', ch: ['그대로', '두 배', '네 배', '절반'], a: 2 },
    explain: '간 거리 = 그래프 아래 넓이 = ½ × a × t². 시간이 같으면 거리는 가속도에 비례해요. ½ × 4 × 3² = 18 m.' },
  'stress': { lab: 'bar', set: { d: 20 }, ask: '지름 20 mm 강봉을 당겨, 끊어지기 직전(응력 240~250 MPa)까지 하중을 올리세요. 250 MPa를 넘기면 끊어져요.',
    target: { key: 'sig', lo: 240, hi: 250 }, solve: { key: 'P', val: 77 }, calc: '몇 kN까지 당기면 응력이 약 245 MPa가 될까요?', unit: 'kN',
    guess: { q: '지름을 두 배로 굵게 하면, 같은 하중에서 봉의 응력은?', ch: ['두 배', '절반', '1/4', '그대로'], a: 3 },
    explain: '응력 = 하중 ÷ 단면적. 지름이 두 배면 단면적(πd²/4)은 네 배라 응력은 1/4이에요. 같은 힘에 실은 끊어지고 밧줄은 버티는 이유예요.' },
  'beam-reaction': { lab: 'beam', ask: '길이 4 m 보 위 10 kN 짐을 옮겨, 왼쪽 받침이 7.5 kN을 들게 하세요.',
    target: { key: 'RA', val: 7.5, tol: 0.01 }, solve: { key: 'a', val: 1 }, calc: '짐을 왼쪽 받침에서 몇 m에 두면 될까요?', unit: 'm',
    guess: { q: '짐을 왼쪽 받침 쪽으로 옮기면 왼쪽 받침이 드는 힘은?', ch: ['커진다', '작아진다', '그대로', '0이 된다'], a: 1 },
    explain: '받침이 짐을 나눠 들어요. 오른쪽 받침을 축으로 돌림을 맞추면 R_A × 4 = 10 × (4 − a). 짐이 가까운 쪽이 더 많이 들어요.' },
};

// 현장 관찰 — LAB 장치가 없는 개념의 1단 「느끼기」(학습-장치-설계 ①, 시나리오-대기-작업 B-7).
//  8개 모두 LAB_GOALS가 없는 개념(unit-convert · circle · friction · log-exp · power · pressure · safety-factor · calorimetry)만 수록해 LAB과 역할이 겹치지 않는다.
window.OBSERVES = {
  'unit-convert': { title: '길이는 열 배인데 넓이는 백 배', spot: '외곽 배수로 강변 · 수로 사각 격자망',
    lines: [
      ['상철', '배수로 쇠창살 한 칸이 가로세로 10 cm 정사각형이네. 밀리미터로 바꾸면 10 mm²가 아니라 얼마지?'],
      ['메이리', '잠깐! 길이 1 cm가 10 mm니까 가로도 열 칸, 세로도 열 칸으로 쪼개지잖아!'],
      ['오르페이아', '맞아요! 10 mm × 10 mm = 100 mm²가 되니까, 10 cm 정사각형은 100 mm × 100 mm = 10,000 mm²예요. 넓이는 제곱으로, 부피는 세제곱으로 단위를 바꿔야 해요!']
    ],
    fig: '<rect class="o fill" x="55" y="65" width="110" height="110"/><rect class="o hl" x="225" y="65" width="110" height="110"/><line class="dm" x1="225" y1="120" x2="335" y2="120"/><line class="dm" x1="280" y1="65" x2="280" y2="175"/><text class="tx c" x="110" y="125">1 cm²</text><text class="tx c hl" x="280" y="112">10 × 10</text><text class="lb hl" x="280" y="148">= 100 mm²</text><text class="lb a" x="195" y="218">1 cm = 10 mm → 1 cm² = 100 mm²</text>',
    cap: '넓이 단위 환산 — 길이 배율의 제곱(1 m² = 10⁶ mm²)' },
  'circle': { title: '굵기 두 배, 버티는 면은 네 배', spot: '하층 시장 · 크레인 권양 밧줄 단면',
    lines: [
      ['상철', '만물상 좌판에 놓인 이 두 밧줄, 굵기는 딱 두 배 차이인데 값은 왜 네 배나 부르는 거지?'],
      ['오르페이아', '잘린 단면을 카메라 격자에 맞춰 볼게요! 지름(d)이 두 배로 늘어나면 가로로도 두 배, 세로로도 두 배 넓어져서 단면적은 네 배가 돼요.'],
      ['상철', '아, 반지름 대신 캘리퍼스로 바로 재는 지름 공식 A = πd²/4 니까 제곱으로 뛰는구나.'],
      ['오르페이아', '맞아요! 매달 수 있는 짐 무게도 단면적에 비례하니 네 배까지 버티는 셈이죠.']
    ],
    fig: '<circle class="o" cx="110" cy="130" r="40"/><circle class="o hl" cx="280" cy="130" r="80"/><line class="dm" x1="70" y1="130" x2="150" y2="130"/><line class="dm hl" x1="200" y1="130" x2="360" y2="130"/><text class="tx c" x="110" y="122">d</text><text class="tx c hl" x="280" y="122">2d</text><text class="lb" x="110" y="200">A</text><text class="lb hl" x="280" y="238">4A</text>',
    cap: 'A = πd²/4 — 지름이 2배가 되면 단면적은 2² = 4배' },
  'friction': { title: '짓누를수록 단단히 붙잡는다', spot: '길드 거리 하역장 · 석재 화물 상자',
    lines: [
      ['상철', '빈 나무 상자는 발끝으로 툭 차도 미끄러지더니, 성벽 보수용 돌덩이를 채우니까 어른 둘이 밀어도 꿈쩍을 안 하네.'],
      ['오르페이아', '돌 무게만큼 바닥이 상자를 떠받치는 수직항력(N)이 커져서 그래요. 거친 돌바닥의 미세한 톱니들이 그 힘만큼 깊숙이 맞물리거든요.'],
      ['오르페이아', '바닥 거칠기 비율인 마찰계수(μ)에 누르는 힘(N)을 곱한 F = μN 만큼을 넘겨야 비로소 상자가 움직이기 시작해요!']
    ],
    fig: '<rect class="o h" x="40" y="200" width="320" height="18"/><rect class="o fill" x="130" y="120" width="120" height="80"/><line class="a" x1="190" y1="60" x2="190" y2="116" marker-end="url(#obA)"/><text class="lb a" x="214" y="84" text-anchor="start">N (누르는 힘)</text><line class="a" x1="80" y1="160" x2="126" y2="160" marker-end="url(#obA)"/><text class="lb a" x="60" y="150">P</text><line class="b" x1="250" y1="200" x2="200" y2="200" marker-end="url(#obAb)" style="transform:translateY(-6px)"/><text class="lb b" x="300" y="186">F = μN</text>',
    cap: '마찰력 F = μN — 접촉면 거칠기(μ)와 수직으로 누르는 힘(N)의 곱' },
  'log-exp': { title: '뜨거울 땐 가파르게, 미지근할 땐 느긋하게', spot: '하숙집 다락 책상 · 밀리의 약초 찻잔',
    lines: [
      ['오르페이아', '밀리 씨가 내어 주신 찻잔 온도를 1분 간격으로 찍어 봤어요. 처음 김이 펄펄 날 땐 1분에 10도씩 뚝뚝 식더니……'],
      ['상철', '방 공기랑 비슷해지니까 이젠 5분이 지나도 거의 안 식네.'],
      ['오르페이아', '맞아요! 방 온도와의 차이(ΔT)에 비례해서 열이 빠져나가니까 매 구간 같은 비율로 줄어드는 지수 곡선을 그려요. 나중에 냉각 시간이나 벨트 장력비를 읽을 때도 꼭 쓰이는 모양이에요!']
    ],
    fig: '<line class="o" x1="50" y1="220" x2="370" y2="220"/><line class="o" x1="50" y1="220" x2="50" y2="30"/><line class="c" x1="50" y1="190" x2="370" y2="190"/><text class="tx" x="300" y="184">방 온도</text><path class="o hl" d="M50 50 C 110 140, 180 175, 370 188" style="stroke-width:2.5"/><text class="tx" x="58" y="44">T</text><text class="tx" x="356" y="238">시간</text>',
    cap: '남은 온도 차이에 비례해 식는다 — 같은 비율로 줄어드는 지수·로그 변화' },
  'power': { title: '같은 돌을 들어도 빨리 올릴수록 숨이 차다', spot: '성벽 보수 현장 · 수동 권양 도르래',
    lines: [
      ['상철', '똑같은 성벽 돌덩이를 2층 비계까지 올리는데, 천천히 감을 땐 할 만하더니 두 배 빠르게 감으니까 팔이 터질 것 같네.'],
      ['오르페이아', '해낸 일(W = Fs)의 총량은 같아도, 1초마다 쏟아붓는 동력(P = W/t = Fv)이 두 배로 커졌기 때문이에요!'],
      ['메이리', '그래서 마도 기관이나 수동 발전기도 얼마나 큰 힘으로 얼마나 빨리 돌리느냐가 곧 출력 와트(W)가 되는 거지!']
    ],
    fig: '<rect class="o fill" x="72" y="145" width="76" height="56"/><rect class="o hl" x="252" y="75" width="76" height="56"/><line class="a" x1="110" y1="140" x2="110" y2="96" marker-end="url(#obA)"/><line class="a" x1="290" y1="72" x2="290" y2="26" marker-end="url(#obA)"/><text class="lb" x="110" y="224">느린 속도 v → P</text><text class="lb hl" x="290" y="160">빠른 2v → 2P</text><text class="lb a" x="200" y="244">동력 P = W/t = Fv [W = J/s]</text>',
    cap: '동력 P = W/t = Fv — 단위 시간당 하는 일의 빠르기' },
  'pressure': { title: '같은 마차인데 왜 좁은 바퀴만 돌바닥을 깨나', spot: '대성문 광장 · 귀족 마차 쇠바퀴 자국',
    lines: [
      ['상철', '짐마차보다 가벼운 귀족 마차가 지나갔는데도 성문 앞 화강암 판석에 깊은 홈이 패여 있네.'],
      ['오르페이아', '장식용 쇠바퀴 폭이 칼날처럼 좁아서 바닥에 닿는 면적(A)이 아주 작기 때문이에요!'],
      ['오르페이아', '누르는 힘(F)이 같아도 면적(A)으로 나눈 압력 P = F/A 가 치솟으면 돌바닥도 견디지 못하고 깨져 나가요.']
    ],
    fig: '<rect class="o h" x="40" y="200" width="320" height="22"/><rect class="o fill" x="78" y="108" width="96" height="92"/><rect class="o hl" x="268" y="108" width="24" height="92"/><line class="a" x1="126" y1="54" x2="126" y2="104" marker-end="url(#obA)"/><line class="a" x1="280" y1="54" x2="280" y2="104" marker-end="url(#obA)"/><text class="lb" x="126" y="160">넓은 A</text><text class="lb hl" x="280" y="242">좁은 A → 고압 P = F/A</text>',
    cap: '압력 P = F/A — 같은 힘이라도 닿는 면적이 좁을수록 압력이 집중된다' },
  'safety-factor': { title: '부러질 한계에서 몇 배의 여유를 남겨 두나', spot: '성채 지하 연병장 · 권양기 쇠사슬 하중 명판',
    lines: [
      ['상철', '권양기 쇠사슬 명판에 파단강도는 600 MPa이라 적혀 있는데, 실제 사용 한계인 허용응력은 150 MPa로 묶어 놨네.'],
      ['오르페이아', '갑작스러운 충격이나 미세한 흠집에도 사슬이 끊어지지 않도록 안전율 S = 4 만큼 여유를 둔 거예요!'],
      ['상철', '결국 허용응력(σa)은 재료의 기준강도를 안전율(S)로 나눈 값이구나. 목숨이 달린 승강기일수록 이 여유 배수를 넉넉히 잡아야겠어.']
    ],
    fig: '<rect class="o fill" x="55" y="70" width="290" height="44" rx="6"/><rect class="o hl" x="55" y="146" width="72.5" height="44" rx="6"/><text class="tx c" x="200" y="98">기준 강도 σu = 600 MPa</text><text class="lb hl" x="195" y="174">허용응력 σa = σu / S (안전율 S = 4)</text><text class="lb a" x="200" y="228">남은 세 칸은 예측 못 한 충격을 버티는 안전 여유</text>',
    cap: '허용응력 σa = 기준강도 / 안전율(S) — 파괴 한계보다 여유를 두고 쓴다' },
  'calorimetry': { title: '펄펄 끓는 원수 한 바가지와 찬물의 중간점', spot: '제3구역 황실 증기탕 · 냉온수 혼합 수조',
    lines: [
      ['상철', '증기탕 지배인 아저씨가 뜨거운 원수랑 찬 지하수를 정확히 반반 섞으니까 손님들이 딱 좋다고 들어가네.'],
      ['오르페이아', '뜨거운 물이 잃은 열량 Q = mc(T₁ − Tm) 이 찬물이 얻은 열량 mc(Tm − T₂) 과 정확히 같아지는 지점에서 혼합 온도가 정해지거든요!'],
      ['오르페이아', '같은 물끼리는 비열(c)이 같지만, 달군 쇠뭉치를 물에 담글 땐 물의 비열이 훨씬 커서 물 온도는 조금밖에 안 오른답니다!']
    ],
    fig: '<rect class="o hl" x="48" y="72" width="90" height="110" rx="8"/><rect class="o fill" x="262" y="72" width="90" height="110" rx="8"/><line class="a" x1="142" y1="126" x2="186" y2="126" marker-end="url(#obA)"/><line class="b" x1="258" y1="126" x2="214" y2="126" marker-end="url(#obAb)"/><text class="tx c hl" x="93" y="124">고온 T₁</text><text class="tx c" x="307" y="124">저온 T₂</text><text class="lb a" x="200" y="110">열 이동 Q</text><text class="lb hl" x="200" y="222">고온이 잃은 열 = 저온이 얻은 열 (Q = mcΔT)</text>',
    cap: '열량 보존 — m₁c₁(T₁ − Tm) = m₂c₂(Tm − T₂)' },
};

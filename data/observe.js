// 현장 관찰 — LAB 장치가 없는 개념의 1단 「느끼기」(학습-장치-설계 ①). 맵 이벤트 {kind:'observe', concept} · 명령 ['observe', 개념].
//  조사하면 오르페이아가 폰 카메라로 비추고(분석 연출), 짧은 장면(3~6줄) + 현상 도식 한 장을 「현상 기록」에 남긴다(records.observe).
//  {title:현상 이름, spot:카메라가 잡은 것(분석 꼬리표), lines:[[이름, 대사]…], fig:도식 SVG 속(viewBox 0 0 400 260, 클래스는 LAB 그림과 같음), cap:도식 설명}
//  지금 세 개는 엔진 시험용 문장 — 이야기 맵을 쓸 때 장소에 맞게 다시 쓴다.
window.OBSERVES = {
  'circle': { title: '굵기 두 배, 넓이 네 배', spot: '밧줄 단면 · 지름 비교',
    lines: [['상철', '이 굵은 밧줄, 가는 거보다 딱 두 배 굵어 보이는데.'], ['오르페이아', '잘린 끝을 비춰 볼게요. 지름은 두 배인데, 단면 넓이는 네 배예요.'],
      ['상철', '두 배가 아니라 네 배?'], ['오르페이아', '원 넓이는 πd²/4라서 지름이 제곱으로 들어가요. 굵기를 두 배로 하면 버티는 면이 네 배가 돼요.']],
    fig: '<circle class="o" cx="110" cy="130" r="40"/><circle class="o hl" cx="280" cy="130" r="80"/><line class="dm" x1="70" y1="130" x2="150" y2="130"/><line class="dm hl" x1="200" y1="130" x2="360" y2="130"/><text class="tx c" x="110" y="122">d</text><text class="tx c hl" x="280" y="122">2d</text><text class="lb" x="110" y="200">A</text><text class="lb hl" x="280" y="238">4A</text>',
    cap: 'A = πd²/4 — 지름이 두 배면 넓이는 2² = 4배' },
  'friction': { title: '누를수록 붙잡는다', spot: '나무 상자 · 바닥 접촉면',
    lines: [['상철', '빈 상자는 쑥 밀리는데, 짐을 채우니까 꿈쩍도 안 하네.'], ['오르페이아', '바닥을 짓누르는 힘이 커져서 그래요. 바닥이 붙잡는 힘, 마찰력도 같이 커져요.'],
      ['오르페이아', '마찰력은 누르는 힘에 비례해요. 그 비율이 마찰계수 μ — 바닥과 상자가 얼마나 끈적한지예요.']],
    fig: '<rect class="o h" x="40" y="200" width="320" height="18"/><rect class="o fill" x="130" y="120" width="120" height="80"/><line class="a" x1="190" y1="60" x2="190" y2="116" marker-end="url(#obA)"/><text class="lb a" x="214" y="84" text-anchor="start">N (누르는 힘)</text><line class="a" x1="80" y1="160" x2="126" y2="160" marker-end="url(#obA)"/><text class="lb a" x="60" y="150">P</text><line class="b" x1="250" y1="200" x2="200" y2="200" marker-end="url(#obAb)" style="transform:translateY(-6px)"/><text class="lb b" x="300" y="186">F = μN</text>',
    cap: '마찰력 F = μN — 누르는 힘 N에 비례' },
  'log-exp': { title: '처음엔 빨리, 나중엔 천천히', spot: '찻잔 · 표면 온도 기록',
    lines: [['오르페이아', '찻잔 온도를 1분마다 재 볼게요. 처음엔 몇 도씩 뚝뚝 떨어지는데……'], ['상철', '나중엔 거의 안 식네.'],
      ['오르페이아', '방 온도와의 차이가 일정한 비율로 줄어서 그래요. 「매번 같은 비율로 줄어드는」 변화를 다루는 도구가 지수와 로그예요.']],
    fig: '<line class="o" x1="50" y1="220" x2="370" y2="220"/><line class="o" x1="50" y1="220" x2="50" y2="30"/><line class="c" x1="50" y1="190" x2="370" y2="190"/><text class="tx" x="300" y="184">방 온도</text><path class="o hl" d="M50 50 C 110 140, 180 175, 370 188" style="stroke-width:2.5"/><text class="tx" x="58" y="44">T</text><text class="tx" x="356" y="238">시간</text>',
    cap: '온도 차이가 같은 비율로 줄어든다 — 지수 함수의 모양' },
};

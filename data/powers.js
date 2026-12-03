// 율령의 힘 — 필드 능력(메트로바니아식 진행, 2026.12.03 주인님 지정: 「새 율령 포획으로 율령과 관련된 힘을 사용해 방해물을 없애는 힘이나
//  새로운 이동 스킬 해금으로 신규 지역 이동, 마을에 빠른 이동 포탈」). 엔진은 engine/powers.js · engine/side.js, 설계 docs/엔진-설계.md §12.
//  id    : 세이브·맵 데이터에 남는다(바꾸지 않는다)
//  from  : 이 힘을 주는 율령(data/party.js id) — 그 율령이 파티에 들어오면(계약) 쓸 수 있다. 플래그 'pow_<id>'로도 줄 수 있다.
//  kind  : 'clear'(방해물 치우기 — 맵의 gates[].need) · 'move'(이동 스킬 — 엔진이 몸놀림을 바꾼다) · 'sense'(숨은 발판·사다리를 보이게)
//  look  : clear 힘이 치우는 방해물 모양(맵 gates[].look 기본값) — 엔진이 도형으로 그린다(그림이 생기면 그리는 함수만 바꾼다)
//  key   : 이동 스킬 조작 안내
//  힘은 필드를 여는 열쇠일 뿐이다 — 전투의 풀이를 대신하지 않는다. 이름·짝지은 율령은 스토리 확정 전 초안(율령 설정이 바뀌면 from만 옮긴다).
window.POWERS = {
  gauge:   { name: '눈금 투시', from: 'rul01', kind: 'sense', icon: '✶',
             desc: '메이리의 눈금으로 공간을 재면 눈에 안 보이던 발판·사다리가 드러난다.' },
  shatter: { name: '응력 집중', from: 'c04', kind: 'clear', look: 'crack', icon: '◆',
             desc: '테사가 금 간 곳에 힘을 모아 응력을 한 점에 몰아준다. 금 간 벽·바위를 부순다.' },
  torque:  { name: '비틀림 토크', from: 'c05', kind: 'clear', look: 'valve', icon: '⟳',
             desc: '토르카가 녹슨 밸브 핸들과 톱니를 비틀어 돌린다. 굳게 닫힌 수문·셔터가 열린다.' },
  glide:   { name: '활공', from: 'c06', kind: 'move', icon: '⌒', key: '공중에서 Space 누르고 있기',
             desc: '필리아의 돌날개가 몸을 받쳐 천천히 내려앉는다. 넓은 틈을 건넌다.' },
  melt:    { name: '열팽창', from: 'c07', kind: 'clear', look: 'ice', icon: '▲',
             desc: '칼로리의 열기로 얼음·굳은 쇳물·얼어붙은 볼트를 녹여 푼다.' },
  updraft: { name: '상승 기류', from: 'c08', kind: 'move', icon: '⇑', key: '공중에서 한 번 더 Space',
             desc: '엔트로의 불길이 데운 공기가 위로 밀어 올린다. 공중에서 한 번 더 뛴다.' },
  buoy:    { name: '부력', from: 'c10', kind: 'move', icon: '≈', key: '물속에서 ↑↓',
             desc: '메르가 몸이 밀어낸 물만큼 떠오르게 해 준다. 깊은 물속을 헤엄쳐 다닌다.' },
  jet:     { name: '분류 돌진', from: 'c11', kind: 'move', icon: '»', key: 'X',
             desc: '베르나가 좁은 관으로 물을 뿜어 몸을 앞으로 쏘아 보낸다. 짧게 돌진한다.' },
  leap:    { name: '도약', from: 'c17', kind: 'move', icon: '⤒', key: '(점프가 높아진다)',
             desc: '자이라의 날갯짓이 디딤발을 받쳐 준다. 훨씬 높이 뛴다.' },
};

// 횡스크롤 필드 시험 거리(엔진 시험장 — 이야기 맵이 아니다). 형식은 engine/side.js 머리말·docs/엔진-설계.md §11.
window.MAPS = window.MAPS || {};
window.MAPS['side-plaza'] = { id: 'side-plaza', side: true, name: '시험 거리 · 시장 골목', bgm: 'bgm_outing',
  w: 44, h: 10, ground: 9, bg: ['bg_arcadia_market'],
  plats: [[19, 6.6, 4], [25, 4.8, 4], [36, 6.4, 3]],
  blocks: [[30, 7.6, 2, 1.4]],
  ladders: [[28.5, 4.8, 9]],
  secret: { plats: [[31.6, 3.2, 2.6]] },   // 눈금 투시(gauge)로 보이는 발판 — 위에 상자
  exits: { left: ['test-town', 12, 8, 'down'], right: ['side-canal', 1, 9, 'right'] },
  events: [
    { id: 'save', kind: 'save', x: 3 },
    { id: 'sign', kind: 'sign', x: 5.5, run: [['msg', '안내판', '← → 걷기 · Shift 달리기 · Space 점프 · ↑ 문·사다리 · Z 조사.'], ['msg', '안내판', '몬스터 등 뒤에서 Z로 공구를 휘두르면 선제공격으로 전투가 시작돼요. 그냥 닿으면 보통 시작.']] },
    { id: 'lina', kind: 'npc', x: 8.5, name: '리나', run: [['msg', '리나|smile', '새 거리 어때요? 골목이 옆으로 길게 이어져서, 위층 발판이랑 사다리로 숨은 곳을 찾을 수 있어요.']] },
    { id: 'house', kind: 'door', x: 12, name: '서고', run: [['go', 'test-house', 5, 7, 'up']] },
    { id: 'rune', kind: 'rune', x: 15, concept: 'stress' },
    { id: 'lab', kind: 'lab', x: 17, concept: 'stress' },
    { id: 'chest', kind: 'chest', x: 26, y: 4.8, once: 1, run: [['msg', '', '발판 위 상자 — 위층으로 올라와야 닿는 곳이다.'], ['money', 30]] },
    { id: 'chest2', kind: 'chest', x: 32.9, y: 3.2, once: 1, run: [['msg', '', '눈금으로 재어야 보이는 발판 위 상자다.'], ['money', 50]] },
    { id: 'portal', kind: 'portal', x: 39.4, name: '시험 포탈 · 골목' },
    { id: 'gate', kind: 'sign', x: 41, run: [['msg', '안내판', '오른쪽 끝으로 계속 걸어가면 운하 아래 수로로 이어져요.']] },
  ],
  monsters: [
    { id: 'm1', pool: { parts: ['0-1'], n: [1, 2] }, x: 21, move: 'patrol', r: 2.5 },
    { id: 'm2', pool: { parts: ['0-1'], n: [1, 2] }, x: 23, move: 'patrol', r: 2 },
    { id: 'm3', pool: { parts: ['0-1'], n: [1, 3] }, x: 33, y: 5.2, move: 'fly', r: 3 },
    { id: 'm4', pool: { concepts: ['unit-convert'], n: [1, 2] }, x: 38, y: 6.4, move: 'patrol', r: 1.2 },
  ] };
window.MAPS['side-canal'] = { id: 'side-canal', side: true, name: '시험 거리 · 운하 아래 수로', bgm: 'bgm_tension',
  w: 34, h: 10, ground: 9, bg: ['bg_arcadia_canal'], look: { floor: '#1d3346', trim: '#7fb6c9' },
  plats: [[9, 6.4, 3], [14, 5, 3], [22, 6.2, 4]],
  ladders: [[18, 5, 9]],
  water: [[19.4, 7.4, 2.6, 1.6]],           // 깊은 물 — 부력(buoy)으로 헤엄
  gates: [{ id: 'crack', x: 27.6, w: 1, h: 3, need: 'shatter' }],   // 금 간 벽 — 응력 집중으로 부숨
  exits: { left: ['side-plaza', 43, 9, 'left'] },
  events: [
    { id: 'save', kind: 'save', x: 30 },
    { id: 'portal', kind: 'portal', x: 32.2, name: '시험 포탈 · 수로' },
    { id: 'obs', kind: 'observe', x: 6, concept: 'friction' },
  ],
  monsters: [
    { id: 'h1', pool: { parts: ['0-1'], n: [1, 2] }, x: 12, y: 3.2, move: 'hang' },
    { id: 'c1', pool: { parts: ['0-1'], n: [2, 3] }, x: 25, move: 'chase', r: 5 },
    { id: 'f1', pool: { parts: ['0-1'], n: [1, 2] }, x: 16, y: 3.6, move: 'fly', r: 2.5 },
  ] };

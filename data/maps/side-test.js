// 엔진 시험장 — 횡스크롤 도트 맵(2026.12.04 주인님: 「폐기할 탑뷰 시험 맵으로는 실제 느낌이 안 온다 — 시험 맵도 횡스크롤로, 탑뷰 맵은 삭제」).
//  이야기 맵이 아니다(대사는 시험용). 이야기 맵(arcadia·arcadia-metro)과 같은 도트 그림·높이(7칸, 바닥 6)로 지어 실제 플레이 느낌으로 엔진을 본다.
//  잇기: 응력 수련장 ← 시험 광장(시작·세이브) → 시험 들판 → 운하 아래 수로 · 광장의 집 문 → 시험 서고(실내).
//  형식은 engine/side.js 머리말·docs/엔진-설계.md §11. 명령·조건은 엔진-설계 §2·§4.
window.MAPS = window.MAPS || {};
window.MAPS._start = { map: 'side-plaza', x: 4, y: 6, dir: 'right', cards: ['*'], lv: 30, engrave: ['0-1'] };   // 처음부터 연습용 마도서(모든 카드)·파티 Lv30·0-1 각인

(function () {
  const M = window.MAPS;
  const D1 = { bg: ['pxl_town_far'], bgNight: ['pxl_town_dusk'], floor: 'pxg_cobble' };
  const D2 = { bg: ['pxl_steel_far'], bgNight: ['pxl_steel_night'], floor: 'pxg_steel_grate' };

  // ── 시험 광장 · 길드 거리 — 시작점. 길드 접수원·폰 속 오르페이아·생활·갱도(던전)·의뢰·공방 상점·발판/사다리/숨은 발판·포탈
  M['side-plaza'] = { id: 'side-plaza', side: true, pixel: true, name: '시험 광장 · 길드 거리', bgm: 'bgm_daily',
    w: 50, h: 7, ground: 6, ...D1,
    props: [['pxb_lamp', 1.8], ['pxb_guild', 9.4], ['pxb_house', 16], ['pxb_lamp', 19.4], ['pxb_stall', 23.2], ['pxb_tiger_smithy', 30.6], ['pxb_lamp', 35],
      ['pxb_crates', 38.4], ['pxb_lamp', 44], ['pxb_gate_arch', 47.6]],
    plats: [[36.4, 3.6, 4]],
    ladders: [[40, 3.6, 6]],
    secret: { plats: [[41.6, 2.2, 2.6]] },   // 눈금 투시(gauge)로 보이는 발판 — 위에 상자
    exits: { left: ['side-yard', 38.8, 6, 'left'], right: ['side-field', 1.2, 6, 'right'] },
    events: [
      { id: 'save', kind: 'save', x: 3.6 },
      { id: 'sign', kind: 'sign', x: 5.4, run: [['msg', '안내판', '← → 걷기 · Shift 달리기 · Space 점프 · ↑ 문·사다리 · Z 조사 · Esc 폰.'], ['msg', '안내판', '왼쪽 → 응력 수련장 · 오른쪽 → 시험 들판(몬스터·보스·결전) · 집 문 → 시험 서고(LAB·관찰·마도서 상자).']] },
      { id: 'clerk', kind: 'npc', x: 8.2, name: '길드 접수원', color: '#7a4fa5', run: [
        ['msg', '길드 접수원', '어서 오세요, 모험가님. 지금 랭크는 {rank}예요.'],
        ['choice', [
          ['랭크는 어떻게 올라요?', [['msg', '길드 접수원', '처음 쓰러뜨린 몬스터의 레벨만큼 점수가 쌓여요. 한 번도 안 틀리고 이기면 1.5배!']]],
          ['게임 오버가 되면?', [['msg', '길드 접수원', '가장 최근 저장으로 돌아가요. 그래도 풀이 기록이랑 도감은 남으니 걱정 마세요.']]],
          ['괜찮아요', []]], '길드 접수원', '궁금한 게 있으세요?']] },
      { id: 'mage', kind: 'npc', x: 11.6, name: '오르페이아(폰)', sprite: 'npc_mage', color: '#3aa0a0', run: [['vn', 'test-orpheia', 'start'], ['if', 'orpTalk', [['msg', '', '폰 화면이 작게 반짝였다.']]]] },
      { id: 'house', kind: 'door', x: 16, name: '시험 서고', run: [['go', 'side-house', 2.4, 6.4, 'right']] },
      { id: 'life-sign', kind: 'sign', x: 19.4, name: '생활 표지판', run: [['choice', [['하루 칸 넘기기', [['time']]], ['잠자기', [['sleep']]], ['복습 의뢰판', [['review']]], ['어울리기', [['hangout']]], ['시험 공방 짓기', [['build', 'test-forge']]], ['축 깎기(공방 제작)', [['craft', 'c-shaft']]], ['그만둔다', []]], '생활 표지판', '무엇을 시험할까?']] },
      { id: 'q-giver', kind: 'npc', x: 22, name: '저울 가게 주인', sprite: 'merchant', color: '#4f8a5a', run: [['offer', 'q-test-1']] },
      { id: 'q-board', kind: 'sign', x: 25.6, name: '의뢰 게시판', img: 'pxf_noticeboard', run: [['qboard', 'test']] },
      { id: 'smith', kind: 'npc', x: 28.4, name: '공방 주인', sprite: 'npc_worker', color: '#a8742e', run: [['msg', '공방 주인', '공구든 법구든, 전술 카드든. 돈만 있으면 뭐든 맞춰 주지.'], ['shop', 'test']] },
      { id: 'dg-sign', kind: 'sign', x: 33.4, name: '갱도 표지판', run: [['msg', '갱도 표지판', '「시험 갱도 — 갈림길이 많으니 조심」'], ['choice', [['들어간다', [['dungeon', 'test-dg']]], ['그만둔다', []]], '', '갱도로 들어갈까?']] },
      { id: 'chest', kind: 'chest', x: 37.4, y: 3.6, once: 1, run: [['msg', '', '발판 위 상자 — 사다리로 올라와야 닿는 곳이다.'], ['money', 30]] },
      { id: 'chest2', kind: 'chest', x: 42.9, y: 2.2, once: 1, run: [['msg', '', '눈금으로 재어야 보이는 발판 위 상자다.'], ['money', 50]] },
      { id: 'portal', kind: 'portal', x: 45.6, name: '시험 포탈 · 광장' },
    ],
    monsters: [] };

  // ── 시험 서고(실내) — 연습용 마도서 상자 · 현장 장치(LAB) 6 · 현장 관찰 3
  M['side-house'] = { id: 'side-house', side: true, pixel: true, name: '시험 광장 · 서고', bgm: 'bgm_daily',
    w: 26, h: 9, ground: 8, view: 300, wall: 'pxl_guild_wall', look: { floor: '#2e2418', ceil: '#1c160e', under: '#1a120a' },
    props: [['pxf_door', 1.4], ['pxf_bookshelf_tall', 4.4], ['pxf_walllamp', 6.6, 4.6], ['pxf_desk', 9], ['pxf_bookshelf_tall', 13.4], ['pxf_walllamp', 15.8, 4.6], ['pxf_table', 18.4], ['pxf_bookshelf_tall', 22.6]],
    plats: [[15, 4.8, 9]], ladders: [[14.6, 4.8, 8]],
    events: [
      { id: 'out', kind: 'door', x: 1.4, name: '광장으로', run: [['go', 'side-plaza', 16, 6, 'right']] },
      { id: 'chest', kind: 'chest', x: 9, once: true, run: [['msg', '', '책상 밑 상자에 두툼한 연습용 마도서가 들어 있다.'], ['card', '*'], ['msg', '', '이제 들판의 술식 장벽도 깰 수 있다. 폰(Esc) → 마도서에서 볼 수 있어요.']] },
      // 현장 장치 6종 — 조사하면 LAB(예측 → 실험 → 정리)
      { id: 'lab1', kind: 'lab', x: 3, concept: 'mass-weight' }, { id: 'lab2', kind: 'lab', x: 6.2, concept: 'moment' },
      { id: 'lab3', kind: 'lab', x: 11.2, concept: 'force-resolve' }, { id: 'lab4', kind: 'lab', x: 16.4, concept: 'speed-accel' },
      { id: 'lab5', kind: 'lab', x: 20.4, concept: 'stress' }, { id: 'lab6', kind: 'lab', x: 24.4, concept: 'beam-reaction' },
      // 현장 관찰 셋 — 위층(사다리)에 하나
      { id: 'ob1', kind: 'observe', x: 7.8, concept: 'circle' }, { id: 'ob2', kind: 'observe', x: 18.4, concept: 'friction' }, { id: 'ob3', kind: 'observe', x: 21, y: 4.8, concept: 'log-exp' },
      { id: 'shelf', kind: 'sign', x: 13.4, text: '「공학은 영창이다 — 맞는 식, 맞는 값, 맞는 단위.」 책등에 그렇게 적혀 있다.' },
    ],
    monsters: [] };

  // ── 시험 들판 · 성 밖 들길 — 잡몹 무리·네임드(쫓아옴)·OX 몬스터·보스·율령 결전(c04) 결계
  M['side-field'] = { id: 'side-field', side: true, pixel: true, name: '시험 들판 · 성 밖 들길', bgm: 'bgm_outing',
    w: 64, h: 7, ground: 6, bg: ['pxl_canal_far'], bgNight: ['pxl_canal_night'], floor: 'pxg_canal_brick',
    props: [['pxb_lamp', 2.4], ['pxf_boulder', 14.2], ['pxb_crates', 26], ['pxf_boulder', 40.4], ['pxb_lamp', 48], ['pxf_boulder', 55]],
    plats: [[17, 4, 4], [22.4, 2.6, 3], [43, 4, 4]],
    exits: { left: ['side-plaza', 48.8, 6, 'left'], right: ['side-canal', 1.2, 7, 'right'] },
    events: [
      { id: 'sign', kind: 'sign', x: 4, run: [['msg', '표지판', '이 앞 몬스터 출몰. 머리 위 숫자가 레벨, 🔒는 마도서에 맞는 카드가 없다는 뜻.'], ['msg', '표지판', '삼각형은 네임드, 뿔 달린 큰 놈은 보스(술식 장벽 + 결정타). 등 뒤에서 Z로 치면 선제공격.']] },
      { id: 'save', kind: 'save', x: 46.6 },
      { id: 'duel', kind: 'sign', x: 61.4, name: '결계의 문', img: 'pxm_seal', run: [['msg', '', '빛나는 결계 너머에서 갑주 두른 그림자가 이쪽을 내려다본다.'], ['duel', 'c04', [['msg', '', '결계가 걷혔다. 문 너머가 고요하다.']], []]] },
    ],
    monsters: [
      { id: 'm1', pool: { parts: ['0-1'], n: [1, 3] }, x: 9, move: 'patrol', r: 2.5 },
      { id: 'm2', pool: { parts: ['0-1'], n: [1, 2] }, x: 12, move: 'patrol', r: 2 },
      { id: 'm3', pool: { parts: ['0-1'], n: [2, 3] }, x: 19, y: 4, move: 'patrol', r: 1.4 },
      { id: 'm4', pool: { concepts: ['unit-convert'], n: [1, 2] }, x: 23.4, y: 1.2, move: 'fly', r: 3 },
      { id: 'm5', pool: { concepts: ['unit-prefix'], n: [1, 3] }, x: 30, move: 'patrol', r: 2.5 },
      { id: 'n1', q: 'P1-1', x: 35.5, move: 'chase', r: 4 },
      { id: 'ox', q: '연습-494', x: 44.8, y: 4, move: 'still' },
      { id: 'boss', q: '2024-1-1', x: 56.6, move: 'still' },
    ] };

  // ── 응력 수련장 — 개념 하나(응력)를 판서 → 각인 → 사냥 → 던전 입구(광산 감독)까지
  M['side-yard'] = { id: 'side-yard', side: true, pixel: true, name: '응력 수련장', bgm: 'bgm_outing',
    w: 40, h: 7, ground: 6, ...D2,
    props: [['pxb_lamp', 2], ['pxf_crane', 20.6], ['pxf_minecart', 30.2], ['pxb_lamp', 34]],
    exits: { right: ['side-plaza', 1.2, 6, 'right'] },
    events: [
      { id: 'sign', kind: 'sign', x: 36.6, run: [['msg', '표지판', '응력 수련장. 칠판에서 판서를 읽고, 각인대에서 카드를 새기면 응력 종족이 나타난다.'], ['msg', '표지판', '갱도 입구의 감독은 응력 종족을 세 마리 잡아야 길을 비켜 준다.']] },
      { id: 'save', kind: 'save', x: 33 },
      { id: 'board', kind: 'sign', x: 28, name: '칠판', img: 'pxf_blackboard', run: [['note', 'stress']] },
      { id: 'rune', kind: 'rune', x: 25.6, concept: 'stress' },
      { id: 'lab', kind: 'lab', x: 23.2, concept: 'stress' },
      // 던전 입구 — 광산 감독이 길을 막고, 주인공이 응력을 다룰 줄 아는지 보고 비켜 준다(학습-장치-설계 ③). 시험장용 대사.
      { id: 'gate', kind: 'npc', x: 3.6, name: '광산 감독', sprite: 'npc_guard', color: '#6a5a3a', run: [
        ['if', 'quest:mine-open', [['msg', '광산 감독', '조심해서 다녀오쇼. 갱도 버팀목이 버티는지 봐 주는 것까지가 일이오.'], ['battle', '2025-3-18', 1], ['if', 'beat:2025-3-18', [['loot', 'stress']]]],
         [['if', '!engraved:stress', [['msg', '광산 감독', '갱도 안 버팀목이 하중에 못 이겨 우는 소리를 내오. 그걸 모르는 사람은 못 들여보내.'], ['msg', '오르페이아', '응력 말이에요, 주인님. 각인대에서 식부터 새기고 와요.']],
           [['if', '!hunt:stress>=3', [['msg', '광산 감독', '식은 안다 이거지? 그럼 밖에서 날뛰는 놈들부터 좀 잡아 보쇼. 셋이면 믿어 주지.']],
             [['msg', '광산 감독', '…좋소. 손이 확실하구먼. 갱도 열쇠요.'], ['quest', 'mine-open'], ['msg', '', '광산 감독이 길을 비켜 주었다.']]]]]]]] },
    ],
    monsters: [
      { id: 'n1', pool: { concepts: ['stress'], n: [1, 2] }, x: 9, move: 'patrol', r: 2 },
      { id: 'n2', pool: { concepts: ['stress'], n: [1, 2] }, x: 13.4, move: 'patrol', r: 2 },
      { id: 'n3', pool: { concepts: ['stress'], n: [1, 3] }, x: 17.6, move: 'patrol', r: 2 },
    ] };

  // ── 운하 아래 수로 — 율령의 힘 시험: 깊은 물(부력) · 금 간 벽(응력 집중) · 매달린·쫓는·나는 몬스터 · 포탈
  M['side-canal'] = { id: 'side-canal', side: true, pixel: true, name: '시험 들판 · 운하 아래 수로', bgm: 'bgm_tension',
    w: 34, h: 8, ground: 7, bg: ['pxl_sluice_far'], floor: 'pxg_sewer_stone',
    plats: [[9, 4.4, 3], [14, 3, 3], [22, 4.2, 4]],
    ladders: [[18, 3, 7]],
    water: [[19.4, 5.4, 2.6, 1.6]],           // 깊은 물 — 부력(buoy)으로 헤엄
    gates: [{ id: 'crack', x: 27.3, h: 3, need: 'shatter' }],   // 금 간 벽 — 응력 집중으로 부숨
    exits: { left: ['side-field', 62.8, 6, 'left'] },
    events: [
      { id: 'save', kind: 'save', x: 30 },
      { id: 'portal', kind: 'portal', x: 32.2, name: '시험 포탈 · 수로' },
      { id: 'obs', kind: 'observe', x: 6, concept: 'friction' },
    ],
    monsters: [
      { id: 'h1', pool: { parts: ['0-1'], n: [1, 2] }, x: 12, y: 1.4, move: 'hang' },
      { id: 'c1', pool: { parts: ['0-1'], n: [2, 3] }, x: 25, move: 'chase', r: 5 },
      { id: 'f1', pool: { parts: ['0-1'], n: [1, 2] }, x: 16, y: 1.6, move: 'fly', r: 2.5 },
    ] };
})();

// 엔진 시험장 맵 — 스토리 확정 전에 엔진(필드·월드맵·전투·VN 전환·세이브 포인트)을 돌려 보는 곳. 이야기 맵이 아니다.
// 형식(docs/엔진-설계.md §2):
//  MAPS[id] = {name, bgm?, tiles:[한 줄 = 문자열, 길이 모두 같게], legend?:{글자:타일}, onEnter?:[명령…],
//              events:[{id, kind:'npc'|'sign'|'save'|'chest'|'door'|'trigger', x, y, name?, color?, face?, text?, run?:[명령…], cond?, once?}],
//              monsters:[{id, q:'문항 키' | pool:{concepts|parts, lv?, n?}(종족 풀 — engine/encounter.js), x, y, move:'wander'|'still'|'chase', r?, cond?}]}
//  타일 글자: . 흙길 , 풀밭 ; 긴 풀 _ 돌길 w 마루 s 돌바닥 = 다리 D 문 / # 벽 H 집 벽 R 지붕 T 나무 ~ 물 F 울타리 K 책장 O 바위(막힘)
//  명령: ['msg',이름,대사] ['choice',[[글,[명령…]]…],이름?,물음?] ['if',조건,[참…],[거짓…]] ['set',플래그,값] ['add',플래그,값]
//        ['card',카드id|'*'] ['heal'] ['save'] ['go',맵,x,y,방향] ['world',거점] ['vn',장면id,라벨?] ['battle',문항키] ['duel',챕터id,[이기면…],[그 밖…]] ['shop',상점id] ['item',장비id,개수?] ['stat',능력치,점수?] ['gone'] ['wait',ms] ['sfx',이름] · 의뢰 ['offer',의뢰id] ['report',의뢰id] ['qboard',게시판id](engine/quest.js)
//  조건: 'flag' 'flag>=2' '!flag' 'card:id' 'beat:문항키' 'stat:nerve>=3'(상철 능력치 단계) (공백 = 그리고)
//        학습 장치(4단계): 'engraved:개념' 'hunt:개념>=n' 'lab:개념' 'quest:id' 'qactive:id' 'qready:id' 'item:id', 「하나라도」는 | (예 'hunt:stress>=3|item:key')
//  학습 장치 이벤트: {kind:'rune', concept}(각인대 — 판서를 곁에 두고 카드 새기기) · 명령 ['note',개념](판서) ['engrave',개념,[끝나면…]] ['loot',개념](보스 전리품 카드) ['quest',id]
//  잡몹 풀(pool)은 각인한 개념의 문제 틀만 낸다 — 후보가 없으면 맵에 서지 않는다(engine/encounter.js).
window.MAPS = window.MAPS || {};
window.MAPS._start = { map: 'test-town', x: 8, y: 12, dir: 'up', node: 'town', cards: ['*'], lv: 30, engrave: ['0-1'] };   // 엔진 시험장: 처음부터 연습용 마도서(모든 카드)·파티 Lv 30 — 전투를 바로 시험할 수 있게

window.MAPS['test-town'] = { id: 'test-town', name: '연습장 마을', bgm: 'bgm_daily',
  tiles: [
    'TTTTTTTTTTTTTTTTTTTTTT',
    'T,,,,,,,,,,,,,,,,,,,,T',
    'T,RRRRR,,,,,,,,,RRRRRT',
    'T,HHHHH,,,,,,,,,HHHHHT',
    'T,HHDHH,,,,,,,,,HHDHHT',
    'T,,,_,,,,,,,,,,,,,_,,T',
    'T,,,______________,,,T',
    'T,,,,,,,,_,,,,,,,,,,,T',
    'T,,,,,,,,_,,,~~~~,,,,T',
    'T,FFFF,,,_,,,~~~~,,,,T',
    'T,,,,,,,,_,,,,,,,,,,,T',
    'T,,,,,,,,_,,,,,,,,F,,T',
    'T,,,,,,,,_,,,,,,,,F,,T',
    'T,,,,,,,,_,,,,,,,,,,,T',
    'TTTTTTTTT_TTTTTTTTTTTT',
  ],
  events: [
    { id: 'board', kind: 'sign', x: 10, y: 7, run: [['msg', '안내판', '연습장 마을. 남쪽 길로 나가면 월드맵, 왼쪽 집에는 연습용 마도서 상자.'], ['msg', '안내판', '방향키로 걷고, Shift로 달리고, Enter(또는 Z)로 조사해요. Esc는 메뉴.']] },
    { id: 'save', kind: 'save', x: 11, y: 5 },
    { id: 'side', kind: 'sign', x: 12, y: 7, run: [['msg', '안내판', '오른쪽 길 → 횡스크롤 시험 거리(새 필드 엔진).'], ['choice', [['가 본다', [['go', 'side-plaza', 2, 9, 'right']]], ['나중에', []]]]] },
    { id: 'clerk', kind: 'npc', x: 6, y: 8, name: '길드 접수원', color: '#7a4fa5', run: [
      ['msg', '길드 접수원', '어서 오세요, 모험가님. 지금 랭크는 {rank}예요.'],
      ['choice', [
        ['랭크는 어떻게 올라요?', [['msg', '길드 접수원', '처음 쓰러뜨린 몬스터의 레벨만큼 점수가 쌓여요. 한 번도 안 틀리고 이기면 1.5배!']]],
        ['게임 오버가 되면?', [['msg', '길드 접수원', '마지막 세이브 포인트로 돌아가요. 그래도 풀이 기록이랑 도감은 남으니 걱정 마세요.']]],
        ['괜찮아요', []]], '길드 접수원', '궁금한 게 있으세요?']] },
    { id: 'mage', kind: 'npc', x: 17, y: 8, name: '오르페이아(폰)', color: '#3aa0a0', run: [['vn', 'test-orpheia', 'start'], ['if', 'orpTalk', [['msg', '', '폰 화면이 작게 반짝였다.']]]] },
    { id: 'door-l', kind: 'door', x: 4, y: 4, run: [['go', 'test-house', 5, 8, 'up']] },
    { id: 'door-r', kind: 'sign', x: 18, y: 4, run: [['if', 'beat:2024-1-1', [['msg', '', '문이 열려 있다. ……안은 아직 비어 있다.']], [['msg', '', '잠겨 있다. 「들판의 보스를 쓰러뜨린 모험가만」이라고 적혀 있다.']]]] },
    { id: 'exit', kind: 'trigger', x: 9, y: 14, run: [['world', 'town']] },
    // 던전 갈림길 지도 시험(engine/dungeon.js, data/dungeons.js test-dg) — 엔진 시험장용
    // 생활 장치 시험(engine/life.js, data/life.js) — 엔진 시험장용
    { id: 'life-sign', kind: 'sign', x: 4, y: 12, run: [['choice', [['하루 칸 넘기기', [['time']]], ['잠자기', [['sleep']]], ['복습 의뢰판', [['review']]], ['어울리기', [['hangout']]], ['시험 공방 짓기', [['build', 'test-forge']]], ['축 깎기(공방 제작)', [['craft', 'c-shaft']]], ['그만둔다', []]], '생활 표지판', '무엇을 시험할까?']] },
    { id: 'dg-sign', kind: 'sign', x: 4, y: 11, run: [['msg', '갱도 표지판', '「시험 갱도 — 갈림길이 많으니 조심」'], ['choice', [['들어간다', [['dungeon', 'test-dg']]], ['그만둔다', []]], '', '갱도로 들어갈까?']] },
    // 의뢰 시험(engine/quest.js, data/quests.js) — 의뢰인(연작을 따라감)과 게시판. 엔진 시험장용
    { id: 'q-giver', kind: 'npc', x: 15, y: 11, name: '저울 가게 주인', color: '#4f8a5a', run: [['offer', 'q-test-1']] },
    { id: 'q-board', kind: 'sign', x: 12, y: 7, name: '의뢰 게시판', run: [['qboard', 'test']] },
    { id: 'smith', kind: 'npc', x: 13, y: 9, name: '공방 주인', color: '#a8742e', run: [['msg', '공방 주인', '공구든 법구든, 전술 카드든. 돈만 있으면 뭐든 맞춰 주지.'], ['shop', 'test']] },
  ],
  monsters: [],
};

window.MAPS['test-house'] = { id: 'test-house', name: '연습장 마을 · 서고', bgm: 'bgm_daily',
  tiles: [
    '###########',
    '#KKKK#KKKK#',
    '#wwwwwwwww#',
    '#wwwwwwwww#',
    '#wwKwwwKww#',
    '#wwwwwwwww#',
    '#wwwwwwwww#',
    '#wwwwwwwww#',
    '#wwwwwwwww#',
    '#####D#####',
  ],
  events: [
    { id: 'chest', kind: 'chest', x: 5, y: 3, once: true, run: [['msg', '', '상자 안에 두툼한 연습용 마도서가 들어 있다.'], ['card', '*'], ['msg', '', '이제 들판의 술식 장벽도 깰 수 있다. 메뉴(Esc) → 마도서에서 볼 수 있어요.']] },
    // 현장 장치 6종(시험장) — 조사하면 LAB(예측 → 실험 → 정리)
    { id: 'lab1', kind: 'lab', x: 2, y: 6, concept: 'mass-weight' }, { id: 'lab2', kind: 'lab', x: 4, y: 6, concept: 'moment' },
    { id: 'lab3', kind: 'lab', x: 6, y: 6, concept: 'force-resolve' }, { id: 'lab4', kind: 'lab', x: 8, y: 6, concept: 'speed-accel' },
    { id: 'lab5', kind: 'lab', x: 2, y: 8, concept: 'stress' }, { id: 'lab6', kind: 'lab', x: 8, y: 8, concept: 'beam-reaction' },
    // 현장 관찰 지점 셋(시험장)
    { id: 'ob1', kind: 'observe', x: 4, y: 8, concept: 'circle' }, { id: 'ob2', kind: 'observe', x: 6, y: 8, concept: 'friction' }, { id: 'ob3', kind: 'observe', x: 7, y: 2, concept: 'log-exp' },
    { id: 'shelf', kind: 'sign', x: 3, y: 4, text: '「공학은 영창이다 — 맞는 식, 맞는 값, 맞는 단위.」 책등에 그렇게 적혀 있다.' },
    { id: 'out', kind: 'door', x: 5, y: 9, run: [['go', 'test-town', 4, 5, 'down']] },
  ],
  monsters: [],
};

window.MAPS['test-field'] = { id: 'test-field', name: '연습장 들판', bgm: 'bgm_outing',
  tiles: [
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
    'T,,,,,,,,;;;;,,,,,,,~~,,,,,,,T',
    'T,,,,,,,,;;;;,,,,,,,~~,,,,,,,T',
    'T,,OO,,,,,,,,,,,,,,,~~,,,,,,,T',
    'T,,,,,,,,,,,,,,T,,,,~~,,,;;;,T',
    'T,,,,,,,,,,,,,TT,,,,~~,,,;;;,T',
    'T,,,,;;;,,,,,,,,,,,,~~,,,,,,,T',
    'T,,,,;;;,,,,,,,,,,,,~~,,,,,,,T',
    'T,,,,,,,,,,,,,,,,,,,==,,,,,,,T',
    'T,,,,,,,,,,,,,,,,,,,==,,,,,,,T',
    ',,,,,,,,,,,,,O,,,,,,~~,,,,,,,T',
    'T,,,,,,,,,,,,,,,,,,,~~,,,,,,,T',
    'T,,,,TT,,,,,,,,,,,,,~~,,OO,,,T',
    'T,,,,,,,,,,;;;;,,,,,~~,,,,,,,T',
    'T,,,,,,,,,,;;;;,,,,,~~,,,,,,,T',
    'T,,,,,,,,,,,,,,,,,,,~~,,,,,,,T',
    'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  ],
  events: [
    { id: 'exit', kind: 'trigger', x: 0, y: 10, run: [['world', 'field']] },
    { id: 'sign', kind: 'sign', x: 2, y: 9, run: [['msg', '표지판', '이 앞 몬스터 출몰. 머리 위 숫자가 레벨, 🔒는 마도서에 맞는 카드가 없다는 뜻.'], ['msg', '표지판', '삼각형은 네임드(보기 고르기), 뿔 달린 큰 놈은 보스(술식 장벽 + 결정타).']] },
    { id: 'save', kind: 'save', x: 23, y: 9 },
    { id: 'duel', kind: 'sign', x: 27, y: 9, name: '결계의 문', run: [['msg', '', '빛나는 결계 너머에서 갑주 두른 그림자가 이쪽을 내려다본다.'], ['duel', 'c04', [['msg', '', '결계가 걷혔다. 문 너머가 고요하다.']], []]] },
  ],
  monsters: [
    { id: 'm1', pool: { parts: ['0-1'], n: [1, 3] }, x: 6, y: 3, move: 'wander', r: 2 },
    { id: 'm2', pool: { parts: ['0-1'], n: [1, 2] }, x: 9, y: 6, move: 'wander', r: 2 },
    { id: 'm3', pool: { parts: ['0-1'], n: [2, 3] }, x: 12, y: 12, move: 'wander', r: 2 },
    { id: 'm4', pool: { concepts: ['unit-convert'], n: [1, 2] }, x: 7, y: 14, move: 'wander', r: 2 },
    { id: 'm5', pool: { concepts: ['unit-prefix'], n: [1, 3] }, x: 16, y: 2, move: 'wander', r: 2 },
    { id: 'n1', q: 'P1-1', x: 16, y: 10, move: 'chase', r: 3 },
    { id: 'ox', q: '연습-494', x: 26, y: 5, move: 'still' },
    { id: 'boss', q: '2024-1-1', x: 26, y: 13, move: 'still' },
  ],
};

// 응력 수련장 — 4단계(학습 장치) 시험: 개념 하나(응력)를 판서 → 각인 → 사냥 → 던전 입구까지(LAB은 4-3에서 더한다).
window.MAPS['test-yard'] = { id: 'test-yard', name: '응력 수련장', bgm: 'bgm_outing',
  tiles: [
    'TTTTTTTTTTTTTTTTTTTTTTTT',
    'T,,,,,,,,,,T,,,,,,,####T',
    'T,ssss,,,,,T,,;;,,,#ss#T',
    'T,ssss,,,,,,,,;;,,,#ss#T',
    'T,,,,,,,,,,,,,,,,,,#ss#T',
    'T,,,,,,,,,,T,,,,,,,,,,,T',
    ',,,,,,,,,,,T,,,,;;,,,,,T',
    'T,,,,,,,,,,T,,,,;;,,,,,T',
    'T,,,,,,,,,,,,,,,,,,,,,,T',
    'T,,,,,,,,,,T,,,,,,,,,,,T',
    'TTTTTTTTTTTTTTTTTTTTTTTT',
  ],
  events: [
    { id: 'exit', kind: 'trigger', x: 0, y: 6, run: [['world', 'yard']] },
    { id: 'sign', kind: 'sign', x: 2, y: 7, run: [['msg', '표지판', '응력 수련장. 칠판에서 판서를 읽고, 각인대에서 카드를 새기면 둥지의 봉인이 풀린다.'], ['msg', '표지판', '던전 문은 응력 종족을 세 마리 잡아야 열린다.']] },
    { id: 'board', kind: 'sign', x: 3, y: 1, name: '칠판', run: [['note', 'stress']] },
    { id: 'rune', kind: 'rune', x: 4, y: 4, concept: 'stress' },
    { id: 'lab', kind: 'lab', x: 7, y: 5, concept: 'stress' },
    { id: 'save', kind: 'save', x: 8, y: 2 },
    // 던전 입구 — 사람과 사건 쪽으로(학습-장치-설계 ③): 광산 감독이 길을 막고, 주인공이 응력을 다룰 줄 아는지 보고 비켜 준다. 시험장용 대사.
    { id: 'gate', kind: 'npc', x: 21, y: 5, name: '광산 감독', color: '#6a5a3a', run: [
      ['if', 'quest:mine-open', [['msg', '광산 감독', '조심해서 다녀오쇼. 갱도 버팀목이 버티는지 봐 주는 것까지가 일이오.'], ['battle', '2025-3-18', 1], ['if', 'beat:2025-3-18', [['loot', 'stress']]]],
       [['if', '!engraved:stress', [['msg', '광산 감독', '갱도 안 버팀목이 하중에 못 이겨 우는 소리를 내오. 그걸 모르는 사람은 못 들여보내.'], ['msg', '오르페이아', '응력 말이에요, 주인님. 각인대에서 식부터 새기고 와요.']],
         [['if', '!hunt:stress>=3', [['msg', '광산 감독', '식은 안다 이거지? 그럼 밖에서 날뛰는 놈들부터 좀 잡아 보쇼. 셋이면 믿어 주지.']],
           [['msg', '광산 감독', '…좋소. 손이 확실하구먼. 갱도 열쇠요.'], ['quest', 'mine-open'], ['msg', '', '광산 감독이 길을 비켜 주었다.']]]]]]]] },
  ],
  monsters: [
    { id: 'n1', pool: { concepts: ['stress'], n: [1, 2] }, x: 15, y: 2, move: 'wander', r: 2 },
    { id: 'n2', pool: { concepts: ['stress'], n: [1, 2] }, x: 16, y: 7, move: 'wander', r: 2 },
    { id: 'n3', pool: { concepts: ['stress'], n: [1, 3] }, x: 13, y: 8, move: 'wander', r: 2 },
  ],
};

// 월드맵: 거점 x·y는 0~100 × 0~62 비율 좌표
window.WORLD = { name: window.WORLD?.name || '연습장 일대', bgm: 'bgm_outing', nodes: { ...(window.WORLD?.nodes || {}),
  town: { test: 1, name: '연습장 마을', x: 26, y: 34, map: 'test-town', at: [9, 13, 'up'], links: ['field', 'yard'], note: '길드와 서고가 있는 작은 마을. 세이브 포인트가 있다.' },
  yard: { test: 1, name: '응력 수련장', x: 30, y: 52, map: 'test-yard', at: [1, 6, 'right'], links: ['town'], note: '각인대·봉인된 둥지·던전 문 — 개념 하나(응력)를 판서 → 각인 → 사냥 → 던전까지.' },
  field: { test: 1, name: '연습장 들판', x: 52, y: 26, map: 'test-field', at: [1, 10, 'right'], links: ['town', 'cave'], note: '잡몹·네임드·보스가 돌아다니는 들판.' },
  cave: { test: 1, name: '깊은 동굴', x: 76, y: 40, links: ['field'], cond: 'beat:2024-1-1', note: '아직 아무것도 없는 동굴. 다음 맵을 이어 붙일 자리.', lockNote: '들판의 보스를 쓰러뜨리면 길이 열린다.' },
} };

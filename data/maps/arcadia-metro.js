'use strict';
// 왕도 아르카디아 제1~3구역 — 메트로바니아 맵 연결망 & 인물·장면·보상·학습 동선 완성본(docs/시나리오-대기-작업.md 0-1 반영)
//  · 제1구역(하층 공방가): 배수로 강변 · 대성문 광장 · 길드 거리 · 지붕길 · 지하 서고 · 수문 배수로 (+ 하숙집 · 별채 온실)
//  · 제2구역(강철 성채): 성벽 보수 현장 · 강철 성채 마당 · 용광로(c04 테사) · 병영과 지하 연병장(c05 토르카) · 강철 광산 갱도 · 성벽 북측 망루(c06 필리아)
//  · 제3구역(귀족가·증기역): 귀족가 대로 · 상회가 살롱(c07 칼로리) · 공작저 정원 · 서재와 보일러실(c08 엔트로) · 중앙 증기역 · 오페라 극장(c09 베스파) · 증기탕
//  · 원칙: 배우기 전 마디의 몬스터가 먼저 나오지 않도록 구역·샛길 개방(chDone_장)과 몬스터 풀(parts)을 장 진도에 1:1 정렬함.
window.MAPS = window.MAPS || {};
(function () {
  const M = window.MAPS;
  const chest = (id, x, y, run) => ({ id, kind: 'chest', x, ...(y != null ? { y } : {}), once: 1, run: typeof run === 'number' ? [['money', run]] : run });
  const door = (id, x, name, to, opt = {}) => ({ id, kind: 'door', x, ...(opt.y != null ? { y: opt.y } : {}), name,
    run: opt.cond ? [['if', opt.cond, [['go', ...to]], [['msg', '', opt.lock || '굳게 잠겨 있어 지금은 들어갈 수 없다.']]]] : [['go', ...to]] });

  // 지역 색 및 기본 전투 배경(지도 화면)
  window.MINIMAP = { cell: 12, ...(window.MINIMAP || {}), regions: { ...(window.MINIMAP?.regions || {}),
    d1: { name: '제1구역 · 하층 공방가', color: '#e0a84a', battleBg: 'forge_street' },
    d2: { name: '제2구역 · 강철 성채', color: '#9db3cf', battleBg: 'steel_yard' },
    d3: { name: '제3구역 · 귀족가·증기역', color: '#ec6f7d', battleBg: 'water_canal' } } };
  const D1 = { bg: ['pxl_town_far'], bgNight: ['pxl_town_dusk'], floor: 'pxg_cobble' };
  const D2 = { bg: ['pxl_steel_far'], bgNight: ['pxl_steel_night'], floor: 'pxg_steel_grate' };
  const D3 = { bg: ['pxl_noble_far'], bgNight: ['pxl_noble_night'], floor: 'pxg_marble_noble' };

  function toSide(id, def, pos, add = [], patch = {}) {
    const old = M[id], keep = (list) => (list || []).filter(e => pos[e.id] != null).map(e => { const p = pos[e.id], o = { ...e, ...(patch[e.id] || {}) }; o.x = Array.isArray(p) ? p[0] : p; if (Array.isArray(p) && p[1] != null) o.y = p[1]; else delete o.y; return o; });
    M[id] = { id, name: def.name || old.name, bgm: old.bgm, onEnter: old.onEnter, side: true, pixel: true, ...def, events: [...keep(old.events), ...add], monsters: keep(old.monsters).map(m => m.move === 'wander' ? { ...m, move: 'patrol', r: m.r ?? 2 } : m) };
    return old;
  }
  const evOf = (mid, eid) => (M[mid]?.events || []).find(e => e.id === eid);

  // ═════════ 제1구역 · 하층 공방가 ═════════
  // 1-1. 외곽 배수로 강변 — 서장에 전이해 눈뜨는 곳. 눈금 투시 발판 · 비틀림 밸브 지름길 · 부력 수중 유물
  M['arcadia-river'] = { id: 'arcadia-river', side: true, pixel: true, name: '제1구역 외곽 · 배수로 강변', bgm: 'bgm_field',
    w: 46, h: 8, ground: 7, bg: ['pxl_sluice_far'], floor: 'pxg_sewer_stone', mini: { x: 8, y: 7, region: 'd1' },
    plats: [[11, 5, 3], [24, 5, 4], [27.6, 3.2, 3]],
    secret: { plats: [[15.4, 3.6, 2.4], [18.8, 2.2, 2.6]] },
    water: [[33, 5.2, 4.4, 1.8]],
    gates: [{ id: 'valve', x: 41.3, h: 2.6, need: 'torque', note: '어른 키만 한 주철 수문 핸들이 붉게 녹슬어 붙어 있다. 강력한 비틀림 토크를 걸어야 돌아갈 것 같다.' }],
    exits: { right: ['arcadia-gate', 1.2, 6, 'right'] },
    events: [
      { id: 'save', kind: 'save', x: 4.2 },
      { id: 'crash-spot', kind: 'sign', x: 6.8, name: '그을린 풀밭 자국', run: [
        ['msg', '오르페이아|smile', '서장에서 주인님과 제가 처음 이 세계로 떨어졌던 강변 풀밭이에요! 그때는 배터리도 아슬아슬했는데 감회가 새롭네요.']] },
      { id: 'ob-convert', kind: 'observe', x: 13.6, concept: 'unit-convert', cond: 'chMid_ch01|chDone_ch01' },
      { id: 'river-worker', kind: 'npc', x: 25.4, y: 5, name: '하수도 점검원', color: '#6b8ba4', run: [
        ['msg', '하수도 점검원', '휴, 안쪽 깊은 웅덩이 바닥에 옛 측량사 양반이 빠뜨린 황동 유물이 반짝이는데, 물살이 무거워 맨몸으론 도저히 잠수를 못 하겠구먼!']] },
      chest('c-gauge', 20.1, 2.2, [['tactic', 't_r_round'], ['money', 40]]),
      chest('c-ledge', 28.9, 3.2, [['tactic', 't_r_sigfig'], ['money', 35]]),
      chest('c-pool', 35.2, null, [['relic', 'r_ruler'], ['money', 100]]),   // 부력(힘 8) 해금 뒤 잠수 회수
      door('pipe', 44.2, '배수관 지름길', ['arcadia-sluice', 29.6, 7, 'left'], {
        cond: 'power:torque', lock: '어른 키만 한 주철 수문 핸들이 붉게 녹슬어 잠겨 있다.' }),
    ],
    monsters: [
      { id: 'r1', pool: { parts: ['0-1'], n: [1, 2] }, x: 9, move: 'patrol', r: 2.5, cond: 'chMid_ch01|chDone_ch01' },
      { id: 'r4', pool: { parts: ['0-2'], n: [1, 2] }, x: 17.5, move: 'patrol', r: 2, cond: 'chMid_ch01|chDone_ch01' },
      { id: 'r2', pool: { parts: ['0-1'], n: [1, 2] }, x: 22, y: 3.6, move: 'fly', r: 3, cond: 'chMid_ch01|chDone_ch01' },
      { id: 'r3', pool: { concepts: ['unit-prefix'], n: [1, 3] }, x: 30, move: 'patrol', r: 1.6, cond: 'chMid_ch01|chDone_ch01' },
    ] };

  // 1-2. 대성문 광장 — 세라피나 부단장 초소 · 압력 관찰 · 성벽 공사장 통로
  M['arcadia-gate'] = { id: 'arcadia-gate', side: true, pixel: true, name: '제1구역 · 대성문 광장', bgm: 'bgm_daily',
    w: 40, h: 7, ground: 6, ...D1, mini: { x: 12, y: 7, region: 'd1' },
    props: [['pxb_lamp', 4], ['pxf_street_banner', 11], ['pxb_crates', 15], ['pxb_lamp', 22], ['pxb_gate_arch', 30], ['pxf_carriage', 36.4], ['pxb_lamp', 38.6]],
    exits: { left: ['arcadia-river', 44.8, 7, 'left'], right: ['arcadia-d1', 1.2, 6, 'right'] },
    events: [
      door('to-wall', 8, '성벽 공사장 통로', ['arcadia-wall', 2, 10, 'right'], {
        cond: 'chMid_ch02|chDone_ch02', lock: '「외벽 낙석 보수 공사 중 — 힘과 모멘트 안전 교육을 마친 기술자 외 출입 통제」 팻말이 걸려 있다.' }),
      { id: 'gate-guard', kind: 'npc', x: 12.6, name: '성문 파수병', color: '#5c728a', run: [
        ['msg', '성문 파수병', '왕도 아르카디아 대성문에 오신 걸 환영하오! 마력 수치가 낮아도 통행증만 있으면 누구든 드나들 수 있소!']] },
      { id: 'save', kind: 'save', x: 17 },
      { id: 'portal', kind: 'portal', x: 20, name: '대성문 광장' },
      { id: 'seraphina', kind: 'npc', x: 26.4, name: '세라피나', sprite: 'seraphina', cond: 'chDone_ch02', color: '#e0c268', run: [
        ['if', '!arcSeraMet', [['set', 'arcSeraMet', 1], ['vn', 'sc_arc_seraphina_gate']]],
        ['if', 'slot:저녁 quest:q-sub-seraphina',
          [['msg', '세라피나|shy', '앗, 상철 귀하…! 야간 초소 교대를 마친 참인데, 잠깐 내갑 버클 유격 좀 봐 주실 수 있습니까?'],
           ['choice', [
             ['초소 내실에서 단둘이 장비를 손봐 준다', [['vn', 'h_heroine_seraphina'], ['stat', 'nerve', 1]]],
             ['성문 조사 의뢰 현황을 확인한다', [['offer', 'q-sub-seraphina']]],
             ['격려 인사만 건네고 물러난다', []]], '세라피나|shy', '어, 어떻게 하시겠습니까…?']],
          [['choice', [
             ['성문 경비대 교대 검문표를 배짱 있게 재편성해 준다', [['set', 'stSeraShift', 1], ['msg', '세라피나|smile', '오오, 병사들의 피로도까지 계산한 대담하고 완벽한 배치군요! 경비대 예비 수당을 지급하겠습니다!'], ['money', 50], ['stat', 'talk', 1]], '!stSeraShift stat:nerve>=1'],
             ['대성문 바닥 균열 조사 의뢰 확인', [['offer', 'q-sub-seraphina']]],
             ['제2구역 성벽 방위 상황을 묻는다', [['msg', '세라피나|smile', '성벽 보수 현장은 브룬 석공장님께서 맡고 계시고, 그 너머 강철 성채는 레오나 단장님께서 직접 지휘 중이십니다!']]],
             ['인사하고 지나간다', []]], '세라피나|smile', '대성문 이상 무! 무엇을 도와드릴까요, 상철 귀하?']]]] },
      { id: 'les-pressure', kind: 'rune', x: 35.2, name: '짐마차 바퀴 자국 · 압력 각인석', cond: 'chMid_ch02|chDone_ch02', run: [
        ['if', '!engraved:pressure',
          [['observe', 'pressure', [
            ['msg', '오르페이아|explain', '같은 짐 무게라도 바퀴 폭이 좁아 닿는 면적 A가 작을수록 바닥을 파고드는 『압력 p = F/A』가 훨씬 세져요!'],
            ['note', 'pressure'],
            ['engrave', 'pressure', [['msg', '오르페이아|smile', '압력 술식(p = F/A) 각인 완료! 유압과 노즐을 다룰 때 요긴하게 쓰일 거예요!']]]]]],
          [['choice', [
            ['짐마차 바퀴 자국 다시 관찰하기', [['observe', 'pressure']]],
            ['압력(p = F/A) 판서 다시 보기', [['note', 'pressure']]],
            ['각인석 다시 연습하기', [['engrave', 'pressure']]],
            ['닫는다', []]], '오르페이아|smile', '대성문 짐마차 압력 각인석이에요.']]]] },
    ],
    monsters: [] };

  // 1-3. 제1구역 길드 거리(arcadia.js 보강) — 지붕길·지하 서고·귀족가 계단 개방 시기 및 비밀 창고 보상 정돈
  {
    const d1 = M['arcadia-d1'];
    d1.exits = { ...d1.exits, left: ['arcadia-gate', 38.8, 6, 'left'], right: ['arcadia-sluice', 1.2, 7, 'right'] };
    if (d1.exitLock) delete d1.exitLock.left;
    d1.mini = { x: 16, y: 7, region: 'd1' };
    d1.plats = [...(d1.plats || []), [8.4, 2.6, 2.4], [50.6, 3.4, 5.4]];
    d1.ladders = [...(d1.ladders || []), [9.6, 2.6, 6], [50.4, 3.4, 6]];
    d1.gates = [...(d1.gates || []), { id: 'market-crack', x: 52.5, y: 1, h: 2.4, need: 'shatter',
      note: '노점 2층 창고 회벽에 미세한 균열이 번져 있다. 응력을 한 점에 집중해 치면 단숨에 무너질 것 같다.' }];
    d1.events.push(
      door('to-roof', 9.2, '지붕길', ['arcadia-roof', 3, 4, 'right'], {
        y: 2.6, cond: 'chMid_ch02|chDone_ch02', lock: '지붕 기와 보수용 비계가 걸려 있다. 성벽 외벽 공사에 나선 뒤에 올라가 보자.' }),
      door('to-archive', 30.4, '지하 서고 계단', ['arcadia-archive', 2, 8, 'right'], {
        cond: 'chMid_ch03|chDone_ch03', lock: '길드 지하 서고는 정식 F랭크 심사 후보자부터 열람할 수 있다.' }),
      chest('c-market', 54.8, 3.4, [['item', 'c_gear'], ['money', 80]]),
      door('to-noble', 60.4, '귀족가 언덕 계단', ['arcadia-noble', 56, 7, 'left'], {
        cond: 'chMid_ch03|chDone_ch03', lock: '언덕 위 제3구역 귀족가로 오르는 대리석 계단이다. 정식 심사 후보가 된 뒤에 올라가 보자.' }),
    );
    const W = window.WORLD?.nodes || {}; if (W['arcadia-d1']) W['arcadia-d1'].at = [3, 6, 'right'];
  }
  if (M['arcadia-inn']) M['arcadia-inn'].mini = { x: 15, y: 9, w: 2, region: 'd1' };
  if (M['arcadia-greenhouse']) M['arcadia-greenhouse'].mini = { x: 11, y: 9, w: 2, region: 'd1' };

  // 1-4. 지붕길 — 이리스 조우 · 일/동력/온도 현장 각인 · 활공(힘 4) 틈 · 상승 기류(힘 6) 종탑 꼭대기
  M['arcadia-roof'] = { id: 'arcadia-roof', side: true, pixel: true, name: '제1구역 · 지붕길', bgm: 'bgm_field',
    w: 52, h: 10, ground: 9.4, ...D1, floor: undefined, look: { floor: '#2a2216', trim: '#8a6a3a' }, mini: { x: 15, y: 5, w: 5, region: 'd1' },
    blocks: [[0, 4, 12, 5.4], [15, 4.6, 8, 4.8], [31, 4, 11, 5.4], [44, 3.6, 8, 5.8]],
    plats: [[46, 0.6, 3]],
    ladders: [[14.4, 4.6, 9.4], [23.6, 4.6, 9.4]],
    exits: {},
    events: [
      door('down', 2, '아래 거리로', ['arcadia-d1', 9.2, 2.6, 'right'], { y: 4 }),
      { id: 'iris-roof', kind: 'npc', x: 9.8, y: 4, name: '이리스', sprite: 'iris', color: '#f09858', run: [
        ['if', '!arcIrisRoofMet', [['set', 'arcIrisRoofMet', 1], ['vn', 'sc_arc_iris_roof']]],
        ['msg', '이리스|smile', '야호, 지붕 바람 시원하지? 앞쪽 큰 지붕 사이는 그냥 뛰면 아래 골목으로 쿵 떨어지니까 활공 날개가 생긴 뒤에 건너가 봐!']] },
      { id: 'les-work', kind: 'rune', x: 15.8, y: 4.6, name: '지붕 기와 도르래 · 일과 에너지 각인석', run: [
        ['if', '!engraved:work-energy',
          [['msg', '상철', '기와 다발을 지붕 위까지 끌어 올리는 도르래네. 힘 F로 거리 s만큼 당기면 한 일 W = F·s이고, 올라간 높이에선 위치에너지 mgh로 쌓이지.'],
           ['msg', '오르페이아|excited', '떨어질 때는 그 위치에너지가 고스란히 운동에너지 『½mv²』으로 바뀌어요! 세 가지 에너지 카드를 마도서에 새겨 볼까요?'],
           ['note', 'work-energy'],
           ['engrave', 'work-energy', [['msg', '메이리|smile', '지붕 위에 에너지 정령이 나타났어! 방금 새긴 일·에너지 식으로 꺾어 보자!']]]],
          [['choice', [
            ['일과 에너지 판서 다시 보기', [['note', 'work-energy']]],
            ['각인석 다시 연습하기', [['engrave', 'work-energy']]],
            ['닫는다', []]], '오르페이아|smile', '지붕 도르래 일·에너지 각인석이에요.']]]] },
      { id: 'sweep-boy', kind: 'npc', x: 17.6, y: 4.6, name: '굴뚝 청소부', color: '#8a7868', run: [
        ['msg', '굴뚝 청소부', '저기 종탑 꼭대기에 까마귀들이 물어다 놓은 빛나는 전술 패가 걸려 있는데, 공중에서 한 번 더 치솟는 재주 없이는 어림도 없어요!']] },
      { id: 'les-power', kind: 'rune', x: 22.0, y: 4.6, name: '옥상 소형 풍차 · 동력 각인석', run: [
        ['if', '!engraved:power',
          [['observe', 'power', [
            ['msg', '오르페이아|serious', '일 초당 해내는 일의 빠르기가 『동력 P = W/t』이고, 축 마찰 손실을 뺀 비율이 『효율 η = 출력/입력』이에요!'],
            ['note', 'power'],
            ['engrave', 'power', [['msg', '오르페이아|excited', '동력과 효율 카드 각인 완료! 골목 허공을 나는 동력 정령으로 손풀기해 봐요!']]]]]],
          [['choice', [
            ['옥상 풍차 동력 다시 관찰하기', [['observe', 'power']]],
            ['동력과 효율 판서 다시 보기', [['note', 'power']]],
            ['각인석 다시 연습하기', [['engrave', 'power']]],
            ['닫는다', []]], '오르페이아|smile', '옥상 풍차 동력 각인석이에요.']]]] },
      chest('c-alley', 27, null, [['item', 'a_coat'], ['money', 35]]),
      chest('c-belfry', 47.5, 0.6, [['tactic', 't_a_inertia'], ['money', 90]]),   // 상승 기류(힘 6)
      { id: 'les-temp', kind: 'rune', x: 31.8, y: 4, name: '벽돌 굴뚝 온도계 · 절대온도 각인석', run: [
        ['if', '!engraved:temperature',
          [['msg', '상철', '빵집 굴뚝 배기구 옆에 섭씨 눈금이랑 절대온도 눈금이 나란히 적힌 황동 온도계가 걸려 있군.'],
           ['msg', '오르페이아|explain', '기체와 열역학 공식에서는 섭씨(℃)에 273을 더한 『절대온도 T(K) = t + 273』을 써야 비율이 어긋나지 않아요! 판서를 보고 새겨 두어요!'],
           ['note', 'temperature'],
           ['engrave', 'temperature', [['msg', '메이리|smile', '굴뚝 너머 열기 정령이 나타났어! 온도 환산으로 식혀 주자!']]]],
          [['choice', [
            ['절대온도와 열량 판서 다시 보기', [['note', 'temperature']]],
            ['각인석 다시 연습하기', [['engrave', 'temperature']]],
            ['닫는다', []]], '오르페이아|smile', '벽돌 굴뚝 절대온도 각인석이에요.']]]] },
      { id: 'roof-seal-06', kind: 'sign', x: 34.2, y: 4, name: '옥상 풍차 동력 수련석', run: [
        ['msg', '오르페이아|explain', '지붕길 풍차와 도르래에 깃든 일·동력 수련석이에요! 앞쪽 기와 도르래와 소형 풍차에서 카드를 새겼다면 실전 수련에 도전해 보세요!'],
        ['choice', [
          ['위치·운동 에너지 수련 (연습-485)', [
            ['if', '!card:sp-pe|!card:sp-ke',
              [['msg', '오르페이아|worry', '주인님, 이 수련을 돌파하려면 위치 에너지(mgh)와 운동 에너지(½mv²) 카드가 필요해요! 왼편 지붕의 『지붕 기와 도르래 · 일과 에너지 각인석』에서 먼저 새겨 오세요!']],
              [['battle', '연습-485', 1, 11]]]]],
          ['인양 동력·효율 수련 (연습-498)', [
            ['if', '!card:sp-weight|!card:sp-work|!card:sp-power|!card:sp-eff',
              [['msg', '오르페이아|worry', '주인님, 인양 동력 수련에는 무게·일·동력·효율 카드가 모두 필요해요! 성벽 계량대와 왼편 지붕의 도르래·풍차 각인석을 먼저 확인해 주세요!']],
              [['battle', '연습-498', 1, 12]]]]],
          ['물러선다', []]], '옥상 풍차 수련석', '어느 수련을 해 볼까?']] },
      door('to-noble', 40.6, '귀족가 뒷담', ['arcadia-noble', 4, 3.2, 'right'], {
        y: 4, cond: 'chMid_ch03|chDone_ch03', lock: '귀족가 뒷담 철창이 잠겨 있다. 정식 모험가 심사 후보가 된 뒤에 넘어갈 수 있다.' }),
    ],
    monsters: [
      { id: 'f1', pool: { concepts: ['work-energy'], n: [1, 2] }, x: 19.8, y: 4.6, move: 'patrol', r: 1.6, cond: 'engraved:work-energy' },
      { id: 'f2', pool: { concepts: ['power'], n: [1, 2] }, x: 26.8, y: 3, move: 'fly', r: 3, cond: 'engraved:power' },
      { id: 'f3', pool: { concepts: ['temperature', 'pressure'], n: [1, 3] }, x: 37.2, y: 4, move: 'patrol', r: 2.2, cond: 'engraved:temperature' },
    ] };

  // 1-5. 길드 지하 서고 — 리나의 야간 정리 책상 · 초정밀 해정(힘 14) 금서고 · 대기어(힘 18) 중추문
  M['arcadia-archive'] = { id: 'arcadia-archive', side: true, pixel: true, name: '길드 지부 · 지하 서고', bgm: 'bgm_daily',
    w: 28, h: 9, ground: 8, view: 300, wall: 'pxl_guild_wall', look: { floor: '#2e2418', ceil: '#1c160e', under: '#1a120a' }, mini: { x: 19, y: 9, w: 2, region: 'd1' },
    props: [['pxf_bookshelf_tall', 5], ['pxf_bookshelf_tall', 8.4], ['pxf_desk', 12.6], ['pxf_bookshelf_tall', 16.4], ['pxf_bookshelf_tall', 20.6], ['pxf_walllamp', 14.4, 4.3]],
    plats: [[3, 4.6, 8], [14, 3.4, 10]],
    ladders: [[10.6, 4.6, 8], [14.6, 3.4, 8]],
    secret: { plats: [[6, 2.6, 3]] },
    gates: [
      { id: 'gear-shelf', x: 20.7, y: 0.8, h: 2.6, need: 'micro_key',
        note: '마이크로미터 눈금 핀 아홉 개가 맞물린 금서 보관함이다. 영점 영영일 밀리미터까지 읽는 초정밀 해정 기술이 필요하다.' },
      { id: 'spine-door', x: 24.8, h: 3, need: 'master_gear',
        note: '왕도 한가운데 지하를 수직으로 꿰뚫는 고대 승강축의 중추문이다. 멈춰 선 대기어열을 맞물려야 비로소 열릴 듯하다.' }
    ],
    exits: {},
    events: [
      door('up', 1.6, '길드 거리로', ['arcadia-d1', 30.4, 6, 'right']),
      { id: 'les-calc', kind: 'rune', x: 8.4, name: '연산 규약 서가 · 공학용 계산기 각인석', run: [
        ['if', '!engraved:calculator',
          [['msg', '상철', '길드 서고 입구 서가에 분모 괄호랑 제곱근 계산 실수를 경고하는 연산 규약집이 펼쳐져 있네.'],
           ['msg', '오르페이아|explain', '나눗셈 분모에 두 항 이상이 곱해질 땐 반드시 『a ÷ (b × c)』처럼 괄호로 묶고, 삼각함수가 각도(DEG) 모드인지 확인하는 게 철칙이에요! 판서를 보고 각인해 두어요!'],
           ['note', 'calculator'],
           ['engrave', 'calculator', [['msg', '오르페이아|smile', '계산기 발동 규약 각인 완료! 위쪽 복층 서가에 연산 정령이 나타났어요!']]]],
          [['choice', [
            ['공학용 계산기 입력 원칙 판서 다시 보기', [['note', 'calculator']]],
            ['각인석 다시 연습하기', [['engrave', 'calculator']]],
            ['닫는다', []]], '오르페이아|smile', '연산 규약 각인석이에요.']]]] },
      { id: 'archive-lina', kind: 'npc', x: 11.4, name: '리나', sprite: 'lina', cond: 'slot:저녁', color: '#7a6ad8', run: [
        ['msg', '리나|shy', '앗, 상철 님…! 저녁엔 서고가 조용해서 혼자 장부를 정리하러 내려오곤 해요.'],
        ['choice', [
          ['서고 도면 책상에서 단둘이 남는다', [['vn', 'h_heroine_lina'], ['stat', 'talk', 1]]],
          ['방해하지 않고 물러난다', []]], '리나|shy', '어, 어떤 책을 찾으시나요…?']] },
      { id: 'les-dimension', kind: 'rune', x: 12.8, name: '고대 도량형 편람 · 물리량 차원 각인석', run: [
        ['if', '!engraved:dimension',
          [['msg', '상철', '왕도 건국 초기의 단위 변환 장부와 물리량의 뼈대인 질량·길이·시간(M·L·T) 차원 해설서가 꽂혀 있군.'],
           ['msg', '오르페이아|serious', '아무리 낯선 공식이라도 등호 양변의 단위 뼈대인 『차원』이 맞는지 따져 보면 엉터리 식을 단숨에 가려낼 수 있어요! 세 가지 기본 차원 진명을 새겨 봐요!'],
           ['note', 'dimension'],
           ['engrave', 'dimension', [['msg', '메이리|smile', '서가 안쪽에서 차원 정령이 깨어났어! 옆 검정석 시험이랑 같이 손풀기해 보자!']]]],
          [['choice', [
            ['물리량의 단위와 차원 판서 다시 보기', [['note', 'dimension']]],
            ['각인석 다시 연습하기', [['engrave', 'dimension']]],
            ['닫는다', []]], '오르페이아|smile', '고대 도량형 차원 각인석이에요.']]]] },
      { id: 'archive-seal-08', kind: 'sign', x: 14.6, name: '길드 F랭크 차원 검정석', run: [
        ['msg', '오르페이아|explain', '길드 정식 F랭크 검정용 차원·계산기 수련석이에요!'],
        ['choice', [
          ['물리량 차원 검정 (연습-500)', [['battle', '연습-500', 1, 17]]],
          ['공학용 계산기 검정 (연습-491)', [['battle', '연습-491', 1, 16]]],
          ['물러선다', []]], '차원 검정석', '어느 검정 문제에 도전할까?']] },
      { id: 'archive-zero-ledger', kind: 'sign', x: 16.4, name: '도려내진 건국 원년 대장', run: [
        ['msg', '', '먼지 쌓인 서가 구석에 『왕국 원년 대마력로 기공 수리록』이라 적힌 두꺼운 양피지 장부가 꽂혀 있다.'],
        ['msg', '오르페이아|serious', '주인님, 이상해요… 기공식 첫날 이전의 머리말 열두 장이 면도날처럼 예리한 무언가로 깨끗이 도려내져 있어요. 잘려 나간 안쪽 여백에 구식 마척이 아니라 『0.001 mm』 공차 표기 조각이랑 검은 금박 천구의 인장 반쪽만 남아 있네요.']] },
      chest('c-high', 7.5, 2.6, [['tactic', 't_keep'], ['money', 45]]),
      chest('c-forbidden', 23, 3.4, [['relic', 'r_blueprint'], ['money', 150]]),
    ],
    monsters: [
      { id: 'a1', pool: { concepts: ['dimension'], n: [1, 2] }, x: 18.4, move: 'patrol', r: 1.8, cond: 'engraved:dimension' },
      { id: 'a2', pool: { concepts: ['calculator'], n: [1, 2] }, x: 6, y: 4.6, move: 'patrol', r: 1.6, cond: 'engraved:calculator' },
    ] };

  // 1-6. 수문 배수로(탑뷰 → 횡스크롤) — 현장 학습 4·5·6단(이항 → 비례 → 각속도) · 세이브 · 감압 수차 보스(ch01) · 강철 광산 연결 균열문
  toSide('arcadia-sluice', { w: 48, h: 8, ground: 7, bg: ['pxl_sluice_far'], floor: 'pxg_sewer_stone', mini: { x: 22, y: 7, region: 'd1' },
    props: [['pxf_steam_pipe', 12], ['pxf_waterwheel', 25.4], ['pxf_steam_pipe', 40]],
    plats: [[7, 4.6, 7], [17, 4.4, 9]],
    ladders: [[6.6, 4.6, 7]],
    water: [[21.4, 5.4, 3.6, 1.6]],
    gates: [{ id: 'crack', x: 42.9, h: 2.8, need: 'shatter',
      note: '배수로 끝 석벽에 깊은 균열이 나 있고 너머에서 서늘한 쇠 냄새가 풍긴다. 응력을 한 점에 집중하면 옛 광산 터널이 열릴 것 같다.' }],
    exits: { left: ['arcadia-d1', 68.8, 6, 'left'], right: ['arcadia-mine', 1.2, 9, 'right'] } },
    { save: 3.2, 'lab-prefix': 8.6, 'sluice-sign': 5.2,
      sp1: [10.2, 4.6], sp2: 15.2, sp3: [23.4, 4.4], sp4: 28, sboss: 31.2, sn1: 36.6 },
    [
      // 현장 학습 4단: 수문 보조 밸브 명판 — 식 변형(이항)
      { id: 'les-algebra', kind: 'rune', x: 11.8, y: 4.6, name: '역류 밸브 명판 · 이항 각인석', run: [
        ['if', '!engraved:algebra-move',
          [['msg', '상철', '보조 밸브 명판에 허용 기준(σ)과 통로 넓이(A)는 찍혀 있는데, 정작 버티는 힘(P) 칸이 녹슬어 지워졌네.'],
           ['msg', '오르페이아|explain', '원하는 글자 하나만 남기고 등호 반대편으로 연산을 뒤집어 넘기는 『식 변형(이항)』을 쓸 차례예요! 양팔 저울처럼 σ = P/A 에서 나누기 A를 반대편 곱하기로 넘기면 P = σA 가 바로 나오죠!'],
           ['note', 'algebra-move'],
           ['engrave', 'algebra-move', [['msg', '오르페이아|smile', '좋아요! 아래 통로에 나타난 미믹에게 방금 익힌 이항 감각을 바로 시험해 봐요!']]]],
          [['choice', [
            ['식 변형(이항) 판서 다시 보기', [['note', 'algebra-move']]],
            ['각인석 다시 연습하기', [['engrave', 'algebra-move']]],
            ['닫는다', []]], '오르페이아|smile', '역류 밸브 이항 각인석이에요.']]]] },
      // 현장 학습 5단: 중앙 증기 배관 지지대 — 비례와 반비례
      { id: 'les-proportion', kind: 'rune', x: 19.0, y: 4.4, name: '배관 지지대 처짐 점검판', run: [
        ['if', '!engraved:proportion',
          [['msg', '상철', '이쪽 증기 배관은 받침 기둥 하나가 빠져서 간격이 두 배로 벌어졌더니, 휘어진 정도는 어림잡아도 여덟 배는 더 처졌는데?'],
           ['msg', '오르페이아|excited', '오늘 아침 온실 들보랑 똑같은 원리예요! 처짐처럼 길이의 세제곱(L³)에 비례하는 건 거리가 2배일 때 8배로 불어나고, 분모에 있는 단면적(1/A)이 2배가 되면 부담은 절반으로 줄어들어요!'],
           ['note', 'proportion'],
           ['engrave', 'proportion', [['msg', '메이리|smile', '다리 건너편에 비례 요정이 나타났어! 몇 배가 되는지 지수만 딱 보고 잡아 버리자!']]]],
          [['choice', [
            ['비례와 반비례 판서 다시 보기', [['note', 'proportion']]],
            ['각인판 다시 연습하기', [['engrave', 'proportion']]],
            ['닫는다', []]], '오르페이아|smile', '배관 지지대 비례 점검판이에요.']]]] },
      { id: 'sluice-keeper', kind: 'npc', x: 13.4, y: 4.6, name: '늙은 수문지기', color: '#7a8a7a', run: [
        ['msg', '늙은 수문지기', '수차 아래 깊은 물웅덩이에 예비 패킹 상자가 가라앉아 있다네. 물속을 자유롭게 헤엄치는 부력의 가호가 생기거든 건져 가시게!']] },
      // 현장 학습 6단: 배관실 앞 폭주 수차 회전계 — 회전수(rpm)와 각속도(rad/s) + 원주속도(v = rω)
      { id: 'les-angle', kind: 'rune', x: 33.4, name: '폭주 수차 회전계 · 각속도 각인석', run: [
        ['if', '!engraved:angle-rad',
          [['msg', '상철', '배관실 문 앞 감압 수차가 무섭게 헛돌고 있어. 계기판 바늘은 분당 회전수 『1200 rpm』을 가리키는데 제어 핀 눈금은 초당 라디안(rad/s)이네.'],
           ['msg', '오르페이아|serious', '1분은 60초이고 한 바퀴는 2π 라디안이니까 각속도는 『ω = 2πN/60』, 수차 날개 끝 속도는 반지름을 곱한 『v = rω』예요! 판서를 확인하고 두 술식 카드를 모두 마도서에 새겨요!'],
           ['note', 'angle-rad'],
           ['engrave', 'angle-rad', [['msg', '오르페이아|excited', '수차 제어용 두 카드 모두 각인 완료! 옆 세이브 포인트에서 숨을 고르고, 앞의 파수병 요정과 배관실 감압 수차 보스를 차례로 진압해요!']]]],
          [['choice', [
            ['회전수·각속도 (ω = 2πN/60, v = rω) 판서 다시 보기', [['note', 'angle-rad']]],
            ['각인석 다시 연습하기', [['engrave', 'angle-rad']]],
            ['보조 도형·삼각비 각인 (선택)', [['note', 'volume'], ['engrave', 'volume'], ['note', 'trig'], ['engrave', 'trig']], 'chDone_ch01'],
            ['닫는다', []]], '오르페이아|smile', '폭주 수차 회전계 각인석이에요.']]]] },
      { id: 'save-boss', kind: 'save', x: 35 },
      { id: 'sluice-valve-boss', kind: 'sign', x: 39.8, name: '배관실 감압 수차 밸브', run: [
        ['if', 'arcCh01ValveDone !chMid_ch01',
          [['msg', '오르페이아|smile', '이미 압력을 잠재운 배관실 감압 수차예요. 다시 회전속도 수련을 해 보실래요?'],
           ['choice', [
             ['감압 수차 재조율 (연습-481)', [['battle', '연습-481', 1, 6]]],
             ['단위 환산 보스 수련 (연습-493)', [['battle', '연습-493', 1, 7]]],
             ['그만둔다', []]], '감압 수차 밸브', '어느 밸브를 시험할까?']],
          [['if', '!card:sp-omega|!card:sp-tanv',
            [['msg', '오르페이아|worry', '주인님, 감압 수차의 이중 술식 장벽을 깨려면 각속도(ω = 2πN/60)와 원주 속도(v = rω) 카드가 둘 다 필요해요! 바로 왼편의 『폭주 수차 회전계 · 각속도 각인석』에서 먼저 새기고 오세요!']],
            [['msg', '오르페이아|serious', '주인님, 이 철문 안쪽 감압 수차 축이 과충전 마력으로 폭주하고 있어요! 방금 새긴 각속도(ω = 2πN/60)와 원주 속도(v = rω) 술식으로 수차 핵을 진정시켜요!'],
             ['battle', '연습-481', 1, 6],
             ['set', 'arcCh01ValveDone', 1],
             ['if', 'chMid_ch01', [['chresume', 'ch01', 'after_map']]]]]]]] },
      door('pipe', 29.6, '배수관 지름길', ['arcadia-river', 44.2, 7, 'left'], {
        cond: 'power:torque', lock: '배수관 반대편에서 대형 녹슨 밸브가 길을 막고 있다. 외곽 강변 쪽에서 비틀림 토크로 열어야 한다.' }),
      chest('c-channel', 23.2, null, [['item', 'c_gasket'], ['money', 85]]),   // 부력(힘 8)
    ],
    { 'lab-prefix': { y: 4.6 } });

  // ═════════ 제2구역 · 강철 성채 ═════════
  // 2-1. 성벽 보수 현장(2장) — 브룬 현장 감독 · 5단 현장 각인(무게→힘 분해→마찰→모멘트→평형) · 현무암 거석 보스(ch02)
  M['arcadia-wall'] = { id: 'arcadia-wall', side: true, pixel: true, name: '제2구역 · 성벽 보수 현장', bgm: 'bgm_field',
    w: 46, h: 11, ground: 10, ...D2, mini: { x: 7, y: 4, region: 'd2' },
    props: [['pxb_crates', 20.8], ['pxf_crane', 33], ['pxf_boulder', 40.6]],
    plats: [[15, 7.4, 5], [21, 5, 7], [15, 2.6, 9], [26, 1.4, 20]],
    ladders: [[16.4, 2.6, 10], [27.4, 5, 10], [25.6, 1.4, 5]],
    secret: { plats: [[37, -0.2, 3]] },
    exits: { right: ['arcadia-d2', 1.2, 8, 'right'] },
    exitLock: { right: ['chMid_ch04|chDone_ch04', '성채 정문을 근위기사단이 통제 중이다. 강철 성채 급파 지령을 받은 뒤에 드나들 수 있다.'] },
    events: [
      door('to-gate', 1.6, '대성문 광장으로', ['arcadia-gate', 8, 6, 'right']),
      { id: 'save', kind: 'save', x: 3.8 },
      { id: 'wall-brun', kind: 'npc', x: 6.2, name: '브룬', sprite: 'brun', color: '#c47a3b', run: [
        ['msg', '브룬|smile', '오호, 지렛대 총각! 여기 계량대부터 비계 밧줄·진흙 수레·지렛대 시험대·받침돌 자리까지 쭉 밟아 가며 이치를 새긴 뒤 동쪽 끝 현무암 거석을 들어 올려 보시게!'],
        ['choice', [
          ['현장 윈치 톱니의 유격을 손수 조여 마찰 손실을 줄인다', [['set', 'stWallWinch', 1], ['msg', '브룬|smile', '크하하, 손놀림 한 번 야무지구먼! 아낀 윤활유 값으로 은화랑 방어 전술 패 한 장 챙겨 가게!'], ['money', 55], ['tactic', 't_brace']], '!stWallWinch stat:craft>=1'],
          ['비계 꼭대기 크레인에 대해 묻는다', [['msg', '브룬|smile', '크레인 위쪽에 메이리 아가씨 눈금으로만 보이는 숨은 점검 발판이 하나 있다더군!']]],
          ['인사하고 지나간다', []]], '브룬|smile', '성벽 현장은 언제나 활기차지!']] },
      // 현장 학습 1단(VN 직결): 석재 하중 계량대 — 질량과 무게(W = mg)
      { id: 'les-weight', kind: 'rune', x: 8.4, name: '석재 하중 계량대 · 무게 각인석', run: [
        ['if', '!engraved:mass-weight',
          [['msg', '상철', '끊어진 인양 고리 옆 계량대를 보니 석재 질량은 2,000 kg인데 고리 허용 하중은 고작 5,000 N으로 적혀 있었네.'],
           ['msg', '오르페이아|explain', '중력가속도 『g = 9.8』을 곱한 진짜 무게 『W = mg』를 먼저 마도서에 새겨서, 앞쪽 돌무더기 마물부터 제압해요!'],
           ['engrave', 'mass-weight', [['msg', '메이리|smile', '좋았어! 바로 앞 자갈밭에서 무게 정령이 기어 나왔으니 몸풀기로 혼내 주자!']]]],
          [['choice', [
            ['질량과 무게(W = mg) 판서 다시 보기', [['note', 'mass-weight']]],
            ['하중 계량대 저울 실험(LAB) 해 보기', [['lab', 'mass-weight']]],
            ['각인석 다시 연습하기', [['engrave', 'mass-weight']]],
            ['닫는다', []]], '오르페이아|smile', '석재 하중 계량대 각인석이에요.']]]] },
      // 현장 학습 2단: 성벽 비계 인양 밧줄 — 힘의 분해(Fx = F cos θ, Fy = F sin θ)
      { id: 'les-resolve', kind: 'rune', x: 14.4, name: '비계 인양 밧줄 · 힘의 분해 각인석', run: [
        ['if', '!engraved:force-resolve',
          [['msg', '상철', '학원 마법사들이 성벽 꼭대기 비계에서 60도 넘게 가파른 각도로 밧줄을 당겼으니, 정작 수레를 앞으로 끄는 힘은 반 토막도 안 나왔겠군.'],
           ['msg', '오르페이아|serious', '맞아요! 비스듬한 힘 F는 가로로 끄는 『Fx = F cos θ』와 위로 드는 『Fy = F sin θ』로 갈라져요! 판서를 보고 두 성분 카드를 마도서에 새겨요!'],
           ['note', 'force-resolve'],
           ['engrave', 'force-resolve', [['msg', '오르페이아|excited', '가로·세로 성분 카드 모두 각인 완료! 비계 아래에 나타난 분해 정령으로 각도 계산을 연습해 봐요!']]]],
          [['choice', [
            ['힘의 분해·합성 판서 다시 보기', [['note', 'force-resolve']]],
            ['인양 밧줄 각도 실험(LAB) 해 보기', [['lab', 'force-resolve']]],
            ['각인석 다시 연습하기', [['engrave', 'force-resolve']]],
            ['힘과 벡터(스칼라·벡터) 각인 (선택)', [['note', 'force-vector'], ['engrave', 'force-vector']], 'chDone_ch02'],
            ['닫는다', []]], '오르페이아|smile', '비계 인양 밧줄 각인석이에요.']]]] },
      chest('c-scaffold', 18.2, 2.6, [['tactic', 't_lever'], ['money', 35]]),
      // 현장 학습 3단: 진흙 하역장 수레 — 마찰력(f = μN)
      { id: 'les-friction', kind: 'rune', x: 20.8, name: '진흙 하역장 수레 · 마찰력 측정대', run: [
        ['if', '!engraved:friction',
          [['observe', 'friction', [
            ['msg', '오르페이아|explain', '바위가 진흙 바닥을 누르는 수직항력 N에 바닥 마찰계수 μ를 곱한 만큼 『마찰력 f = μN』이 버티고 있어요!'],
            ['note', 'friction'],
            ['engrave', 'friction', [['msg', '메이리|smile', '수레 앞 진흙탕에서 마찰 슬라임이 꿈틀거려! 방금 새긴 마찰력 식으로 밀어붙이자!']]]]]],
          [['choice', [
            ['진흙 수레 마찰 다시 관찰하기', [['observe', 'friction']]],
            ['마찰력(f = μN) 판서 다시 보기', [['note', 'friction']]],
            ['각인석 다시 연습하기', [['engrave', 'friction']]],
            ['닫는다', []]], '오르페이아|smile', '진흙 하역장 마찰력 측정대예요.']]]] },
      // 현장 학습 4단: 강철 지렛대 시험대 — 모멘트(M = F × d)
      { id: 'les-moment', kind: 'rune', x: 26.8, name: '강철 지렛대 시험대 · 모멘트 각인석', run: [
        ['if', '!engraved:moment',
          [['lab', 'moment', [
            ['msg', '오르페이아|excited', '회전 받침점에서 멀리 잡을수록 돌리는 힘 『모멘트 M = F × d』가 비례해서 커지는 걸 손끝으로 확인하셨죠? 이제 공식 카드로 새겨요!'],
            ['note', 'moment'],
            ['engrave', 'moment', [['msg', '오르페이아|smile', '앞길에 모멘트 마물이 나타났어요! 힘과 팔 길이의 곱을 실전에서 바로 써 봐요!']]]]]],
          [['choice', [
            ['강철 지렛대 실험(LAB) 다시 하기', [['lab', 'moment']]],
            ['모멘트(M = F × d) 판서 다시 보기', [['note', 'moment']]],
            ['각인석 다시 연습하기', [['engrave', 'moment']]],
            ['닫는다', []]], '오르페이아|smile', '강철 지렛대 모멘트 각인석이에요.']]]] },
      // 현장 학습 5단: 현무암 거석 앞 받침돌 쐐기 자리 — 힘과 모멘트의 평형(ΣM = 0)
      { id: 'les-equilibrium', kind: 'rune', x: 32.8, name: '받침돌 쐐기 자리 · 평형 각인석', run: [
        ['if', '!engraved:equilibrium',
          [['msg', '상철', '삼 미터짜리 강철 지렛대 봉을 거석 밑에 깊숙이 박고, 바위 끝에서 삼십 센티미터 자리에 화강암 쐐기돌을 받침점으로 괴면 준비 끝이야.'],
           ['msg', '오르페이아|excited', '받침돌 양쪽의 돌림힘이 같아지는 『평형(F₁·a = F₂·b)』 지점만 짚으면 맨몸 체중으로도 이만 뉴턴 바위가 들려요! 마지막 평형 카드를 새겨요!'],
           ['note', 'equilibrium'],
           ['engrave', 'equilibrium', [['msg', '오르페이아|smile', '지렛대 평형 카드까지 준비 완료! 앞의 파수 마물을 치우고 동쪽 끝 『성벽 낙석 현무암 거석』을 들어 올려요!']]]],
          [['choice', [
            ['힘과 모멘트의 평형 판서 다시 보기', [['note', 'equilibrium']]],
            ['평형 실험(LAB) 해 보기', [['lab', 'equilibrium']]],
            ['각인석 다시 연습하기', [['engrave', 'equilibrium']]],
            ['무게중심·합성 도심 각인 (선택)', [['note', 'centroid'], ['engrave', 'centroid']], 'chDone_ch02'],
            ['닫는다', []]], '오르페이아|smile', '받침돌 쐐기 자리 평형 각인석이에요.']]]] },
      door('to-mine', 36.8, '갱도 승강장', ['arcadia-mine', 25, 9, 'right'], {
        cond: 'chMid_ch04|chDone_ch04', lock: '광산 수직 승강 바구니가 멈춰 서 있다. 성채 마당 통행 허가가 떨어진 뒤에 가동된다.' }),
      { id: 'save-wall-boss', kind: 'save', x: 38.4 },
      { id: 'wall-boulder-boss', kind: 'sign', x: 40.6, name: '성벽 낙석 현무암 거석', run: [
        ['if', 'arcCh02BoulderDone !chMid_ch02',
          [['msg', '오르페이아|smile', '주인님이 지렛대로 번쩍 들어 올려 치워 둔 현무암 거석 자리예요! 모멘트 평형 수련을 다시 해 보실래요?'],
           ['choice', [
             ['지렛대 평형 재수련 (연습-496)', [['battle', '연습-496', 1, 11]]],
             ['그만둔다', []]], '현무암 거석', '다시 지렛대 하중을 시험할까?']],
          [['if', '!card:sp-weight|!card:sp-lever',
            [['msg', '오르페이아|worry', '주인님, 이만 뉴턴짜리 거석을 들어 올리려면 무게(W = mg)와 지렛대 평형(F₂ = F₁a/b) 카드가 모두 필요해요! 왼편 현장 각인석들을 차례대로 밟고 오세요!']],
            [['msg', '오르페이아|excited', '수레를 짓누른 이만 뉴턴짜리 현무암 거석이에요! 지렛대 받침점 모멘트 평형(ΣM = 0)으로 번쩍 들어 올려요, 주인님!'],
             ['battle', '연습-496', 1, 11],
             ['set', 'arcCh02BoulderDone', 1],
             ['if', 'chMid_ch02', [['chresume', 'ch02', 'after_map']]]]]]]] },
      chest('c-crane', 38.5, 0, [['item', 'a_leather'], ['money', 70]]),
    ],
    monsters: [
      { id: 'w1', pool: { concepts: ['mass-weight'], n: [1, 2] }, x: 11.4, move: 'patrol', r: 1.8, cond: 'engraved:mass-weight' },
      { id: 'w2', pool: { concepts: ['force-resolve'], n: [1, 2] }, x: 17.6, move: 'patrol', r: 1.8, cond: 'engraved:force-resolve' },
      { id: 'w3', pool: { concepts: ['friction'], n: [1, 2] }, x: 23.8, move: 'patrol', r: 1.8, cond: 'engraved:friction' },
      { id: 'w4', pool: { concepts: ['moment'], n: [1, 2] }, x: 29.8, move: 'patrol', r: 1.8, cond: 'engraved:moment' },
      { id: 'w5', pool: { concepts: ['equilibrium'], n: [1, 2] }, x: 35.0, move: 'patrol', r: 1.4, cond: 'engraved:equilibrium' },
      { id: 'w6', pool: { concepts: ['moment', 'equilibrium'], n: [1, 3] }, x: 33.5, y: 1.4, move: 'patrol', r: 2.5, cond: 'engraved:equilibrium' },
    ] };

  // 2-2. 강철 성채 마당 — 공방 증축 · 유압 승강(힘 12) 무기고 · 병영(5장) · 망루(6장)
  const oldD2 = toSide('arcadia-d2', { name: '제2구역 · 강철 성채 마당', w: 62, h: 9, ground: 8, ...D2, mini: { x: 2, y: 4, region: 'd2' },
    props: [['pxb_lamp', 3], ['pxb_shop', 12], ['pxb_barracks', 24], ['pxb_crates', 31], ['pxb_lamp', 34], ['pxf_anvil_furnace', 44], ['pxb_lamp', 58]],
    plats: [[50, 4.2, 9]],
    ladders: [[49.6, 4.2, 8]],
    gates: [{ id: 'armory', x: 54.3, y: 1.6, h: 2.6, need: 'hyd_lift',
      note: '성채 2층 중장비 무기고의 수 톤짜리 압착 철문이다. 파스칼의 유압 승강기를 연결해야 들어 올릴 수 있다.' }],
    exits: { left: ['arcadia-wall', 44.8, 10, 'left'], right: ['arcadia-tower', 1.2, 21, 'right'] },
    exitLock: { right: ['chMid_ch06|chDone_ch06', '북측 망루로 통하는 철문 너머에서 보강 비계 공사가 한창이다. 북측 망루 급파 지령 이후에 열린다.'] } },
    { save: 5.5, 'steel-shop-door': 12, 'steel-smith': 14.4, brun: 15.8, 'steel-tablet': 18, 'rune-stress': 19.6, 'rune-vessel': 21.2,
      'lab-d2-stress': 30, 'lab-d2-beam': 32, 'seal-altar': 37, d2m1: 27, d2m2: 40, d2m3: 47, d2boss: 52 },
    [
      { id: 'foundry-board', kind: 'sign', x: 9.2, name: '성채 공방 증축 도면대', run: [
        ['choice', [
          ['강철 성채 보강 공방을 증축한다', [['build', 'arcadia-foundry']]],
          ['브룬의 단면 계수 개인 의뢰 확인', [['offer', 'q-sub-brun']]],
          ['닫는다', []]], '오르페이아|smile', '성채 공방 설비를 증축하면 브룬 씨 가게에 고급 판금 조끼와 탄성 전술 카드가 들어와요!']] },
      { id: 'portal', kind: 'portal', x: 7.4, name: '강철 성채 마당' },
      door('to-barracks', 24, '병영 · 지하 연병장', ['arcadia-barracks', 1.6, 5, 'right'], {
        cond: 'chMid_ch05|chDone_ch05', lock: '근위기사단 병영과 심층 권양기 연병장 입구다. 권양기 비틀림 작전 개시 후 출입이 허가된다.' }),
      door('to-furnace', 44, '용광로 결계실', ['arcadia-furnace', 1.6, 8, 'right']),
      chest('c-armory', 57, 4.2, [['item', 'a_plate'], ['tactic', 't_hooke']]),
    ]);
  {
    const W = window.WORLD?.nodes || {}; if (W['arcadia-d2']) W['arcadia-d2'].at = [3, 8, 'right'];
  }

  // 2-3. 강철 성채 용광로 — 보스 앞 세이브 포인트 · 테사 결전(c04) · 단열 돌파(힘 7) 노심 금고
  M['arcadia-furnace'] = { id: 'arcadia-furnace', side: true, pixel: true, name: '강철 성채 · 용광로', bgm: 'bgm_tension',
    w: 34, h: 9, ground: 8, view: 300, wall: 'pxl_smithy_wall', look: { floor: '#2a1c14', ceil: '#1c120c', under: '#140c08' }, mini: { x: 4.5, y: 6, w: 3, region: 'd2' },
    props: [['pxf_anvil_furnace', 8], ['pxf_steam_boiler', 15], ['pxf_steam_pipe', 21], ['pxf_steam_boiler', 30]],
    plats: [[10, 6, 6]],
    gates: [{ id: 'core-heat', x: 25.8, h: 3, need: 'thermo_veil',
      note: '용광로 최심부 노심 통로에서 살을 태울 듯한 고열 증기가 뿜어져 나온다. 열전달을 차단하는 단열 장막 없이는 한 발짝도 들어갈 수 없다.' }],
    exits: {},
    events: [
      door('out', 1.6, '성채 마당으로', ['arcadia-d2', 44, 8, 'left']),
      { id: 'save', kind: 'save', x: 5.2 },
      { id: 'furnace-tech', kind: 'npc', x: 7.4, name: '화로 기술병', color: '#b86a48', run: [
        ['msg', '화로 기술병', '용광로 안쪽은 테사 님의 강철 압력과 열기가 소용돌이치는 결계 구역입니다! 단단히 정비하고 들어가십시오!']] },
      chest('c-core', 30.6, null, [['relic', 'r_gusset'], ['money', 160]]),
    ],
    monsters: [
      { id: 'u1', pool: { concepts: ['stress'], n: [1, 2] }, x: 12, y: 6, move: 'patrol', r: 2 },
      { id: 'u2', pool: { parts: ['1-1'], n: [1, 3] }, x: 18, move: 'patrol', r: 2.5 },
    ] };
  { const t = (oldD2.events || []).find(e => e.id === 'tessa-duel'); if (t) { const o = { ...t, x: 22.4 }; delete o.y; M['arcadia-furnace'].events.splice(3, 0, o); } }

  // 2-4. 병영과 지하 연병장(5장) — 레오나 지휘석 · 권양기 수직갱 던전 · c05 토르카 결전 · 비틀림 토크 창고
  M['arcadia-barracks'] = { id: 'arcadia-barracks', side: true, pixel: true, name: '강철 성채 · 병영과 지하 연병장', bgm: 'bgm_field',
    w: 32, h: 11, ground: 10, view: 300, wall: 'pxl_smithy_wall', look: { floor: '#262a30', ceil: '#181b20', under: '#121418' }, mini: { x: 1, y: 6, w: 3, region: 'd2' },
    props: [['pxf_bed', 6, 5], ['pxf_bed', 9, 5], ['pxf_table', 13, 5], ['pxf_shelf', 4, 10], ['pxf_crane', 26, 10]],
    plats: [[0, 5, 22]],
    ladders: [[21.4, 5, 10]],
    gates: [{ id: 'store', x: 7.7, h: 2.6, need: 'torque',
      note: '지하 병기 창고의 원형 기어 셔터가 비틀려 맞물려 있다. 토르카의 비틀림 토크로 되돌려야 열린다.' }],
    exits: {},
    events: [
      door('out', 1.6, '성채 마당으로', ['arcadia-d2', 24, 8, 'left'], { y: 5 }),
      { id: 'barracks-leona', kind: 'npc', x: 12.2, y: 5, name: '레오나', sprite: 'leona', color: '#3b6ea8', run: [
        ['if', 'slot:저녁',
          [['msg', '레오나|shy', '…병영 숙소까지 내려왔군, 상철. 아래층 연병장의 권양기 수직갱과 토르카의 결계는 네 손에 달렸다.'],
           ['choice', [
             ['무기고에서 레오나의 흉갑 버클을 정비한다', [['vn', 'h_heroine_leona'], ['stat', 'nerve', 1]]],
             ['권양기 비틀림 임무를 보고·확인한다', [['offer', 'q-arc-05']]],
             ['단면·비틀림 공식을 각인한다', [['engrave', 'section'], ['engrave', 'torsion'], ['engrave', 'beam-reaction'], ['engrave', 'sfd-bmd']]],
             ['경례하고 물러난다', []]], '레오나|shy', '용건을 말해라.']],
          [['choice', [
             ['권양기 비틀림 임무 확인', [['offer', 'q-arc-05']]],
             ['단면·비틀림·보의 힘 각인하기', [['engrave', 'section'], ['engrave', 'torsion'], ['engrave', 'beam-reaction'], ['engrave', 'sfd-bmd']]],
             ['물러난다', []]], '레오나|serious', '사다리 아래는 심층 권양기 연병장이다. 준비를 단단히 마치고 내려가라.']]]] },
      { id: 'lab-section', kind: 'lab', x: 16.4, y: 5, concept: 'section' },
      { id: 'lab-sfd', kind: 'lab', x: 18.8, y: 5, concept: 'sfd-bmd' },
      chest('c-store', 4.6, null, [['item', 'w_torque'], ['money', 80]]),
      { id: 'ob-safety', kind: 'observe', x: 10.6, concept: 'safety-factor' },
      { id: 'save', kind: 'save', x: 23.2 },
      { id: 'shaft-gate', kind: 'sign', x: 25.2, name: '심층 권양기 수직갱 입구', run: [
        ['msg', '수직갱 명판', '「제2구역 군용 권양기 수직갱 — 구동축 비틀림 및 외팔보 시험 회랑」'],
        ['choice', [
          ['수직갱으로 진입한다 (갈림길 던전)', [['dungeon', 'arcadia-shaft-dg']]],
          ['물러선다', []]], '오르페이아|explain', '안쪽 끝에 비틀림 수호 보스(2025-1-6)가 자리 잡고 있어요!']] },
      { id: 'seal-altar-c05', kind: 'sign', x: 27.4, name: '전단·비틀림 봉인 수련석', run: [
        ['msg', '오르페이아|explain', '토르카의 결계를 지탱하는 4대 수호 파동이에요. 남은 보스를 골라 제압하면 결전이 열려요!'],
        ['choice', [
          ['단면 · 비틀림 수호자 (2026-1-15 / 2025-1-6)', [['battle', '2026-1-15', 1], ['battle', '2025-1-6', 1]]],
          ['보의 반력 · 선도 수호자 (2025-3-14 / 2025-1-14)', [['battle', '2025-3-14', 1], ['battle', '2025-1-14', 1]]],
          ['물러선다', []]], '전단·비틀림 수련석', '어느 봉인을 깨뜨릴까?']] },
      { id: 'torca-duel', kind: 'npc', x: 29.8, name: '비틀림의 토르카', sprite: 'torca', color: '#8f5bd8', run: [
        ['if', 'arcTorcaJoined',
          [['msg', '토르카|dmg', '후훗, 내 독침 꼬리에 또 비틀림 모멘트를 걸어 보려고 찾아왔니, 조율사?♥'],
           ['choice', [
             ['다시 결전(부위 파괴)을 치른다', [['duel', 'c05', [['msg', '토르카|shy', '아앙… 몇 번을 다시 맞물려도 네 계산엔 독침이 꼼짝을 못 하네…♥']], []]]],
             ['그만둔다', []]], '토르카|dmg', '어쩔 셈이야, 내 계약자?']],
           [['msg', '토르카|armor', '감히 내 권양기 둥지까지 내려오다니! 네 그 뻣뻣한 자존심을 극관성모멘트 끝까지 비틀어 꺾어 주마!'],
            ['duel', 'c05',
              [['set', 'arcTorcaJoined', 1], ['join', 'c05'], ['tactic', 't_stress'],
               ['if', 'chMid_ch05', [['chresume', 'ch05', 'after_map']], [['vn', 'sc_c05_torca_tamed']]]],
              [['msg', '오르페이아|explain', '결계가 남아 있다면 바로 옆 「전단·비틀림 봉인 수련석」과 「심층 권양기 수직갱」 보스를 먼저 제압해 보세요!']]]]]] },
    ],
    monsters: [
      { id: 'b1', pool: { parts: ['1-3'], n: [1, 2] }, x: 14, move: 'patrol', r: 2.2 },
      { id: 'b2', pool: { parts: ['1-4'], n: [1, 3] }, x: 18.6, move: 'patrol', r: 2 },
      { id: 'b3', pool: { parts: ['1-3'], n: [1, 2] }, x: 12, y: 2.4, move: 'fly', r: 3 },
    ] };

  // 2-5. 강철 광산 갱도 — 던전 앞 세이브 · 고참 광부 · 열팽창(힘 5) 빙결갱
  M['arcadia-mine'] = { id: 'arcadia-mine', side: true, pixel: true, name: '제2구역 · 강철 광산 갱도', bgm: 'bgm_tension',
    w: 50, h: 10, ground: 9, bg: ['pxl_steel_night'], floor: 'pxg_sewer_stone', haze: 0, look: { sky: '#0a0c12', floor: '#24201c', trim: '#6a5a40' }, mini: { x: 26, y: 7, region: 'd2' },
    props: [['pxf_minecart', 10], ['pxf_crane', 25], ['pxf_minecart', 33, null, { flip: 1 }]],
    plats: [[14, 7, 5], [18, 5.2, 5]],
    gates: [{ id: 'ice', x: 38.8, h: 3, need: 'melt',
      note: '폐쇄된 동쪽 빙결갱 입구가 만년빙처럼 두꺼운 마력 얼음으로 얼어붙어 있다. 화염 율령의 열팽창으로 녹여야 들어갈 수 있다.' }],
    exits: { left: ['arcadia-sluice', 46.6, 7, 'left'] },
    events: [
      { id: 'miner-npc', kind: 'npc', x: 22.8, name: '고참 광부', color: '#9a7e62', run: [
        ['msg', '고참 광부', '서쪽 터널은 하층 수문 배수로 뒷벽과 이어져 있고, 동쪽 끝 빙결갱엔 특등 강철 잉곳 홀이 잠들어 있다네! 얼음을 녹일 불씨만 있다면 말이지!']] },
      door('lift', 25, '승강장 — 성벽 현장으로', ['arcadia-wall', 36, 10, 'left']),
      { id: 'save', kind: 'save', x: 28 },
      { ...(evOf('arcadia-d2', 'mine-gate') || (oldD2.events || []).find(e => e.id === 'mine-gate') || { id: 'mine-gate', kind: 'sign', run: [['dungeon', 'arcadia-mine-dg']] }), x: 31 },
      chest('c-shelf', 20.5, 5.2, [['tactic', 't_s_gusset'], ['money', 45]]),
      chest('c-ice', 44, null, [['item', 'w_ingot'], ['money', 130]]),
    ],
    monsters: [
      { id: 'n1', pool: { parts: ['1-2'], n: [1, 2] }, x: 8, move: 'patrol', r: 2.5 },
      { id: 'n2', pool: { parts: ['1-1'], n: [1, 2] }, x: 16, y: 7, move: 'patrol', r: 1.5 },
      { id: 'n3', pool: { parts: ['1-2'], n: [1, 3] }, x: 35, y: 3, move: 'hang' },
    ] };

  // 2-6. 성벽 북측 망루(6장) — 굽힘·좌굴 LAB/각인 · c06 필리아 결전 · 첨탑 활공대
  M['arcadia-tower'] = { id: 'arcadia-tower', side: true, pixel: true, name: '제2구역 · 성벽 북측 망루', bgm: 'bgm_field',
    w: 20, h: 22, ground: 21, ...D2, mini: { x: 0, y: 1, w: 2, h: 4, region: 'd2' },
    plats: [[1, 17.4, 9], [8, 14.2, 10], [2, 11, 10], [8, 7.8, 11], [1, 4.6, 10], [8, 1.6, 11]],
    ladders: [[2, 17.4, 21], [9, 14.2, 17.4], [11, 11, 14.2], [9, 7.8, 11], [10.4, 4.6, 7.8], [8.6, 1.6, 4.6]],
    secret: { ladders: [[17.6, 7.8, 21]] },
    exits: { left: ['arcadia-d2', 60.8, 8, 'left'] },
    events: [
      { id: 'save', kind: 'save', x: 4, y: 17.4 },
      { id: 'lab-bending', kind: 'lab', x: 6.4, y: 17.4, concept: 'bending-stress' },
      { id: 'lab-buckling', kind: 'lab', x: 8.6, y: 11, concept: 'buckling' },
      chest('c-mid', 3.6, 11, [['tactic', 't_s_harden'], ['money', 60]]),
      { id: 'tower-tablet', kind: 'sign', x: 3.4, y: 4.6, name: '망루 구조 각인판', run: [
        ['choice', [
          ['굽힘응력 · 처짐 각인하기', [['engrave', 'bending-stress'], ['engrave', 'beam-shear'], ['engrave', 'deflection']]],
          ['부정정보 · 조합응력 · 좌굴 각인하기', [['engrave', 'indeterminate-beam'], ['engrave', 'combined-stress'], ['engrave', 'buckling']]],
          ['닫는다', []]], '오르페이아|explain', '꼭대기 첨탑의 필리아와 맞서기 전에 보와 기둥 술식을 새겨 두세요!']] },
      { id: 'seal-altar-c06', kind: 'sign', x: 6.8, y: 4.6, name: '굽힘·좌굴 봉인 수련석', run: [
        ['msg', '오르페이아|explain', '필리아의 첨탑 결계를 지탱하는 6대 기둥 보스예요!'],
        ['choice', [
          ['굽힘 · 전단 · 처짐 수호자 (2026-1-16 / 2025-3-15 / 2025-3-4)', [['battle', '2026-1-16', 1], ['battle', '2025-3-15', 1], ['battle', '2025-3-4', 1]]],
          ['부정정보 · 조합 · 좌굴 수호자 (2026-1-2 / 2025-3-3 / 2025-3-5)', [['battle', '2026-1-2', 1], ['battle', '2025-3-3', 1], ['battle', '2025-3-5', 1]]],
          ['물러선다', []]], '굽힘·좌굴 수련석', '어느 봉인 기둥을 시험할까?']] },
      { id: 'save-top', kind: 'save', x: 10.2, y: 1.6 },
      { id: 'philia-duel', kind: 'npc', x: 15.6, y: 1.6, name: '굽힘의 필리아', sprite: 'philia', color: '#7d8da6', run: [
        ['if', 'arcPhiliaJoined',
          [['msg', '필리아|dmg', '조율사여, 이 망루 꼭대기의 바람은 그대와 함께 맞을 때 가장 평온하구나.'],
           ['choice', [
             ['다시 결전(부위 파괴)을 치른다', [['duel', 'c06', [['msg', '필리아|shy', '으으… 그대의 지점 반력 앞에서는 내 석조 날개도 사르르 무너지는구나…♥']], []]]],
             ['그만둔다', []]], '필리아|dmg', '무엇을 명하겠느냐?']],
          [['msg', '필리아|armor', '이 북측 첨탑의 처짐과 좌굴은 내가 수백 년간 홀로 짊어진 숙명…! 마력 없는 자여, 내 기둥을 꺾어 보거라!'],
           ['duel', 'c06',
             [['set', 'arcPhiliaJoined', 1], ['join', 'c06'], ['tactic', 't_euler'],
              ['if', 'chMid_ch06', [['chresume', 'ch06', 'after_map']], [['vn', 'sc_c06_philia_tamed']]]],
             [['msg', '오르페이아|explain', '결계가 굳게 닫혀 있다면 바로 아래층 「굽힘·좌굴 봉인 수련석」의 수호 보스들을 먼저 진정시켜 보세요!']]]]]] },
      { id: 'glide', kind: 'door', x: 18.4, y: 1.6, name: '첨탑 활공대', run: [
        ['if', 'power:glide chDone_ch08',
          [['go', 'arcadia-garden', 3, 2, 'right']],
          [['if', 'power:glide',
            [['msg', '', '성벽 너머 벨몬트 공작저 정원이 내려다보이지만 상공에 귀족가 방범 결계가 쳐져 있다. 공작저 정식 출입 허가를 얻은 뒤에 활공해 내려가자.']],
            [['msg', '', '첨탑 난간 끝이다. 성벽 너머 언덕 정원이 아득히 내려다보이지만 맨몸으로 뛰어내리기엔 너무 멀다.']]]]]] },
    ],
    monsters: [
      { id: 't1', pool: { parts: ['1-5'], n: [1, 2] }, x: 14, y: 14.2, move: 'patrol', r: 2.5 },
      { id: 't2', pool: { parts: ['1-6'], n: [1, 2] }, x: 7, y: 9, move: 'fly', r: 3 },
      { id: 't3', pool: { parts: ['1-5'], n: [1, 3] }, x: 13, y: 1.6, move: 'patrol', r: 1.8 },
      { id: 't4', pool: { parts: ['1-6'], n: [1, 2] }, x: 6, y: 1, move: 'hang' },
    ] };

  // ═════════ 제3구역 · 귀족가·증기역 ═════════
  // 3-1. 귀족가 대로(3장 개방) — 동→서 4단 마차 추격 각인(등가속도→기울기→넓이→뉴턴 법칙) · 폭주 마차 제동선(ch03 보스) · 살롱 · 증기역 · 정원 · 오페라
  M['arcadia-noble'] = { id: 'arcadia-noble', side: true, pixel: true, name: '제3구역 · 귀족가 대로', bgm: 'bgm_daily',
    w: 64, h: 8, ground: 7, ...D3, mini: { x: 16, y: 2, region: 'd3' },
    props: [['pxb_lamp', 9], ['pxf_carriage', 14.6], ['pxb_lamp', 21], ['pxb_commerce_hall', 28], ['pxf_fountain', 37], ['pxb_lamp', 42], ['pxb_opera_hall', 49], ['pxb_lamp', 59]],
    plats: [[1.4, 3.2, 6], [40, 1.6, 4]],
    ladders: [[7, 3.2, 7]],
    exits: { left: ['arcadia-garden', 54.8, 9, 'left'], right: ['arcadia-station', 1.2, 8, 'right'] },
    exitLock: {
      left: ['chMid_ch08|chDone_ch08', '벨몬트 공작저 정문 철창이 굳게 닫혀 있다. 공작저 보일러 긴급 호출을 받은 뒤에 출입이 허가된다.'],
      right: ['chMid_ch07|chDone_ch07', '중앙 증기역 진입로에 고압 배관 점검 울타리가 쳐져 있다. 상회가 화로 소동에 나선 뒤에 열린다.']
    },
    events: [
      door('roof-in', 4, '지붕길 뒷담', ['arcadia-roof', 40.6, 4, 'left'], { y: 3.2 }),
      { id: 'noble-carriage-boss', kind: 'sign', x: 14.6, name: '폭주 증기 마차 제동선', run: [
        ['if', 'arcCh03CarriageDone !chMid_ch03',
          [['msg', '오르페이아|smile', '주인님이 강철 와이어로 벨몬트 공작가 마차를 멈춰 세웠던 자리예요! 운동·제동력 수련을 다시 해 보실래요?'],
           ['choice', [
             ['마차 제동력 재수련 (연습-488)', [['battle', '연습-488', 1, 16]]],
             ['등가속도 주행 거리 수련 (연습-487)', [['battle', '연습-487', 1, 15]]],
             ['그만둔다', []]], '마차 제동 지점', '어느 연습을 할까?']],
          [['if', '!card:sp-fma|!card:sp-v-at',
            [['msg', '오르페이아|worry', '주인님, 폭주 마차를 강철 와이어로 멈춰 세우려면 등가속도(v = v₀ + at)와 뉴턴 제2법칙(F = ma) 카드가 둘 다 필요해요! 오른편 대로변의 이정표와 와이어 앵커 각인석부터 차례대로 밟고 오세요!']],
            [['msg', '오르페이아|serious', '샤를로트 영애가 탄 폭주 증기 마차가 분수대 코앞까지 밀려왔어요! 방금 새긴 뉴턴 제2법칙(F = ma)과 등가속도 술식으로 알짜 제동력을 걸어 세워요!'],
             ['battle', '연습-488', 1, 16],
             ['set', 'arcCh03CarriageDone', 1],
             ['if', 'chMid_ch03', [['chresume', 'ch03', 'after_map']]]]]]]] },
      // 추격 학습 4단(서쪽 제동 지점 직전): 가로수 강철 와이어 앵커 — 뉴턴의 운동 제2법칙(F = ma)
      { id: 'les-newton', kind: 'rune', x: 20.4, name: '가로수 와이어 앵커 · 뉴턴 법칙 각인석', run: [
        ['if', '!engraved:newton-law',
          [['msg', '상철', '이 아름드리 가로수 기둥에 화물용 강철 와이어를 감아서 마차 뒷굴대에 걸자. 필요한 감속도에 마차 질량을 곱하면 버텨야 할 알짜 제동력이 나오지.'],
           ['msg', '오르페이아|serious', '바로 뉴턴의 제2법칙 『F = ma』예요! 무게(N)가 아니라 질량(kg)을 넣어야 하고, 당기는 힘에서 마찰력을 뺀 값이 알짜힘이에요! 마지막 제동 카드를 새겨요!'],
           ['note', 'newton-law'],
           ['engrave', 'newton-law', [['msg', '메이리|smile', '제동선 준비 완료! 바로 앞 관성 마물을 뚫고 서쪽 끝 폭주 마차를 멈춰 세우자!']]]],
          [['choice', [
            ['뉴턴의 운동 제2법칙(F = ma) 판서 다시 보기', [['note', 'newton-law']]],
            ['각인석 다시 연습하기', [['engrave', 'newton-law']]],
            ['닫는다', []]], '오르페이아|smile', '가로수 강철 와이어 앵커 각인석이에요.']]]] },
      { id: 'save', kind: 'save', x: 22.6 },
      { id: 'fire-shop', kind: 'door', x: 25.2, name: '마도상회 기관부 지점', run: [['shop', 'fire']] },
      door('to-salon', 28, '상회가 살롱', ['arcadia-salon', 1.6, 6.4, 'right'], {
        cond: 'chDone_ch06', lock: '살롱 집사가 정중히 고개를 숙인다. 「빅토리아 회장님의 초청장을 받으신 귀빈만 입장하실 수 있습니다.」' }),
      // 추격 학습 3단: 스키드 마크 제동 구간 — 속도-시간 그래프의 넓이(이동 거리)
      { id: 'les-area', kind: 'rune', x: 32.0, name: '대리석 스키드 마크 · 그래프 넓이 각인석', run: [
        ['if', '!engraved:graph-area',
          [['lab', 'graph-area', [
            ['msg', '오르페이아|explain', '속도-시간(v-t) 선 아래쪽 도형의 넓이가 곧 마차가 미끄러져 내려온 총 이동 거리(s)예요! 선도 넓이 읽기 능력을 마도서에 새겨 두어요!'],
            ['note', 'graph-area'],
            ['engrave', 'graph-area', [['msg', '오르페이아|excited', '선도 넓이 판독 각인 완료! 앞쪽 거리 마물을 치우고 세이브 포인트 너머 가로수 제동 지점으로 달려요!']]]]]],
          [['choice', [
            ['속도-시간 선도 넓이 실험(LAB) 다시 하기', [['lab', 'graph-area']]],
            ['속도-시간 그래프 판서 다시 보기', [['note', 'graph-area']]],
            ['각인석 다시 연습하기', [['engrave', 'graph-area']]],
            ['닫는다', []]], '오르페이아|smile', '대리석 스키드 마크 넓이 각인석이에요.']]]] },
      { id: 'elena-noble', kind: 'npc', x: 34.0, name: '엘레나', sprite: 'elena', cond: 'chDone_ch06', color: '#e898b0', run: [
        ['if', '!arcElenaNobleMet', [['set', 'arcElenaNobleMet', 1], ['vn', 'sc_arc_elena_noble']]],
        ['msg', '엘레나|shy', '흥, 뭐예요 무술사! 밤중에 하숙집 다락방 창문은 절대 안 두드릴 거니까 괜히 기다리지 말아요!']] },
      // 추격 학습 2단: 마차에서 튕겨 나온 황동 주행기록계 — 그래프의 기울기(가속도)
      { id: 'les-slope', kind: 'rune', x: 39.4, name: '떨어진 주행기록계 · 그래프 기울기 각인석', run: [
        ['if', '!engraved:graph-slope',
          [['lab', 'graph-slope', [
            ['msg', '오르페이아|excited', '마차에서 튕겨 나온 주행기록지의 속도-시간(v-t) 직선 기울기(Δv/Δt)가 바로 비탈길 가속도(a)예요! 기울기 읽기 능력을 각인해요!'],
            ['note', 'graph-slope'],
            ['engrave', 'graph-slope', [['msg', '메이리|smile', '분수대 앞에 그래프 정령이 튀어나왔어! 기울기 변화율로 단숨에 꺾어 주자!']]]]]],
          [['choice', [
            ['주행기록계 기울기 실험(LAB) 다시 하기', [['lab', 'graph-slope']]],
            ['속도-시간 그래프 판서 다시 보기', [['note', 'graph-slope']]],
            ['각인석 다시 연습하기', [['engrave', 'graph-slope']]],
            ['닫는다', []]], '오르페이아|smile', '황동 주행기록계 기울기 각인석이에요.']]]] },
      chest('c-balcony', 42, 1.6, [['relic', 'r_feather'], ['money', 120]]),   // 고공 도약(힘 15)
      // 추격 학습 1단(VN 직결): 비탈길 파손된 거리 이정표 — 등가속도 운동 3공식
      { id: 'les-speed', kind: 'rune', x: 46.6, name: '파손된 비탈길 이정표 · 등가속도 각인석', run: [
        ['if', '!engraved:speed-accel',
          [['msg', '상철', '얼음벽을 부수고 지나간 바퀴 자국이 이정표 옆에 선명하네. 시속(km/h)은 3.6으로 나눠 초속(m/s)으로 통일하는 것부터 잊지 말자.'],
           ['msg', '오르페이아|explain', '방금 본 등가속도 3공식 카드를 먼저 마도서에 새겨서 서쪽으로 도망치는 폭주 마차를 추격해요, 주인님!'],
           ['engrave', 'speed-accel', [['msg', '오르페이아|excited', '등가속도 카드 3장 모두 각인 완료! 바로 앞 비탈길의 가속 정령을 뚫고 서쪽으로 달려요!']]]],
          [['choice', [
            ['등가속도 운동 3공식 판서 다시 보기', [['note', 'speed-accel']]],
            ['비탈길 가속도 실험(LAB) 해 보기', [['lab', 'speed-accel']]],
            ['각인석 다시 연습하기', [['engrave', 'speed-accel']]],
            ['닫는다', []]], '오르페이아|smile', '비탈길 등가속도 이정표 각인석이에요.']]]] },
      door('to-opera', 49, '오페라 극장 「벨벳 기어」', ['arcadia-opera', 38.4, 11, 'left'], {
        cond: 'chMid_ch09|chDone_ch09', lock: '「오페라 극장 회전무대 응축기 정비 중 — 공연 개막 전까지 일반 출입 통제」 안내판이 서 있다.' }),
      { id: 'noble-gent', kind: 'npc', x: 51.2, name: '산책하는 귀족 신사', color: '#8a6a9a', run: [
        ['msg', '산책하는 귀족 신사', '허허, 방금 벨몬트 공작가 증기 마차가 연기를 뿜으며 서쪽 분수대 쪽으로 미끄러져 내려갔소! 조심하시오!']] },
      door('to-d1', 56, '언덕 계단 — 길드 거리로', ['arcadia-d1', 60.4, 6, 'left']),
    ],
    monsters: [
      { id: 'o1', pool: { concepts: ['speed-accel'], n: [1, 2] }, x: 43.2, move: 'patrol', r: 1.8, cond: 'engraved:speed-accel' },
      { id: 'o2', pool: { concepts: ['graph-slope'], n: [1, 2] }, x: 36.2, move: 'patrol', r: 1.6, cond: 'engraved:graph-slope' },
      { id: 'o3', pool: { concepts: ['graph-area'], n: [1, 2] }, x: 29.8, move: 'patrol', r: 1.2, cond: 'engraved:graph-area' },
      { id: 'o4', pool: { concepts: ['newton-law'], n: [1, 2] }, x: 17.6, move: 'patrol', r: 1.4, cond: 'engraved:newton-law' },
    ] };

  // 3-2. 상회가 살롱(6장 뒤 입장 · 7장 c07 칼로리 결전) — 빅토리아 회장 · 열역학 1법칙/이상기체 LAB · 와인 저장고(열팽창 힘 5)
  M['arcadia-salon'] = { id: 'arcadia-salon', side: true, pixel: true, name: '제3구역 · 상회가 살롱', bgm: 'bgm_daily',
    w: 28, h: 7, ground: 6.4, view: 280, wall: 'pxl_manor_wall', look: { floor: '#3a1e22', ceil: '#24121a', under: '#1a0c10' }, mini: { x: 15.5, y: 0, w: 2, region: 'd3' },
    props: [['pxf_door', 1.6], ['pxf_velvet_sofa', 6.8], ['pxf_table', 10.2], ['pxf_fireplace', 14.2], ['pxf_velvet_sofa', 17.4, null, { flip: 1 }], ['pxf_frame', 10.2, 4.4]],
    gates: [{ id: 'cellar-ice', x: 22.8, h: 2.4, need: 'melt',
      note: '살롱 안쪽 빈티지 와인 저장고 문이 과냉각 마법 사고로 꽁꽁 얼어붙어 있다. 칼로리의 열팽창으로 녹이면 열릴 것 같다.' }],
    exits: {},
    events: [
      door('out', 1.6, '귀족가 대로로', ['arcadia-noble', 28, 7, 'left']),
      { id: 'victoria', kind: 'npc', x: 6.8, name: '빅토리아', sprite: 'victoria', color: '#a84878', run: [
        ['if', '!arcVictoriaMet', [['set', 'arcVictoriaMet', 1], ['vn', 'sc_arc_victoria_salon']]],
        ['if', 'slot:저녁 chDone_ch07',
          [['msg', '빅토리아|shy', '어머, 상철 도련님… 밤늦게 살롱 문을 두드리시다니, 제가 약속한 특별 와인 생각이 나셨나 봐요♥'],
           ['choice', [
             ['회장실 벨벳 소파에서 단둘이 밤잔을 나눈다', [['vn', 'h_heroine_victoria'], ['stat', 'talk', 1]]],
             ['상회가 보일러 · 와인 저장고 의뢰 확인', [['offer', 'q-arc-07']]],
             ['와인 저장고 항온 개인 부탁 확인', [['offer', 'q-sub-victoria']]],
             ['제3구역 열교환 설비를 증축한다', [['build', 'arcadia-velvet-stage']]],
             ['정중히 인사하고 물러난다', []]], '빅토리아|shy', '오늘 밤엔 무엇을 원하시나요, 도련님?']],
          [['choice', [
             ['귀족 살롱 열원 투자 계약서의 독소 조항을 짚어 준다', [['set', 'stVicContract', 1], ['msg', '빅토리아|shy', '어머… 상철 도련님, 말솜씨에 계산까지 빈틈이 없으시네요♥ 제 개인 사례금이에요.'], ['money', 110], ['stat', 'calc', 1]], '!stVicContract stat:talk>=2'],
             ['상회가 보일러 의뢰 확인', [['offer', 'q-arc-07']]],
             ['와인 저장고 항온 부탁 확인', [['offer', 'q-sub-victoria']]],
             ['열역학 제1법칙 · 이상기체 각인하기', [['engrave', 'thermo-system'], ['engrave', 'work-heat'], ['engrave', 'first-law'], ['engrave', 'ideal-gas'], ['engrave', 'gas-process'], ['engrave', 'open-system']]],
             ['제3구역 설비 증축하기', [['build', 'arcadia-velvet-stage']]],
             ['인사만 나누고 나온다', []]], '빅토리아|smile', '어서 오세요, 상철 도련님. 제 살롱에선 편히 쉬셔도 좋아요♪']]]] },
      { id: 'lab-work', kind: 'lab', x: 11.4, concept: 'work-heat' },
      { id: 'lab-gas', kind: 'lab', x: 13.0, concept: 'ideal-gas' },
      { id: 'seal-altar-c07', kind: 'sign', x: 16.0, cond: 'chMid_ch07|chDone_ch07', name: '열원 화로 봉인 수련석', run: [
        ['msg', '오르페이아|explain', '칼로리의 화로 결계를 지탱하는 열역학 제1법칙·이상기체 수호 보스들이에요!'],
        ['choice', [
          ['계 · 경계일 · 1법칙 · 열량 수호자', [['battle', 'P1-16', 1], ['battle', '2026-1-39', 1], ['battle', '2025-3-32', 1], ['battle', '2026-1-22', 1]]],
          ['이상기체 · 상태변화 · 개방계 수호자', [['battle', '2025-3-35', 1], ['battle', '2026-1-29', 1], ['battle', '2025-3-22', 1]]],
          ['물러선다', []]], '열원 화로 수련석', '어느 불씨 장벽을 제압할까?']] },
      { id: 'calorie-duel', kind: 'npc', x: 19.6, name: '열원의 칼로리', sprite: 'calorie', cond: 'chMid_ch07|chDone_ch07', color: '#ff7a3a', run: [
        ['if', 'arcCalorieJoined',
          [['msg', '칼로리|dmg', '크하하, 내 화로 열기가 그리워서 또 찾아왔냐 계약자?!'],
           ['choice', [
             ['다시 결전(부위 파괴)을 치른다', [['duel', 'c07', [['msg', '칼로리|shy', '푸하아… 네 정적 냉각 손길엔 내 불꽃이 맥을 못 추겠다니까…♥']], []]]],
             ['그만둔다', []]], '칼로리|dmg', '한판 더 뜨겁게 붙어 볼래?']],
          [['msg', '칼로리|armor', '밀폐된 화로에 마력을 꾸역꾸역 쑤셔 넣으니 터지기 일보 직전이잖아! 내 압력이랑 온도를 감당할 수 있나 시험해 보자고!'],
           ['duel', 'c07',
             [['set', 'arcCalorieJoined', 1], ['join', 'c07'], ['tactic', 't_preheat'],
              ['if', 'chMid_ch07', [['chresume', 'ch07', 'after_map']], [['vn', 'sc_c07_calorie_tamed']]]],
             [['msg', '오르페이아|explain', '결계가 남아 있다면 옆의 「열원 화로 봉인 수련석」 수호 보스들을 먼저 진정시켜 주세요!']]]]]] },
      chest('c-cellar', 25.4, null, [['item', 'w_ember'], ['money', 110]]),
    ],
    monsters: [] };

  // 3-3. 벨몬트 공작저 정원(8장 뒤) — 생울타리 숨은 발판 · 정원사 NPC · 저택 출입문
  M['arcadia-garden'] = { id: 'arcadia-garden', side: true, pixel: true, name: '제3구역 · 벨몬트 공작저 정원', bgm: 'bgm_daily',
    w: 56, h: 10, ground: 9, ...D3, mini: { x: 10, y: 2, w: 5, region: 'd3' },
    props: [['pxf_potted', 8], ['pxf_fountain', 18], ['pxf_potted', 26], ['pxb_noble_manor', 38], ['pxb_lamp', 50]],
    plats: [[2, 4, 5], [10, 7, 4]],
    secret: { plats: [[22, 7.2, 2.6], [25.6, 5.4, 2.6], [29.2, 3.6, 3]] },
    exits: { right: ['arcadia-noble', 1.2, 7, 'right'] },
    events: [
      { id: 'gardener', kind: 'npc', x: 19.6, name: '공작저 정원사', color: '#5c8a62', run: [
        ['msg', '공작저 정원사', '아가씨께서 상철 선생님 오시면 지체 없이 저택 안 서재로 모시라고 신신당부하셨습죠! 어찌나 거울을 여러 번 보시던지요, 허허!']] },
      chest('c-hedge', 30.7, 3.6, [['tactic', 't_f_sink'], ['money', 80]]),
      door('to-manor', 38, '벨몬트 공작저 본관', ['arcadia-manor', 1.6, 5, 'right']),
      { id: 'save', kind: 'save', x: 46 },
    ],
    monsters: [
      { id: 'g1', pool: { parts: ['2-3'], n: [1, 2] }, x: 14, move: 'patrol', r: 3 },
      { id: 'g2', pool: { parts: ['2-4'], n: [1, 2] }, x: 28, move: 'patrol', r: 2.5 },
      { id: 'g3', pool: { parts: ['2-3'], n: [1, 2] }, x: 24, y: 3, move: 'fly', r: 3 },
    ] };

  // 3-4. 벨몬트 공작저 서재와 보일러실(8장 뒤) — 샤를로트 가정교사 책상 · c08 엔트로 결전 · 초정밀 금고 & 동결 배관
  M['arcadia-manor'] = { id: 'arcadia-manor', side: true, pixel: true, name: '벨몬트 공작저 · 서재와 보일러실', bgm: 'bgm_tension',
    w: 34, h: 11, ground: 10, view: 300, wall: 'pxl_manor_wall', look: { floor: '#2e2018', ceil: '#1e140e', under: '#140c08' }, mini: { x: 11, y: 0, w: 3, region: 'd3' },
    props: [['pxf_bookshelf_tall', 7, 5], ['pxf_desk', 12, 5], ['pxf_bookshelf_tall', 17, 5], ['pxf_steam_boiler', 12], ['pxf_steam_pipe', 18], ['pxf_steam_boiler', 28]],
    plats: [[0, 5, 30]],
    ladders: [[3.4, 5, 10]],
    gates: [
      { id: 'vault', x: 22.7, y: 2.4, h: 2.6, need: 'micro_key',
        note: '벨몬트 공작가 선대 당주의 미스릴 다이얼 금고다. 마이크로미터 단위의 초정밀 해정 기술이 있어야 열 수 있다.' },
      { id: 'pipe-ice', x: 23.4, h: 3, need: 'melt',
        note: '보일러실 구석 응축 배관이 동파 방지 마법 역류로 얼어붙어 있다. 열팽창으로 녹이면 안쪽 보관함에 닿을 수 있다.' }
    ],
    exits: {},
    events: [
      door('out', 1.6, '정원으로', ['arcadia-garden', 38, 9, 'left'], { y: 5 }),
      { id: 'manor-charlotte', kind: 'npc', x: 11.6, y: 5, name: '샤를로트', sprite: 'charlotte', color: '#e6b24a', run: [
        ['if', 'slot:저녁',
          [['msg', '샤를로트|shy', '흥, 가정교사 주제에 밤늦게 당주 서재에 들어오다니… 오, 오늘 진도는 특별히 제 무릎 예절부터 봐 드릴까요?!'],
           ['choice', [
             ['벨벳 의자에서 샤를로트를 무릎 위에 앉히고 개인 교습한다', [['vn', 'h_heroine_charlotte'], ['stat', 'nerve', 1]]],
             ['공작저 보일러 의뢰(q-arc-08) 확인', [['offer', 'q-arc-08']]],
             ['열역학 제2법칙 · 가스 사이클 각인하기', [['engrave', 'second-law'], ['engrave', 'entropy'], ['engrave', 'gas-cycle']]],
             ['정중히 인사하고 물러난다', []]], '샤를로트|shy', '어, 어떤 수업을 할 건데요…?']],
          [['choice', [
             ['선대 공작의 난방 열효율 장부를 암산으로 대조해 준다', [['set', 'stManorCalc', 1], ['msg', '샤를로트|shy', '이, 이걸 종이도 안 쓰고 머릿속으로 끝냈다고요?! …상급 전술 패 하나 특별히 하사하죠!'], ['tactic', 't_preheat'], ['money', 85]], '!stManorCalc stat:calc>=2'],
             ['공작저 보일러 의뢰(q-arc-08) 확인', [['offer', 'q-arc-08']]],
             ['열역학 제2법칙 · 엔트로피 · 사이클 각인', [['engrave', 'second-law'], ['engrave', 'entropy'], ['engrave', 'thermo-relations'], ['engrave', 'gas-cycle']]],
             ['물러난다', []]], '샤를로트|smug', '사다리 아래 지하 보일러실에 아직 잔류 열기가 남아 있으니 깔끔히 정리해 오도록 하세요!']]]] },
      chest('c-vault', 26, 5, [['relic', 'r_ledger'], ['money', 150]]),
      { id: 'save', kind: 'save', x: 5.4 },
      { id: 'lab-second', kind: 'lab', x: 7.4, concept: 'second-law' },
      { id: 'lab-cycle', kind: 'lab', x: 9.2, concept: 'gas-cycle' },
      { id: 'seal-altar-c08', kind: 'sign', x: 19.2, name: '엔트로피 봉인 수련석', run: [
        ['msg', '오르페이아|explain', '엔트로의 날개를 묶고 있던 제2법칙·사이클 수호 보스 4기예요!'],
        ['choice', [
          ['카르노 · 엔트로피 수호자 (2025-2-23 / 2026-1-31)', [['battle', '2025-2-23', 1], ['battle', '2026-1-31', 1]]],
          ['관계식 · 가스 사이클 수호자 (P4-7 / 2025-3-23)', [['battle', 'P4-7', 1], ['battle', '2025-3-23', 1]]],
          ['물러선다', []]], '엔트로피 수련석', '어느 봉인을 풀까?']] },
      { id: 'entro-duel', kind: 'npc', x: 21.4, name: '비가역의 엔트로', sprite: 'entro', color: '#ffb066', run: [
        ['if', 'arcEntroJoined',
          [['msg', '엔트로|dmg', '주인님! 공작저 보일러실 공기가 이제 한결 숨쉬기 편해졌어요♪'],
           ['choice', [
             ['다시 결전(부위 파괴)을 치른다', [['duel', 'c08', [['msg', '엔트로|shy', '하으으… 주인님의 카르노 한계 계산 앞에서는 제 날개도 꼼짝 못 해요…♥']], []]]],
             ['그만둔다', []]], '엔트로|dmg', '다시 날개 합을 맞춰 보실래요?']],
          [['msg', '엔트로|armor', '백 퍼센트 효율의 영구기관 따위 있을 리 없는데, 마법진이 제 날개 열기를 놓아주질 않아요…! 제발 이 굴레를 끊어 주세요!'],
           ['duel', 'c08',
             [['set', 'arcEntroJoined', 1], ['join', 'c08'], ['tactic', 't_carnot'],
              ['if', 'chMid_ch08', [['chresume', 'ch08', 'after_map']], [['vn', 'sc_c08_entro_tamed']]]],
             [['msg', '오르페이아|explain', '결계가 남아 있다면 옆의 「엔트로피 봉인 수련석」 보스들을 먼저 진정시켜 보세요!']]]]]] },
      chest('c-boiler', 28.4, null, [['tactic', 't_f_rev'], ['money', 110]]),
    ],
    monsters: [
      { id: 'h1', pool: { parts: ['2-4'], n: [1, 2] }, x: 12.6, move: 'patrol', r: 2.2 },
      { id: 'h2', pool: { parts: ['2-3'], n: [1, 3] }, x: 16.4, move: 'patrol', r: 1.8 },
      { id: 'h3', pool: { parts: ['2-5'], n: [1, 2] }, x: 25.6, move: 'patrol', r: 1.6 },
    ] };

  // 3-5. 중앙 증기역(7장 개방) — 포탈 · 정비사 레이 · 지하 증기회랑 던전(8장) · 증기탕(9장) · 하늘항구 케이블카
  M['arcadia-station'] = { id: 'arcadia-station', side: true, pixel: true, name: '제3구역 · 중앙 증기역', bgm: 'bgm_field',
    w: 52, h: 9, ground: 8, ...D3, mini: { x: 22.5, y: 2, w: 5, region: 'd3' },
    props: [['pxb_lamp', 4], ['pxb_crates', 9], ['pxb_steam_station', 24], ['pxf_steam_pipe', 38], ['pxf_gondola', 46, 3.4]],
    plats: [[35, 6, 3], [37.6, 4, 3], [39.4, 1, 4]],
    gates: [{ id: 'steam-heat', x: 47.2, h: 3, need: 'thermo_veil',
      note: '주 기관차 보일러 배출구에서 초고온 생증기가 뿜어져 나온다. 베스파의 단열 돌파 없이는 안쪽 정비고에 접근할 수 있다.' }],
    exits: { left: ['arcadia-noble', 62.8, 7, 'left'] },
    events: [
      { id: 'portal', kind: 'portal', x: 10.5, name: '중앙 증기역' },
      { id: 'save', kind: 'save', x: 14.5 },
      { id: 'rei-station', kind: 'npc', x: 18.2, name: '레이', sprite: 'rei', color: '#5888b8', run: [
        ['if', '!arcReiStationMet', [['set', 'arcReiStationMet', 1], ['vn', 'sc_arc_rei_station']]],
        ['if', 'slot:저녁 chDone_ch08',
          [['msg', '레이|shy', '앗, 형님! 막차 들어가고 자재 창고 정리하려던 참인데… 비가 와서 작업복이 좀 젖었네요…!'],
           ['choice', [
             ['구내 자재 창고에서 젖은 옷 말리는 레이를 돕는다', [['vn', 'h_heroine_rei'], ['stat', 'craft', 1]]],
             ['지하 증기회랑 상태를 묻는다', [['msg', '레이|smile', '플랫폼 오른쪽 맨홀이 지하 증기회랑 입구예요! 열역학 훈련하기엔 딱일걸요!']]],
             ['인사하고 물러난다', []]], '레이|shy', '어, 어쩐 일이세요 형님?']],
          [['choice', [
             ['증기 기관차 피스톤 밸브 간극을 즉석에서 손봐 준다', [['set', 'stReiValve', 1], ['msg', '레이|shy', '우와, 형님 스패너 놀리는 거 진짜 예술이네요!! 정비반 특별 수당 나눠 드릴게요!'], ['money', 90], ['stat', 'prec', 1]], '!stReiValve stat:craft>=2'],
             ['중앙 증기역 운행 상태를 묻는다', [['msg', '레이|smile', '중앙 증기역 기관차들은 오늘도 압력 양호합니다! 오른쪽 점검 계단 위로 올라가면 상승 기류로 닿는 비밀 선반도 있어요!']]],
             ['인사하고 지나간다', []]], '레이|smile', '어서 오세요 형님! 증기역엔 무슨 일이세요?']]]] },
      { id: 'steam-dg-gate', kind: 'sign', x: 25.4, cond: 'chMid_ch08|chDone_ch08', name: '중앙 지하 증기회랑 맨홀', run: [
        ['msg', '증기회랑 표지판', '「제3구역 중앙 지하 증기회랑 — 고압 분기관 및 가스 사이클 열교환 심실」'],
        ['choice', [
          ['지하 증기회랑으로 내려간다 (갈림길 던전)', [['dungeon', 'arcadia-steam-dg']]],
          ['물러선다', []]], '오르페이아|explain', '안쪽 끝에 가스 사이클 수호 보스(2025-3-23)가 기다리고 있어요!']] },
      door('to-bath', 30, '황실 증기탕', ['arcadia-bath', 1.6, 8, 'right'], {
        cond: 'chMid_ch09|chDone_ch09', lock: '「증기탕 배관 온도 조율 중 — 응축기 조율 후 개장」 나무 패가 걸려 있다.' }),
      chest('c-vent', 41.4, 1, [['tactic', 't_f_expand'], ['money', 95]]),   // 상승 기류(힘 6)
      { id: 'cable', kind: 'sign', x: 44, name: '하늘항구 케이블카 승강장', run: [
        ['msg', '', '제6구역 하늘항구와 왕립 아카데미 고원으로 오르는 공중 케이블카다. 상부 구역 봉인이 풀릴 때까지 운행이 중지되어 있다.']] },
      chest('c-steam', 50.4, null, [['item', 'w_slide'], ['money', 140]]),
    ],
    monsters: [
      { id: 's1', pool: { concepts: ['ideal-gas'], n: [1, 2] }, x: 21.5, move: 'patrol', r: 2.2 },
      { id: 's2', pool: { parts: ['2-1', '2-2'], n: [1, 3] }, x: 33.4, move: 'patrol', r: 2 },
      { id: 's3', pool: { parts: ['2-3'], n: [1, 2] }, x: 28, y: 3.6, move: 'fly', r: 3 },
      { id: 's4', pool: { parts: ['2-5'], n: [1, 2] }, x: 39.5, move: 'patrol', r: 2 },
    ] };

  // 3-6. 오페라 극장 「벨벳 기어」(9장) — 루나&솔라 무대 · 증기/냉동 LAB · c09 베스파 결전 · 결정 공명(힘 11) 분장실 금고
  M['arcadia-opera'] = { id: 'arcadia-opera', side: true, pixel: true, name: '제3구역 · 오페라 극장 「벨벳 기어」', bgm: 'bgm_tension',
    w: 40, h: 12, ground: 11, view: 320, wall: 'pxl_manor_wall', look: { floor: '#3a1418', ceil: '#200a0e', under: '#16070a' }, mini: { x: 19.5, y: 0, w: 4, region: 'd3' },
    props: [['pxf_velvet_sofa', 30], ['pxf_velvet_sofa', 34], ['pxf_pipe_organ', 18], ['pxf_walllamp', 26, 7]],
    plats: [[12, 8.2, 14], [14, 6.2, 4], [19, 4.4, 5], [15, 0.8, 5]],
    ladders: [[25.4, 8.2, 11]],
    gates: [{ id: 'dressing', x: 5.8, h: 3, need: 'prism',
      note: '수석 프리마돈나 비밀 의상실 문이 자수정 보석 공명 자물쇠로 봉인되어 있다. 결정 격자 공명(결정 공명)을 배운 뒤에 열 수 있다.' }],
    exits: {},
    events: [
      door('out', 38.4, '귀족가 대로로', ['arcadia-noble', 49, 7, 'left']),
      { id: 'save', kind: 'save', x: 35.6 },
      { id: 'twins-stage', kind: 'npc', x: 28.2, name: '루나 & 솔라', sprite: 'luna', color: '#c87ae0', run: [
        ['if', '!arcTwinsMet', [['set', 'arcTwinsMet', 1], ['vn', 'sc_arc_twins_opera']]],
        ['if', 'slot:저녁',
          [['msg', '솔라|smug', '어머, 조율사 오빠 밤공연 끝난 시간에 딱 맞춰 오셨네요! 언니랑 분장실 거울 앞에서 기다리고 있었어요♥'],
           ['choice', [
             ['귀빈 분장실에서 루나·솔라 자매의 특별 감사를 받는다', [['vn', 'h_heroine_twins'], ['stat', 'talk', 1]]],
             ['벨벳 기어 회전무대 의뢰(q-arc-09) 확인', [['offer', 'q-arc-09']]],
             ['파이프 오르간 증기압 조율 부탁 확인', [['offer', 'q-sub-twins']]],
             ['증기 · 냉동 · 열전달 각인하기', [['engrave', 'steam'], ['engrave', 'refrigeration'], ['engrave', 'heat-transfer']]],
             ['인사하고 물러난다', []]], '루나|shy', '상철 님, 어떤 용무로 찾아오셨나요…?']],
          [['choice', [
             ['파이프 오르간 미세 리드 떨림을 영점 단위로 조율한다', [['set', 'stTwinsReed', 1], ['msg', '루나|shy', '세상에… 반음의 백분의 일까지 딱 맞았어요! 언니랑 모아 둔 감사 예물이에요♪'], ['money', 100], ['tactic', 't_coolant']], '!stTwinsReed stat:prec>=2'],
             ['벨벳 기어 회전무대 의뢰(q-arc-09) 확인', [['offer', 'q-arc-09']]],
             ['파이프 오르간 조율 부탁 확인', [['offer', 'q-sub-twins']]],
             ['증기 · 냉동 · 열전달 공식 각인', [['engrave', 'steam'], ['engrave', 'refrigeration'], ['engrave', 'heat-transfer']]],
             ['물러난다', []]], '루나|smile', '벨벳 기어 오페라 극장에 오신 걸 환영해요, 상철 님♪']]]] },
      { id: 'lab-steam', kind: 'lab', x: 22.8, y: 8.2, concept: 'steam' },
      { id: 'lab-refrig', kind: 'lab', x: 24.4, y: 8.2, concept: 'refrigeration' },
      { id: 'seal-altar-c09', kind: 'sign', x: 15.2, name: '빙염 전열 봉인 수련석', run: [
        ['msg', '오르페이아|explain', '베스파의 응축 무대를 지키는 증기·냉동·열전달 3대 수호 보스예요!'],
        ['choice', [
          ['랭킨 증기 · 냉동 성적계수 수호자 (2025-2-39 / 2025-3-37)', [['battle', '2025-2-39', 1], ['battle', '2025-3-37', 1]]],
          ['복합 열전달 수호자 (2025-1-23)', [['battle', '2025-1-23', 1]]],
          ['물러선다', []]], '빙염 전열 수련석', '어느 봉인을 깨뜨릴까?']] },
      { id: 'vespa-duel', kind: 'npc', x: 12.6, name: '전열의 베스파', sprite: 'vespa', color: '#e06ab8', run: [
        ['if', 'arcVespaJoined',
          [['msg', '베스파|dmg', '후훗, 서방님~ 무대 조명 아래서 또 이 여우랑 뜨겁고 차가운 숨결을 섞어 보실래요?♥'],
           ['choice', [
             ['다시 결전(부위 파괴)을 치른다', [['duel', 'c09', [['msg', '베스파|shy', '아앙… 서방님 열전달 공식 앞에서는 내 여섯 꼬리도 사르르 녹아내리네…♥']], []]]],
             ['그만둔다', []]], '베스파|dmg', '어쩔 셈이실까나, 서방님?']],
          [['msg', '베스파|armor', '한쪽은 얼어붙고 한쪽은 타오르는 이 응축 무대의 온도차를, 마력 한 방울 없는 서방님이 어떻게 다스릴지 구경해 볼까♥'],
           ['duel', 'c09',
             [['set', 'arcVespaJoined', 1], ['join', 'c09'], ['relic', 'r_heatsink'],
              ['if', 'chMid_ch09', [['chresume', 'ch09', 'after_map']], [['vn', 'sc_c09_vespa_tamed']]]],
             [['msg', '오르페이아|explain', '결계가 남아 있다면 옆의 「빙염 전열 봉인 수련석」 수호 보스 3기를 먼저 진정시켜 보세요!']]]]]] },
      chest('c-fly', 17, 0.8, [['tactic', 't_sync'], ['money', 110]]),   // 상승 기류(힘 6)
      chest('c-dressing', 3, null, [['relic', 'r_gear'], ['money', 160]]),
    ],
    monsters: [
      { id: 'p1', pool: { parts: ['2-6'], n: [1, 2] }, x: 18, y: 8.2, move: 'patrol', r: 2.5 },
      { id: 'p2', pool: { parts: ['2-7'], n: [1, 2] }, x: 9.2, move: 'patrol', r: 2 },
      { id: 'p3', pool: { parts: ['2-6'], n: [1, 2] }, x: 22, y: 2, move: 'hang' },
    ] };

  // 3-7. 황실 증기탕(9장 뒤) — 밀리&빅토리아 휴식 이벤트 · 열전달 관찰 & LAB · 단열 돌파(힘 7) 보일러실
  M['arcadia-bath'] = { id: 'arcadia-bath', side: true, pixel: true, name: '제3구역 · 황실 증기탕', bgm: 'bgm_daily',
    w: 30, h: 9, ground: 8, view: 300, wall: 'pxl_manor_wall', look: { floor: '#2a3036', ceil: '#1a2026', under: '#10161a' }, mini: { x: 25, y: 0, w: 3, region: 'd3' },
    props: [['pxf_steam_pipe', 8], ['pxf_potted', 12], ['pxf_steam_boiler', 26]],
    plats: [[10, 6, 6]],
    gates: [{ id: 'boiler-heat', x: 19.8, h: 3, need: 'thermo_veil',
      note: '증기탕 원수 가열실 문틈으로 백 도가 넘는 포화증기가 새어 나온다. 베스파의 단열 돌파가 있어야 안쪽 밸브실로 들어갈 수 있다.' }],
    exits: {},
    events: [
      door('out', 1.6, '중앙 증기역으로', ['arcadia-station', 30, 8, 'left']),
      { id: 'bath-clerk', kind: 'npc', x: 5.4, name: '증기탕 지배인', color: '#6a9ab8', run: [
        ['if', '!arcBathSceneSeen',
          [['set', 'arcBathSceneSeen', 1], ['vn', 'sc_arc_bath_relax'], ['heal']],
          [['msg', '증기탕 지배인', '어서 오십시오, 조율사 나리! 따뜻한 온천 김을 쐬면 피로가 싹 가실 겁니다!'], ['heal']]]] },
      { id: 'ob-calorimetry', kind: 'observe', x: 8.2, concept: 'calorimetry' },
      { id: 'lab-heat', kind: 'lab', x: 11.2, y: 6, concept: 'heat-transfer' },
      chest('c-shelf', 14.2, 6, [['tactic', 't_insulate'], ['money', 50]]),
      chest('c-boiler', 25, null, [['item', 'a_glove'], ['money', 120]]),
    ],
    monsters: [
      { id: 'v1', pool: { concepts: ['heat-transfer'], n: [1, 2] }, x: 15.6, move: 'patrol', r: 2.2 },
    ] };

  // 장소별 전투 배경 매칭
  const BATTLE_BG = {
    'arcadia-sluice': 'water_dam', 'arcadia-river': 'water_canal', 'arcadia-roof': 'forge_street', 'arcadia-archive': 'dungeon_ruin',
    'arcadia-d2': 'steel_yard', 'arcadia-wall': 'steel_yard', 'arcadia-furnace': 'fire_boiler', 'arcadia-barracks': 'forge_hall',
    'arcadia-mine': 'steel_mine', 'arcadia-tower': 'thunder_roof',
    'arcadia-noble': 'water_canal', 'arcadia-garden': 'rul_meadow', 'arcadia-manor': 'forge_hall', 'arcadia-station': 'fire_city',
    'arcadia-opera': 'thunder_tower', 'arcadia-bath': 'fire_boiler',
  };
  for (const [id, bg] of Object.entries(BATTLE_BG)) if (M[id] && !M[id].battleBg) M[id].battleBg = bg;
})();

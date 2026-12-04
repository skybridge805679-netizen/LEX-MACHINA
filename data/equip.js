// 장비 — 수치와 편의만 바꾼다(답·값·풀이 단계를 알려 주는 장비는 없다 — 배틀-설계 원칙 1, 재미-설계 ③-3).
//  id    : 세이브(G.items·멤버 equip)에 남는다 — 바꾸지 않는다
//  slot  : weapon(상철 = 공구 / 율령 = 법구) · armor(옷) · charm(장신구)
//  who   : sangcheol(상철만) · law(율령만) · any
//  stat  : 더하는 능력치 {hp, atk, def, spd}
//  fx    : 전투 편의 {sync(전투 시작 SYNC), focus(첫 차례 집중 +), elem(이 속성으로 쏘면 데미지 +15%), guardHeal(가드할 때 HP 회복 비율)}
//  price : 상점 값(냥)
//  region: 그 지역(속성) 상점에 나오는 장비(없으면 어디서나). fx.resistBurn·resistWeak·resistSlow = 그 상태 이상에 걸리지 않음
window.EQUIP = {
  // 상철의 공구(무기)
  w_wrench:   { name: '황동 렌치', slot: 'weapon', who: 'sangcheol', stat: { atk: 3 }, price: 0, note: '시작 공구. 손에 익은 무게' },
  w_vernier:  { name: '버니어 캘리퍼스', slot: 'weapon', who: 'sangcheol', stat: { atk: 6, spd: 1 }, price: 120, note: '재는 손이 빠르다' },
  w_torque:   { name: '토크 렌치', slot: 'weapon', who: 'sangcheol', stat: { atk: 10 }, price: 260, note: '정확한 힘' },
  w_drafter:  { name: '제도기 세트', slot: 'weapon', who: 'sangcheol', stat: { atk: 8 }, fx: { focus: 1 }, price: 380, note: '첫 차례 집중 +1' },
  // 율령의 법구(무기)
  w_scale:    { name: '눈금 지팡이', slot: 'weapon', who: 'law', stat: { atk: 4 }, fx: { elem: 'rul' }, price: 0, note: '율 속성 공격 +15%' },
  w_ingot:    { name: '강철 잉곳 홀', slot: 'weapon', who: 'law', stat: { atk: 7 }, fx: { elem: 'steel' }, price: 200, note: '강 속성 공격 +15%' },
  w_ember:    { name: '불씨 화로봉', slot: 'weapon', who: 'law', stat: { atk: 7 }, fx: { elem: 'fire' }, price: 200, note: '화 속성 공격 +15%' },
  w_flow:     { name: '물길 고리', slot: 'weapon', who: 'law', stat: { atk: 7 }, fx: { elem: 'water' }, price: 200, note: '수 속성 공격 +15%' },
  w_vane:     { name: '바람개비 지팡이', slot: 'weapon', who: 'law', stat: { atk: 7, spd: 1 }, fx: { elem: 'wind' }, price: 220, region: 'wind', note: '풍 속성 공격 +15%' },
  w_coil:     { name: '구리 코일 홀', slot: 'weapon', who: 'law', stat: { atk: 7 }, fx: { elem: 'thunder' }, price: 220, region: 'thunder', note: '뇌 속성 공격 +15%' },
  w_prism:    { name: '프리즘 막대', slot: 'weapon', who: 'law', stat: { atk: 7 }, fx: { elem: 'crystal' }, price: 220, region: 'crystal', note: '정 속성 공격 +15%' },
  w_tongs:    { name: '대장장이 집게', slot: 'weapon', who: 'law', stat: { atk: 7, def: 1 }, fx: { elem: 'forge' }, price: 220, region: 'forge', note: '단 속성 공격 +15%' },
  // 상철의 공구 — 지역 상점(7단계 2026.12.01)
  w_micro:    { name: '마이크로미터', slot: 'weapon', who: 'sangcheol', stat: { atk: 13, spd: 1 }, price: 420, region: 'steel', note: '0.01 mm까지 — 빈틈이 없다' },
  w_slide:    { name: '정밀 계산자', slot: 'weapon', who: 'sangcheol', stat: { atk: 12 }, fx: { focus: 1, sync: 10 }, price: 520, region: 'fire', note: '첫 차례 집중 +1 · SYNC +10' },
  w_dial:     { name: '다이얼 게이지', slot: 'weapon', who: 'sangcheol', stat: { atk: 16 }, price: 680, region: 'thunder', note: '바늘이 흔들리지 않는다' },
  // 옷
  a_coat:     { name: '길드 작업복', slot: 'armor', who: 'any', stat: { def: 3, hp: 10 }, price: 60, note: '튼튼한 무명' },
  a_leather:  { name: '가죽 앞치마', slot: 'armor', who: 'any', stat: { def: 6, hp: 18 }, price: 150, note: '불꽃도 막는다' },
  a_plate:    { name: '경량 판금 조끼', slot: 'armor', who: 'any', stat: { def: 10, hp: 30, spd: -1 }, price: 320, note: '무겁지만 든든' },
  // 지역 옷·장신구 — 그 지역 몬스터 패턴에 맞선다(resist: 화상 burn · 침식 weak · 차례 밀기 slow)
  a_glove:    { name: '내열 장갑', slot: 'armor', who: 'any', stat: { def: 7, hp: 20 }, fx: { resistBurn: 1 }, price: 340, region: 'fire', note: '화상에 걸리지 않는다' },
  a_coat2:    { name: '방청 코트', slot: 'armor', who: 'any', stat: { def: 8, hp: 24 }, fx: { resistWeak: 1 }, price: 340, region: 'water', note: '침식(방어 ↓)에 걸리지 않는다' },
  a_mail:     { name: '결정 사슬 갑옷', slot: 'armor', who: 'any', stat: { def: 14, hp: 36, spd: -1 }, price: 560, region: 'crystal', note: '깨지지 않는 결' },
  c_boots:    { name: '방진 장화', slot: 'charm', who: 'any', stat: { def: 1 }, fx: { resistSlow: 1 }, price: 240, region: 'wind', note: '차례 밀기에 걸리지 않는다' },
  c_fuse:     { name: '퓨즈 부적', slot: 'charm', who: 'any', stat: { hp: 15 }, fx: { guardHeal: .05, sync: 10 }, price: 260, region: 'thunder', note: '가드할 때 HP 5% 회복 · SYNC +10' },
  c_rivet:    { name: '리벳 펜던트', slot: 'charm', who: 'any', stat: { atk: 2, def: 2 }, price: 200, region: 'forge', note: '단단히 박힌 마음' },
  // 장신구
  c_gear:     { name: '작은 톱니 브로치', slot: 'charm', who: 'any', stat: { spd: 2 }, price: 90, note: '박자가 빨라진다' },
  c_battery:  { name: '보조 배터리', slot: 'charm', who: 'sangcheol', fx: { sync: 20 }, price: 140, note: '전투 시작 SYNC +20(오르페이아가 좋아한다)' },
  c_gasket:   { name: '고무 개스킷', slot: 'charm', who: 'any', stat: { def: 2 }, fx: { guardHeal: .08 }, price: 160, note: '가드할 때 HP 8% 회복' },
};
// 시작 장비
window.EQUIP_START = { sangcheol: { weapon: 'w_wrench' }, rul01: { weapon: 'w_scale' } };
// 상점 — 맵 명령 ['shop', 상점 id]. 장비·전술 카드를 사고, 전술 카드를 덱에서 뺀다(빼기 값 remove).
//  hints: {money, mats}가 있으면 「애널라이저」 탭 — 돈 + 그 개념 조각(잡몹에게서)으로 일회용 분석 장치를 판다(engine/hints.js).
window.SHOPS = {
  // 왕도 아르카디아 구역별 공방·상회(시나리오-대기-작업 B-6 반영)
  rul:     { name: '제1구역 · 길드 앞 만물상', equip: ['w_vernier', 'a_coat', 'c_gear', 'c_battery'], tactics: ['t_r_dim', 't_r_round', 't_r_sigfig', 't_draft', 't_safety'], tacticPrice: [0, 60, 120, 240], remove: 50, hints: { money: 40, mats: 3 } },
  steel:   { name: '제2구역 · 브룬의 강철 성채 공방', equip: ['w_torque', 'w_micro', 'w_ingot', 'a_leather', 'a_plate', 'c_gasket'], tactics: ['t_s_gusset', 't_s_harden', 't_s_relief', 't_stress', 't_wall'], tacticPrice: [0, 70, 140, 280], remove: 60, hints: { money: 50, mats: 3 } },
  fire:    { name: '제3구역 · 빅토리아 마도상회 기관부', equip: ['w_slide', 'w_ember', 'a_glove', 'a_plate', 'c_gasket'], tactics: ['t_f_sink', 't_f_rev', 't_f_expand', 't_preheat', 't_insulate'], tacticPrice: [0, 80, 160, 320], remove: 70, hints: { money: 60, mats: 3 } },
  water:   { name: '제4구역 · 대운하 수문청 보급소', equip: ['w_flow', 'a_coat2', 'c_gasket', 'c_gear'], tactics: ['t_w_paint', 't_w_valve', 't_w_cushion', 't_quench', 't_coolant'], tacticPrice: [0, 80, 160, 320], remove: 70, hints: { money: 60, mats: 3 } },
  wind:    { name: '제6구역 · 하늘항구 비행선 정비고', equip: ['w_vane', 'c_boots', 'a_coat2', 'c_gear'], tactics: ['t_a_damper', 't_a_tail', 't_a_inertia', 't_resonate', 't_tempo'], tacticPrice: [0, 90, 180, 360], remove: 80, hints: { money: 70, mats: 3 } },
  thunder: { name: '제7구역 · 폐시계탑 기어 공구상', equip: ['w_dial', 'w_coil', 'c_fuse', 'a_plate'], tactics: ['t_t_breaker', 't_t_shift', 't_t_cap', 't_torque', 't_slow', 't_relay'], tacticPrice: [0, 90, 180, 360], remove: 80, hints: { money: 70, mats: 3 } },
  crystal: { name: '제5구역 · 자수정 결정 감정소', equip: ['w_prism', 'a_mail', 'c_fuse'], tactics: ['t_c_seed', 't_c_grain', 't_c_flaw', 't_temper'], tacticPrice: [0, 100, 200, 400], remove: 90, hints: { money: 80, mats: 3 } },
  forge:   { name: '제5구역 · 벨라의 백호 단조공창', equip: ['w_tongs', 'c_rivet', 'a_mail', 'w_dial'], tactics: ['t_g_weld', 't_g_finish', 't_g_die', 't_hammer'], tacticPrice: [0, 100, 200, 400], remove: 90, hints: { money: 80, mats: 3 } },
  test: { name: '연습장 마을 공방', equip: ['w_vernier', 'w_torque', 'w_drafter', 'w_ingot', 'w_ember', 'w_flow', 'a_coat', 'a_leather', 'a_plate', 'c_gear', 'c_battery', 'c_gasket'],
          tactics: ['t_draft', 't_safety', 't_lever', 't_coolant', 't_interrupt', 't_wall', 't_torque', 't_preheat'], tacticPrice: [0, 60, 120, 240], remove: 50, hints: { money: 40, mats: 3 } },
};

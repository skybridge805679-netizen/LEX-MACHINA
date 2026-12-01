// 장비 — 수치와 편의만 바꾼다(답·값·풀이 단계를 알려 주는 장비는 없다 — 배틀-설계 원칙 1, 재미-설계 ③-3).
//  id    : 세이브(G.items·멤버 equip)에 남는다 — 바꾸지 않는다
//  slot  : weapon(상철 = 공구 / 율령 = 법구) · armor(옷) · charm(장신구)
//  who   : sangcheol(상철만) · law(율령만) · any
//  stat  : 더하는 능력치 {hp, atk, def, spd}
//  fx    : 전투 편의 {sync(전투 시작 SYNC), focus(첫 차례 집중 +), elem(이 속성으로 쏘면 데미지 +15%), guardHeal(가드할 때 HP 회복 비율)}
//  price : 상점 값(냥)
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
  // 옷
  a_coat:     { name: '길드 작업복', slot: 'armor', who: 'any', stat: { def: 3, hp: 10 }, price: 60, note: '튼튼한 무명' },
  a_leather:  { name: '가죽 앞치마', slot: 'armor', who: 'any', stat: { def: 6, hp: 18 }, price: 150, note: '불꽃도 막는다' },
  a_plate:    { name: '경량 판금 조끼', slot: 'armor', who: 'any', stat: { def: 10, hp: 30, spd: -1 }, price: 320, note: '무겁지만 든든' },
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
  test: { name: '연습장 마을 공방', equip: ['w_vernier', 'w_torque', 'w_drafter', 'w_ingot', 'w_ember', 'w_flow', 'a_coat', 'a_leather', 'a_plate', 'c_gear', 'c_battery', 'c_gasket'],
          tactics: ['t_draft', 't_safety', 't_lever', 't_coolant', 't_interrupt', 't_wall', 't_torque', 't_preheat'], tacticPrice: [0, 60, 120, 240], remove: 50, hints: { money: 40, mats: 3 } },
};

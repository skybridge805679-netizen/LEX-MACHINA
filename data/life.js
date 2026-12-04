// 생활 데이터 — 하루 칸 · 복습 의뢰판 · 커뮤(코옵 스킬·장면·법칙 융합) · 왕도 시설 발전 · 공방 가공 LAB(시나리오-대기-작업 A-4 · B-6).
window.LIFE = {
  slots: ['낮', '저녁'],
  cost: { hangout: 1, craft: 1, review: 0, sleep: 0 },
  // 날이 바뀔 때 조건이 맞으면 한 번 도는 왕도 일상 사건(마감·벌칙 없음)
  dayEvents: [
    { id: 'day-crank-charge', cond: 'day:2 chDone_ch02', once: 1, run: [
      ['msg', '오르페이아|excited', '주인님이 어제 깎아 주신 수동 발전 크랭크를 다락 침대 머리맡에 달아 뒀어요! 이제 아침마다 손잡이 열 바퀴만 돌리면 배터리 걱정 끝이에요♪'],
      ['stat', 'craft', 1]
    ] },
    { id: 'day-milly-bento', cond: 'day:4 chDone_ch01', once: 1, run: [
      ['msg', '밀리|smile', '상철 씨, 오늘 하층 시장에 싱싱한 훈제 고기가 들어왔길래 도시락 싸 뒀어요! 배고프면 계산도 안 되니까 든든히 챙겨 가요!'],
      ['hp', 1], ['money', 30]
    ] },
    { id: 'day-guild-stipend', cond: 'day:6 chDone_ch04', once: 1, run: [
      ['msg', '리나|smile', '상철 님! 강철 성채 안전 진단 보고서가 길드 본부에 통과되어 특별 기술 수당이 나왔어요!'],
      ['money', 120]
    ] },
    { id: 'day-victoria-gift', cond: 'day:8 chDone_ch07', once: 1, run: [
      ['msg', '오르페이아|pout', '흥, 아침부터 빅토리아 회장님네 시종이 최고급 방열 장갑 세트를 하숙집 문 앞에 두고 갔어요. 속내가 뻔하지만 물건 자체는 쓸 만하네요!'],
      ['item', 'a_glove']
    ] },
  ],
  review: { show: 5, money: 35, staleDays: 3 },
};

// 커뮤 — 대상마다 점수가 쌓여 랭크(1~5). 그 대상 속성의 숙련 개념 수가 gate 이상이어야 랭크가 오른다.
window.BONDS = {
  pts: [0, 0, 10, 25, 45, 70], gate: [0, 0, 1, 2, 4, 6], hangout: 6, bonus: 3,
  skills: {
    2: { atk: 1.05, note: '파장 동조 · 공격력 ×1.05' },
    3: { sync: 10, note: '초동 공진 정렬 · 전투 시작 SYNC +10' },
    4: { def: 1.08, note: '무마력 접지 방벽 · 방어력 ×1.08' },
    5: { awaken: 1, atk: 1.05, note: '진명 계약 각성 · 공격력 ×1.05 추가 & 법칙 융합 해금' },
  },
  scenes: {
    rul01: { 2: 'sc_bond_meiri_2', 5: 'h_mon_npixie' },
    c04:   { 2: 'sc_bond_tessa_2', 5: 'h_mon_tessa' },
    c05:   { 5: 'h_mon_torca' },
    c06:   { 5: 'h_mon_philia' },
    c07:   { 5: 'h_mon_calorie' },
    c08:   { 5: 'h_mon_entro' },
    c09:   { 5: 'h_mon_vespa' },
  },
  // 법칙 융합 조합표(A-4, 시나리오-대기-확정안 §5-2 — 두 율령 모두 랭크 5 달성 시 BondFX.fusion 연출·합동 보너스)
  fusions: [
    { pair: ['c04', 'c07'], name: '열응력 임계 파단', note: '화(火) × 강(鋼) 공학 반응 피해 배율 강화' },
    { pair: ['c07', 'c10'], name: '보일러 급랭 열충격', note: '화(火) × 수(水) 증기 폭발 방어 삭감폭 강화' },
    { pair: ['c05', 'c19'], name: '초고속 주축 토크', note: '비틀림·전달동력 계열 첫 시도 치명타 위력 상승' },
    { pair: ['c13', 'c15'], name: '신검 담금질 단조', note: '정(晶) × 단(鍛) 반응 시 전열 공격·방어 동시 고양' },
    { pair: ['c11', 'c14'], name: '초고압 수류 제트', note: '수(水) 속성 술식공명 시 보스 흔들림 추가 삭감' },
    { pair: ['c17', 'c18'], name: '음속 공진 폭풍', note: '풍(風) 속성 연쇄 시 적 행동 순서 지연 강화' },
    { pair: ['rul01', 'c16'], name: '무결점 절대 치수', note: '✧ 무술 및 ✧ 술식공명 피해 +15%' },
  ],
};

// 왕도 구역별 시설 증축 — ['build', id]로 한 단계씩 올리며 상점 품목과 거점 설비를 확장한다.
window.TOWN = {
  'test-forge': { name: '시험 공방', levels: [
    { cost: 100, note: '공구 진열대', shop: { test: { equip: ['w_micro'], tactics: ['t_s_gusset'] } } },
    { cost: 250, cond: 'stat:craft>=1', note: '정밀 가공대(손재주 1 이상)', shop: { test: { equip: ['w_dial'], tactics: ['t_g_finish'] } } }] },
  'arcadia-sanctuary': { name: '제1구역 · 별채 몬무스 온실 & 조율실', levels: [
    { cost: 120, note: '온수 순환관 · 마력 배출 침상 증설 (길드 만물상에 제도기·지렛대 카드 입고)', shop: { rul: { equip: ['w_drafter'], tactics: ['t_lever'] } } },
    { cost: 280, cond: 'stat:craft>=1', note: '정밀 조율 구속대 · 선반 베드 보강 (강철 공방에 정밀 가공 카드 입고)', shop: { steel: { equip: ['w_micro'], tactics: ['t_g_finish'] } } },
    { cost: 460, cond: 'chDone_ch07', note: '항온 증기 욕조 · 에테르 응축기 증설 (기관부 상회에 카르노 카드 입고)', shop: { fire: { equip: ['w_slide'], tactics: ['t_carnot'] } } }] },
  'arcadia-foundry': { name: '제2구역 · 강철 성채 보강 공방', levels: [
    { cost: 220, cond: 'chDone_ch04', note: '유압 인장 시험대 · 리벳 가열로 복구 (성채 공방에 훅의 탄성 입고)', shop: { steel: { equip: ['a_plate'], tactics: ['t_hooke'] } } },
    { cost: 380, cond: 'chDone_ch06', note: '망루 크레인 도르래 · 좌굴 보강재 완비 (성채 공방에 오일러의 좌굴 입고)', shop: { steel: { equip: ['w_torque'], tactics: ['t_euler'] } } }] },
  'arcadia-velvet-stage': { name: '제3구역 · 증기역 & 벨벳 기어 열교환 설비', levels: [
    { cost: 300, cond: 'chDone_ch07', note: '고압 응축수 회수관 · 방열핀 교체 (기관부 상회에 정비·단열 팽창 입고)', shop: { fire: { equip: ['a_glove'], tactics: ['t_overhaul'] } } },
    { cost: 480, cond: 'chDone_ch09', note: '오페라 회전무대 냉동 응축기 완비 (기관부 상회에 오르페이아 동조 입고)', shop: { fire: { equip: ['c_battery'], tactics: ['t_sync'] } } }] },
};

// 공방 제작 = 가공 LAB
window.CRAFT = {
  'c-shaft': { name: '구동축 정밀 선삭(선반)', cost: 60, stat: 'craft',
    goal: { lab: 'lathe', set: { D: 60, fd: 0.1, L: 200, r: 0.8 }, show: ['V'], ask: '지름 60 mm 강철 봉을 절삭속도 120 m/min에 맞춰 정밀 선삭하세요. 오차가 작을수록 상위 공구가 완성돼요.',
      target: { key: 'V', val: 120 }, solve: { key: 'N', val: 636.6 } },
    grades: [[0.005, 'w_micro'], [0.02, 'w_torque'], [1, 'w_vernier']] },
  'c-spring': { name: '완충 코일 스프링 감기', cost: 40, stat: 'craft',
    goal: { lab: 'spring', set: { m: 10, c: 0, fd: 5 }, show: ['fn'], ask: '10 kg 진동 추에 맞춰 고유진동수 4 Hz가 되도록 코일 스프링 강성(k)을 맞추세요.',
      target: { key: 'fn', val: 4 }, solve: { key: 'k', val: 6316.5 } },
    grades: [[0.005, 'c_gasket'], [0.03, 'c_gear'], [1, 'a_coat']] },
};

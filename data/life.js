// 생활 데이터 — 6단계 장치(하루 칸 · 복습 의뢰판 · 커뮤 · 마을 발전 · 공방 제작). 이야기와 무관한 수치·틀만 — 인물·대사·시설 이름은 스토리 확정 뒤.
//  이 표들은 「언제 무엇을 쓸 수 있나」의 재료일 뿐, 하루에 할 일·순서를 정하지 않는다(마감 없음 — 시간 제한을 두지 않는다는 원칙).
window.LIFE = {
  // 하루 칸: 칸 이름 차례. 마지막 칸 다음은 다음 날 첫 칸
  slots: ['낮', '저녁'],
  // 칸을 쓰는 활동(명령이 cost를 주지 않을 때의 기본). 0이면 칸을 쓰지 않는다
  cost: { hangout: 1, craft: 1, review: 0, sleep: 0 },
  // 날이 바뀔 때 조건이 맞으면 한 번 도는 일 {id, cond, run:[명령…], once?} — 요일·날씨 같은 이야기 사건은 스토리 뒤에 여기로
  dayEvents: [],
  // 복습 의뢰판: 보여 줄 줄 수, 보상
  review: { show: 5, money: 30, staleDays: 3 },
};
// 커뮤 — 대상마다 점수가 쌓여 랭크(1~5). 랭크를 올리려면 그 대상 속성의 개념 숙련(숙련 이상 개념 수)이 필요하다(친해지려면 그 법칙을 알아야).
//  pts[r] = 랭크 r이 되는 누적 점수 · gate[r] = 랭크 r에 필요한 「그 속성에서 숙련 이상인 개념 수」 · hangout = 어울리기 한 번 점수(첫 시도면 bonus 더)
//  skills[r] = 랭크 r에서 켜지는 코옵 효과(가칭 수치 — 이름·연출은 스토리 뒤): atk·def(배율), sync(전투 시작 SYNC), awaken(각성 자리)
window.BONDS = {
  pts: [0, 0, 10, 25, 45, 70], gate: [0, 0, 1, 2, 4, 6], hangout: 6, bonus: 3,
  skills: { 2: { atk: 1.05, note: '공격력 ×1.05' }, 3: { sync: 10, note: '전투 시작 SYNC +10' }, 4: { def: 1.08, note: '방어력 ×1.08' }, 5: { awaken: 1, atk: 1.05, note: '각성(자리) · 공격력 ×1.05 더' } },
  scenes: { rul01: { 2: 'sc_bond_meiri_2', 5: 'h_mon_npixie' }, c04: { 2: 'sc_bond_tessa_2', 5: 'h_mon_tessa' } },
};
// 마을 시설 — ['build', id]로 한 단계씩. 단계마다 값·조건, 그 단계가 상점에 더하는 품목 {상점 id: {equip, tactics}}. 조건 글 'town:id>=n'
window.TOWN = {
  'test-forge': { name: '시험 공방', levels: [
    { cost: 100, note: '공구 진열대', shop: { test: { equip: ['w_micro'], tactics: ['t_s_gusset'] } } },
    { cost: 250, cond: 'stat:craft>=1', note: '정밀 가공대(손재주 1 이상)', shop: { test: { equip: ['w_dial'], tactics: ['t_g_finish'] } } }] },
  'arcadia-sanctuary': { name: '별채 몬무스 온실 · 조율실 증축', levels: [
    { cost: 120, note: '온수 배관 · 마력 배출 침상 설치(제1구역 상점 품목 확장)', shop: { rul: { equip: ['w_drafter'], tactics: ['t_lever'] } } },
    { cost: 280, cond: 'stat:craft>=1', note: '정밀 조율 구속대 · 가공 선반 증설(강철 공방 품목 확장)', shop: { steel: { equip: ['w_micro'], tactics: ['t_g_finish'] } } }] },
};
// 공방 제작 = 가공 LAB(재미-설계 ③ 「공방 = 가공 LAB」). LAB 장치를 manual로 열어 목표에 얼마나 정밀하게 맞췄는지로 등급
//  {name, cost(냥), goal:{lab, set, show, ask, target:{key, val}, solve:{key, val}}, grades:[[상대 오차 ≤, 얻는 장비 id]…](앞이 더 좋은 것), stat:'craft'}
window.CRAFT = {
  'c-shaft': { name: '축 깎기(선반)', cost: 60, stat: 'craft',
    goal: { lab: 'lathe', set: { D: 60, fd: 0.1, L: 200, r: 0.8 }, show: ['V'], ask: '지름 60 mm 봉을 절삭속도 120 m/min에 맞춰 깎으세요. 정확할수록 좋은 공구가 나와요.',
      target: { key: 'V', val: 120 }, solve: { key: 'N', val: 636.6 } },
    grades: [[0.005, 'w_micro'], [0.02, 'w_torque'], [1, 'w_vernier']] },
  'c-spring': { name: '스프링 감기', cost: 40, stat: 'craft',
    goal: { lab: 'spring', set: { m: 10, c: 0, fd: 5 }, show: ['fn'], ask: '10 kg 추에 맞춰 고유진동수 4 Hz가 되는 스프링을 감으세요.',
      target: { key: 'fn', val: 4 }, solve: { key: 'k', val: 6316.5 } },
    grades: [[0.005, 'c_gasket'], [0.03, 'c_gear'], [1, 'a_coat']] },
};

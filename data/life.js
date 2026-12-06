// 생활 데이터 — 하루 칸 · 복습 의뢰판 · 커뮤(코옵 스킬·장면·법칙 융합) · 왕도 시설 발전 · 공방 가공 LAB(시나리오-대기-작업 A-4 · B-6).
window.LIFE = {
  slots: ['낮', '저녁'],
  cost: { hangout: 1, craft: 1, review: 0, sleep: 0 },
  // 날이 바뀔 때 조건이 맞으면 하루에 하나씩 도는 왕도 아침 일상 사건(마감·벌칙 없음)
  dayEvents: [
    { id: 'day-crank-charge', cond: 'day:2 chDone_ch02', once: 1, run: [
      ['msg', '오르페이아|excited', '주인님이 어제 깎아 주신 수동 발전 크랭크를 다락 침대 머리맡에 달아 뒀어요! 이제 아침마다 손잡이 열 바퀴만 돌리면 배터리 걱정 끝이에요♪'],
      ['stat', 'craft', 1]
    ] },
    { id: 'day-meiri-caliper', cond: 'day:3 chDone_ch01', once: 1, run: [
      ['msg', '메이리|smile', '헤헤, 주인님 기상! 잠든 새에 내가 태엽 날개 눈금으로 주인님 들숨 날숨 주기를 밀리초 단위까지 다 재 놨지!'],
      ['msg', '오르페이아|pout', '잠깐만요 메이리 씨, 왜 남의 주인님 콧등 위에 걸터앉아서 측정하는 건데요?! 제 카메라가 밤새 다 지켜보고 있었거든요!'],
      ['choice', [
        ['아침부터 부지런하네, 메이리 머리를 쓰다듬어 준다', [['msg', '메이리|shy', '흐흥, 유리창 속 시녀보다 내가 훨씬 정밀하다구!'], ['bond', 'rul01', 2]]],
        ['밤새 보초 선 오르페이아 액정을 수건으로 닦아 준다', [['msg', '오르페이아|shy', '후훗… 주인님 손길 한 번이면 발열이 싹 내려간다니까요♥'], ['stat', 'prec', 1]]]
      ], '오르페이아|pout', '아침부터 둘이 소란스럽다. 누구 편을 들어 줄까?']
    ] },
    { id: 'day-milly-bento', cond: 'day:4 chDone_ch01', once: 1, run: [
      ['msg', '밀리|smile', '상철 씨, 오늘 하층 시장에 싱싱한 훈제 고기가 들어왔길래 도시락 싸 뒀어요! 배고프면 계산도 안 되니까 든든히 챙겨 가요!'],
      ['hp', 1], ['money', 30]
    ] },
    { id: 'day-brun-whetstone', cond: 'day:5 chDone_ch02', once: 1, run: [
      ['msg', '브룬|smile', '어이 상철! 성벽 공사장에서 남긴 드워프제 숫돌이랑 자투리 리벳 좀 하숙집 카운터에 맡겨 뒀다! 공구 날 무뎌지면 언제든 갈아 쓰라고!'],
      ['stat', 'craft', 1], ['money', 45]
    ] },
    { id: 'day-charlotte-incognito', cond: 'day:5 chDone_ch03', once: 1, run: [
      ['msg', '샤를로트|shy', '크, 크흠! 지나가던 길에 공작가 창고에서 남는 최고급 홍차 잎이 있길래 두고 가는 거예요! 평민 하숙집 싸구려 찻물 마시다 배탈 나면 내 의뢰는 누가 하겠어요!'],
      ['msg', '오르페이아|smile', '후드를 눈썹까지 눌러쓰고 오셨지만 금발 곱슬머리랑 목소리에서 다 티 나요, 영애님♪'],
      ['hp', 1], ['stat', 'nerve', 1]
    ] },
    { id: 'day-guild-stipend', cond: 'day:6 chDone_ch04', once: 1, run: [
      ['msg', '리나|smile', '상철 님! 강철 성채 안전 진단 보고서가 길드 본부에 통과되어 특별 기술 수당이 나왔어요!'],
      ['money', 120]
    ] },
    { id: 'day-tessa-bedframe', cond: 'day:7 power:shatter', once: 1, run: [
      ['msg', '테사|dmg', '어, 어이 내 계약자…! 간밤에 잠꼬대하다가 내 꼬리가 별채 온실 나무 침상을 두 동강 내 버렸는데… 비웃으면 죽는다!'],
      ['choice', [
        ['H형강 브래킷을 덧대 꼬리 하중도 버티게 보강해 준다', [['msg', '테사|dmg', '흥… 손끝 하나는 기가 막히게 야무지군. 오늘 밤엔 마음 놓고 꼬리 뻗고 자겠어!'], ['bond', 'c04', 3], ['stat', 'craft', 1]]],
        ['잠들기 전에 꼬리 힘 빼는 스트레칭부터 도와준다', [['msg', '테사|dmg', '크읏, 꼬리 뿌리 거긴 아침부터 건드리지 말랬잖아…♥'], ['bond', 'c04', 2], ['stat', 'talk', 1]]]
      ], '테사|dmg', '부러진 각재를 등 뒤로 숨기며 눈치를 본다.']
    ] },
    { id: 'day-torca-tea', cond: 'day:8 power:torque', once: 1, run: [
      ['msg', '토르카|dmg', '후훗, 잘 잤니 내 조율사? 새벽 온실 이슬에 달콤한 자양 꿀을 한 방울 타 왔으니 눈 뜨자마자 마셔 보렴.'],
      ['msg', '오르페이아|worry', '스캔 결과 독성은 0이지만 미량의 흥분성 마력 에스테르가 검출됐어요! 한 모금만 드세요, 주인님!'],
      ['hp', 0.5], ['bond', 'c05', 2]
    ] },
    { id: 'day-victoria-gift', cond: 'day:8 chDone_ch07', once: 1, run: [
      ['msg', '오르페이아|pout', '흥, 아침부터 빅토리아 회장님네 시종이 최고급 방열 장갑 세트를 하숙집 문 앞에 두고 갔어요. 속내가 뻔하지만 물건 자체는 쓸 만하네요!'],
      ['item', 'a_glove']
    ] },
    { id: 'day-philia-roof-guard', cond: 'day:9 power:glide', once: 1, run: [
      ['msg', '필리아|dmg', '아… 주인이여, 아침 인사가 늦었구나. 밤새 다락방 지붕 용마루 위에서 외풍과 잡귀를 막고 서 있다가 햇살이 따뜻해 그만 깜빡 졸았다….'],
      ['msg', '오르페이아|smile', '어쩐지 간밤에 외풍 소리가 하나도 안 들리더니 필리아 씨가 돌날개로 바람막이를 해 주셨군요!'],
      ['bond', 'c06', 3], ['stat', 'nerve', 1]
    ] },
    { id: 'day-greenhouse-thermo-war', cond: 'day:10 power:shatter power:melt', once: 1, run: [
      ['msg', '칼로리|dmg', '야 용인족! 온실 수조는 펄펄 끓어야 피로가 풀리지, 미지근해서야 몸이 달궈지겠냐?!'],
      ['msg', '테사|dmg', '시끄러워 도마뱀 계집애야! 네가 새벽부터 화로를 과열시키는 바람에 내 철제 침상까지 달아올라서 엉덩이 데일 뻔했단 말이야!'],
      ['choice', [
        ['열평형 온도를 계산해 단열 격벽으로 고온·중온 구역을 나눈다', [['msg', '오르페이아|excited', '역시 주인님! 열전달 저항 칸막이 하나로 두 여왕님 다 조용해졌어요!'], ['bond', 'c04', 2], ['bond', 'c07', 2], ['stat', 'calc', 1]]],
        ['냉각수 밸브를 틀어 둘 다 머리부터 시원하게 식혀 준다', [['msg', '칼로리|dmg', '푸하앗?! 차가워라! 좋았어, 오늘 사냥터에서 열기 다 빼고 올 거야!'], ['bond', 'c07', 3], ['stat', 'nerve', 1]]]
      ], '오르페이아|worry', '별채 온실 유리가 수증기로 터지기 일보 직전이에요!']
    ] },
    { id: 'day-vespa-kotatsu', cond: 'day:12 power:thermo_veil', once: 1, run: [
      ['msg', '베스파|dmg', '우후훗, 도련님도 이리 와서 발 뻗어 봐. 내 불꽃 꼬리 셋은 아래를 데우고 서리 꼬리 셋은 머리를 식혀 주는 특제 여우 화로란다♪'],
      ['msg', '엔트로|dmg', '하아암… 폐열 회수율이 너무 완벽해서 날개를 접고 한 발짝도 나가기가 싫어지네….'],
      ['bond', 'c08', 2], ['bond', 'c09', 2], ['tactic', 't_insulate']
    ] },
  ],
  // 낮에서 저녁으로 넘어갈 때 조건이 맞으면 한 번씩 도는 황혼·거점 밤 대화
  nightEvents: [
    { id: 'night-orp-diary-1', cond: 'slot:저녁 chDone_ch01', once: 1, run: [
      ['msg', '오르페이아|smile', '해 질 녘 노을빛이 다락방 창문으로 들어오니까 참 아늑하네요. 오늘 주인님이랑 잰 이세계 도량형 로그를 정리하고 있었어요.'],
      ['msg', '오르페이아|shy', '언젠가 제 몸이 완성되면… 충전 거치대 위가 아니라 저 창틀에 주인님이랑 나란히 걸터앉아 저녁 바람을 쐬어 보고 싶어요.'],
      ['choice', [
        ['꼭 그렇게 해 줄게, 그때까지 조금만 기다려', [['msg', '오르페이아|excited', '네! 그 약속 하나면 제 연산 코어는 백 년도 거뜬해요♥'], ['stat', 'talk', 1]]],
        ['그러려면 관절 공차부터 빈틈없이 공부해야겠네', [['msg', '오르페이아|smile', '후훗, 제 몸을 깎는 일인데 오차 0.01 밀리미터도 봐주지 않을 거예요!'], ['stat', 'prec', 1]]]
      ], '오르페이아|shy', '노을이 비치는 액정 너머로 파란 눈동자가 반짝인다.']
    ] },
    { id: 'night-leona-patrol', cond: 'slot:저녁 day:4 chDone_ch03', once: 1, run: [
      ['msg', '레오나|shy', '……마침 잘 만났다, 상철. 야간 성벽 순찰을 돌던 길인데, 근위대 전술 교범 사본이 한 부 남아서 네게 주려던 참이었다.'],
      ['msg', '레오나|shy', '마력이 없다고 밤길에 무모하게 몸부터 들이밀지 말고, 방어 호흡부터 철저히 익혀 두도록.'],
      ['tactic', 't_brace']
    ] },
    { id: 'night-seraphina-lantern', cond: 'slot:저녁 day:5 chDone_ch02', once: 1, run: [
      ['msg', '세라피나|smile', '앗, 상철 귀하! 초소 야간 교대 전에 화로에서 구운 통감자가 남았는데, 하나 받아 주시겠습니까? 저녁 바람이 제법 쌀쌀합니다!'],
      ['hp', 0.4], ['stat', 'talk', 1]
    ] },
    { id: 'night-lina-overtime', cond: 'slot:저녁 day:6 chDone_ch04', once: 1, run: [
      ['msg', '리나|shy', '후우, 이제야 길드 마감 장부를 다 맞췄어요…! 아, 상철 님! 지난번 현장 실측 때 누락됐던 야간 위험 수당을 찾아서 봉투에 챙겨 왔어요!'],
      ['money', 65]
    ] },
    { id: 'night-rei-scrap', cond: 'slot:저녁 day:8 chDone_ch07', once: 1, run: [
      ['msg', '레이|shy', '어, 형씨! 증기역 야간 보일러 점검 끝내고 오는 길이야. 정비창에서 깎다 남은 정밀 황동 기어인데, 형씨 손에 들어가면 제값을 할 것 같아서!'],
      ['item', 'c_gear'], ['stat', 'craft', 1]
    ] },
    { id: 'night-twins-rehearsal', cond: 'slot:저녁 day:10 chDone_ch09', once: 1, run: [
      ['msg', '루나|smile', '후훗, 저녁 공연 끝나고 산책 나왔는데 다락방 불이 켜져 있길래 불러 봤어요, 우리의 천재 기사님♪'],
      ['msg', '솔라|smug', '극장 지배인이 기사님 덕분에 냉방비 굳었다고 사례금 봉투까지 들려 보냈거든! 대신 다음번엔 분장실로 직접 받으러 와야 해♥'],
      ['msg', '오르페이아|pout', '밤늦게 남의 하숙집 창문 밑에서 손키스 날리지 마세요! 화면 밝기 최대로 올려서 눈부시게 쫓아낼 거예요!'],
      ['money', 80], ['stat', 'talk', 1]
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

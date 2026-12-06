// 던전 데이터 — 갈림길 칸 지도(engine/dungeon.js, 시나리오-대기-작업 B-4).
//  시험용 test-dg는 연기 시험 호환을 위해 그대로 유지하고, 제2구역(강철 광산 갱도·심층 권양기 수직갱)과 제3구역(지하 증기회랑) 본편 던전을 수록한다.
window.DUNGEONS = {
  'test-dg': { name: '시험 갱도', elem: 'steel', pool: { parts: ['0-1', '0-2', '0-3'] }, shop: 'steel', events: ['ev-cart', 'ev-gauge', 'ev-spring'],
    floors: [
      { name: '위 갱도', rows: 3, width: [2, 3], kinds: { battle: 5, event: 2, treasure: 1, rest: 0 } },
      { name: '아래 갱도', rows: 3, width: [2, 4], kinds: { battle: 4, elite: 2, event: 2, shop: 1, rest: 1 }, pool: { parts: ['0-4', '0-5', '0-6'] } },
    ],
    fixed: { '1-2': { kind: 'rest' } },
    end: { kind: 'boss', key: '연습-483' },
    exit: [['msg', '', '갱도 끝의 공기가 조금 시원하다.']] },

  // 제2구역 전반(4장): 강철 광산 갱도 (1-1·1-2 응력·압력용기)
  'arcadia-mine-dg': { name: '제2구역 · 강철 광산 심층 갱도', elem: 'steel', battleBg: 'steel_mine',
    pool: { parts: ['1-1'] }, shop: 'steel', events: ['ev-cart', 'ev-gauge', 'ev-slag', 'ev-armor-shard'],
    enter: [['msg', '오르페이아|worry', '주인님, 갱도 철골 기둥마다 과충전된 마력이 응력으로 맺혀 있어요. 단면적 단위(mm² ↔ m²)를 놓치지 마세요!']],
    floors: [
      { name: '제1갱도 · 인장 수직갱', rows: 3, width: [2, 3], kinds: { battle: 5, event: 2, treasure: 1, rest: 1 }, pool: { parts: ['1-1'] } },
      { name: '제2갱도 · 고압 증기 공동', rows: 3, width: [2, 4], kinds: { battle: 4, elite: 2, event: 2, shop: 1, rest: 1 }, pool: { parts: ['1-1', '1-2'] } },
    ],
    fixed: { '0-1': { kind: 'event', arg: { event: 'ev-armor-shard' } }, '1-2': { kind: 'rest' } },
    end: { kind: 'boss', key: '2024-1-1' },
    exit: [['loot', 'thin-vessel'], ['msg', '오르페이아|smile', '갱도 끝 고압 보일러의 원주응력이 안정됐어요! 이제 용광로 결계의 문도 한결 약해졌을 거예요!']] },

  // 제2구역 후반(5장): 심층 권양기 수직갱 (1-3·1-4 단면·비틀림·보)
  'arcadia-shaft-dg': { name: '제2구역 · 심층 권양기 수직갱', elem: 'steel', battleBg: 'forge_hall',
    pool: { parts: ['1-3'] }, shop: 'steel', events: ['ev-shaft-oil', 'ev-scorpion-shed', 'ev-cart', 'ev-gauge'],
    enter: [['msg', '오르페이아|explain', '병영 아래로 이어지는 군용 권양기 수직갱이에요! 굵은 구동축의 비틀림(τ = T/Zp)과 보의 반력을 정확히 읽어야 내려갈 수 있어요!']],
    floors: [
      { name: '상부 권양실 · 구동축 통로', rows: 3, width: [2, 3], kinds: { battle: 5, event: 2, treasure: 1, rest: 1 }, pool: { parts: ['1-3'] } },
      { name: '하부 교량갱 · 외팔보 회랑', rows: 3, width: [2, 4], kinds: { battle: 4, elite: 2, event: 2, shop: 1, rest: 1 }, pool: { parts: ['1-3', '1-4'] } },
    ],
    fixed: { '0-2': { kind: 'event', arg: { event: 'ev-scorpion-shed' } }, '1-2': { kind: 'rest' } },
    end: { kind: 'boss', key: '2025-1-6' },
    exit: [['loot', 'torsion'], ['msg', '오르페이아|excited', '권양기 주축에 엉겨 붙었던 비틀림 결정이 깨졌어요! 연병장 안쪽 토르카의 결계도 열릴 거예요!']] },

  // 제3구역(8~9장): 중앙 지하 증기회랑 (2-1~2-5 열역학 제1·2법칙·가스 사이클)
  'arcadia-steam-dg': { name: '제3구역 · 중앙 지하 증기회랑', elem: 'fire', battleBg: 'fire_boiler',
    pool: { parts: ['2-1', '2-2'] }, shop: 'fire', events: ['ev-steam-valve', 'ev-salamander-nap', 'ev-gauge', 'ev-spring'],
    enter: [['msg', '오르페이아|worry', '중앙 증기역 아래로 귀족가 전체 난방관이 모이는 지하 증기회랑이에요! 절대온도(K = ℃ + 273) 환산을 잊지 마세요!']],
    floors: [
      { name: '제1회랑 · 고압 분기관', rows: 3, width: [2, 3], kinds: { battle: 5, event: 2, treasure: 1, rest: 1 }, pool: { parts: ['2-1', '2-2', '2-3'] } },
      { name: '제2회랑 · 열교환 심실', rows: 3, width: [2, 4], kinds: { battle: 4, elite: 2, event: 2, shop: 1, rest: 1 }, pool: { parts: ['2-4', '2-5'] } },
    ],
    fixed: { '0-1': { kind: 'event', arg: { event: 'ev-salamander-nap' } }, '1-2': { kind: 'rest' } },
    end: { kind: 'boss', key: '2025-3-23' },
    exit: [['loot', 'gas-cycle'], ['msg', '오르페이아|smile', '지하 주 증기회랑의 열효율이 정상 궤도로 돌아왔어요!']] },
};

window.DG_EVENTS = {
  'ev-cart': { who: '', text: '버려진 광차가 비탈 레일 위에 멈춰 서 있다. 바퀴 밑에 끼운 나무 쐐기만 빼면 아래층까지 단숨에 미끄러져 내려갈 것 같다.',
    choices: [
      ['제동 지렛대를 발로 밟아 속도를 제어하며 무손상 활강한다', [['money', 75], ['stat', 'nerve', 1]], 'stat:nerve>=1'],
      ['쐐기를 빼고 광차에 올라탄다', [['hp', -0.1], ['money', 45]]],
      ['광차 바닥 공구함을 뒤진다', [['money', 20]]],
      ['건드리지 않고 지나간다', []]] },
  'ev-gauge': { who: '', text: '갱도 벽면에 낡은 황동 압력계가 박혀 있다. 바늘이 붉은 한계 눈금 바로 앞에서 잘게 떨고 있다.',
    choices: [
      ['미세 니들 밸브를 영점 단위로 조절해 잔압과 눈금판을 모두 회수한다', [['hp', 0.25], ['tactic', 't_r_dim']], 'stat:prec>=1'],
      ['배기 밸브를 반 바퀴 열어 압력을 뺀다', [['hp', 0.15]]],
      ['보조 눈금판을 분해해 챙긴다', [['tactic', 't_r_dim']]],
      ['그대로 두고 지나간다', []]] },
  'ev-spring': { who: '', text: '암반 틈새에서 광물질이 걸러진 맑고 서늘한 지하수가 졸졸 흘러 작은 물웅덩이를 이루고 있다.',
    choices: [['두 손으로 떠서 마신다', [['hp', 0.2]]], ['수통에 담아 냉각수로 챙긴다', [['tactic', 't_coolant']]]] },
  'ev-slag': { who: '아이언 슬라임걸|tamed', text: '갱도 구석에서 열기에 반쯤 녹아내린 아이언 슬라임걸이 색색거리며 반짝이는 은화 주머니를 품에 안고 있다.',
    choices: [['차가운 물로 코어를 식혀 주고 사례를 받는다', [['money', 70], ['hp', 0.1]]], ['굳어 가는 금속 결에서 전술을 읽는다', [['tactic', 't_s_relief']]], ['깨우지 않고 지나간다', []]] },
  'ev-armor-shard': { who: '오르페이아|explain', text: '바닥 돌틈에 붉은빛이 감도는 흑강 용린 파편이 박혀 있다. 테사가 과압을 견디다 흘린 고밀도 강철 결정이다.',
    choices: [['파편의 파단면 응력 결을 분석한다', [['stat', 'calc', 1], ['tactic', 't_s_gusset']]], ['공방 보강재로 챙겨 둔다', [['money', 55]]]] },
  'ev-shaft-oil': { who: '오르페이아|explain', text: '권양기 중간 베어링 함에서 윤활유가 말라붙어 쇳소리가 난다. 옆 선반에 예비 기름통이 놓여 있다.',
    choices: [
      ['베어링 하우징을 분해 세척하고 유막 간극까지 정밀 조립한다', [['hp', 0.25], ['money', 85], ['stat', 'prec', 1]], 'stat:craft>=2'],
      ['축받이에 기름을 쳐서 마찰열을 잡는다', [['stat', 'craft', 1], ['hp', 0.15]]],
      ['남은 고급 윤활유와 부품을 챙긴다', [['money', 60]]]] },
  'ev-scorpion-shed': { who: '오르페이아|worry', text: '통로 한복판에 윤기 흐르는 검은 전갈 갑각 허물이 떨어져 있고, 끝에서 달콤하고 아찔한 분홍빛 마력 향기가 피어오른다.',
    choices: [['숨을 참고 갑각의 나선 비틀림 구조를 관찰한다', [['stat', 'prec', 1], ['tactic', 't_stress']]], ['향기를 피해 발걸음을 재촉한다', [['hp', 0.1]]]] },
  'ev-steam-valve': { who: '오르페이아|explain', text: '복도 천장 플랜지 이음매에서 뜨거운 김이 새어 나온다. 볼트 두 개가 열팽창으로 느슨해져 있다.',
    choices: [
      ['열팽창 변형량을 암산해 체결 토크 배분으로 완벽 밀봉한다', [['tactic', 't_insulate'], ['money', 95], ['hp', 0.15]], 'stat:calc>=2'],
      ['렌치로 대각선 순서에 맞춰 균일하게 조인다', [['stat', 'craft', 1], ['tactic', 't_insulate']]],
      ['방열판 조각만 수거해 빠져나간다', [['tactic', 't_f_sink']]]] },
  'ev-salamander-nap': { who: '칼로리|shy', text: '따끈한 주 증기관 위에서 작은 파이어 샐러맨더 무리가 배를 깔고 누워 노곤하게 꼬리 불꽃을 흔들고 있다.',
    choices: [['등줄기의 과열 마력만 살살 쓰다듬어 빼 준다', [['money', 85], ['hp', 0.15]]], ['화로 불씨에서 열역학 영감을 얻는다', [['tactic', 't_preheat'], ['stat', 'calc', 1]]]] },
};

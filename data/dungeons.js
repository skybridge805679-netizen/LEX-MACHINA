// 던전 데이터 — 갈림길 칸 지도(engine/dungeon.js). 지금은 엔진 시험용만 — 이야기 던전은 스토리 확정 뒤 여기에 더한다.
//  DUNGEONS[id] = {name, elem?, bgm?, pool?(몬스터 풀 기본), shop?, events?(사건 id 목록 기본),
//    floors:[{name?, rows(줄 수), width:[최소, 최대](한 줄 칸 수), kinds:{battle, elite, rest, event, shop, treasure}(무게), first?(첫 줄 종류),
//             pool?, elitePool?, events?, shop?}],
//    fixed?:{'층-줄-칸' 또는 '층-줄': {kind, arg?:{pool|event|shop}}}(손으로 박는 칸 — 이야기가 정해야 하는 자리),
//    end:{kind:'boss', key} | {kind:'duel', chapter} | {kind:'scene', run:[명령…]} | {kind:'none'},
//    enter?:[명령…](처음 들어갈 때), exit?:[명령…](끝 칸을 깬 뒤)}
//  모양을 정하는 규칙은 두지 않는다 — 한 층짜리·보스 없는 던전·끝이 장면인 던전 모두 데이터로. 깨면 플래그 dg_<id>(하이픈은 _).
//  DG_EVENTS[id] = {who?, text, choices:[[글, [명령…], 조건?]…]} — 사건 칸. 명령은 맵 이벤트와 같다(money·tactic·relic·hp·card·battle·set …).
window.DUNGEONS = {
  'test-dg': { name: '시험 갱도', elem: 'steel', pool: { parts: ['0-1', '0-2', '0-3'] }, shop: 'steel', events: ['ev-cart', 'ev-gauge', 'ev-spring'],
    floors: [
      { name: '위 갱도', rows: 3, width: [2, 3], kinds: { battle: 5, event: 2, treasure: 1, rest: 0 } },
      { name: '아래 갱도', rows: 3, width: [2, 4], kinds: { battle: 4, elite: 2, event: 2, shop: 1, rest: 1 }, pool: { parts: ['0-4', '0-5', '0-6'] } },
    ],
    fixed: { '1-2': { kind: 'rest' } },
    end: { kind: 'boss', key: '연습-483' },
    exit: [['msg', '', '갱도 끝의 공기가 조금 시원하다.']] },
};
window.DG_EVENTS = {
  'ev-cart': { who: '', text: '버려진 광차가 비탈에 멈춰 있다. 바퀴에 낀 쐐기를 빼면 굴러 내려갈 것 같다.',
    choices: [['쐐기를 빼고 광차를 타 본다', [['hp', -0.1], ['money', 40]]], ['광차 바닥을 뒤진다', [['money', 15]]], ['그냥 지나간다', []]] },
  'ev-gauge': { who: '', text: '벽에 낡은 압력계가 박혀 있다. 바늘이 빨간 눈금 근처에서 떨고 있다.',
    choices: [['밸브를 조금 연다', [['hp', 0.15]]], ['압력계를 떼어 간다', [['tactic', 't_r_dim']]], ['건드리지 않는다', []]] },
  'ev-spring': { who: '', text: '천장에서 떨어지는 물방울 아래 작은 웅덩이가 있다. 물이 맑다.',
    choices: [['마신다', [['hp', 0.2]]], ['병에 담아 간다', [['tactic', 't_coolant']]]] },
};

// 전술 카드 — 문제를 풀지 않는 「효과 카드」(재미-설계 v1.0 ③-2: 공식 카드는 덱이 아님, 전술 카드만 덱을 짠다).
//  아군 차례가 올 때마다 손패를 버리고(유지 카드 빼고) 5장을 뽑고, 집중 3을 받는다. 전술 카드는 집중을 쓰고 차례를 끝내지 않는다.
//  풀이(영창·계산·일격)는 집중을 쓰지 않는다 — 언제나 할 수 있다(지키는 선: 덱이 풀이를 막지 않는다, 답을 알려 주지 않는다).
//  id      : 세이브(G.deck)에 남는다 — 바꾸지 않는다
//  cost    : 집중
//  to      : self(쏜 아군) · ally(HP가 가장 낮은 아군) · party(아군 모두) · foe(겨눈 적) · foes(적 모두)
//  fx      : 효과 {guard, heal(최대 HP 비율), atk(공격 배율, turns), def(적 방어 배율), gauge(흔들림 깎기), stun(다음 행동 끊기),
//             haste(다음 차례 앞당김 0~1), slow(적 차례 밀기), pow(다음 공격 위력), crit(다음 공격 크리), sync, react(다음 공학 반응 배율), draw, focus}
//  kw      : exhaust(소멸 — 이번 전투에서 빠짐) · retain(유지 — 차례가 바뀌어도 손에 남음) · chain(연쇄 — 추가 행동 중이면 효과 두 배) · react(반응 — 공학 반응이 터진 직후면 집중 0)
//  rare    : 1 흔함 · 2 드묾 · 3 귀함(보상에서 나오는 확률)
//  elem    : 그 속성 율령이 쓰면 효과 +50%(없으면 누구나 같음)
window.TACTICS = {
  // ── 기본(시작 덱)
  t_guard:    { name: '버팀 자세', cost: 1, to: 'self', fx: { guard: 1 }, rare: 1, note: '이번 차례 받는 피해 절반' },
  t_focus:    { name: '정신 집중', cost: 1, to: 'self', fx: { pow: 1.3 }, rare: 1, note: '다음 공격 위력 ×1.3' },
  t_scan:     { name: '측정 렌즈', cost: 0, to: 'foe', fx: { reveal: 1, draw: 1 }, kw: ['exhaust'], rare: 1, note: '겨눈 적의 속성을 드러내고 1장 뽑기 · 소멸' },
  t_brace:    { name: '응급 처치', cost: 1, to: 'ally', fx: { heal: .2 }, rare: 1, note: 'HP가 가장 낮은 아군 회복 20%' },
  t_tempo:    { name: '박자 맞추기', cost: 1, to: 'self', fx: { haste: .5 }, rare: 1, note: '다음 차례가 빨리 온다' },
  // ── 공격 보조
  t_safety:   { name: '안전율 계산', cost: 1, to: 'foe', fx: { def: .8 }, rare: 1, note: '겨눈 적 방어 ×0.8(이번 전투)' },
  t_stress:   { name: '응력 집중', cost: 2, to: 'self', fx: { pow: 1.8 }, rare: 2, elem: 'steel', note: '다음 공격 위력 ×1.8' },
  t_lever:    { name: '지렛대 원리', cost: 1, to: 'self', fx: { pow: 1.25, crit: 1 }, rare: 2, elem: 'rul', note: '다음 공격 위력 ×1.25 + 크리티컬' },
  t_resonate: { name: '고유 진동수', cost: 2, to: 'foe', fx: { gauge: 1 }, kw: ['chain'], rare: 2, elem: 'wind', note: '보스 흔들림 게이지 1칸(연쇄 중 2칸)' },
  t_preheat:  { name: '예열', cost: 1, to: 'self', fx: { react: 1.5 }, rare: 1, elem: 'fire', note: '다음 공학 반응 데미지 ×1.5' },
  t_quench:   { name: '급랭', cost: 1, to: 'foe', fx: { def: .7 }, kw: ['react'], rare: 2, elem: 'water', note: '방어 ×0.7 · 반응 직후면 집중 0' },
  t_torque:   { name: '토크 렌치', cost: 2, to: 'self', fx: { atk: 1.3, turns: 2 }, rare: 2, elem: 'thunder', note: '공격력 ×1.3(내 차례 2번)' },
  t_temper:   { name: '뜨임', cost: 1, to: 'self', fx: { crit: 1, sync: 10 }, rare: 1, elem: 'crystal', note: '다음 공격 크리티컬 + SYNC 10' },
  t_hammer:   { name: '단조 일타', cost: 2, to: 'self', fx: { pow: 1.6 }, kw: ['chain'], rare: 2, elem: 'forge', note: '다음 공격 ×1.6(연쇄 중 ×2.2)' },
  // ── 흐름 조절
  t_interrupt:{ name: '제동', cost: 2, to: 'foe', fx: { stun: 1 }, rare: 2, note: '겨눈 적의 다음 행동을 끊는다(예고 취소)' },
  t_slow:     { name: '감속 기어', cost: 1, to: 'foe', fx: { slow: .5 }, rare: 1, elem: 'thunder', note: '겨눈 적의 차례를 뒤로 민다' },
  t_overclock:{ name: '과급', cost: 0, to: 'self', fx: { focus: 2 }, kw: ['exhaust'], rare: 2, note: '집중 +2 · 소멸' },
  t_draft:    { name: '설계 검토', cost: 1, to: 'self', fx: { draw: 2 }, rare: 1, note: '2장 뽑기' },
  t_relay:    { name: '동력 전달', cost: 1, to: 'party', fx: { haste: .25 }, rare: 2, elem: 'thunder', note: '아군 모두 다음 차례가 조금 빨리' },
  t_keep:     { name: '도면 보관', cost: 0, to: 'self', fx: { draw: 1 }, kw: ['retain'], rare: 1, note: '1장 뽑기 · 유지' },
  // ── 방어·회복
  t_wall:     { name: '방벽 설계', cost: 2, to: 'party', fx: { guard: 1 }, rare: 2, elem: 'steel', note: '아군 모두 가드' },
  t_coolant:  { name: '냉각수', cost: 1, to: 'ally', fx: { heal: .3 }, rare: 1, elem: 'water', note: 'HP가 가장 낮은 아군 회복 30%' },
  t_overhaul: { name: '정비', cost: 2, to: 'party', fx: { heal: .15 }, rare: 2, note: '아군 모두 회복 15%' },
  t_insulate: { name: '단열', cost: 1, to: 'self', fx: { guard: 1, sync: 5 }, kw: ['retain'], rare: 1, elem: 'fire', note: '가드 + SYNC 5 · 유지' },
  // ── 귀한 카드
  t_bernoulli:{ name: '베르누이의 바람', cost: 2, to: 'party', fx: { haste: .5, sync: 15 }, rare: 3, elem: 'water', note: '아군 모두 빨리 + SYNC 15' },
  t_carnot:   { name: '카르노의 한계', cost: 3, to: 'foes', fx: { def: .75, slow: .3 }, rare: 3, elem: 'fire', note: '적 모두 방어 ×0.75 · 차례 밀기' },
  t_euler:    { name: '오일러의 좌굴', cost: 2, to: 'foe', fx: { gauge: 2 }, kw: ['exhaust'], rare: 3, elem: 'steel', note: '보스 흔들림 게이지 2칸 · 소멸' },
  t_hooke:    { name: '훅의 탄성', cost: 1, to: 'self', fx: { pow: 1.4, guard: 1 }, kw: ['retain'], rare: 3, elem: 'steel', note: '다음 공격 ×1.4 + 가드 · 유지' },
  t_newton:   { name: '작용 반작용', cost: 2, to: 'self', fx: { pow: 2.0 }, kw: ['exhaust'], rare: 3, elem: 'wind', note: '다음 공격 ×2 · 소멸' },
  t_sync:     { name: '오르페이아 동조', cost: 1, to: 'self', fx: { sync: 30 }, kw: ['exhaust'], rare: 2, note: 'SYNC 30 · 소멸' },
};
window.TACTICS_START = ['t_guard', 't_guard', 't_focus', 't_focus', 't_scan', 't_brace', 't_tempo', 't_safety'];

// 공학 유물 — 지니고 있으면 늘 켜진 효과(패시브). 보스·결전·탐색 보상. id는 세이브(G.relics)에 남는다.
//  hook: start(전투 시작) · turn(아군 차례 시작) · hit(공격 데미지) · hurt(받는 피해) · win(승리 뒤)
window.RELICS = {
  r_safety:   { name: '안전율 각인', hook: 'hurt', note: 'HP 50% 아래인 아군이 받는 피해 ×0.75' },
  r_feather:  { name: '베르누이 깃털', hook: 'start', note: '전투 첫 차례 집중 +1' },
  r_vernier:  { name: '황동 버니어', hook: 'hit', note: '첫 시도 정답(크리티컬) 데미지 ×1.15' },
  r_flywheel: { name: '플라이휠', hook: 'hit', note: '연쇄(추가 행동)마다 데미지 +5% 더' },
  r_catalyst: { name: '율의 촉매석', hook: 'hit', note: '공학 반응 데미지 ×1.25' },
  r_ledger:   { name: '길드 장부', hook: 'win', note: '전투 뒤 돈 +20%' },
  r_journal:  { name: '견습 일지', hook: 'win', note: '전투 뒤 경험치 +10%' },
  r_coolant:  { name: '냉각 코일', hook: 'win', note: '전투 뒤 아군 HP 10% 회복' },
  r_gear:     { name: '오르페이아의 톱니', hook: 'start', note: '전투 시작 SYNC +20' },
  r_blueprint:{ name: '낡은 설계도', hook: 'turn', note: '아군 차례마다 손패 +1' },
};

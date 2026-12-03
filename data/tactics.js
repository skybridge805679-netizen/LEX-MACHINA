// 전술 카드 — 문제를 풀지 않는 「효과 카드」(재미-설계 v1.0 ③-2: 공식 카드는 덱이 아님, 전술 카드만 덱을 짠다).
//  아군 차례가 올 때마다 손패를 버리고(유지 카드 빼고) 5장을 뽑고, 집중 3을 받는다. 전술 카드는 집중을 쓰고 차례를 끝내지 않는다.
//  풀이(영창·계산·일격)는 집중을 쓰지 않는다 — 언제나 할 수 있다(지키는 선: 덱이 풀이를 막지 않는다, 답을 알려 주지 않는다).
//  id      : 세이브(G.deck)에 남는다 — 바꾸지 않는다
//  cost    : 집중
//  to      : self(쏜 아군) · ally(HP가 가장 낮은 아군) · party(아군 모두) · foe(겨눈 적) · foes(적 모두)
//  fx      : 효과 {guard, heal(최대 HP 비율), atk(공격 배율, turns), def(적 방어 배율), gauge(흔들림 깎기), stun(다음 행동 끊기),
//             haste(다음 차례 앞당김 0~1), slow(적 차례 밀기), pow(다음 공격 위력), crit(다음 공격 크리), sync, react(다음 공학 반응 배율), draw, focus}
//  kw      : exhaust(소멸 — 이번 전투에서 빠짐) · retain(유지 — 차례가 바뀌어도 손에 남음) · chain(연쇄 — 추가 행동 중이면 효과 두 배) · react(반응 — 공학 반응이 터진 직후면 집중 0)
//  note    : 효과문 — TCG 규칙문처럼 「~한다.」로 쓴다. 키워드(소멸·유지·연쇄·반응)는 카드가 따로 표시하니 note에 다시 적지 않는다
//  rare    : 1 흔함 · 2 드묾 · 3 귀함(보상에서 나오는 확률)
//  elem    : 그 속성 율령이 쓰면 효과 +50%(없으면 누구나 같음)
window.TACTICS = {
  // ── 기본(시작 덱)
  t_guard:    { name: '버팀 자세', cost: 1, to: 'self', fx: { guard: 1 }, rare: 1, note: '이번 차례, 이 아군이 받는 피해를 절반으로 줄인다.' },
  t_focus:    { name: '정신 집중', cost: 1, to: 'self', fx: { pow: 1.3 }, rare: 1, note: '이 아군의 다음 공격은 위력이 1.3배가 된다.' },
  t_scan:     { name: '측정 렌즈', cost: 0, to: 'foe', fx: { reveal: 1, draw: 1 }, kw: ['exhaust'], rare: 1, note: '겨눈 적의 속성을 드러낸다. 카드를 1장 뽑는다.' },
  t_brace:    { name: '응급 처치', cost: 1, to: 'ally', fx: { heal: .2 }, rare: 1, note: 'HP가 가장 낮은 아군의 HP를 20% 회복한다.' },
  t_tempo:    { name: '박자 맞추기', cost: 1, to: 'self', fx: { haste: .5 }, rare: 1, note: '이 아군의 다음 차례가 앞당겨진다.' },
  // ── 공격 보조
  t_safety:   { name: '안전율 계산', cost: 1, to: 'foe', fx: { def: .8 }, rare: 1, note: '이번 전투 동안 겨눈 적의 방어가 0.8배가 된다.' },
  t_stress:   { name: '응력 집중', cost: 2, to: 'self', fx: { pow: 1.8 }, rare: 2, elem: 'steel', note: '이 아군의 다음 공격은 위력이 1.8배가 된다.' },
  t_lever:    { name: '지렛대 원리', cost: 1, to: 'self', fx: { pow: 1.25, crit: 1 }, rare: 2, elem: 'rul', note: '이 아군의 다음 공격은 위력이 1.25배가 되고 반드시 크리티컬이 된다.' },
  t_resonate: { name: '고유 진동수', cost: 2, to: 'foe', fx: { gauge: 1 }, kw: ['chain'], rare: 2, elem: 'wind', note: '보스의 흔들림 게이지를 1칸 깎는다. 연쇄 중이라면 2칸 깎는다.' },
  t_preheat:  { name: '예열', cost: 1, to: 'self', fx: { react: 1.5 }, rare: 1, elem: 'fire', note: '다음에 일어나는 공학 반응의 피해가 1.5배가 된다.' },
  t_quench:   { name: '급랭', cost: 1, to: 'foe', fx: { def: .7 }, kw: ['react'], rare: 2, elem: 'water', note: '겨눈 적의 방어가 0.7배가 된다. 공학 반응 직후라면 집중 0으로 쓸 수 있다.' },
  t_torque:   { name: '토크 렌치', cost: 2, to: 'self', fx: { atk: 1.3, turns: 2 }, rare: 2, elem: 'thunder', note: '이 아군의 공격력이 1.3배가 된다. 자신의 차례 2번 동안 이어진다.' },
  t_temper:   { name: '뜨임', cost: 1, to: 'self', fx: { crit: 1, sync: 10 }, rare: 1, elem: 'crystal', note: '이 아군의 다음 공격은 반드시 크리티컬이 된다. SYNC +10.' },
  t_hammer:   { name: '단조 일타', cost: 2, to: 'self', fx: { pow: 1.6 }, kw: ['chain'], rare: 2, elem: 'forge', note: '이 아군의 다음 공격은 위력이 1.6배가 된다. 연쇄 중이라면 2.2배.' },
  // ── 흐름 조절
  t_interrupt:{ name: '제동', cost: 2, to: 'foe', fx: { stun: 1 }, rare: 2, note: '겨눈 적의 다음 행동을 끊는다. 예고한 행동은 취소된다.' },
  t_slow:     { name: '감속 기어', cost: 1, to: 'foe', fx: { slow: .5 }, rare: 1, elem: 'thunder', note: '겨눈 적의 다음 차례를 뒤로 민다.' },
  t_overclock:{ name: '과급', cost: 0, to: 'self', fx: { focus: 2 }, kw: ['exhaust'], rare: 2, note: '집중을 2 얻는다.' },
  t_draft:    { name: '설계 검토', cost: 1, to: 'self', fx: { draw: 2 }, rare: 1, note: '카드를 2장 뽑는다.' },
  t_relay:    { name: '동력 전달', cost: 1, to: 'party', fx: { haste: .25 }, rare: 2, elem: 'thunder', note: '아군 모두의 다음 차례가 조금 앞당겨진다.' },
  t_keep:     { name: '도면 보관', cost: 0, to: 'self', fx: { draw: 1 }, kw: ['retain'], rare: 1, note: '카드를 1장 뽑는다.' },
  // ── 방어·회복
  t_wall:     { name: '방벽 설계', cost: 2, to: 'party', fx: { guard: 1 }, rare: 2, elem: 'steel', note: '아군 모두가 가드 자세를 취한다.' },
  t_coolant:  { name: '냉각수', cost: 1, to: 'ally', fx: { heal: .3 }, rare: 1, elem: 'water', note: 'HP가 가장 낮은 아군의 HP를 30% 회복한다.' },
  t_overhaul: { name: '정비', cost: 2, to: 'party', fx: { heal: .15 }, rare: 2, note: '아군 모두의 HP를 15% 회복한다.' },
  t_insulate: { name: '단열', cost: 1, to: 'self', fx: { guard: 1, sync: 5 }, kw: ['retain'], rare: 1, elem: 'fire', note: '이 아군이 가드 자세를 취한다. SYNC +5.' },
  // ── 귀한 카드
  t_bernoulli:{ name: '베르누이의 바람', cost: 2, to: 'party', fx: { haste: .5, sync: 15 }, rare: 3, elem: 'water', note: '아군 모두의 다음 차례가 앞당겨진다. SYNC +15.' },
  t_carnot:   { name: '카르노의 한계', cost: 3, to: 'foes', fx: { def: .75, slow: .3 }, rare: 3, elem: 'fire', note: '적 모두의 방어가 0.75배가 되고, 적 모두의 다음 차례를 뒤로 민다.' },
  t_euler:    { name: '오일러의 좌굴', cost: 2, to: 'foe', fx: { gauge: 2 }, kw: ['exhaust'], rare: 3, elem: 'steel', note: '보스의 흔들림 게이지를 2칸 깎는다.' },
  t_hooke:    { name: '훅의 탄성', cost: 1, to: 'self', fx: { pow: 1.4, guard: 1 }, kw: ['retain'], rare: 3, elem: 'steel', note: '이 아군의 다음 공격은 위력이 1.4배가 된다. 이 아군은 가드 자세를 취한다.' },
  t_newton:   { name: '작용 반작용', cost: 2, to: 'self', fx: { pow: 2.0 }, kw: ['exhaust'], rare: 3, elem: 'wind', note: '이 아군의 다음 공격은 위력이 2배가 된다.' },
  t_sync:     { name: '오르페이아 동조', cost: 1, to: 'self', fx: { sync: 30 }, kw: ['exhaust'], rare: 2, note: 'SYNC +30.' },
  // ── 지역 카드(7단계 2026.12.01) — region: 그 지역(속성) 몬스터와 싸운 뒤 보상에 세 배 잘 나온다. 그 지역 몬스터 패턴(data/patterns.js)에 맞서는 수단이 섞여 있다
  //  cleanse: 대상 아군의 화상·침식을 지운다
  // 율 — 시작 마을·길드
  t_r_dim:    { name: '차원 검사', cost: 1, to: 'foe', fx: { reveal: 1, def: .9 }, rare: 1, region: 'rul', elem: 'rul', note: '겨눈 적의 속성을 드러낸다. 그 적의 방어가 0.9배가 된다.' },
  t_r_round:  { name: '어림셈', cost: 0, to: 'self', fx: { pow: 1.15 }, kw: ['retain'], rare: 1, region: 'rul', note: '이 아군의 다음 공격은 위력이 1.15배가 된다.' },
  t_r_sigfig: { name: '유효숫자', cost: 1, to: 'self', fx: { crit: 1, draw: 1 }, rare: 2, region: 'rul', elem: 'rul', note: '이 아군의 다음 공격은 반드시 크리티컬이 된다. 카드를 1장 뽑는다.' },
  // 강 — 광산 성채
  t_s_gusset: { name: '보강판', cost: 1, to: 'ally', fx: { guard: 1, heal: .1 }, rare: 1, region: 'steel', elem: 'steel', note: 'HP가 가장 낮은 아군이 가드 자세를 취하고 HP를 10% 회복한다.' },
  t_s_harden: { name: '가공 경화', cost: 2, to: 'self', fx: { atk: 1.25, turns: 3 }, rare: 2, region: 'steel', elem: 'steel', note: '이 아군의 공격력이 1.25배가 된다. 자신의 차례 3번 동안 이어진다.' },
  t_s_relief: { name: '잔류응력 해소', cost: 1, to: 'party', fx: { cleanse: 1, heal: .05 }, rare: 1, region: 'steel', note: '아군 모두의 상태 이상을 풀고 HP를 5% 회복한다.' },
  // 화 — 화산 기관 도시
  t_f_sink:   { name: '방열판', cost: 1, to: 'party', fx: { cleanse: 1 }, kw: ['retain'], rare: 1, region: 'fire', elem: 'fire', note: '아군 모두의 화상과 침식을 푼다.' },
  t_f_rev:    { name: '역카르노', cost: 2, to: 'foe', fx: { slow: .6, def: .85 }, rare: 2, region: 'fire', elem: 'fire', note: '겨눈 적의 다음 차례를 뒤로 밀고, 그 적의 방어가 0.85배가 된다.' },
  t_f_expand: { name: '단열 팽창', cost: 2, to: 'self', fx: { pow: 1.5, react: 1.3 }, rare: 2, region: 'fire', note: '이 아군의 다음 공격은 위력이 1.5배가 된다. 다음 공학 반응의 피해가 1.3배가 된다.' },
  // 수 — 항구·수로
  t_w_paint:  { name: '방청 도장', cost: 1, to: 'party', fx: { cleanse: 1, guard: 1 }, rare: 2, region: 'water', elem: 'water', note: '아군 모두의 상태 이상을 풀고, 아군 모두가 가드 자세를 취한다.' },
  t_w_valve:  { name: '유량 제어', cost: 1, to: 'foe', fx: { slow: .7, draw: 1 }, rare: 1, region: 'water', elem: 'water', note: '겨눈 적의 다음 차례를 뒤로 민다. 카드를 1장 뽑는다.' },
  t_w_cushion:{ name: '수격 완충', cost: 1, to: 'party', fx: { guard: 1, sync: 5 }, rare: 1, region: 'water', note: '아군 모두가 가드 자세를 취한다. SYNC +5.' },
  // 풍 — 풍차 고원
  t_a_damper: { name: '댐퍼', cost: 1, to: 'party', fx: { cleanse: 1, haste: .2 }, rare: 1, region: 'wind', elem: 'wind', note: '아군 모두의 상태 이상을 풀고, 다음 차례가 조금 앞당겨진다.' },
  t_a_tail:   { name: '순풍', cost: 2, to: 'party', fx: { haste: .4 }, rare: 2, region: 'wind', elem: 'wind', note: '아군 모두의 다음 차례가 앞당겨진다.' },
  t_a_inertia:{ name: '관성 질주', cost: 1, to: 'self', fx: { pow: 1.35 }, kw: ['chain'], rare: 1, region: 'wind', note: '이 아군의 다음 공격은 위력이 1.35배가 된다. 연쇄 중이라면 효과가 두 배.' },
  // 뇌 — 톱니 공업 도시
  t_t_breaker:{ name: '과부하 차단기', cost: 1, to: 'foe', fx: { stun: 1 }, kw: ['exhaust'], rare: 2, region: 'thunder', elem: 'thunder', note: '겨눈 적의 다음 행동을 끊는다. 힘을 모으는 중이라도 끊는다.' },
  t_t_shift:  { name: '기어 변속', cost: 1, to: 'self', fx: { haste: .6, draw: 1 }, rare: 1, region: 'thunder', note: '이 아군의 다음 차례가 앞당겨진다. 카드를 1장 뽑는다.' },
  t_t_cap:    { name: '축전', cost: 0, to: 'self', fx: { focus: 1 }, kw: ['retain'], rare: 1, region: 'thunder', elem: 'thunder', note: '집중을 1 얻는다.' },
  // 정 — 결정 동굴
  t_c_seed:   { name: '종결정', cost: 1, to: 'self', fx: { crit: 1, react: 1.4 }, rare: 2, region: 'crystal', elem: 'crystal', note: '이 아군의 다음 공격은 반드시 크리티컬이 된다. 다음 공학 반응의 피해가 1.4배가 된다.' },
  t_c_grain:  { name: '결정립 미세화', cost: 2, to: 'self', fx: { atk: 1.2, turns: 3 }, rare: 1, region: 'crystal', note: '이 아군의 공격력이 1.2배가 된다. 자신의 차례 3번 동안 이어진다.' },
  t_c_flaw:   { name: '균열 탐상', cost: 1, to: 'foe', fx: { reveal: 1, gauge: 1 }, rare: 2, region: 'crystal', elem: 'crystal', note: '겨눈 적의 속성을 드러낸다. 보스라면 흔들림 게이지를 1칸 깎는다.' },
  // 단 — 대장간 거리
  t_g_weld:   { name: '용접 보수', cost: 2, to: 'ally', fx: { heal: .35, cleanse: 1 }, rare: 1, region: 'forge', elem: 'forge', note: 'HP가 가장 낮은 아군의 HP를 35% 회복하고 상태 이상을 푼다.' },
  t_g_finish: { name: '정밀 가공', cost: 1, to: 'self', fx: { crit: 1, pow: 1.2 }, rare: 1, region: 'forge', elem: 'forge', note: '이 아군의 다음 공격은 위력이 1.2배가 되고 반드시 크리티컬이 된다.' },
  t_g_die:    { name: '프레스 다이', cost: 1, to: 'foe', fx: { def: .75 }, kw: ['exhaust'], rare: 2, region: 'forge', note: '겨눈 적의 방어가 0.75배가 된다.' },
};
// 단련(던전 쉼터)한 카드 = id + '+': 집중 −1(이미 0이면 「유지」가 붙는다). 덱엔 '+' id로 남고, 보상·상점 목록엔 나오지 않는다
for (const [id, c] of Object.entries(window.TACTICS)) { const kw = c.kw || [], up = c.cost > 0 ? { cost: c.cost - 1 } : { kw: [...new Set([...kw, 'retain'])] };
  window.TACTICS[id + '+'] = { ...c, ...up, name: c.name + '+', up: 1 }; }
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
  // ── 지역 유물(7단계 2026.12.01) — region: 그 지역 보스·결전 보상에 먼저 나온다
  r_ruler:    { name: '황동 곧은자', hook: 'hit', region: 'rul', note: '위장된 값 조각을 되돌리면 SYNC +15' },
  r_gusset:   { name: '보강 리브', hook: 'hurt', region: 'steel', note: '강타·모은 일격(배율 1.6 이상) 피해 ×0.8' },
  r_heatsink: { name: '구리 방열핀', hook: 'turn', region: 'fire', note: '화상 피해 절반' },
  r_anode:    { name: '희생 양극', hook: 'hurt', region: 'water', note: '침식(방어 ↓)에 걸리지 않는다' },
  r_damper:   { name: '진동 흡수기', hook: 'hurt', region: 'wind', note: '차례 밀기에 걸리지 않는다' },
  r_capacitor:{ name: '축전기', hook: 'hit', region: 'thunder', note: '추가 행동(WEAK)마다 집중 +1' },
  r_seed:     { name: '종자 결정', hook: 'start', region: 'crystal', note: '전투 첫 공격이 크리티컬' },
  r_anvil:    { name: '모루', hook: 'turn', region: 'forge', note: '소멸 카드를 쓰면 1장 뽑기' },
};

// 전술 카드 그림: assets/ui-card/art/tc_<id에서 t_를 뗀 것>.webp (「+」 카드는 원본 그림을 함께 씀).
// 그림은 두 갈래를 섞는다 — 인물(미소녀) 그림은 카드 전체를 채우는 풀아트, 장치 그림은 창 안에.
// 여기 적힌 카드가 풀아트(인물) 그림이다. 그림을 바꾸면 이 목록도 같이 맞춘다.
window.TAC_ART_FULL = ['guard', 'focus', 'scan', 'brace', 'tempo', 'draft', 'keep', 'coolant', 'overhaul', 'sync',
  'bernoulli', 'carnot', 'euler', 'hooke', 'newton', 'r_round', 'w_paint', 'a_tail', 'g_weld', 'g_finish', 'c_seed', 't_cap'];

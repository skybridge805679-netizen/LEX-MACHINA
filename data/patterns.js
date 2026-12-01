// 몬스터 행동 패턴(적의 예고 · 인텐트) — 7단계 내용 채우기(2026.12.01). 속성마다 그 「공학의 힘」다운 행동을 고른다.
//  PATTERNS[속성] = {mob:[행동…], boss:[행동…]}. 행동 = {k, name, icon, w(뽑힐 무게), …}
//   k: atk(공격 — mult 배율, hits 연타, aoe 파티 전체) · guard(웅크리기) · charge(모으기 — 다음 차례 then 행동이 꼭 나온다)
//      burn(화상 — 대상이 자기 차례마다 최대 HP의 6 %를 잃음, turns) · weak(침식 — 대상 방어 ×0.7, turns) · slow(차례 밀기 — 대상 다음 차례가 늦어짐)
//      heal(제 HP를 최대의 pct만큼) · buff(제 공격력 ×1.15, 두 번까지) · regen(보스: 깬 장벽 하나 되살림) · disg(보스: 함정 술식 단위 위장)
//  regen·disg는 그럴 수 있을 때만 뽑힌다(깬 장벽·위장할 값 조각이 있어야). 지금 전투에서 쓸 수 없는 행동은 무게 0으로 빠진다.
//  행동은 풀이를 대신하거나 막지 않는다 — 플레이어가 가드할지, 그 적부터 넉다운시킬지 고르게 하는 재료일 뿐(재미-설계 ②-2-1).
//  규칙으로 굳히지 않는다: 특정 챕터·네임드가 고유 행동을 쓰고 싶으면 이 표에 새 줄을 더하거나 몬스터 쪽에서 덮어쓸 수 있다.
window.PATTERNS = {
  rul: { // 숫자 도깨비 — 숫자·단위로 장난친다
    mob: [{ k: 'atk', name: '숫자 던지기', icon: '⚔', mult: 1, w: 5 }, { k: 'guard', name: '웅크리기', icon: '🛡', w: 2 }, { k: 'slow', name: '자릿수 장난', icon: '⏳', w: 2 }],
    boss: [{ k: 'disg', name: '함정 술식: 단위 위장', icon: '☠', w: 3 }, { k: 'regen', name: '장벽 재생', icon: '⟲', w: 2 }, { k: 'atk', name: '강타', icon: '⚔⚔', mult: 1.7, w: 3 }, { k: 'slow', name: '자릿수 장난', icon: '⏳', w: 2, aoe: 1 }, { k: 'atk', name: '공격', icon: '⚔', mult: 1, w: 3 }] },
  steel: { // 강철 골렘 — 단단하게 버티다 한 번에 몰아친다
    mob: [{ k: 'atk', name: '들이받기', icon: '⚔', mult: 1, w: 5 }, { k: 'guard', name: '가공 경화', icon: '🛡', w: 3 }, { k: 'charge', name: '응력 집중', icon: '◎', w: 2, then: { k: 'atk', name: '파단 일격', icon: '💥', mult: 2 } }],
    boss: [{ k: 'charge', name: '응력 집중', icon: '◎', w: 3, then: { k: 'atk', name: '파단 일격', icon: '💥', mult: 2.4 } }, { k: 'regen', name: '장벽 재생', icon: '⟲', w: 2 }, { k: 'guard', name: '가공 경화', icon: '🛡', w: 2 }, { k: 'disg', name: '함정 술식: 단위 위장', icon: '☠', w: 2 }, { k: 'atk', name: '강타', icon: '⚔⚔', mult: 1.6, w: 3 }] },
  fire: { // 열기 정령 — 데우고, 퍼뜨린다
    mob: [{ k: 'atk', name: '열기 접촉', icon: '⚔', mult: 1, w: 5 }, { k: 'burn', name: '복사열', icon: '🔥', w: 3, turns: 2 }, { k: 'guard', name: '단열', icon: '🛡', w: 1 }],
    boss: [{ k: 'atk', name: '열폭주', icon: '🔥🔥', mult: 0.8, aoe: 1, w: 3 }, { k: 'burn', name: '복사열', icon: '🔥', w: 3, turns: 3, aoe: 1 }, { k: 'regen', name: '장벽 재생', icon: '⟲', w: 2 }, { k: 'disg', name: '함정 술식: 단위 위장', icon: '☠', w: 2 }, { k: 'atk', name: '강타', icon: '⚔⚔', mult: 1.6, w: 2 }] },
  water: { // 물결 슬라임 — 깎아 내고, 다시 채운다
    mob: [{ k: 'atk', name: '물살', icon: '⚔', mult: 1, w: 5 }, { k: 'weak', name: '침식', icon: '≈', w: 3, turns: 2 }, { k: 'heal', name: '흐름 회복', icon: '✚', pct: 0.15, w: 2 }],
    boss: [{ k: 'charge', name: '수압 상승', icon: '◎', w: 3, then: { k: 'atk', name: '수격', icon: '💥', mult: 2.2 } }, { k: 'weak', name: '침식', icon: '≈', w: 2, turns: 2, aoe: 1 }, { k: 'heal', name: '흐름 회복', icon: '✚', pct: 0.1, w: 1 }, { k: 'regen', name: '장벽 재생', icon: '⟲', w: 2 }, { k: 'disg', name: '함정 술식: 단위 위장', icon: '☠', w: 2 }, { k: 'atk', name: '공격', icon: '⚔', mult: 1.1, w: 2 }] },
  wind: { // 질풍 정령 — 빠르게 여러 번, 흔들어 늦춘다
    mob: [{ k: 'atk', name: '연속 돌풍', icon: '⚔⚔', mult: 0.55, hits: 2, w: 4 }, { k: 'slow', name: '난기류', icon: '⏳', w: 3 }, { k: 'atk', name: '할퀴기', icon: '⚔', mult: 1, w: 3 }],
    boss: [{ k: 'charge', name: '공진 유도', icon: '◎', w: 3, then: { k: 'atk', name: '공진 파괴', icon: '💥', mult: 1.2, aoe: 1 } }, { k: 'atk', name: '연속 돌풍', icon: '⚔⚔⚔', mult: 0.6, hits: 3, w: 3 }, { k: 'slow', name: '난기류', icon: '⏳', aoe: 1, w: 2 }, { k: 'regen', name: '장벽 재생', icon: '⟲', w: 2 }, { k: 'disg', name: '함정 술식: 단위 위장', icon: '☠', w: 1 }] },
  thunder: { // 톱니 수호자 — 모았다가 한꺼번에 풀어놓는다
    mob: [{ k: 'atk', name: '톱니 물기', icon: '⚔', mult: 1, w: 5 }, { k: 'charge', name: '과부하', icon: '◎', w: 3, then: { k: 'atk', name: '방전', icon: '⚡', mult: 0.9, aoe: 1 } }, { k: 'buff', name: '증속', icon: '▲', w: 1 }],
    boss: [{ k: 'charge', name: '과부하', icon: '◎', w: 3, then: { k: 'atk', name: '동력 폭주', icon: '⚡⚡', mult: 1.3, aoe: 1 } }, { k: 'buff', name: '증속', icon: '▲', w: 2 }, { k: 'regen', name: '장벽 재생', icon: '⟲', w: 2 }, { k: 'disg', name: '함정 술식: 단위 위장', icon: '☠', w: 2 }, { k: 'atk', name: '강타', icon: '⚔⚔', mult: 1.6, w: 2 }] },
  crystal: { // 결정 마수 — 단단해지고, 깨질 때 파편이 튄다
    mob: [{ k: 'atk', name: '결정 송곳', icon: '⚔', mult: 1, w: 4 }, { k: 'guard', name: '결정 갑주', icon: '🛡', w: 3 }, { k: 'atk', name: '취성 파편', icon: '✧', mult: 0.6, aoe: 1, w: 2 }],
    boss: [{ k: 'guard', name: '결정 갑주', icon: '🛡', w: 2 }, { k: 'atk', name: '취성 파편', icon: '✧✧', mult: 0.8, aoe: 1, w: 3 }, { k: 'buff', name: '담금질', icon: '▲', w: 2 }, { k: 'regen', name: '장벽 재생', icon: '⟲', w: 2 }, { k: 'disg', name: '함정 술식: 단위 위장', icon: '☠', w: 2 }, { k: 'atk', name: '강타', icon: '⚔⚔', mult: 1.6, w: 2 }] },
  forge: { // 청동 기계수 — 두드릴수록 세진다
    mob: [{ k: 'atk', name: '망치질', icon: '⚔', mult: 1, w: 5 }, { k: 'buff', name: '단조 경화', icon: '▲', w: 2 }, { k: 'weak', name: '절삭', icon: '✂', w: 2, turns: 2 }],
    boss: [{ k: 'buff', name: '단조 경화', icon: '▲', w: 2 }, { k: 'charge', name: '프레스 내림', icon: '◎', w: 3, then: { k: 'atk', name: '압하', icon: '💥', mult: 2.2 } }, { k: 'weak', name: '절삭', icon: '✂', w: 2, turns: 2 }, { k: 'regen', name: '장벽 재생', icon: '⟲', w: 2 }, { k: 'disg', name: '함정 술식: 단위 위장', icon: '☠', w: 2 }] },
};

// 파티 — 상철 + 율령(docs/파티-설계.md v0.3). 능력치 틀과 성장 곡선. 수치 곡선은 1단계(파티 전투 코어)에서 돌려 보며 맞춘다.
//  id      : 세이브에 남는다(바꾸지 않는다)
//  elem    : 속성(data/elements.js). 상철은 null(무속성 — 정밀한 계산으로 친다)
//  role    : 성향(attack·guard·support) — 레벨당 오름 폭이 다르다
//  base    : 레벨 1 능력치 {hp, atk, def, spd}, grow: 레벨당 오름
//  율령의 이름·모습·고유 스킬은 스토리 확정 뒤 — 지금은 가칭.
window.PARTY_DEFS = {
  sangcheol: { name: '상철', title: '무술사', elem: null, role: 'support', base: { hp: 60, atk: 10, def: 8, spd: 10 }, grow: { hp: 6, atk: 1.2, def: 1.0, spd: 0.4 },
               note: 'MP 0 — 식을 세우는 지휘. 공식 카드는 전부 쓸 수 있지만 무속성(WEAK 없음).' },
  rul01:     { name: '눈금의 율령', title: '율(律)', elem: 'rul', role: 'support', base: { hp: 52, atk: 12, def: 7, spd: 12 }, grow: { hp: 5, atk: 1.5, def: 0.8, spd: 0.5 },
               note: '첫 율령(가칭) — 0부 첫머리부터 동료. 수·단위·차원의 법칙.' },
};
// 성향별 보정(기본 곡선에 곱함)
window.PARTY_ROLES = { attack: { atk: 1.25, def: 0.85 }, guard: { atk: 0.85, def: 1.3, hp: 1.15 }, support: { spd: 1.15 } };
// 경험치 곡선: 다음 레벨까지 = round(EXP_BASE × lv^EXP_POW)
window.PARTY_EXP = { base: 20, pow: 1.6, max: 99 };

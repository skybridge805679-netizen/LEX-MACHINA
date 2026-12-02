// 파티 — 상철 + 율령(docs/파티-설계.md v0.3). 능력치 틀과 성장 곡선. 수치 곡선은 1단계(파티 전투 코어)에서 돌려 보며 맞춘다.
//  id      : 세이브에 남는다(바꾸지 않는다)
//  elem    : 속성(data/elements.js). 상철은 null(무속성 — 정밀한 계산으로 친다)
//  role    : 성향(attack·guard·support) — 레벨당 오름 폭이 다르다
//  base    : 레벨 1 능력치 {hp, atk, def, spd}, grow: 레벨당 오름
//  율령의 이름·모습·고유 스킬은 스토리 확정 뒤 — 지금은 가칭.
window.PARTY_DEFS = {
  sangcheol: { name: '상철', title: '무술사', elem: null, role: 'support', face: null, base: { hp: 60, atk: 10, def: 8, spd: 10 }, grow: { hp: 6, atk: 1.2, def: 1.0, spd: 0.4 },
               note: 'MP 0 — 식을 세우는 지휘. 공식 카드는 전부 쓸 수 있지만 무속성(WEAK 없음).' },
  rul01:     { name: '메이리', title: '눈금의 율령 · 율(律)', elem: 'rul', role: 'support', face: 'meiri', base: { hp: 52, atk: 12, def: 7, spd: 12 }, grow: { hp: 5, atk: 1.5, def: 0.8, spd: 0.5 },
               note: '제1율령 — 서장부터 함께하는 태엽 요정 여왕. 수·단위·차원의 법칙.' },
  c04:       { name: '테사', title: '응력의 율령 · 강(鋼)', elem: 'steel', role: 'guard', face: 'tessa', base: { hp: 68, atk: 13, def: 11, spd: 9 }, grow: { hp: 7, atk: 1.4, def: 1.3, spd: 0.35 },
               note: '제2율령 — 강철 광산 성채의 용인족 여왕. 수직·전단 응력과 압력용기의 법칙.' },
  c05:       { name: '토르카', title: '비틀림의 율령 · 강(鋼)', elem: 'steel', role: 'attack', face: 'tessa', base: { hp: 64, atk: 15, def: 10, spd: 9 }, grow: { hp: 6.5, atk: 1.7, def: 1.1, spd: 0.35 },
               note: '제3율령 — 미노타우로스 여전사. 축 비틀림과 전단 변형의 법칙.' },
  c06:       { name: '필리아', title: '굽힘의 율령 · 강(鋼)', elem: 'steel', role: 'guard', face: 'tessa', base: { hp: 70, atk: 12, def: 12, spd: 8 }, grow: { hp: 7.2, atk: 1.3, def: 1.4, spd: 0.3 },
               note: '제4율령 — 가고일 나이트. 보의 처짐·굽힘 모멘트·좌굴의 법칙.' },
  c07:       { name: '칼로리', title: '열원의 율령 · 화(火)', elem: 'fire', role: 'attack', face: 'salamander', base: { hp: 56, atk: 16, def: 8, spd: 11 }, grow: { hp: 5.5, atk: 1.8, def: 0.85, spd: 0.45 },
               note: '제5율령 — 증기기관 도시의 샐러맨더 여왕. 열역학 제1법칙과 이상기체의 법칙.' },
  c08:       { name: '엔트로', title: '비가역의 율령 · 화(火)', elem: 'fire', role: 'support', face: 'salamander', base: { hp: 54, atk: 14, def: 8, spd: 12 }, grow: { hp: 5.2, atk: 1.6, def: 0.85, spd: 0.5 },
               note: '제6율령 — 불사조 하피. 엔트로피·카르노 효율·동력 사이클의 법칙.' },
  c09:       { name: '베스파', title: '전열의 율령 · 화(火)', elem: 'fire', role: 'attack', face: 'salamander', base: { hp: 55, atk: 15, def: 8, spd: 12 }, grow: { hp: 5.4, atk: 1.7, def: 0.85, spd: 0.48 },
               note: '제7율령 — 화빙 구미호. 냉동 사이클과 열전달(전도·대류·복사)의 법칙.' },
  c10:       { name: '메르', title: '정수압의 율령 · 수(水)', elem: 'water', role: 'guard', face: 'undine', base: { hp: 64, atk: 12, def: 11, spd: 10 }, grow: { hp: 6.6, atk: 1.3, def: 1.2, spd: 0.4 },
               note: '제8율령 — 대운하의 퀸 슬라임. 유체 성질·정수압·부력의 법칙.' },
  c11:       { name: '베르나', title: '수두의 율령 · 수(水)', elem: 'water', role: 'support', face: 'undine', base: { hp: 58, atk: 14, def: 9, spd: 12 }, grow: { hp: 5.8, atk: 1.5, def: 0.95, spd: 0.5 },
               note: '제9율령 — 리바이어던 여왕. 연속 방정식과 베르누이 정리의 법칙.' },
  c12:       { name: '카비타', title: '관로의 율령 · 수(水)', elem: 'water', role: 'attack', face: 'undine', base: { hp: 58, atk: 15, def: 9, spd: 11 }, grow: { hp: 5.8, atk: 1.7, def: 0.9, spd: 0.45 },
               note: '제10율령 — 크라켄 공주. 레이놀즈수·관마찰 손실·유체기계의 법칙.' },
  c13:       { name: '마르텐', title: '결정의 율령 · 정(晶)', elem: 'crystal', role: 'guard', face: 'arachne', base: { hp: 68, atk: 13, def: 12, spd: 9 }, grow: { hp: 7.0, atk: 1.4, def: 1.35, spd: 0.35 },
               note: '제11율령 — 결정 숲의 보석 여제. 철-탄소 상태도와 열처리의 법칙.' },
  c14:       { name: '파스카', title: '유압의 율령 · 수(水)', elem: 'water', role: 'support', face: 'undine', base: { hp: 60, atk: 13, def: 10, spd: 11 }, grow: { hp: 6.0, atk: 1.45, def: 1.05, spd: 0.45 },
               note: '제12율령 — 유압 공방의 촉수 알라우네. 파스칼 원리와 유압 회로의 법칙.' },
  c15:       { name: '멜티', title: '소성의 율령 · 단(鍛)', elem: 'forge', role: 'attack', face: 'automata', base: { hp: 62, atk: 15, def: 10, spd: 10 }, grow: { hp: 6.2, atk: 1.7, def: 1.0, spd: 0.4 },
               note: '제13율령 — 정밀 공방구의 마그마 라미아. 주조·소성가공·용접의 법칙.' },
  c16:       { name: '미크라', title: '절삭의 율령 · 단(鍛)', elem: 'forge', role: 'attack', face: 'automata', base: { hp: 56, atk: 16, def: 9, spd: 12 }, grow: { hp: 5.5, atk: 1.8, def: 0.9, spd: 0.5 },
               note: '제14율령 — 사마귀 자동인형. 절삭 이론·공구 수명·정밀 측정의 법칙.' },
  c17:       { name: '자이라', title: '관성의 율령 · 풍(風)', elem: 'wind', role: 'attack', face: 'harpy', base: { hp: 56, atk: 15, def: 8, spd: 14 }, grow: { hp: 5.4, atk: 1.65, def: 0.85, spd: 0.6 },
               note: '제15율령 — 하늘항구의 그리폰 여왕. 강체 동역학과 일·에너지의 법칙.' },
  c18:       { name: '레조나', title: '공진의 율령 · 풍(風)', elem: 'wind', role: 'support', face: 'harpy', base: { hp: 54, atk: 14, def: 8, spd: 14 }, grow: { hp: 5.2, atk: 1.55, def: 0.85, spd: 0.6 },
               note: '제16율령 — 아카데미 시계탑의 음파 퀸서큐버스. 고유진동수와 감쇠·공진의 법칙.' },
  c19:       { name: '샤프티', title: '체결의 율령 · 뇌(雷)', elem: 'thunder', role: 'guard', face: 'raiju', base: { hp: 64, atk: 14, def: 11, spd: 11 }, grow: { hp: 6.4, atk: 1.5, def: 1.2, spd: 0.45 },
               note: '제17율령 — 지하 폐시계탑의 기갑 키메라. 나사·키·축·베어링 설계의 법칙.' },
  c20:       { name: '기어리', title: '전동의 율령 · 뇌(雷)', elem: 'thunder', role: 'attack', face: 'raiju', base: { hp: 60, atk: 16, def: 10, spd: 13 }, grow: { hp: 6.0, atk: 1.8, def: 1.0, spd: 0.55 },
               note: '제18율령 — 왕도 대마력로의 기계 아라크네. 기어·벨트·체인·브레이크의 법칙.' },
};
// 성향별 보정(기본 곡선에 곱함)
window.PARTY_ROLES = { attack: { atk: 1.25, def: 0.85 }, guard: { atk: 0.85, def: 1.3, hp: 1.15 }, support: { spd: 1.15 } };
// 경험치 곡선: 다음 레벨까지 = round(EXP_BASE × lv^EXP_POW)
window.PARTY_EXP = { base: 20, pow: 1.6, max: 99 };

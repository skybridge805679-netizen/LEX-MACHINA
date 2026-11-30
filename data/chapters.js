// 챕터 — 마디 2~3개 묶음 = 율령 하나(docs/스토리-설계.md §9-3, docs/배틀-설계.md §4-8). 이야기 대본이 아니라 학습 묶음.
//  id      : 세이브(records.duel)에 남으니 바꾸지 않는다
//  parts   : 이 챕터의 마디(PARTS). 개념 = 그 마디에 처음 나오는 개념(CONCEPTS.part)
//  elem    : 지역 속성(data/elements.js)
//  duel    : 율령 결전이 있나(0부는 율령 없음 — 무술사 판정이 0부의 끝)
//  body    : 이 지역에서 얻는 오르페이아 몸 설계도(지역의 첫 챕터에만)
//  결전 구성(부위·핵 문항)은 engine/duel.js가 data/plan.js의 6단(real) 배정에서 자동으로 만든다. 고칠 때만 아래 형식으로 덮어쓴다:
//   duelFix: { parts: [{ name, concepts: [개념 id…], qs: [문항 키…] }…], core: '문항 키' }
//  율령의 이름·모습·성격은 아직 정하지 않았다(스토리 확정 뒤) — 지금은 「〇〇의 율령」으로 부른다.
window.CHAPTERS = [
  { id: 'c01', no: 1, name: '수와 단위', parts: ['0-1', '0-2', '0-3'], elem: 'rul', region: '율 · 시작 마을', duel: false, body: '눈금(단위계)' },
  { id: 'c02', no: 2, name: '힘과 평형', parts: ['0-4', '0-5', '0-6'], elem: 'rul', region: '율 → 강의 경계', duel: false },
  { id: 'c03', no: 3, name: '운동과 계산기', parts: ['0-7', '0-8'], elem: 'rul', region: '율 · 길드', duel: false },
  { id: 'c04', no: 4, name: '응력과 봉', parts: ['1-1', '1-2'], elem: 'steel', region: '강 · 광산 성채', duel: true, body: '골격' },
  { id: 'c05', no: 5, name: '단면·비틀림·보의 힘', parts: ['1-3', '1-4'], elem: 'steel', region: '강 · 광산 성채', duel: true },
  { id: 'c06', no: 6, name: '보의 응력·기둥', parts: ['1-5', '1-6'], elem: 'steel', region: '강 · 광산 성채', duel: true },
  { id: 'c07', no: 7, name: '계·1법칙·이상기체', parts: ['2-1', '2-2', '2-3'], elem: 'fire', region: '화 · 화산 기관 도시', duel: true, body: '심장(동력로·냉각)' },
  { id: 'c08', no: 8, name: '2법칙·사이클', parts: ['2-4', '2-5'], elem: 'fire', region: '화 · 화산 기관 도시', duel: true },
  { id: 'c09', no: 9, name: '증기·냉동·열전달', parts: ['2-6', '2-7'], elem: 'fire', region: '화 · 화산 기관 도시', duel: true },
  { id: 'c10', no: 10, name: '유체의 성질·정수압', parts: ['3-1', '3-2'], elem: 'water', region: '수 · 운하 도시', duel: true, body: '혈관(순환)' },
  { id: 'c11', no: 11, name: '흐름·관로', parts: ['3-3', '3-4'], elem: 'water', region: '수 · 운하 도시', duel: true },
  { id: 'c12', no: 12, name: '상사·유체기계', parts: ['3-5', '3-6'], elem: 'water', region: '수 · 운하 도시', duel: true },
  { id: 'c13', no: 13, name: '금속·열처리·합금', parts: ['4-1', '4-2', '4-3'], elem: 'crystal', region: '정 · 결정 숲 대장간', duel: true, body: '피부(소재)' },
  { id: 'c14', no: 14, name: '유압', parts: ['4-4', '4-5', '4-6'], elem: 'water', region: '수 · 유압 공방', duel: true, body: '근육(액추에이터)' },
  { id: 'c15', no: 15, name: '주조·소성·용접', parts: ['5-1', '5-2'], elem: 'forge', region: '단 · 공방 도시', duel: true, body: '손끝(정밀 가공)' },
  { id: 'c16', no: 16, name: '절삭·측정', parts: ['5-3', '5-4'], elem: 'forge', region: '단 · 공방 도시', duel: true },
  { id: 'c17', no: 17, name: '운동·운동량·회전', parts: ['5-5', '5-6', '5-7'], elem: 'wind', region: '풍 · 비행선 고원', duel: true, body: '걸음(균형)' },
  { id: 'c18', no: 18, name: '진동', parts: ['5-8'], elem: 'wind', region: '풍 · 비행선 고원', duel: true },
  { id: 'c19', no: 19, name: '체결·축·베어링', parts: ['6-1', '6-2'], elem: 'thunder', region: '뇌 · 왕도 기계탑', duel: true, body: '구동계(관절 동력)' },
  { id: 'c20', no: 20, name: '동력 전달·제동·스프링', parts: ['6-3', '6-4'], elem: 'thunder', region: '뇌 · 왕도 기계탑', duel: true },
];

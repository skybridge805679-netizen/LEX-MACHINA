// 마도서 카드 랭크(R·SR·SSR·UR) 자동 계산 → data/card-ranks.js
//   node tools/card_ranks.js
// 기준(2026.12.03 주인님 지정 「난이도 + 출제 빈도 혼합」):
//   점수 = 0.6 × 개념 난이도 백분위(data/levels.js 종족 기본 레벨) + 0.4 × 출제 빈도 백분위(data/qmap.js 1,210문항 중 그 개념 문항 수)
//   점수 순으로 위 3% UR · 다음 17% SSR · 다음 35% SR · 나머지 R.
//   합성 술식(작업대·자작 영창으로 새긴 compound 카드)은 cards.js에 없고 플레이 중에 생기므로 화면(battle.js rankOf)이 UR로 본다.
//   진명 카드는 랭크 대상이 아니다(개념형 잡몹 문제 재료).
// 카드·문항·레벨을 바꾸면 다시 돌린다. 손으로 고칠 카드는 아래 OVERRIDE에.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
global.window = {};
for (const f of ['data/cards.js', 'data/levels.js', 'data/qmap.js']) eval(fs.readFileSync(path.join(R, f), 'utf8'));
const OVERRIDE = {};
const cards = Object.values(window.CARDS).filter(c => c.type !== 'truename');
const base = id => window.LEVELS.concepts?.[id]?.base ?? 1;
const freq = {}; for (const c of Object.values(window.QMAP)) freq[c] = (freq[c] || 0) + 1;
const pct = (arr, v) => arr.filter(x => x < v).length / Math.max(1, arr.length - 1);
const L = cards.map(c => base(c.concept)), F = cards.map(c => freq[c.concept] || 0);
const score = c => 0.6 * pct(L, base(c.concept)) + 0.4 * pct(F, freq[c.concept] || 0);
const rest = cards.filter(c => !c.compound).sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
const out = {};
for (const c of cards) if (c.compound) out[c.id] = 'UR';
const n = rest.length, cut = [0.03, 0.20, 0.55].map(x => Math.round(n * x));
rest.forEach((c, i) => out[c.id] = i < cut[0] ? 'UR' : i < cut[1] ? 'SSR' : i < cut[2] ? 'SR' : 'R');
Object.assign(out, OVERRIDE);
const cnt = {}; for (const v of Object.values(out)) cnt[v] = (cnt[v] || 0) + 1;
const body = Object.keys(out).sort().map(k => `"${k}":"${out[k]}"`).join(',\n');
fs.writeFileSync(path.join(R, 'data/card-ranks.js'),
  `// 자동 생성: node tools/card_ranks.js — 마도서 카드 랭크(R·SR·SSR·UR). 기준은 도구 머리말. 손으로 고치지 않는다.\nwindow.CARD_RANKS={\n${body}\n};\n`);
console.log(cnt);
console.log('UR', Object.keys(out).filter(k => out[k] === 'UR').join(' '));

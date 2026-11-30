#!/usr/bin/env node
// 연기 시험(smoke) — 브라우저로 게임을 띄워 시나리오를 끝까지 돌리고, 오류·스크린샷을 남긴다(docs/작업-계획.md).
//  node tools/smoke/run.js            # 전부
//  node tools/smoke/run.js mob duel   # 골라서
//  스크린샷: tools/smoke/out/<시나리오>-*.png (저장소에 넣지 않는다). 실패하면 종료 코드 1.
//  시나리오를 더할 때: 아래 S에 async (p, shot) => {...} — 실패는 throw.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(__dirname, 'out'), PORT = 8793;
fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
const up = () => new Promise(r => http.get(`http://localhost:${PORT}/`, res => { res.resume(); r(true); }).on('error', () => r(false)));
// 전투 한 판: 지금 페이즈에 맞춰 정답으로 끝까지(보스는 무영창, 잡몹은 값, 보기는 정답 찌르기)
async function winBattle(p) {
  for (let n = 0; n < 12; n++) {
    await wait(700);
    const st = await p.evaluate(() => { const B = Battle._b(); if (!B) return null; const ph = B.phases[B.i]; return { state: B.state, type: ph?.type, a: B.q.a, val: ph?.val, ans: B.phases[B.phases.length - 1].ans, cmds: [...document.querySelectorAll('[data-cmd]')].filter(b => !b.disabled).map(b => b.dataset.cmd) }; });
    if (!st) return;
    if (st.state === 'done') { await p.evaluate(() => document.querySelector('#bxWork [data-back]')?.click()); await wait(600); return; }
    if (st.state !== 'cmd') continue;
    const go = (c) => p.evaluate(c => document.querySelector(`[data-cmd="${c}"]`).click(), c);
    if (st.cmds.includes('noch') && st.ans && isFinite(st.ans.val)) { await go('noch'); await wait(200); await p.fill('#bxWork input', String(+st.ans.val.toPrecision(6))); await p.evaluate(() => document.querySelector('#bxWork form').requestSubmit()); }
    else if (st.type === 'input') { await go('attack'); await wait(200); await p.fill('#bxWork input', String(+st.val.toPrecision(6))); await p.evaluate(() => { const u = document.querySelector('#bxWork [data-u]'); u?.click(); document.querySelector('#bxWork form').requestSubmit(); }); }
    else if (st.type === 'choice') { await go('strike'); await wait(200); await p.evaluate(a => document.querySelector(`[data-c="${a}"]`).click(), st.a); }
    else if (st.type === 'ox') { await go('judge'); await wait(200); await p.evaluate(() => { const B = Battle._b(); document.querySelector(`[data-ox="${B.phases[B.i].truth ? 1 : 0}"]`).click(); }); }
    else throw new Error('풀 수 없는 페이즈 ' + st.type);
    await wait(1500);
  }
  throw new Error('전투가 끝나지 않음');
}
const S = {
  // 새 게임: 진행 상태 v2 — 파티(상철 + 눈금의 율령)
  async newgame(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(900);
    const g = await p.evaluate(() => { const G = RPG.state(); return { front: G.party.front, lv: Object.values(G.party.members).map(m => m.lv), deck: G.deck, day: G.day }; });
    if (JSON.stringify(g.front) !== '["sangcheol","rul01"]') throw new Error('파티 시작 구성 ' + JSON.stringify(g.front));
    await shot('field');
  },
  // 잡몹(연습 문제 직접 입력)
  async mob(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Battle.start('연습-1', { arena: true }).then(r => window._r = r); }); await wait(1800); await shot('start');
    await winBattle(p); if (await p.evaluate(() => window._r) !== 'win') throw new Error('잡몹을 못 이김');
  },
  // 보스(원통 두께 2024-1-1) — 무영창으로
  async boss(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Battle.start('2024-1-1', { arena: true }).then(r => window._r = r); }); await wait(1800); await shot('start');
    await winBattle(p); if (await p.evaluate(() => window._r) !== 'win') throw new Error('보스를 못 이김');
  },
  // 율령 결전 c09 — 부위 → 핵 → 계약
  async duel(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Duel.start('c09', { arena: true }).then(r => window._r = r); }); await wait(1800); await shot('hub');
    for (let n = 0; n < 12; n++) {
      const s = await p.evaluate(() => { if (Battle._b()) return 'battle'; const g = document.querySelector('[data-go]'); if (g && !g.disabled) { g.click(); return 'go'; } if (document.querySelector('.dx-win [data-ok]')) { document.querySelector('.dx-win [data-ok]').click(); return 'ok'; } return 'none'; });
      if (s === 'ok' || s === 'none') break;
      await wait(1800); await winBattle(p); await wait(3500);
    }
    await wait(600); await shot('end');
    if (await p.evaluate(() => window._r) !== 'win') throw new Error('결전이 끝나지 않음');
  },
};
(async () => {
  let srv = null; if (!(await up())) { srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); for (let i = 0; i < 30 && !(await up()); i++) await wait(200); }
  const pick = process.argv.slice(2), names = pick.length ? pick : Object.keys(S); let bad = 0;
  const b = await chromium.launch();
  for (const name of names) {
    const p = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
    await p.goto(`http://localhost:${PORT}/`); await wait(1200);
    const shot = tag => p.screenshot({ path: path.join(OUT, `${name}-${tag}.png`) });
    try { await S[name](p, shot); if (errs.length) throw new Error('페이지 오류: ' + errs.join(' | ')); console.log('✔', name); }
    catch (e) { bad++; console.log('✘', name, '—', e.message); await shot('fail').catch(() => {}); }
    await p.close();
  }
  await b.close(); if (srv) srv.kill();
  process.exit(bad ? 1 : 0);
})();

#!/usr/bin/env node
// 지도 오버뷰 시안(overview.html) → overview.png + 점검(방이 붙거나 겹침 · ㄱ자로 꺾인 길 · 너무 짧은 길 · 다른 방을 꿰뚫는 길)
//  (왕실 승강축 spine을 가로지르는 길은 일부러 — 다리로 그려지므로 점검에서 뺀다)
//  node docs/지도-오버뷰/render.js [배율]   (배율 기본 1 — 4560×1500)
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 4560, height: 1500 }, deviceScaleFactor: +(process.argv[2] || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'overview.html')); await p.waitForTimeout(2500);
  const rep = await p.evaluate(() => { const out = [], rs = Object.values(R);
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], c = rs[j];
      if (a.x < c.x + c.w + 1 && c.x < a.x + a.w + 1 && a.y < c.y + c.h + 1 && c.y < a.y + a.h + 1) out.push('가까움/겹침 ' + a.id + ' ' + c.id); }
    for (const [a, c] of LINKS) { const A = R[a], B = R[c]; if (!A || !B) { out.push('없는 방 ' + (A ? c : a)); continue; } const G = linkGeom(A, B);
      if (G.poly) { out.push('ㄱ자 ' + a + '-' + c); continue; }
      const len = Math.hypot(G.x2 - G.x1, G.y2 - G.y1) / C; if (len < 1) out.push('짧음 ' + a + '-' + c + ' ' + len.toFixed(2));
      for (const r of rs) { if (r === A || r === B || r.id === 'spine') continue; const x0 = X(r.x), x1 = X(r.x + r.w), y0 = Y(r.y), y1 = Y(r.y + r.h);
        const minx = Math.min(G.x1, G.x2), maxx = Math.max(G.x1, G.x2), miny = Math.min(G.y1, G.y2), maxy = Math.max(G.y1, G.y2);
        if (minx < x1 && maxx > x0 && miny < y1 && maxy > y0) out.push('관통 ' + a + '-' + c + ' ⟂ ' + r.id); } }
    return out; });
  console.log(rep.join('\n') || '문제 없음'); if (errs.length) console.log('페이지 오류:\n' + errs.join('\n'));
  await p.screenshot({ path: path.join(__dirname, 'overview.png') }); await b.close();
  process.exit(errs.length ? 1 : 0);
})();

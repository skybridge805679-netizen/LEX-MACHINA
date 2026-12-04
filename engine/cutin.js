// 눈매 컷인(cut_ally_*) 연출 — 2026.12.04 주인님: 「컷씬을 더 멋있게 해 줄 움직이는 이펙트를 캐릭터별로 어울리게, 남은 흑색 바탕은 가리거나 더 멋있게」
//  그림은 모두 같은 띠(tools/cutin_band.py BAND: 1024×512에서 위 끝 165→75, 아래 끝 435→345)라 이펙트를 그림 좌표로 그린다.
//  층: 화면 어둡게 + 속성 빛 번쩍 → 뒤 캔버스(띠 뒤로 지나가는 것) → 그림 → 띠 물들이기(screen — 띠 안에 남은 검은 바탕을 속성 빛으로 들어 올림) → 앞 캔버스(띠 가장자리 빛 쓸기 · 띠 안 속도선 · 율령 이펙트) → 이름패
//  이펙트는 그림 없이 캔버스로만(새 에셋 없음). 율령 → 이펙트 종류는 FX, 종류마다 그리는 법은 KIND.
//  EyeCutin.play(얼굴 id, {badge, name, quote, host, ms}) — 그림이 없으면 false(부르는 쪽이 옛 초상 컷인으로)
window.EyeCutin = (() => {
  const W = 1024, H = 512, TOP = x => 165 - 90 * x / W, BOT = x => 435 - 90 * x / W;
  const FX = {
    sangcheol: { k: 'glyph', c: '#4fd8ff' }, orpheia: { k: 'notes', c: '#9ff4ff' }, meiri: { k: 'ticks', c: '#5fe8ff' },
    tessa: { k: 'shards', c: '#d8e4f4', c2: '#ffd27a' }, torca: { k: 'spiral', c: '#b46aff', c2: '#ffb36b' }, philia: { k: 'dust', c: '#a8eaff' },
    calorie: { k: 'embers', c: '#ff7a3a', c2: '#ffd36a' }, entro: { k: 'feathers', c: '#ffb38a', c2: '#ffe0b0' }, vespa: { k: 'split', c: '#bfefff', c2: '#ff4a4a' },
    mer: { k: 'bubbles', c: '#6a7aff', c2: '#ff9ad5' }, berna: { k: 'jets', c: '#3ae0d0' }, cavita: { k: 'bubbles', c: '#ff6ad5', c2: '#5fe8ff' },
    marten: { k: 'shards', c: '#b07aff', c2: '#ffffff' }, pasca: { k: 'petals', c: '#ff9ad5', c2: '#7aff9a' }, melty: { k: 'drips', c: '#ffcc33' },
    micra: { k: 'laser', c: '#7affd8' }, zaira: { k: 'feathers', c: '#ffd36a', c2: '#fff4c0' }, rezona: { k: 'rings', c: '#ff7ad1', c2: '#b07aff' },
    shafty: { k: 'bolts', c: '#ffe94f' }, geary: { k: 'gears', c: '#fff0a0', c2: '#ffd84f' },
  };
  const GLYPHS = ['σ = F/A', 'τ = Tr/J', 'P = ρgh', 'Q = mcΔT', 'ΣF = 0', 'δ = PL/AE', 'M = Fd', 'η = 1 − T₂/T₁', 'v = ωr', 'E = σ/ε'];
  const R = (a, b) => a + Math.random() * (b - a);
  const rgba = (hex, a) => { const h = hex.replace('#', ''); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; };
  const inBand = () => { const x = R(0, W); return [x, R(TOP(x) + 20, BOT(x) - 20)]; };
  const onEdge = (top) => { const x = R(0, W); return [x, top ? TOP(x) : BOT(x)]; };

  // 종류마다: init(st) → 입자 준비, draw(g, st, t, dt) → 한 장(t: 초)
  const KIND = {
    embers: { init: s => { s.p = Array.from({ length: 70 }, () => ({ x: R(0, W), y: R(0, H), v: R(60, 160), r: R(1.5, 4), f: R(0, 6) })); },
      draw: (g, s, t, dt) => { g.globalCompositeOperation = 'lighter'; for (const p of s.p) { p.y -= p.v * dt; p.x += Math.sin(t * 3 + p.f) * 20 * dt; if (p.y < -10) { p.y = H + 10; p.x = R(0, W); } const a = .5 + .5 * Math.sin(t * 9 + p.f); g.fillStyle = rgba(p.f > 3 ? s.c2 : s.c, .35 + .55 * a); g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } } },
    bubbles: { init: s => { s.p = Array.from({ length: 34 }, () => ({ x: R(0, W), y: R(0, H), v: R(40, 110), r: R(4, 16), f: R(0, 6), c2: Math.random() < .45 })); },
      draw: (g, s, t, dt) => { for (const p of s.p) { p.y -= p.v * dt; p.x += Math.sin(t * 2.4 + p.f) * 26 * dt; if (p.y < -20) { p.y = H + 20; p.x = R(0, W); } const col = p.c2 ? s.c2 : s.c; g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(col, .85); g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.stroke(); g.fillStyle = rgba(col, .16); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(p.x - p.r * .35, p.y - p.r * .35, p.r * .22, 0, 7); g.fill(); } } },
    bolts: { init: s => { s.n = 0; s.b = []; },
      draw: (g, s, t) => { if (t > s.n) { s.n = t + R(.05, .12); s.b = Array.from({ length: 3 }, () => { const top = Math.random() < .5, [x] = onEdge(top); const pts = [[x, top ? TOP(x) : BOT(x)]]; let cx = x, cy = pts[0][1]; for (let i = 0; i < 7; i++) { cx += R(-60, 60); cy += (top ? -1 : 1) * R(8, 26) * (Math.random() < .3 ? -1 : 1); pts.push([cx, cy]); } return pts; }); }
        g.globalCompositeOperation = 'lighter'; for (const b of s.b) for (const [w, a] of [[9, .18], [3, .9]]) { g.strokeStyle = w > 5 ? rgba(s.c, a) : `rgba(255,255,240,${a})`; g.lineWidth = w; g.beginPath(); b.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } } },
    gears: { init: s => { s.g = [[90, 120, 54, 1], [960, 360, 70, -1], [820, 70, 38, 1], [150, 430, 44, -1]]; KIND.bolts.init(s); },
      draw: (g, s, t, dt) => { g.globalCompositeOperation = 'lighter'; for (const [x, y, r, d] of s.g) { g.save(); g.translate(x, y); g.rotate(t * 1.6 * d); g.strokeStyle = rgba(s.c2, .7); g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = i % 2 ? r : r * 1.18; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 0, r * .35, 0, 7); g.stroke(); g.restore(); } KIND.bolts.draw(g, s, t, dt); } },
    shards: { init: s => { s.p = Array.from({ length: 26 }, () => { const top = Math.random() < .5, [x, y] = onEdge(top); return { x, y, vx: R(-120, 120), vy: (top ? -1 : 1) * R(40, 150), a: R(0, 6), va: R(-4, 4), r: R(6, 16) }; }); },
      draw: (g, s, t, dt) => { for (const p of s.p) { p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalCompositeOperation = 'source-over'; g.fillStyle = rgba(s.c, .55); g.strokeStyle = rgba('#ffffff', .9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -p.r); g.lineTo(p.r * .6, p.r * .5); g.lineTo(-p.r * .5, p.r * .3); g.closePath(); g.fill(); g.stroke(); const gl = .5 + .5 * Math.sin(t * 12 + p.a * 3); if (gl > .9) { g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(s.c2, .9); g.fillRect(-1, -p.r * 1.4, 2, p.r * 2.8); g.fillRect(-p.r * 1.4, -1, p.r * 2.8, 2); } g.restore(); } } },
    spiral: { init: s => { s.k = 0; },
      draw: (g, s, t) => { g.globalCompositeOperation = 'lighter'; for (const [cx, cy, d] of [[120, 290, 1], [910, 210, -1]]) for (let j = 0; j < 3; j++) { g.strokeStyle = rgba(j % 2 ? s.c2 : s.c, .6); g.lineWidth = 3 - j * .6; g.beginPath(); for (let i = 0; i < 90; i++) { const a = i * .14 + t * 5 * d + j * 2.1, r = 6 + i * 1.6; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .55); } g.stroke(); } } },
    dust: { init: s => { s.p = Array.from({ length: 90 }, () => ({ x: R(0, W), y: R(0, H), vx: R(-60, -20), vy: R(-14, 14), r: R(2, 5) })); },
      draw: (g, s, t, dt) => { g.globalCompositeOperation = 'lighter'; for (const p of s.p) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < 0) p.x = W; g.fillStyle = rgba(s.c, .75); g.fillRect(p.x, p.y, p.r, p.r); } for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; g.strokeStyle = rgba(s.c, .8 * (1 - k)); g.lineWidth = 4; g.beginPath(); g.arc(W * .5, H * 1.6, 420 + k * 260, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } } },
    feathers: { init: s => { s.p = Array.from({ length: 30 }, () => ({ x: R(0, W), y: R(-H * .3, H), vx: R(-220, -90), vy: R(50, 130), a: R(0, 6), va: R(-3, 3), r: R(16, 30), c2: Math.random() < .4 })); },
      draw: (g, s, t, dt) => { for (const p of s.p) { p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.y > H + 30 || p.x < -30) { p.x = R(W * .3, W + 40); p.y = -30; } g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(p.c2 ? s.c2 : s.c, .8); g.beginPath(); g.ellipse(0, 0, p.r, p.r * .32, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-p.r, 0); g.lineTo(p.r * 1.2, 0); g.stroke(); g.restore(); } } },
    split: { init: s => { KIND.embers.init(s); s.f = Array.from({ length: 40 }, () => ({ x: R(0, W / 2), y: R(0, H), v: R(20, 60), a: R(0, 6) })); },
      draw: (g, s, t, dt) => { g.save(); g.beginPath(); g.rect(W / 2, 0, W / 2, H); g.clip(); KIND.embers.draw(g, { p: s.p, c: s.c2, c2: '#ffd36a' }, t, dt); g.restore();
        g.globalCompositeOperation = 'lighter'; for (const p of s.f) { p.y += p.v * dt; p.x += Math.sin(t + p.a) * 10 * dt; if (p.y > H) p.y = -5; g.save(); g.translate(p.x, p.y); g.rotate(p.a + t); g.strokeStyle = rgba(s.c, .8); g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke(); } g.restore(); } } },
    jets: { init: s => { s.p = Array.from({ length: 30 }, () => { const [x, y] = inBand(); return { x, y: y + R(-120, 120), l: R(60, 200), v: R(700, 1300) }; }); },
      draw: (g, s, t, dt) => { g.globalCompositeOperation = 'lighter'; for (const p of s.p) { p.x -= p.v * dt; if (p.x + p.l < 0) { p.x = W + R(0, 200); } const gr = g.createLinearGradient(p.x, 0, p.x + p.l, 0); gr.addColorStop(0, rgba(s.c, .8)); gr.addColorStop(1, rgba(s.c, 0)); g.strokeStyle = gr; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.l, p.y - p.l * .09); g.stroke(); } } },
    petals: { init: s => { s.p = Array.from({ length: 26 }, () => ({ x: R(0, W), y: R(-H, H), vx: R(-70, -20), vy: R(40, 90), a: R(0, 6), va: R(-3, 3), r: R(7, 13), g: Math.random() < .3 })); },
      draw: (g, s, t, dt) => { for (const p of s.p) { p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.y > H + 20) { p.y = -20; p.x = R(0, W + 60); } g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalCompositeOperation = 'source-over'; g.fillStyle = rgba(p.g ? s.c2 : s.c, .85); g.beginPath(); g.ellipse(0, 0, p.r, p.r * .55 * Math.abs(Math.sin(t * 3 + p.a)) + 1, 0, 0, 7); g.fill(); g.restore(); } } },
    drips: { init: s => { s.p = Array.from({ length: 26 }, () => { const x = R(0, W); return { x, y0: BOT(x) - 4, y: 0, v: 0, d: R(0, .35), r: R(4, 8) }; }); },
      draw: (g, s, t, dt) => { g.globalCompositeOperation = 'source-over'; for (const p of s.p) { if (t < p.d) continue; p.v += 900 * dt; p.y += p.v * dt; if (p.y0 + p.y > H + 20) { p.y = 0; p.v = 0; p.d = t + R(.05, .3); p.x = R(0, W); p.y0 = BOT(p.x) - 4; } const y = p.y0 + p.y, len = Math.min(60, 8 + p.v * .05); const gr = g.createLinearGradient(0, y - len, 0, y); gr.addColorStop(0, rgba(s.c, 0)); gr.addColorStop(1, rgba(s.c, .95)); g.fillStyle = gr; g.fillRect(p.x - p.r * .45, y - len, p.r * .9, len); g.fillStyle = rgba(s.c, 1); g.beginPath(); g.arc(p.x, y, p.r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(p.x - p.r * .3, y - p.r * .3, p.r * .3, 0, 7); g.fill(); } } },
    laser: { init: s => { s.tx = R(380, 640); s.ty = 250; },
      draw: (g, s, t) => { g.globalCompositeOperation = 'lighter'; const k = Math.min(1, t / .45), e = 1 - Math.pow(1 - k, 3), x = W * 1.1 + (s.tx - W * 1.1) * e, y = s.ty; const r = 60 - 24 * e + (k >= 1 ? Math.sin(t * 14) * 2 : 0);
        g.strokeStyle = rgba(s.c, .9); g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * .55, 0, 7); g.stroke();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(x + dx * r * .7, y + dy * r * .7); g.lineTo(x + dx * r * 1.6, y + dy * r * 1.6); g.stroke(); }
        g.strokeStyle = rgba(s.c, .35); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y - 40); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
        const sy = (t * 520) % H; g.fillStyle = rgba(s.c, .18); g.fillRect(0, sy, W, 3);
        if (k >= 1) { g.font = '600 16px "JetBrains Mono",monospace'; g.fillStyle = rgba(s.c, .95); g.fillText('LOCK ±0.001', x + r + 10, y - r); } } },
    rings: { init: s => {},
      draw: (g, s, t) => { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const k = (t * .9 + i / 5) % 1; g.strokeStyle = rgba(i % 2 ? s.c2 : s.c, .7 * (1 - k)); g.lineWidth = 3 * (1 - k) + .5; g.beginPath(); g.ellipse(W * .5, 255, 80 + k * 520, (80 + k * 520) * .5, -.09, 0, 7); g.stroke(); }
        for (const top of [true, false]) { g.strokeStyle = rgba(s.c, .8); g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 8) { const y = (top ? TOP(x) - 14 : BOT(x) + 14) + Math.sin(x * .05 - t * 14) * 7 * Math.sin(t * 3); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } } },
    ticks: { init: s => {},
      draw: (g, s, t) => { g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(s.c, .9); g.fillStyle = rgba(s.c, .9); g.font = '600 12px Orbitron,monospace'; for (const top of [true, false]) { const off = (t * 160) % 16; for (let x = -off, i = 0; x < W; x += 16, i++) { const n = Math.round((x + off) / 16 + t * 10), big = n % 5 === 0, y = top ? TOP(x) - 6 : BOT(x) + 6, l = big ? 16 : 8; g.lineWidth = big ? 2 : 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (top ? -l : l)); g.stroke(); if (n % 10 === 0) g.fillText(String(n % 100).padStart(2, '0'), x + 3, top ? y - 18 : y + 28); } } } },
    notes: { init: s => { s.p = Array.from({ length: 18 }, () => ({ x: R(0, W), y: R(0, H), v: R(30, 80), f: R(0, 6), ch: '♪♫♬♩'[Math.floor(R(0, 4))], z: R(18, 34) })); },
      draw: (g, s, t, dt) => { g.globalCompositeOperation = 'lighter'; for (const top of [true, false]) for (let j = 0; j < 5; j++) { g.strokeStyle = rgba(s.c, .3); g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= W; x += 16) { const y = (top ? TOP(x) - 12 - j * 7 : BOT(x) + 12 + j * 7) + Math.sin(x * .012 + t * 4) * 4; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
        for (const p of s.p) { p.y -= p.v * dt; p.x += Math.sin(t * 2 + p.f) * 30 * dt; if (p.y < -30) { p.y = H + 30; p.x = R(0, W); } g.font = `${p.z}px serif`; g.fillStyle = rgba(s.c, .55 + .4 * Math.sin(t * 5 + p.f)); g.fillText(p.ch, p.x, p.y); } } },
    glyph: { init: s => { s.p = Array.from({ length: 12 }, (_, i) => ({ x: R(0, W), y: R(0, H), v: R(25, 70), s: GLYPHS[i % GLYPHS.length], z: R(18, 28) })); },
      draw: (g, s, t, dt) => { g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(s.c, .12); g.lineWidth = 1; for (let x = (-(t * 40) % 48); x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        for (const p of s.p) { p.x -= p.v * dt; if (p.x < -160) { p.x = W + 20; p.y = R(0, H); } g.font = `600 ${p.z}px "JetBrains Mono",monospace`; g.fillStyle = rgba(s.c, .9); g.fillText(p.s, p.x, p.y); } } },
  };

  // 모든 컷인 공통: 띠 가장자리 빛(넓은 은은한 빛 + 가는 선 + 달리는 하이라이트) — 그림 가장자리에 남은 검은 바탕을 덮는다 · 띠 안 속도선 · 들어올 때 번쩍
  function common(g, s, t) {
    g.globalCompositeOperation = 'lighter';
    for (const top of [true, false]) {
      const E = top ? TOP : BOT, sgn = top ? -1 : 1;
      for (const [w, a] of [[34, .14], [14, .28], [3, .95]]) { g.strokeStyle = rgba(top ? s.c : (s.c2 && s.k === 'split' ? s.c2 : s.c), a); g.lineWidth = w; g.beginPath(); g.moveTo(-10, E(-10) + sgn * 2); g.lineTo(W + 10, E(W + 10) + sgn * 2); g.stroke(); }
      const hx = ((t * 1.4 + (top ? 0 : .5)) % 1.3 - .15) * W, gr = g.createLinearGradient(hx - 140, 0, hx + 140, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = gr; g.lineWidth = 4; g.beginPath(); g.moveTo(hx - 140, E(hx - 140) + sgn * 2); g.lineTo(hx + 140, E(hx + 140) + sgn * 2); g.stroke();
    }
    g.save(); g.beginPath(); g.moveTo(0, TOP(0)); g.lineTo(W, TOP(W)); g.lineTo(W, BOT(W)); g.lineTo(0, BOT(0)); g.closePath(); g.clip();
    for (const l of s.lines) { l.x -= l.v * s.dt; if (l.x + l.l < 0) { l.x = W + R(0, 300); l.y = R(80, 440); } g.strokeStyle = `rgba(255,255,255,${l.a})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(l.x + l.l, l.y - l.l * .088); g.stroke(); }
    if (t < .22) { g.fillStyle = `rgba(255,255,255,${.55 * (1 - t / .22)})`; g.fillRect(0, 0, W, H); }
    g.restore();
  }

  const has = new Map();
  function ready(face) {   // 그림이 있는지(한 번 불러 본 결과를 기억)
    if (has.has(face)) return has.get(face);
    const im = new Image(); const p = new Promise(r => { im.onload = () => r(im); im.onerror = () => r(null); }); im.src = `assets/cut_ally_${face}.webp`;
    has.set(face, p); return p;
  }
  let cur = null;
  async function play(face, o = {}) {
    const fx = FX[face]; if (!fx) return false;
    const im = await ready(face); if (!im) return false;
    const host = o.host || document.querySelector('#bxFx') || document.body, ms = o.ms || 1350;
    if (cur) cur.stop();
    const box = document.createElement('div'); box.className = 'eyecut'; box.style.setProperty('--elg', fx.c); box.style.setProperty('--ms', ms + 'ms');
    box.innerHTML = `<div class="eyecut-dim"></div><div class="eyecut-slide"><canvas class="eyecut-back" width="${W}" height="${H}"></canvas><img src="${im.src}" alt=""><div class="eyecut-tint"></div><canvas class="eyecut-front" width="${W}" height="${H}"></canvas></div>`
      + (o.name ? `<div class="eyecut-tag"><small>${esc(o.badge || '')}</small><b>${esc(o.name)}</b>${o.quote ? `<em>${esc(o.quote)}</em>` : ''}</div>` : '');
    host.appendChild(box);
    const back = box.querySelector('.eyecut-back').getContext('2d'), front = box.querySelector('.eyecut-front').getContext('2d');
    const s = { ...fx, dt: 0, lines: Array.from({ length: 14 }, () => ({ x: R(0, W + 300), y: R(80, 440), l: R(80, 260), v: R(900, 1600), a: R(.08, .22) })) };
    const kind = KIND[fx.k]; kind.init(s);
    const sb = { ...s }; // 뒤 캔버스: 같은 종류를 묽게 한 겹(깊이감)
    if (kind.init) kind.init(sb);
    let t0 = performance.now(), last = t0, raf = 0, alive = true;
    const frame = now => {
      if (!alive) return; const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now; s.dt = sb.dt = dt;
      back.setTransform(1, 0, 0, 1, 0, 0); back.clearRect(0, 0, W, H); back.globalAlpha = .45; back.setTransform(1.15, 0, 0, 1.15, -W * .075, -H * .075); kind.draw(back, sb, t * .8, dt * .8); back.globalAlpha = 1;
      front.globalCompositeOperation = 'source-over'; front.clearRect(0, 0, W, H); kind.draw(front, s, t, dt); common(front, s, t);
      if (now - t0 < ms) raf = requestAnimationFrame(frame); else stop();
    };
    const stop = () => { if (!alive) return; alive = false; cancelAnimationFrame(raf); box.remove(); if (cur && cur.box === box) cur = null; };
    cur = { box, stop }; raf = requestAnimationFrame(frame);
    return true;
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return { play, ready, FX, KIND };
})();

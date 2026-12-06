'use strict';
// 페르소나풍 3막 총공격 연출(P-4b, docs/총공격-시연/index.html 본편 엔진 이식)
//  1막(시동): 참전 전열 파티원의 ao_shard_<face>.webp 세로 사선 칼선 패널(시동자 2배 폭·히트스톱) + ALL-OUT ATTACK 타이틀 띠
//  2막(난타): 집중선·속성 칼선·흑백 반전 임팩트 프레임·실제 총합 DAMAGE/HITS 카운터·동료 눈매 띠
//  3막(피니쉬, 적 전멸 시): 시동자의 ao_finish_<face>.webp 포스터 + 인물별 고유 영문 슬로건·공식 프리즈 → 승리 리본 없이 Result.show 직결
const AllOut = (() => {
  const EL = { rul: '#4fd8ff', steel: '#8fb8ff', fire: '#ff6a3a', water: '#3ac8ff', wind: '#4fe3a0', thunder: '#ffd84f', crystal: '#b07aff', forge: '#ff9a4f', none: '#f0c76a', navi: '#7ff0ff' };
  const P = {
    sangcheol: ['상철', 'none', '무술사'], orpheia: ['오르페이아', 'navi', '전뇌시녀'],
    meiri: ['메이리', 'rul', '눈금의 율령'], tessa: ['테사', 'steel', '응력의 율령'], torca: ['토르카', 'steel', '비틀림의 율령'], philia: ['필리아', 'steel', '굽힘의 율령'],
    calorie: ['칼로리', 'fire', '열원의 율령'], entro: ['엔트로', 'fire', '비가역의 율령'], vespa: ['베스파', 'fire', '전열의 율령'],
    mer: ['메르', 'water', '정수압의 율령'], berna: ['베르나', 'water', '수두의 율령'], cavita: ['카비타', 'water', '관로의 율령'],
    marten: ['마르텐', 'crystal', '결정의 율령'], pasca: ['파스카', 'water', '유압의 율령'],
    melty: ['멜티', 'forge', '소성의 율령'], micra: ['미크라', 'forge', '절삭의 율령'],
    zaira: ['자이라', 'wind', '관성의 율령'], rezona: ['레조나', 'wind', '공진의 율령'],
    shafty: ['샤프티', 'thunder', '체결의 율령'], geary: ['기어리', 'thunder', '전동의 율령'],
    astraea: ['아스트라에아', 'rul', '만법의 여마왕'],
  };
  const FACE = {
    berna: [.30, .15, .80, .58], calorie: [.25, .35, .80, .80], cavita: [.32, .35, .98, .80], entro: [.22, .22, .70, .68],
    geary: [.33, .33, .92, .75], marten: [.08, .30, .55, .80], meiri: [.28, .22, .75, .70], melty: [.30, .20, .92, .72],
    mer: [.38, .22, .88, .65], micra: [.15, .38, .88, .75], orpheia: [.25, .25, .85, .72], pasca: [.15, .25, .68, .70],
    philia: [.25, .25, .75, .72], rezona: [.22, .30, .80, .75], sangcheol: [.12, .15, .72, .66], shafty: [.15, .25, .75, .70],
    tessa: [.25, .18, .80, .62], torca: [.32, .28, .82, .65], vespa: [.25, .25, .82, .65], zaira: [.22, .32, .75, .74],
    astraea: [.24, .18, .78, .66],
  };
  const EYE = {
    berna: [.56, .25], calorie: [.48, .50], cavita: [.66, .50], entro: [.45, .30], geary: [.62, .46], marten: [.33, .45],
    meiri: [.50, .43], melty: [.64, .41], mer: [.62, .34], micra: [.53, .48], orpheia: [.53, .38], pasca: [.48, .46],
    philia: [.46, .35], rezona: [.45, .40], sangcheol: [.43, .25], shafty: [.47, .42], tessa: [.52, .35], torca: [.58, .38],
    vespa: [.53, .38], zaira: [.48, .45], astraea: [.50, .34],
  };
  const TH = {
    sangcheol: { l: ['ZERO MANA,', 'ALL LAW.'], f: "'Anton',var(--f-title),sans-serif", fs: 146, fx: 'brutal', fm: 'MP = 0', ac: '#f0c76a', sl: 'color:#fff;-webkit-text-stroke:0;letter-spacing:.01em' },
    orpheia:   { l: ['ENCORE,', 'MASTER.'], f: "'Audiowide',var(--f-tech),sans-serif", fs: 118, fx: 'glitch', fm: 'SYNC = 100%', ac: '#7ff0ff', sl: 'color:#eaffff;-webkit-text-stroke:0;text-shadow:-3px 0 #ff2e6e99,3px 0 #2ef0ffaa,0 0 26px #7ff0ff88' },
    meiri:     { l: ['MEASURE TWICE,', 'STRIKE ONCE.'], f: "'Share Tech Mono',var(--f-mono),monospace", fs: 94, fx: 'measure', fm: '1 N = 1 kg·m/s²', ac: '#5ff2d0', sl: 'color:#fff;-webkit-text-stroke:0;text-shadow:0 0 14px #5ff2d066' },
    tessa:     { l: ['YIELD', 'TO ME.'], f: "'Black Ops One',var(--f-title),sans-serif", fs: 152, fx: 'stamp', fm: 'σ = F / A', ac: '#ff3b3b', rot: -4, sl: 'color:#e7edf6;-webkit-text-stroke:4px #05070d;text-shadow:9px 9px 0 #ff3b3b,18px 18px 0 #05070d' },
    torca:     { l: ['TWIST', 'OF FATE.'], f: "'Bungee',var(--f-title),sans-serif", fs: 124, fx: 'twist', fm: 'τ = T·r / J', ac: '#a76bff', rot: -6, sl: 'color:#f4ecff;-webkit-text-stroke:3px #12062a;text-shadow:8px 8px 0 #a76bff' },
    philia:    { l: ['I DO NOT', 'BEND.'], f: "'Cinzel Decorative',var(--f-lex),serif", fs: 108, fx: 'rise', fm: 'σ = M / Z', ac: '#9fe6ff', sl: 'color:#eef4fb;-webkit-text-stroke:2px #1a2230;text-shadow:0 6px 0 #6d7f96,0 14px 26px #000c;font-weight:900' },
    calorie:   { l: ['FULL', 'COMBUSTION!'], f: "'Bangers',var(--f-title),sans-serif", fs: 152, fx: 'ignite', fm: 'Q = m·c·ΔT', ac: '#ff7a1a', rot: -7, sl: 'color:#ffd23f;-webkit-text-stroke:4px #2a0800;text-shadow:7px 7px 0 #ff3d00;letter-spacing:.04em' },
    entro:     { l: ['NO GOING', 'BACK.'], f: "'Michroma',var(--f-tech),sans-serif", fs: 94, fx: 'entropy', fm: 'ΔS ≥ 0', ac: '#ff9a5a', sl: 'color:#fff;-webkit-text-stroke:0;text-shadow:0 0 18px #ff9a5a99;letter-spacing:.06em' },
    vespa:     { l: ['FEEL THE', 'GRADIENT.'], f: "'Rubik Mono One',var(--f-title),sans-serif", fs: 94, fx: 'sting', fm: 'q = k·A·ΔT / L', ac: '#ff2d55', rot: -3, sl: 'color:#fff;-webkit-text-stroke:3px #05070d;text-shadow:6px 6px 0 #ff2d55' },
    mer:       { l: ['UNDER', 'PRESSURE.'], f: "'Fredoka',var(--f-title),sans-serif", fs: 142, fx: 'bubble', fm: 'P = ρ·g·h', ac: '#4f8cff', sl: 'color:#c9f4ff;-webkit-text-stroke:5px #08204a;text-shadow:0 8px 0 #4f8cff;font-weight:600' },
    berna:     { l: ['Go with', 'the Flow.'], f: "'Kaushan Script',var(--f-title),cursive", fs: 136, fx: 'flow', fm: 'P + ½ρv² + ρgh = C', ac: '#19d3b0', rot: -8, sl: 'color:#eafffa;-webkit-text-stroke:3px #04332b;text-shadow:6px 6px 0 #19d3b0' },
    cavita:    { l: ['BUBBLE', 'BURST!'], f: "'Bungee Shade',var(--f-title),sans-serif", fs: 124, fx: 'pop', fm: 'h<sub>L</sub> = f·(L/D)·v²/2g', ac: '#ff4fcf', sl: 'color:#ff7fdc;-webkit-text-stroke:0' },
    marten:    { l: ['FLASH', 'QUENCH.'], f: "'Syncopate',var(--f-tech),sans-serif", fs: 110, fx: 'facet', fm: 'γ → α′', ac: '#b07aff', sl: 'color:#f5eaff;-webkit-text-stroke:2px #2a1048;text-shadow:5px 5px 0 #b07aff,-3px -3px 0 #7ff0ff66;font-weight:700;letter-spacing:.08em' },
    pasca:     { l: ['SMALL PUSH,', 'BIG CRUSH.'], f: "'Baloo 2',var(--f-title),sans-serif", fs: 120, fx: 'pump', fm: 'F₁/A₁ = F₂/A₂', ac: '#ff8fc8', rot: -4, sl: 'color:#fff;-webkit-text-stroke:4px #10351a;text-shadow:7px 7px 0 #5fd35f;font-weight:800' },
    melty:     { l: ['SHAPED', 'BY HEAT.'], f: "'Metal Mania',var(--f-title),sans-serif", fs: 146, fx: 'molten', fm: 'σ > σ<sub>Y</sub>', ac: '#ff7a1a', fill: '#dfe4ec', sl: 'color:#dfe4ec;-webkit-text-stroke:2px #1a0d05;text-shadow:0 0 22px #ff7a1aaa,5px 5px 0 #4a1c05' },
    micra:     { l: ['WITHIN', 'TOLERANCE.'], f: "'Saira Stencil One',var(--f-tech),sans-serif", fs: 124, fx: 'slice', fm: '± 0.01 mm', ac: '#2fe39a', sl: 'color:#eafff3;-webkit-text-stroke:2px #05070d;text-shadow:6px 6px 0 #0d6b47' },
    zaira:     { l: ['MOMENTUM', 'WINS.'], f: "'Racing Sans One',var(--f-title),sans-serif", fs: 146, fx: 'dash', fm: 'F = m·a', ac: '#ffb020', skew: -10, sl: 'color:#fff6c8;-webkit-text-stroke:4px #2a1a00;text-shadow:8px 6px 0 #ffb020' },
    rezona:    { l: ['FEEL MY', 'FREQUENCY.'], f: "'Monoton',var(--f-tech),sans-serif", fs: 102, fx: 'vibrate', fm: 'ω = √(k / m)', ac: '#ff4fae', sl: 'color:#ffa3dc;-webkit-text-stroke:0;text-shadow:0 0 10px #ff4fae,0 0 30px #ff4fae' },
    shafty:    { l: ['LOCKED', 'TIGHT.'], f: "'Teko',var(--f-title),sans-serif", fs: 192, fx: 'screw', fm: 'T = K·F·d', ac: '#ffd84f', sl: 'color:#fff;-webkit-text-stroke:4px #05070d;text-shadow:7px 7px 0 #3fe0d0;font-weight:600;line-height:.86' },
    geary:     { l: ['SHIFT TO', 'OVERDRIVE.'], f: "'Orbitron',var(--f-tech),sans-serif", fs: 106, fx: 'mesh', fm: 'i = z₂ / z₁', ac: '#ffd84f', sl: 'color:#ffe58a;-webkit-text-stroke:3px #2a1e00;text-shadow:0 0 16px #ffd84f88,6px 6px 0 #8a5a00;font-weight:900' },
    astraea:   { l: ['BOW TO', 'ALL LAW.'], f: "'Cinzel Decorative',var(--f-lex),serif", fs: 118, fx: 'rise', fm: '∮ dL = ∞', ac: '#ffd36a', sl: 'color:#fff;-webkit-text-stroke:3px #180824;text-shadow:0 6px 0 #ff3a5e,0 0 24px #ffd36a' },
  };
  const LEFTCHAR = new Set(['meiri', 'torca', 'calorie', 'vespa', 'cavita', 'pasca', 'zaira', 'shafty']);
  const NS = 'http://www.w3.org/2000/svg';
  const TC = {}, IM = {};
  let activeEl = null, tok = 0, skipWait = null;

  const faceKey = u => {
    const raw = typeof u === 'string' ? u : (typeof Party !== 'undefined' && Party.def?.(u?.id)?.face) || u?.face || u?.id || 'sangcheol';
    return P[raw] ? raw : 'sangcheol';
  };
  const col = f => EL[(P[f] || P.sangcheol)[1]] || '#4fd8ff';
  const ROM = f => f.toUpperCase();
  const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const chars = s => [...s].map(c => c === ' ' ? '<br>' : `<span>${c}</span>`).join('');
  const mk = (cls, html = '', css = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; if (css) d.style.cssText = css; return d; };

  function load(src) { return IM[src] || (IM[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; })); }
  async function tint(src, hex) {
    const k = src + hex; if (TC[k]) return TC[k];
    const i = await load(src); if (!i) return src;
    try {
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data, R = parseInt(hex.slice(1, 3), 16), G = parseInt(hex.slice(3, 5), 16), B = parseInt(hex.slice(5, 7), 16);
      for (let j = 0; j < p.length; j += 4) { const L = Math.max(p[j], p[j + 1], p[j + 2]), w = Math.max(0, (L - 190) / 65); p[j] = R + (255 - R) * w; p[j + 1] = G + (255 - G) * w; p[j + 2] = B + (255 - B) * w; p[j + 3] = L; }
      x.putImageData(d, 0, 0); return TC[k] = c.toDataURL();
    } catch { return src; }
  }

  function focusFit(f, a, b, s, S, big) {
    const [x0, y0, x1, y1] = FACE[f] || FACE.sangcheol, w = x1 - x0, h = y1 - y0, pw = b - a;
    const fx = pw > 520 ? x0 + w * .5 : x0 + w * .4, fy = y0 + h * .36;
    let top = (big ? 320 : 340) - fy * S; top = Math.min(0, Math.max(900 - S, top));
    const ey = top + fy * S, vis = (Math.max(a, 0) + Math.min(b, 1600)) / 2, cx = vis + s * (1 - 2 * ey / 900);
    let left = cx - fx * S; left = Math.min(Math.max(a - s, 0), Math.max(Math.min(b + s, 1600) - S, left));
    return { S, left, top, ox: (fx * 100).toFixed(1), oy: (fy * 100).toFixed(1) };
  }

  async function play(opts = {}) {
    clear();
    const host = opts.host || document.querySelector('.bx');
    if (!host) return { finishedPoster: false };
    const t = ++tok;
    const mul = Math.max(0.25, (typeof records !== 'undefined' && records.battleSpeed) ?? 1);
    const SPD = 1 / mul;
    const party = [...new Set((opts.allies || []).map(faceKey))].slice(0, 4);
    if (!party.length) party.push('sangcheol');
    let ini = faceKey(opts.actor || party[0]);
    if (!party.includes(ini)) ini = party[party.length - 1];
    const totalDmg = Math.max(1, Math.round(opts.totalDmg || 999));
    const killAll = !!opts.killAll;
    const bgName = opts.bg || 'duel_arena';

    const wrap = mk('bx-ao3', '<div class="lay sc"></div><div class="lay ov"></div><div class="lay grain"></div><div class="lb t"></div><div class="lb b"></div>');
    host.appendChild(wrap);
    activeEl = wrap;
    const sc = wrap.querySelector('.sc'), ov = wrap.querySelector('.ov');

    const alive = () => t === tok && wrap.isConnected;
    const wait = (ms, skippable = false) => new Promise((r, j) => {
      const id = window.setTimeout(() => { skipWait = null; alive() ? r() : j('stop'); }, ms / SPD);
      if (skippable) skipWait = () => { clearTimeout(id); skipWait = null; if (alive()) r(); };
    });
    wrap.onclick = () => skipWait?.();

    const an = (el, kf, ms, o = {}) => el.animate(kf, { duration: Math.max(16, ms / SPD), fill: 'forwards', easing: o.e || 'cubic-bezier(.16,1,.3,1)', delay: (o.d || 0) / SPD });
    const loop = (el, kf, ms, o = {}) => el.animate(kf, { duration: Math.max(40, ms / SPD), iterations: Infinity, direction: o.dir || 'normal', easing: o.e || 'ease-in-out', delay: (o.d || 0) / SPD });
    const flash = (color = '#fff', ms = 110, peak = .9) => { const f = mk('lay', '', `background:${color};opacity:0`); ov.appendChild(f); an(f, [{ opacity: peak }, { opacity: 0 }], ms, { e: 'ease-out' }).onfinish = () => f.remove(); };
    const shake = (px = 12, el = sc) => an(el, [{ translate: '0 0' }, { translate: `${px}px ${-px * .7}px` }, { translate: `${-px * .8}px ${px * .6}px` }, { translate: `${px * .4}px ${px * .3}px` }, { translate: '0 0' }], 150, { e: 'linear' });
    const impact = () => sc.animate([{ filter: 'invert(1) contrast(1.8) grayscale(1)' }, { filter: 'invert(1) contrast(1.8) grayscale(1)', offset: .98 }, { filter: 'none' }], { duration: Math.max(24, 65 / SPD) });
    const box = el => { const r = el.getBoundingClientRect(), S = wrap.getBoundingClientRect(), k = (S.width || 1600) / 1600; return { x: (r.left - S.left) / k, y: (r.top - S.top) / k, w: r.width / k, h: r.height / k }; };
    let rng = party.length * 131 + ini.length * 7;
    const rnd = () => (rng = rng * 16807 % 2147483647) / 2147483647;

    async function hitstop(ms) {
      const as = wrap.getAnimations({ subtree: true }).filter(a => a.playState === 'running');
      as.forEach(a => a.pause());
      try { await wait(ms); } finally { as.forEach(a => { try { a.play(); } catch {} }); }
    }
    function slash(x1, y1, x2, y2, c, w = 14, ms = 95) {
      const L = Math.hypot(x2 - x1, y2 - y1), s = document.createElementNS(NS, 'svg');
      s.setAttribute('width', 1600); s.setAttribute('height', 900); s.style.cssText = 'left:0;top:0;overflow:visible';
      s.innerHTML = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w * 2.2}" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L}" opacity=".85"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L}"/>`;
      ov.appendChild(s);
      s.querySelectorAll('line').forEach(l => l.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: Math.max(20, ms / SPD), fill: 'forwards', easing: 'cubic-bezier(.7,0,.3,1)' }));
      an(s, [{ opacity: 1 }, { opacity: 0 }], 220, { d: ms + 30, e: 'ease-in' }).onfinish = () => s.remove();
    }
    function freeze(el) {
      wrap.getAnimations({ subtree: true }).forEach(a => { const tg = a.effect?.target; if (tg && el.contains(tg)) { try { a.commitStyles(); } catch {} a.cancel(); } });
    }
    async function split(el, y1, y2, c) {
      slash(-60, y1 + (y1 - y2) * 60 / 1600, 1660, y2 - (y1 - y2) * 60 / 1600, c, 12, 120);
      flash('#fff', 110, .55); await wait(110); await hitstop(70);
      freeze(el); const B2 = el.cloneNode(true); el.after(B2);
      el.style.clipPath = `polygon(0 0,1600px 0,1600px ${y2}px,0 ${y1}px)`;
      B2.style.clipPath = `polygon(0 ${y1}px,1600px ${y2}px,1600px 900px,0 900px)`;
      an(el, [{ transform: 'none' }, { transform: 'translate(-90px,-560px) rotate(-2.5deg)' }], 340, { e: 'cubic-bezier(.55,0,.85,.35)' });
      an(B2, [{ transform: 'none' }, { transform: 'translate(90px,560px) rotate(2.5deg)' }], 340, { e: 'cubic-bezier(.55,0,.85,.35)' });
      await wait(350); el.remove(); B2.remove();
    }
    function eyeStrip(root, f, i) {
      const c = col(f), y = [170, 520, 300, 610][i % 4], fromL = i % 2 === 0, [ex, ey] = EYE[f] || EYE.sangcheol, S = 1080;
      const s = mk('strip tx', `<img src="assets/ao_shard_${f}.webp" alt="" onerror="this.remove()" style="position:absolute;width:${S}px;height:${S}px;left:${(fromL ? 1000 : 620) - ex * S}px;top:${83 - ey * S}px"><div class="nm" style="${fromL ? 'left:120px' : 'right:120px'}">${ROM(f)}</div>`, `top:${y}px;--c:${c}`);
      root.appendChild(s);
      const A = fromL ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)', Z = fromL ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      an(s, [{ clipPath: A }, { clipPath: 'inset(0 0 0 0)', offset: .3 }, { clipPath: 'inset(0 0 0 0)', offset: .72 }, { clipPath: Z }], 460, { e: 'cubic-bezier(.6,0,.3,1)' }).onfinish = () => s.remove();
      const img = s.querySelector('img'); if (img) an(img, [{ transform: `translateX(${fromL ? -55 : 55}px)` }, { transform: `translateX(${fromL ? 55 : -55}px)` }], 460, { e: 'linear' });
    }

    const FX = {
      brutal(o) { an(o.sl, [{ clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0 -20% 0)' }], 280, { e: 'cubic-bezier(.8,0,.2,1)' }); o.sl.style.clipPath = 'inset(-20% 100% -20% 0)'; const ul = mk('ul'); o.slw.appendChild(ul); an(ul, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 340, { d: 180, e: 'cubic-bezier(.8,0,.2,1)' }); return 400; },
      glitch(o) { o.ch.forEach(c => an(c, [{ opacity: 0, transform: 'translateX(-40px)', textShadow: '-8px 0 #ff2e6e,8px 0 #2ef0ff' }, { opacity: 1, transform: 'translateX(22px) skewX(20deg)', offset: .3 }, { transform: 'translateX(-10px)', offset: .6 }, { opacity: 1, transform: 'none', textShadow: '-8px 0 #ff2e6e00,8px 0 #2ef0ff00' }], 320, { d: (rnd() * 240) | 0, e: 'steps(6,end)' })); return 520; },
      measure(o) { const rl = mk('rl'); o.slw.appendChild(rl); an(rl, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 340, { e: 'cubic-bezier(.7,0,.2,1)' }); o.ch.forEach(c => c.style.opacity = 0); o.ch.forEach((c, i) => an(c, [{ opacity: 0 }, { opacity: 1 }], 1, { d: 180 + i * 26 })); const cr = document.createElement('span'); cr.className = 'caret'; o.lines[o.lines.length - 1].appendChild(cr); loop(cr, [{ opacity: 1 }, { opacity: 0 }], 560, { e: 'steps(1,end)' }); return 180 + o.ch.length * 26; },
      stamp(o) { an(o.sl, [{ opacity: 0, transform: 'scale(3.1) rotate(8deg)' }, { opacity: 1, transform: 'scale(.93)', offset: .7 }, { opacity: 1, transform: 'none' }], 220, { e: 'cubic-bezier(.6,0,.8,.6)' }); window.setTimeout(() => { if (o.sl.isConnected) shake(15); }, 180 / SPD); return 340; },
      twist(o) { o.sl.style.perspective = '700px'; o.ch.forEach((c, i) => an(c, [{ opacity: 0, transform: 'perspective(600px) rotateY(-540deg) rotate(-36deg) scale(.3)' }, { opacity: 1, transform: 'perspective(600px) rotateY(18deg) rotate(4deg) scale(1.06)', offset: .8 }, { opacity: 1, transform: 'none' }], 440, { d: i * 32, e: 'cubic-bezier(.2,.8,.3,1)' })); return 440 + o.ch.length * 32; },
      rise(o) { o.lines.forEach(l => l.style.clipPath = 'inset(-60px -60px 0 -60px)'); o.ch.forEach((c, i) => an(c, [{ transform: 'translateY(120%)' }, { transform: 'translateY(-5%)', offset: .82 }, { transform: 'none' }], 460, { d: i * 42, e: 'cubic-bezier(.4,0,.2,1)' })); return 460 + o.ch.length * 42; },
      ignite(o) { o.ch.forEach((c, i) => an(c, [{ opacity: 0, filter: 'brightness(3) blur(5px)', transform: 'translateY(14px) scaleY(1.3)' }, { opacity: 1, offset: .2 }, { opacity: .2, offset: .36 }, { opacity: 1, filter: 'brightness(1) blur(0)', transform: 'none' }], 440, { d: i * 30, e: 'linear' })); loop(o.sl, [{ filter: 'drop-shadow(0 0 10px #ff7a1a)' }, { filter: 'drop-shadow(0 0 26px #ffb020)' }], 420, { dir: 'alternate' }); return 440 + o.ch.length * 30; },
      entropy(o) { an(o.sl, [{ clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0 -20% 0)' }], 260, { e: 'cubic-bezier(.7,0,.2,1)' }); o.sl.style.clipPath = 'inset(-20% 100% -20% 0)'; return 340; },
      sting(o) { an(o.sl, [{ opacity: 0, transform: 'translate(420px,-260px) skewX(-34deg)' }, { opacity: 1, transform: 'translate(-14px,8px) skewX(6deg)', offset: .7 }, { opacity: 1, transform: 'none' }], 210, { e: 'cubic-bezier(.8,0,.3,1)' }); window.setTimeout(() => { if (!o.sl.isConnected) return; const b = box(o.sl); slash(b.x + b.w + 260, b.y - 160, b.x - 90, b.y + b.h + 60, o.ac, 5, 100); shake(8); }, 130 / SPD); return 300; },
      bubble(o) { o.ch.forEach(c => { const d = (rnd() * 260) | 0; an(c, [{ opacity: 0, transform: 'translateY(90px) scale(.2)' }, { opacity: 1, transform: 'translateY(-12px) scale(1.12)', offset: .6 }, { opacity: 1, transform: 'none' }], 480, { d }); }); return 620; },
      flow(o) { o.ch.forEach((c, i) => an(c, [{ opacity: 0, transform: `translate(-160px,${Math.sin(i * .9) * 44}px) skewX(-28deg)` }, { opacity: 1, transform: 'none' }], 460, { d: i * 26, e: 'cubic-bezier(.2,.9,.3,1)' })); return 460 + o.ch.length * 26; },
      pop(o) { let T = 0; o.ch.forEach(c => { if (!c.textContent.trim()) return; const d = (rnd() * 320) | 0; T = Math.max(T, d + 320); an(c, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.3)', offset: .7 }, { opacity: 1, transform: 'none' }], 320, { d, e: 'ease-out' }); }); return T || 360; },
      facet(o) { o.ch.forEach((c, i) => an(c, [{ opacity: 0, clipPath: 'polygon(35% 20%,70% 45%,45% 95%,45% 95%)', filter: 'brightness(3)' }, { opacity: 1, clipPath: 'polygon(-40% -40%,140% -40%,140% 140%,-40% 140%)', filter: 'brightness(1)' }], 340, { d: i * 28, e: 'cubic-bezier(.3,0,.2,1)' })); const g = mk('glm'); o.slw.appendChild(g); an(g, [{ transform: 'translateX(-120%)' }, { transform: 'translateX(120%)' }], 580, { d: 240, e: 'ease-in-out' }); return 340 + o.ch.length * 28; },
      pump(o) { o.sl.style.transformOrigin = `${o.side === 'L' ? '0' : '100%'} 80%`; an(o.sl, [{ opacity: 0, transform: 'scale(.15)' }, { opacity: 1, transform: 'scale(.52)', offset: .3 }, { transform: 'scale(1.1)', offset: .8 }, { opacity: 1, transform: 'none' }], 560, { e: 'cubic-bezier(.3,1.5,.5,1)' }); return 580; },
      molten(o) { o.ch.forEach((c, i) => an(c, [{ opacity: 0, color: '#fff', filter: 'blur(6px) brightness(2)', transform: 'translateY(-28px) scaleY(1.3)' }, { opacity: 1, color: '#ffae3d', filter: 'blur(0) brightness(1.3)', transform: 'none', offset: .6 }, { opacity: 1, color: o.fill, filter: 'none', transform: 'none' }], 640, { d: i * 32, e: 'ease-out' })); return 520 + o.ch.length * 32; },
      slice(o) { an(o.sl, [{ opacity: 0, transform: 'translateX(-60px)' }, { opacity: 1, transform: 'none' }], 360, { e: 'cubic-bezier(.6,0,.2,1)' }); window.setTimeout(() => { if (!o.sl.isConnected) return; const b = box(o.slw); slash(b.x - 70, b.y + b.h * .62, b.x + b.w + 70, b.y + b.h * .38, o.ac, 6, 90); shake(7); }, 180 / SPD); return 420; },
      dash(o) { const R = o.side === 'R'; for (let k = 0; k < 6; k++) { const l = mk('sp', '', `top:${12 + k * 14}%;${R ? 'right' : 'left'}:${(rnd() * 40) | 0}%;width:${180 + rnd() * 260}px`); o.slw.appendChild(l); an(l, [{ opacity: 0, transform: 'translateX(440px)' }, { opacity: .9, offset: .3 }, { opacity: 0, transform: 'translateX(-520px)' }], 380, { d: k * 32, e: 'ease-out' }); } o.ch.forEach((c, i) => an(c, [{ opacity: 0, transform: 'translateX(620px) skewX(-45deg)', filter: 'blur(10px)' }, { opacity: 1, transform: 'translateX(-20px) skewX(10deg)', filter: 'blur(0)', offset: .72 }, { opacity: 1, transform: 'none' }], 340, { d: i * 18, e: 'cubic-bezier(.2,.8,.2,1)' })); return 340 + o.ch.length * 18; },
      vibrate(o) { o.ch.forEach((c, i) => { const kf = []; for (let k = 0; k <= 10; k++) { const A = 28 * Math.pow(.72, k) * (k % 2 ? 1 : -1); kf.push({ opacity: k === 0 ? 0 : 1, transform: `translateY(${k === 10 ? 0 : A}px)` }); } an(c, kf, 640, { d: i * 20, e: 'linear' }); }); return 640 + o.ch.length * 20; },
      screw(o) { o.ch.forEach((c, i) => an(c, [{ opacity: 0, transform: 'rotate(-480deg) scale(0)' }, { opacity: 1, transform: 'rotate(16deg) scale(1.14)', offset: .76 }, { opacity: 1, transform: 'none' }], 380, { d: i * 34, e: 'cubic-bezier(.3,0,.3,1)' })); return 380 + o.ch.length * 34; },
      mesh(o) { o.ch.forEach((c, i) => an(c, [{ opacity: 0, transform: `translateY(${i % 2 ? 150 : -150}px) rotate(${i % 2 ? 110 : -110}deg)` }, { opacity: 1, transform: 'none' }], 360, { d: i % 2 ? 0 : 55, e: 'cubic-bezier(.3,1.3,.5,1)' })); return 440; },
    };

    try {
      wrap.querySelectorAll('.lb').forEach(b => an(b, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 160, { e: 'cubic-bezier(.7,0,.2,1)' }));
      if (typeof SFX !== 'undefined') SFX.play('allout');

      // ── 1막: 시동(세로 사선 칼선 패널)
      const acc = col(ini);
      const su = mk('lay su', `<div class="lay hatch"></div><div class="lay grid"></div><div class="ruler" style="top:70px"></div><div class="ruler r2" style="bottom:70px"></div><div class="wm">ALL-OUT ATTACK · ALL-OUT ATTACK</div>`, `--a:${acc}`);
      sc.appendChild(su); flash('#fff', 80, .95);
      an(su, [{ clipPath: 'polygon(-10% 0,-10% 0,-30% 100%,-30% 100%)' }, { clipPath: 'polygon(-10% 0,130% 0,110% 100%,-30% 100%)' }], 220, { e: 'cubic-bezier(.7,0,.2,1)' });
      an(su.querySelector('.ruler'), [{ transform: 'translateX(0)' }, { transform: 'translateX(-480px)' }], 2600, { e: 'linear' });
      an(su.querySelector('.r2'), [{ transform: 'scaleY(-1) translateX(-480px)' }, { transform: 'scaleY(-1) translateX(0)' }], 2600, { e: 'linear' });
      an(su.querySelector('.wm'), [{ transform: 'translateX(-120px)' }, { transform: 'translateX(-760px)' }], 2600, { e: 'linear' });
      await wait(120);

      const order = [...party.filter(f => f !== ini).slice(0, 3), ini], n = order.length, s = 70, gap = 14;
      const wts = order.map(f => f === ini ? 2 : 1), tot = wts.reduce((x, y) => x + y, 0), avail = 1600 + 2 * s - gap * (n - 1);
      let a = -s;
      const poly = (a0, b0, e = 0) => `polygon(${a0 + s - e}px 0,${b0 + s + e}px 0,${b0 - s + e}px 900px,${a0 - s - e}px 900px)`;
      const pans = [];
      for (let i = 0; i < n; i++) {
        const f = order[i], b = a + avail * wts[i] / tot, big = f === ini, c = col(f), g = focusFit(f, a, b, s, big ? 1180 : 1000, big), mid = (a + b) / 2;
        const p = mk('lay pn', `<div class="lay rim"></div><div class="lay in"><img src="assets/ao_shard_${f}.webp" alt="" onerror="this.remove()" style="width:${g.S}px;height:${g.S}px;left:${g.left}px;top:${g.top}px;transform-origin:${g.ox}% ${g.oy}%"></div><div class="tag tx" style="left:${Math.max(a + s * .78, 24) + 22}px;top:88px"><b>${ROM(f)}</b><span>${esc((P[f] || P.sangcheol)[0])}</span></div>`, `--c:${c}`);
        su.appendChild(p);
        const rim = p.querySelector('.rim'), inn = p.querySelector('.in'), img = inn.querySelector('img'), tag = p.querySelector('.tag');
        const z = poly(mid, mid); rim.style.clipPath = z; inn.style.clipPath = z; tag.style.opacity = 0;
        an(rim, [{ clipPath: z }, { clipPath: poly(a, b, 5) }], 200, { e: 'cubic-bezier(.2,.9,.2,1)' });
        an(inn, [{ clipPath: z, filter: 'brightness(2.5)' }, { clipPath: poly(a, b), filter: 'brightness(2.5)', offset: .5 }, { clipPath: poly(a, b), filter: 'brightness(1)' }], 300, { e: 'cubic-bezier(.2,.9,.2,1)' });
        const dir = i % 2 ? 1 : -1;
        if (img) { an(img, [{ transform: `translateY(${dir * 64}px) scale(1.18)` }, { transform: 'translateY(0) scale(1.04)' }], 520); pans.push([img, dir]); }
        an(tag, [{ opacity: 0, transform: 'translateX(-36px)' }, { opacity: 1, transform: 'none' }], 240, { d: 110 });
        await wait(big ? 85 : 65); await hitstop(big ? 75 : 30);
        if (big) { flash('#fff', 100, .55); shake(10); }
        a = b + gap;
      }
      const T = mk('tband tx', `<div class="en">ALL-OUT TUNING</div><div class="ko">${chars('총공격!')}</div><div class="rt">PARTY ${String(n).padStart(2, '0')}<br>TARGET ALL DOWN</div>`, `--a:${acc}`);
      su.appendChild(T);
      an(T, [{ transform: 'rotate(-3deg) translateX(1800px)' }, { transform: 'rotate(-3deg) translateX(0)' }], 240, { e: 'cubic-bezier(.2,1,.3,1)' });
      [...T.querySelectorAll('.ko span')].forEach((sp, i) => an(sp, [{ opacity: 0, transform: 'translateX(80px) skewX(-24deg) scale(1.3)' }, { opacity: 1, transform: 'none' }], 210, { d: 90 + i * 42, e: 'cubic-bezier(.2,1.3,.4,1)' }));
      pans.forEach(([img, dir]) => an(img, [{ transform: 'translateY(0) scale(1.04)' }, { transform: `translateY(${-dir * 20}px) scale(1.08)` }], 520, { e: 'linear' }));
      await wait(440);

      // ── 2막: 난타(집중선 · HITS/DAMAGE 카운터 · 임팩트 · 눈매 띠)
      const ao = mk('lay', `<div class="aobg" style="background-image:url('assets/bbg_${bgName}.webp')"></div><div class="lay tintA"></div><div class="speed"></div><div class="lay vig"></div>`, `--a:${acc}`);
      su.before(ao);
      const ring = new Image(); ring.className = 'ring'; ring.src = await tint('assets/ui-fx/fx_seal_outer.webp', acc); ring.style.opacity = 0; ao.appendChild(ring);
      const hud = mk('hud tx', `<small>HITS</small><b>00</b><small style="margin-top:12px">DAMAGE</small><em>0</em>`, `--a:${acc}`);
      const aotag = mk('aotag tx', '<b>ALL-OUT ATTACK</b><i></i>', `--a:${acc}`);
      ao.append(hud, aotag);
      const kinds = party.map(f => (P[f] || P.sangcheol)[1]).map(e => e === 'none' || e === 'navi' ? 'impact' : 'el_' + e);
      const imgs = await Promise.all(party.map((f, i) => tint(`assets/ui-fx/fx_${kinds[i]}.webp`, col(f))));
      await split(su, 560, 330, acc);

      an(ring, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3) rotate(0)' }, { opacity: .6, transform: 'translate(-50%,-50%) scale(1) rotate(160deg)', offset: .2 }, { opacity: .6, transform: 'translate(-50%,-50%) scale(1.12) rotate(540deg)' }], 2200, { e: 'linear' });
      an(ao.querySelector('.speed'), [{ transform: 'rotate(0)' }, { transform: 'rotate(24deg)' }], 2200, { e: 'linear' });
      an(aotag, [{ opacity: 0, transform: 'translateX(-50px)' }, { opacity: 1, transform: 'none' }], 240);
      an(aotag.querySelector('i'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 320, { d: 80 });
      an(hud, [{ opacity: 0, transform: 'translateX(50px)' }, { opacity: 1, transform: 'none' }], 240);

      const hb = hud.querySelector('b'), he = hud.querySelector('em');
      const HITS = 16, STRIP = [2, 6, 10, 13];
      let shown = 0;
      for (let k = 0; k < HITS; k++) {
        const i = k % party.length, f = party[i], c = col(f), ang = rnd() * Math.PI, cx = 800 + (rnd() - .5) * 520, cy = 470 + (rnd() - .5) * 300, len = 760 + rnd() * 400, dx = Math.cos(ang) * len / 2, dy = Math.sin(ang) * len / 2;
        slash(cx - dx, cy - dy, cx + dx, cy + dy, c, 7 + rnd() * 6, 75);
        const im = new Image(); im.className = 'burst'; im.src = imgs[i]; const sz = 190 + rnd() * 220; im.style.cssText = `left:${cx}px;top:${cy}px;width:${sz}px`; ao.appendChild(im);
        an(im, [{ transform: 'translate(-50%,-50%) scale(.25) rotate(0)', opacity: 1 }, { transform: `translate(-50%,-50%) scale(1.35) rotate(${rnd() * 80 - 40}deg)`, opacity: 0 }], 360, { e: 'ease-out' }).onfinish = () => im.remove();
        const stepD = k === HITS - 1 ? Math.max(1, totalDmg - shown) : Math.max(1, Math.round(totalDmg / HITS * (.7 + rnd() * .6)));
        shown = k === HITS - 1 ? totalDmg : Math.min(totalDmg, shown + stepD);
        hb.textContent = String(k + 1).padStart(2, '0');
        he.textContent = shown.toLocaleString('en');
        an(hb, [{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], 110, { e: 'ease-out' });
        if (k % 2 === 0) {
          const w = k % 6 === 0, p = mk('pop tx', `${w ? '<small>WEAK</small>' : ''}<b>${stepD}</b>`, `left:${cx + (rnd() - .5) * 150}px;top:${cy - 48}px;--c:${c}`);
          ao.appendChild(p);
          an(p, [{ transform: 'translate(-50%,-50%) skewX(-10deg) scale(1.85)', opacity: 0 }, { transform: 'translate(-50%,-50%) skewX(-10deg) scale(1)', opacity: 1, offset: .18 }, { transform: 'translate(-50%,-120%) skewX(-10deg) scale(1)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-140%) skewX(-10deg)', opacity: 0 }], 580, { e: 'ease-out' }).onfinish = () => p.remove();
        }
        if (k % 5 === 4) { impact(); shake(13); if (typeof SFX !== 'undefined') SFX.play('weak'); }
        else if (k % 3 === 0 && typeof SFX !== 'undefined') SFX.play('hit2');
        const si = STRIP.indexOf(k); if (si >= 0 && party[si]) eyeStrip(ao, party[si], si);
        await wait(68 - 30 * (k / HITS));
      }
      const fin = new Image(); fin.className = 'burst'; fin.src = await tint('assets/ui-fx/fx_finisher.webp', '#fff2c8'); fin.style.cssText = 'left:800px;top:470px;width:620px'; ov.appendChild(fin);
      an(fin, [{ transform: 'translate(-50%,-50%) scale(.2) rotate(0)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.5) rotate(18deg)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,-50%) scale(3.1) rotate(24deg)', opacity: 0 }], 460, { e: 'cubic-bezier(.3,0,.5,1)' }).onfinish = () => fin.remove();
      await hitstop(110);

      if (!killAll) {
        await wait(160);
        clear();
        return { finishedPoster: false };
      }

      // ── 3막: 시동자 피니쉬 포스터(적 전멸 시) → 리설트 직결
      const th = TH[ini] || TH.sangcheol, side = LEFTCHAR.has(ini) ? 'R' : 'L';
      const finRoot = mk('lay fin', `<img class="poster" src="assets/ao_finish_${ini}.webp" alt="" onerror="this.remove()"><div class="lay shade ${side}"></div>`);
      try { await Promise.race([document.fonts.load(`80px ${th.f.split(',')[0]}`), new Promise(r => window.setTimeout(r, 120))]); } catch {}
      const wm = mk('wmn', ROM(ini), `${side === 'L' ? 'left:40px' : 'right:40px'};font-family:${th.f}`);
      const lines = th.l.map(l => `<span class="ln">${[...l].map(c => `<span class="ch">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</span>`).join('');
      const pInfo = P[ini] || P.sangcheol;
      const sBox = mk('slo tx ' + side, `<div class="lab"><i></i><b>FINISHING TOUCH</b></div><div class="slw" style="transform:rotate(${th.rot || 0}deg) skewX(${th.skew || 0}deg)"><span class="sl" style="font-family:${th.f};font-size:${th.fs}px;${th.sl}">${lines}</span></div><div class="fm">${th.fm}</div><div class="who"><b>${esc(pInfo[0])}</b><small>${esc(pInfo[2])}</small></div>`, `--ac:${th.ac};--o:${side === 'L' ? '0' : '100%'}`);
      finRoot.append(wm, sBox);
      const o = { sl: sBox.querySelector('.sl'), slw: sBox.querySelector('.slw'), lines: [...sBox.querySelectorAll('.ln')], ch: [...sBox.querySelectorAll('.ch')], ac: th.ac, side, fill: th.fill || '#fff' };
      const lab = sBox.querySelector('.lab'), fm = sBox.querySelector('.fm'), who = sBox.querySelector('.who');
      [lab, fm, who, wm].forEach(k => k.style.opacity = 0);
      const po = finRoot.querySelector('.poster'), dir = side === 'R' ? -1 : 1;
      ao.before(finRoot);
      o.lines.forEach(l => { const w = l.scrollWidth; if (w > 560) l.style.fontSize = (th.fs * 560 / w) + 'px'; });
      o.slw.style.visibility = 'hidden';
      await load(`assets/ao_finish_${ini}.webp`);
      const spProm = split(ao, 742, 178, th.ac);
      if (po) an(po, [{ transform: `scale(1.18) translateX(${dir * 46}px)` }, { transform: 'scale(1.03)' }], 700, { d: 180 });
      if (typeof SFX !== 'undefined') SFX.play('victory');
      await spProm;

      an(lab, [{ opacity: 0 }, { opacity: 1 }], 160);
      an(lab.querySelector('i'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 300, { e: 'cubic-bezier(.7,0,.2,1)' });
      await wait(90);
      o.slw.style.visibility = ''; rng = ini.length * 31 + 7;
      const fxMs = (FX[th.fx] || FX.brutal)(o);
      await wait(Math.min(fxMs, 560), true);
      an(fm, [{ opacity: 0, transform: `translateX(${dir * -36}px)` }, { opacity: 1, transform: 'none' }], 240);
      an(who, [{ opacity: 0, transform: `translateX(${dir * -44}px)` }, { opacity: 1, transform: 'none' }], 240, { d: 110 });
      an(wm, [{ opacity: 0, transform: `translateX(${dir * -140}px)` }, { opacity: 1, transform: `translateX(${dir * -30}px)`, offset: .2 }, { opacity: 1, transform: `translateX(${dir * 50}px)` }], 2200, { e: 'linear' });
      if (po) an(po, [{ transform: 'scale(1.03)' }, { transform: 'scale(1.07)' }], 2200, { e: 'linear' });
      await wait(1150, true);
      return { finishedPoster: true };
    } catch (e) {
      if (e !== 'stop') console.warn('AllOut:', e);
      clear();
      return { finishedPoster: false };
    }
  }

  // 피니쉬 포스터를 유지한 채 Result.show 사선 쓸기가 덮도록 한 뒤 걷어낸다
  function handoffResult(fn) {
    try { fn?.(); } finally {
      const el = activeEl;
      if (el) { el.style.pointerEvents = 'none'; window.setTimeout(() => { if (el.isConnected) el.remove(); if (activeEl === el) activeEl = null; }, 520); }
    }
  }

  function clear() {
    tok++; skipWait = null;
    if (activeEl) { try { activeEl.getAnimations({ subtree: true }).forEach(a => a.cancel()); activeEl.remove(); } catch {} activeEl = null; }
  }

  return { play, handoffResult, clear, skip: () => { if (skipWait) { skipWait(); return true; } return false; } };
})();

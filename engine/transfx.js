// 연출 층 — 전투 진입·보스 등장 (docs/연출-에셋-설계.md §4 A, 2026.12.04)
//  TransFX.shatter(el, {boss})  필드 화면(#rpgCv)을 찍어 속성 균열 빛(assets/ui-fx/tr_crack_<속성>)을 번쩍인 뒤,
//                               속성마다 다른 무늬(방사·격자·물결·바람결)로 조각내 흩날린다. 조각이 날아가는 동안
//                               밑에서 전투 화면이 드러난다(Battle.start가 부른 뒤 바로 전투 화면을 짓는다).
//                               필드가 안 보이면(VN 문제 등) 균열 빛만 번쩍인다.
//  TransFX.bossPlate(host, {name, sub, el})  보스 이름판(assets/ui-deco/bn_plate): 가운데서 양쪽으로 열리며 이름이 새겨지고,
//                               발밑 기운(fx_boss_aura)이 속성 색으로 솟는다. Promise — 다 보이고 나면 풀린다.
//  ── 율령 결전(§4 C) ──
//  TransFX.armor(host, x, y, {el, size})  부위 파괴: 갑주 파편(assets/ui-fx/shards/as_<n>, tools/fx_split.py로 낱개로 자른 것)이
//                               (x, y)에서 터져 돌며 떨어지고, 속성 빛 테두리가 번쩍인다.
//  TransFX.pillar(host, x, y, {el, h})  핵 드러남: 핵 자리 밑에서 빛기둥(fx_core_pillar)이 속성 색으로 솟는다.
//  TransFX.seal(host, {el, sfx}) 계약: 마법진 세 겹(fx_seal_outer·inner·sigil)이 서로 반대로 돌며 좁혀 들어와
//                               가운데 인장에서 한 번 번쩍한다. Promise — 번쩍임까지 끝나면 풀린다.
//  ── 승리·레벨업·모험가 랭크(§4 E) ──
//  TransFX.victory(host, {title, sub, ms})  (화면 전체 위 — 결과 창에 가리지 않게) 승리 리본(assets/ui-deco/vc_ribbon)이 가운데서 양쪽으로 펼쳐지고 승리 문장(vc_crest)이
//                               그 위에 내려앉는다. 글자는 Cinzel. Promise — ms(기본 1400) 뒤 풀린다.
//  TransFX.levelUp(host, [속성…])  레벨업한 인물마다 빛 줄기(fx_levelup_rise)가 그 속성 색으로 LEVEL UP 배너 뒤에 솟는다(상철은 null = 시안).
//  TransFX.rankSeal(host, {rank, from})  모험가 랭크가 오르면 빈 인장(vc_rank_seal)이 찍히듯 내려오고 랭크 글자(F~S)가 새겨진다. Promise.
//  ── 율령의 힘 · 길 열림(§4 F) ──
//  TransFX.power({kind, el, name, desc, key, icon})  힘을 얻을 때: 힘 종류 문장(pw_sigil_<clear·move·sense>)이 율령 속성 색으로 화면 가운데
//                               떠오르며 고리가 퍼지고 이름이 새겨진다. Promise — 다 보이고 잠시 뒤(또는 누르면) 풀린다.
//  TransFX.gateBreak(rect, {el})  방해물이 무너질 때: 화면 좌표 rect({left,top,width,height})에 빛 균열(fx_gate_crack)이 위아래로 번지고 번쩍.
//  ── 자주 보는 작은 것(§4 G) ──
//  TransFX.portal({el})  포탈 이동: 소용돌이(fx_portal_swirl)가 돌며 커져 화면을 덮는다. Promise — 다 덮이면 풀리고,
//                               그 값의 out()을 부르면(맵을 바꾼 뒤) 더 커지며 걷힌다.
//  TransFX.saveRing(host, {color})  저장: 데이터 눈금 고리(fx_save_ring)가 host(폰 화면) 가운데서 돌며 「SAVED」.
//  그림이 없으면 조용히 건너뛴다. 전투 연출 속도(records.battleSpeed)를 따른다.
const TransFX = (() => {
  const FX = 'assets/ui-fx/', DECO = 'assets/ui-deco/';
  const EL = ['rul', 'steel', 'fire', 'water', 'wind', 'thunder', 'crystal', 'forge'];
  const imgs = {};
  const img = src => imgs[src] || (imgs[src] = Object.assign(new Image(), { src }));
  const preload = () => { EL.forEach(e => img(FX + 'tr_crack_' + e + '.webp')); img(FX + 'fx_boss_aura.webp'); img(DECO + 'bn_plate.webp'); };
  const preloadWin = () => { ['vc_ribbon', 'vc_crest', 'vc_rank_seal'].forEach(n => img(DECO + n + '.webp')); img(FX + 'fx_levelup_rise.webp'); };
  const preloadDuel = () => { for (let i = 0; i < 30; i++) img(FX + 'shards/as_' + i + '.webp'); ['fx_core_pillar', 'fx_seal_outer', 'fx_seal_inner', 'fx_seal_sigil'].forEach(n => img(FX + n + '.webp')); };
  const spd = () => (typeof records !== 'undefined' && records.battleSpeed) || 1;
  const elOf = id => (typeof Elements !== 'undefined' ? Elements.get(id) : null) || { color: '#bff4ff', glow: '#4fd8ff' };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ── 조각 무늬: 꼭짓점 격자(I+1 × J+1)를 속성마다 다르게 휘게 만들고 네모 칸 = 조각
  function lattice(el, W, H, cx, cy) {
    const pts = [];
    const polar = (I, J, ox, oy, rMax, jit, r0 = 0) => {
      const a0 = rnd(0, Math.PI * 2), angs = [];
      for (let j = 0; j < J; j++) angs.push(a0 + (j + rnd(-jit, jit)) * Math.PI * 2 / J);
      angs.push(angs[0] + Math.PI * 2);
      for (let i = 0; i <= I; i++) {
        const row = [];
        for (let j = 0; j <= J; j++) {
          const t = i / I, r = i ? r0 + (rMax - r0) * Math.pow(t, 1.25) * (1 + rnd(-jit, jit) * .5) : r0;
          row.push([ox + Math.cos(angs[j]) * r, oy + Math.sin(angs[j]) * r]);
        }
        pts.push(row);
      }
      return pts;
    };
    const grid = (I, J, jit, wave = 0, waveK = 0) => {
      for (let i = 0; i <= I; i++) {
        const row = [];
        for (let j = 0; j <= J; j++) {
          const edgeY = i === 0 || i === I, edgeX = j === 0 || j === J;
          let x = j / J * W + (edgeX ? 0 : rnd(-jit, jit) * W / J), y = i / I * H + (edgeY ? 0 : rnd(-jit, jit) * H / I);
          if (wave && !edgeY) y += Math.sin(x / W * Math.PI * waveK + i) * wave;
          row.push([x, y]);
        }
        pts.push(row);
      }
      return pts;
    };
    const R = Math.hypot(W, H) * .75;
    switch (el) {
      case 'rul': return grid(5, 8, .04);                         // 눈금 — 반듯한 격자
      case 'steel': return grid(4, 6, .12);                       // 금속판 이음매
      case 'water': return polar(7, 6, W / 2, H * 1.35, R * 1.6, .25, H * .25);   // 화면 아래 중심의 물결 동심원
      case 'wind': return grid(6, 5, .18, H * .05, 3);            // 바람결 — 휘어진 띠
      case 'crystal': return polar(4, 11, cx, cy, R, .45);        // 결정 — 들쭉날쭉한 방사
      case 'thunder': return polar(4, 9, cx, cy, R, .35);
      case 'forge': return polar(3, 14, cx, cy, R, .2);           // 망치 — 촘촘한 방사
      default: return polar(4, 12, cx, cy, R, .3);                // 불 — 방사 균열
    }
  }
  function pieces(el, W, H, cx, cy) {
    const L = lattice(el, W, H, cx, cy), out = [];
    for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < L[i].length - 1; j++) {
      const poly = [L[i][j], L[i][j + 1], L[i + 1][j + 1], L[i + 1][j]];
      const mx = poly.reduce((s, p) => s + p[0], 0) / 4, my = poly.reduce((s, p) => s + p[1], 0) / 4;
      if (mx < -W * .3 || mx > W * 1.3 || my < -H * .3 || my > H * 1.3) continue;   // 화면 밖 조각은 버림
      const dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1;
      const sp = rnd(.5, 1.1) * (el === 'water' || el === 'wind' ? .7 : 1);
      out.push({ poly, mx, my, vx: dx / d * sp * rnd(.6, 1.2) + (el === 'wind' ? .9 : 0), vy: dy / d * sp * rnd(.6, 1.2) - rnd(.1, .4),
        va: rnd(-1, 1) * .004, delay: Math.min(140, d / Math.hypot(W, H) * 220) });
    }
    return out;
  }

  // 검은 바탕 빛 그림을 속성 색으로 물들인 사본(빛은 'lighter'로 얹는다)
  function tinted(im, color) {
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function shatter(el, o = {}) {
    if (o.off || document.querySelector('.tfx-shatter')) return;
    const src = document.getElementById('rpgCv');
    const shown = src && src.offsetParent !== null && src.width > 0;
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    const cv = document.createElement('canvas'); cv.className = 'tfx-shatter'; cv.width = W * dpr; cv.height = H * dpr;
    document.body.appendChild(cv);
    const x = cv.getContext('2d'); x.scale(dpr, dpr);
    let snap = null;
    if (shown) { snap = document.createElement('canvas'); snap.width = W * dpr; snap.height = H * dpr; const r = src.getBoundingClientRect(); snap.getContext('2d').drawImage(src, r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr); }
    const e = elOf(el), crack = img(FX + 'tr_crack_' + (EL.includes(el) ? el : 'rul') + '.webp');
    const glow = crack.complete && crack.naturalWidth ? tinted(crack, e.glow) : null;
    const cx = W * rnd(.42, .58), cy = H * rnd(.4, .56), ps = snap ? pieces(el, W, H, cx, cy) : [];
    const k = spd(), T1 = 230 * k, T2 = T1 + 900 * k, t0 = performance.now();
    const cover = (fx, a) => {   // 화면 크기에 맞춰 균열 빛을 깐다(가운데를 충격점에)
      const s = Math.max(W / fx.width, H / fx.height) * (1.25 - .15 * Math.min(1, a));
      x.drawImage(fx, cx - fx.width * s / 2, cy - fx.height * s / 2, fx.width * s, fx.height * s);
    };
    const frame = now => {
      const t = now - t0;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      if (t < T1) {                           // 1) 멈춘 화면 위로 균열 빛이 번진다
        const a = t / T1;
        if (snap) x.drawImage(snap, 0, 0, W, H); else { x.fillStyle = `rgba(4,8,16,${.6 * a})`; x.fillRect(0, 0, W, H); }
        if (glow) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, a * 1.6); cover(glow, a); x.globalAlpha = Math.min(.55, a); cover(crack, a); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
        x.fillStyle = `rgba(255,255,255,${Math.max(0, a - .75) * 2.4})`; x.fillRect(0, 0, W, H);
      } else {                                // 2) 조각이 흩날리고 밑에서 전투 화면이 드러난다
        const u = t - T1, a = Math.min(1, u / (T2 - T1));
        if (u < 90 * k) { x.fillStyle = `rgba(255,255,255,${.6 * (1 - u / (90 * k))})`; x.fillRect(0, 0, W, H); }
        for (const p of ps) {
          const v = Math.max(0, u - p.delay * k) / k;
          const ox = p.vx * v * 1.1, oy = p.vy * v * 1.1 + .0011 * v * v, rot = p.va * v, fade = Math.max(0, 1 - Math.max(0, v - 420) / 420);
          if (fade <= 0) continue;
          x.save(); x.globalAlpha = fade;
          x.translate(p.mx + ox, p.my + oy); x.rotate(rot); x.scale(1 - .25 * a, 1 - .25 * a); x.translate(-p.mx, -p.my);
          x.beginPath(); p.poly.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath();
          x.save(); x.clip(); x.drawImage(snap, 0, 0, W, H); x.restore();
          x.strokeStyle = e.glow; x.lineWidth = 2; x.shadowColor = e.glow; x.shadowBlur = 10; x.globalAlpha = fade * (1 - a * .6); x.stroke();
          x.restore();
        }
        if (glow) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.max(0, 1 - u / (320 * k)); cover(glow, 1); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
        if (!snap) { x.fillStyle = `rgba(4,8,16,${.6 * (1 - a)})`; x.fillRect(0, 0, W, H); }
      }
      if (t < T2) requestAnimationFrame(frame); else cv.remove();
    };
    requestAnimationFrame(frame);
    return T1;   // 전투 화면의 첫 배너를 이만큼 늦추면 깨짐과 겹치지 않는다
  }

  function bossPlate(host, o = {}) {
    return new Promise(done => {
      const plate = img(DECO + 'bn_plate.webp');
      if (!host || !(plate.complete && plate.naturalWidth)) return done(false);
      const e = elOf(o.el), k = spd();
      const d = document.createElement('div'); d.className = 'tfx-boss';
      d.style.cssText = `--el:${e.color};--elg:${e.glow};--k:${k}`;
      d.innerHTML = `<div class="tfx-aura"><i></i><img src="${FX}fx_boss_aura.webp" alt=""></div>
        <div class="tfx-plate"><img src="${DECO}bn_plate.webp" alt=""><div class="tfx-name"><small>${esc(o.sub || 'BOSS BATTLE')}</small><b>${esc(o.name || '')}</b></div></div>`;
      // 기운은 보스 발밑에서(전투 화면의 몬스터 그림 자리), 이름판은 화면 아래쪽 3분의 1에
      const mon = document.querySelector('.bx-foe .bx-mon'), r = mon && mon.getBoundingClientRect();
      if (r && r.width) { const a = d.querySelector('.tfx-aura'); a.style.left = (r.left + r.width / 2) + 'px'; a.style.bottom = (innerHeight - r.bottom + r.height * .04) + 'px'; a.style.width = Math.max(r.width * 1.5, r.height * 1.1) + 'px'; }
      host.appendChild(d);
      setTimeout(() => d.classList.add('out'), 1900 * k);
      setTimeout(() => { d.remove(); done(true); }, 2350 * k);
    });
  }
  // ── 속성 타격 궤적(§4 B): 몬스터를 꿰뚫는 한 줄기를 왼쪽 아래부터 긋듯 드러내고, 속성 입자를 흩뿌린다.
  //  host = 전투 효과 층(#bxFx), (x, y) = 몬스터 가운데, size = 몬스터 폭. 이어서 battle.js가 기존 터짐(fx_el_<속성>)을 얹는다.
  const PART = {   // 속성마다 입자: 모양·수·빠르기·중력
    rul: { k: 'tick', n: 16, v: 4, g: 0 }, steel: { k: 'shard', n: 14, v: 7, g: .18 }, fire: { k: 'ember', n: 26, v: 5, g: -.06 },
    water: { k: 'drop', n: 22, v: 6, g: .25 }, wind: { k: 'streak', n: 18, v: 9, g: 0 }, thunder: { k: 'arc', n: 7, v: 0, g: 0 },
    crystal: { k: 'shard', n: 18, v: 6, g: .12 }, forge: { k: 'spark', n: 30, v: 9, g: .22 } };
  function strike(host, x, y, el, o = {}) {
    if (!host || typeof UIArt === 'undefined') return;
    const e = elOf(el), k = spd(), size = Math.max(260, (o.size || 300) * 2.4), id = 'fx_el_' + (EL.includes(el) ? el : 'rul') + '_trail';
    UIArt.tinted(id).then(src => {
      if (!src || !host.isConnected) return;
      const im = document.createElement('img'); im.className = 'tfx-trail'; im.src = src; im.alt = '';
      im.style.cssText = `left:${x}px;top:${y}px;width:${size}px;--rot:${rnd(-14, 10).toFixed(1)}deg;--ms:${Math.round(520 * k)}ms`;
      host.appendChild(im); setTimeout(() => im.remove(), 560 * k);
    });
    // 입자
    const P = PART[el] || PART.rul, cv = document.createElement('canvas'), W = size * 1.2, H = size * 1.2, dpr = Math.min(2, devicePixelRatio || 1);
    cv.className = 'tfx-parts'; cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = `left:${x - W / 2}px;top:${y - H / 2}px;width:${W}px;height:${H}px`;
    host.appendChild(cv);
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const ps = Array.from({ length: Math.round(P.n * (o.weak ? 1.5 : 1)) }, () => { const a = rnd(0, Math.PI * 2), v = P.v * rnd(.4, 1.2);
      return { x: W / 2 + rnd(-8, 8), y: H / 2 + rnd(-8, 8), vx: Math.cos(a) * v, vy: Math.sin(a) * v - (P.k === 'ember' ? 1.5 : 0), a, s: rnd(2, 6), life: rnd(.6, 1) }; });
    const t0 = performance.now(), dur = 620 * k, delay = 90 * k;
    const draw = now => {
      const t = now - t0 - delay; c.clearRect(0, 0, W, H);
      if (t > 0) {
        const u = t / dur; c.globalCompositeOperation = 'lighter';
        for (const p of ps) {
          const f = Math.max(0, 1 - u / p.life); if (!f) continue;
          const st = t / (16 * k); const px = p.x + p.vx * st, py = p.y + p.vy * st + P.g * st * st * .5;
          c.globalAlpha = f; c.strokeStyle = c.fillStyle = f > .7 ? '#ffffff' : e.glow; c.shadowColor = e.glow; c.shadowBlur = 8; c.lineWidth = 2;
          c.beginPath();
          if (P.k === 'tick') { c.moveTo(px - 5 * Math.cos(p.a + 1.57), py - 5 * Math.sin(p.a + 1.57)); c.lineTo(px + 5 * Math.cos(p.a + 1.57), py + 5 * Math.sin(p.a + 1.57)); c.stroke(); }
          else if (P.k === 'shard') { c.moveTo(px, py - p.s); c.lineTo(px + p.s * .6, py); c.lineTo(px, py + p.s); c.lineTo(px - p.s * .6, py); c.closePath(); c.fill(); }
          else if (P.k === 'drop') { c.arc(px, py, p.s * .55, 0, 6.3); c.fill(); }
          else if (P.k === 'streak') { c.moveTo(px, py); c.lineTo(px - p.vx * 4, py - p.vy * 4); c.stroke(); }
          else if (P.k === 'arc') { let ax = W / 2, ay = H / 2; c.moveTo(ax, ay); for (let i = 1; i <= 5; i++) { ax += Math.cos(p.a) * W * .07 * (1 + u) + rnd(-10, 10); ay += Math.sin(p.a) * H * .07 * (1 + u) + rnd(-10, 10); c.lineTo(ax, ay); } c.stroke(); }
          else if (P.k === 'spark') { c.moveTo(px, py); c.lineTo(px - p.vx * 1.6, py - p.vy * 1.6); c.stroke(); }
          else { c.arc(px, py, p.s * .45 * f + .5, 0, 6.3); c.fill(); }   // ember
        }
      }
      if (t < dur) requestAnimationFrame(draw); else cv.remove();
    };
    requestAnimationFrame(draw);
  }
  // ── 율령 결전 ──
  // 파편 낱개 크기(원본 1344×768에서 자른 px) — tools/fx_split.py 결과, as_<번호>.webp
  const SHARD = [[139,171],[131,130],[114,142],[134,126],[129,115],[122,133],[125,121],[120,95],[97,132],[113,114],[97,105],[114,91],[101,88],[120,104],[104,117],[91,83],[66,115],[93,83],[93,102],[135,85],[79,108],[107,72],[85,94],[92,70],[76,89],[78,94],[102,112],[72,107],[95,116],[102,85]];
  function armor(host, x, y, o = {}) {
    if (!host) return;
    const e = elOf(o.el), k = spd(), sc = (o.size || 260) / 420, n = o.n || 14;
    const box = document.createElement('div'); box.className = 'tfx-armor'; box.style.cssText = `left:${x}px;top:${y}px;--elg:${e.glow}`;
    const pick = SHARD.map((_, i) => i).sort(() => Math.random() - .5).slice(0, n);
    box.innerHTML = `<b class="tfx-armor-flash"></b>` + pick.map(i => { const [w, h] = SHARD[i], a = rnd(-Math.PI * .95, -Math.PI * .05) + (Math.random() < .25 ? Math.PI : 0), d = rnd(120, 340) * sc * 1.6;
      return `<img src="${FX}shards/as_${i}.webp" alt="" style="width:${(w * sc).toFixed(0)}px;height:${(h * sc).toFixed(0)}px;--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d * .8).toFixed(0)}px;--fall:${rnd(160, 320).toFixed(0)}px;--r:${rnd(-540, 540).toFixed(0)}deg;--d:${rnd(0, 70).toFixed(0)}ms">`; }).join('');
    box.style.setProperty('--k', k); host.appendChild(box); setTimeout(() => box.remove(), 1500 * k);
  }
  function pillar(host, x, y, o = {}) {
    if (!host) return;
    const e = elOf(o.el), k = spd(), h = o.h || 520;
    const d = document.createElement('div'); d.className = 'tfx-pillar'; d.style.cssText = `left:${x}px;top:${y}px;height:${h}px;--elg:${e.glow};--k:${k}`;
    d.innerHTML = `<i></i><img src="${FX}fx_core_pillar.webp" alt="">`; host.appendChild(d); setTimeout(() => d.remove(), 1700 * k);
  }
  function seal(host, o = {}) {
    return new Promise(ok => {
      host = host || document.body; const e = elOf(o.el), k = spd();
      const d = document.createElement('div'); d.className = 'tfx-seal'; d.style.cssText = `--elg:${e.glow};--el:${e.color};--k:${k}`;
      d.innerHTML = ['outer', 'inner', 'sigil'].map(n => `<div class="tfx-ring ${n}"><i style="-webkit-mask-image:url(${FX}fx_seal_${n}.webp);mask-image:url(${FX}fx_seal_${n}.webp)"></i><img src="${FX}fx_seal_${n}.webp" alt=""></div>`).join('') + '<b class="tfx-seal-flash"></b>';
      host.appendChild(d); if (o.sfx && typeof SFX !== 'undefined') SFX.play(o.sfx);
      setTimeout(ok, 1900 * k); setTimeout(() => d.remove(), 2500 * k);
    });
  }
  // ── 승리(§4 E)
  function victory(host, o = {}) {
    return new Promise(ok => {
      if (!host) return ok();
      const k = spd(), ms = (o.ms || 1400) * k;
      const d = document.createElement('div'); d.className = 'tfx-vic' + (o.noch ? ' noch' : ''); d.style.setProperty('--k', k);
      d.innerHTML = `<div class="tfx-vic-box"><img class="rb" src="${DECO}vc_ribbon.webp" alt=""><b class="tt">${esc(o.title || 'VICTORY')}</b>
        <div class="cr"><img src="${DECO}vc_crest.webp" alt=""><i>${o.noch ? '✧' : '✦'}</i></div>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div>`;
      host.appendChild(d);
      setTimeout(() => { d.classList.add('out'); ok(); }, ms); setTimeout(() => d.remove(), ms + 400 * k);
    });
  }
  // 레벨업: 오른 인물마다 빛 줄기 하나를 LEVEL UP 배너 뒤로 나란히 세운다(파티 HUD는 화면 맨 위라 거기서 솟으면 잘린다)
  function levelUp(host, els = [], o = {}) {
    if (!host || !els.length) return;
    const k = spd(), n = els.length, H = host.clientHeight, w = Math.min(240, host.clientWidth * .7 / n), h = H * .78;
    els.forEach((el, i) => {
      const e = elOf(el), d = document.createElement('div'); d.className = 'tfx-rise';
      d.style.cssText = `left:calc(50% + ${((i - (n - 1) / 2) * w * .8 - w / 2).toFixed(0)}px);top:${(H * .5 + 70 - h).toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;--elg:${e.glow};--k:${k};--d:${i * 110}ms`;
      d.innerHTML = `<i></i><img src="${FX}fx_levelup_rise.webp" alt="">`; host.appendChild(d); setTimeout(() => d.remove(), (1900 + i * 110) * k);
    });
  }
  function rankSeal(host, o = {}) {
    return new Promise(ok => {
      host = host || document.body; const k = spd();
      const d = document.createElement('div'); d.className = 'tfx-rank'; d.style.setProperty('--k', k);
      d.innerHTML = `<div class="tfx-rank-box"><small>RANK UP</small><div class="sl"><img src="${DECO}vc_rank_seal.webp" alt=""><b>${esc(o.rank || '')}</b></div>
        <em>모험가 랭크 ${o.from ? esc(o.from) + ' → ' : ''}${esc(o.rank || '')}</em></div>`;
      host.appendChild(d);
      setTimeout(() => { if (typeof SFX !== 'undefined') { SFX.play('thud'); SFX.play('stamp'); } d.classList.add('hit'); }, 300 * k);
      setTimeout(() => { d.classList.add('out'); ok(); }, 2300 * k); setTimeout(() => d.remove(), 2700 * k);
    });
  }
  // ── 율령의 힘(§4 F)
  function power(o = {}) {
    return new Promise(ok => {
      const e = elOf(o.el), k = spd(), kind = ['clear', 'move', 'sense'].includes(o.kind) ? o.kind : 'clear', src = `${FX}pw_sigil_${kind}.webp`;
      const d = document.createElement('div'); d.className = 'tfx-pow'; d.style.cssText = `--el:${e.color};--elg:${e.glow};--k:${k}`;
      d.innerHTML = `<div class="tfx-pow-sg"><b class="ring"></b><b class="ring r2"></b><i style="-webkit-mask-image:url(${src});mask-image:url(${src})"></i><img src="${src}" alt=""></div>
        <div class="tfx-pow-tx"><small>LAW POWER · 율령의 힘</small><b>${o.icon ? `<em>${esc(o.icon)}</em>` : ''}${esc(o.name || '')}</b>${o.desc ? `<p>${esc(o.desc)}</p>` : ''}${o.key ? `<kbd>${esc(o.key)}</kbd>` : ''}</div>`;
      document.body.appendChild(d); if (typeof SFX !== 'undefined') { SFX.play('victory'); }
      let done = false; const close = () => { if (done) return; done = true; d.classList.add('out'); setTimeout(() => d.remove(), 450 * k); ok(); };
      const t = setTimeout(close, 3200 * k); d.addEventListener('click', () => { clearTimeout(t); close(); });
    });
  }
  // 방해물 균열은 필드에서 갑자기 쓰이니 미리 받아 둔다
  if (typeof Image !== 'undefined') setTimeout(() => { new Image().src = `${FX}fx_gate_crack.webp`; }, 2000);
  function gateBreak(rect, o = {}) {
    return new Promise(ok => {
      if (!rect) return ok();
      const e = elOf(o.el), k = spd(), h = rect.height * 1.5, w = Math.max(rect.width * 1.6, h * .42);
      const d = document.createElement('div'); d.className = 'tfx-gate';
      d.style.cssText = `left:${rect.left + rect.width / 2 - w / 2}px;top:${rect.top + rect.height / 2 - h / 2}px;width:${w}px;height:${h}px;--el:${e.color};--elg:${e.glow};--k:${k}`;
      d.innerHTML = `<i style="-webkit-mask-image:url(${FX}fx_gate_crack.webp);mask-image:url(${FX}fx_gate_crack.webp)"></i><img src="${FX}fx_gate_crack.webp" alt=""><b></b>`;
      document.body.appendChild(d); setTimeout(ok, 620 * k); setTimeout(() => d.remove(), 1200 * k);
    });
  }
  // ── 포탈 이동 · 저장 고리(§4 G)
  function portal(o = {}) {
    return new Promise(ok => {
      const e = elOf(o.el), k = spd(), src = `${FX}fx_portal_swirl.webp`;
      const d = document.createElement('div'); d.className = 'tfx-portal'; d.style.cssText = `--elg:${e.glow};--el:${e.color};--k:${k}`;
      d.innerHTML = `<div class="sw"><i style="-webkit-mask-image:url(${src});mask-image:url(${src})"></i><img src="${src}" alt=""></div><b></b>`;
      document.body.appendChild(d);
      const out = () => { d.classList.add('out'); setTimeout(() => d.remove(), 650 * k); };
      setTimeout(() => ok({ out }), 640 * k);
      setTimeout(() => { if (d.isConnected && !d.classList.contains('out')) out(); }, 6000);   // 부르는 쪽이 잊어도 걷힌다
    });
  }
  function saveRing(host, o = {}) {
    if (!host) return;
    const k = spd(), src = `${FX}fx_save_ring.webp`;
    host.querySelector('.tfx-save')?.remove();
    const d = document.createElement('div'); d.className = 'tfx-save'; d.style.cssText = `--c:${o.color || '#ffd36a'};--k:${k}`;
    d.innerHTML = `<div class="rg"><i style="-webkit-mask-image:url(${src});mask-image:url(${src})"></i><i class="r2" style="-webkit-mask-image:url(${src});mask-image:url(${src})"></i></div><b>SAVED</b>`;
    host.appendChild(d); setTimeout(() => d.remove(), 1500 * k);
  }
  // ── 하루 시간대·날짜 전환 캘린더 아이캐치(P-3a · 페르소나 오마쥬 태엽 달력 슬라이드)
  const WDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  function daySlide(o = {}) {
    return new Promise(ok => {
      if (typeof document === 'undefined') return ok();
      document.querySelectorAll('.tfx-day').forEach(x => x.remove());
      const k = spd(), d0 = o.fromDay || 1, d1 = o.toDay || d0, s0 = o.fromSlot || '낮', s1 = o.toSlot || '낮';
      const newDay = d1 !== d0, dusk = !newDay && s1 === '저녁', ring = `${FX}fx_save_ring.webp`;
      const cells = [-2, -1, 0, 1, 2].map(off => {
        const n = (newDay ? d0 : d1) + off;
        return n < 1 ? `<span class="c empty"></span>`
          : `<span class="c${n === d0 ? ' prev' : ''}${n === d1 ? ' cur' : ''}"><small>${WDAYS[(n - 1) % 7]}</small><b>${String(n).padStart(2, '0')}</b></span>`;
      }).join('');
      const el = document.createElement('div');
      el.className = `tfx-day${newDay ? ' newday' : ''}${dusk ? ' dusk' : ''}`;
      el.style.setProperty('--k', k);
      el.innerHTML = `<div class="tfx-day-bg"></div>
        <div class="tfx-day-band">
          <div class="tfx-day-gear"><i style="-webkit-mask-image:url(${ring});mask-image:url(${ring})"></i></div>
          <div class="tfx-day-cal"><div class="track">${cells}</div></div>
          <div class="tfx-day-meta">
            <small>${newDay ? 'CHRONO GEAR · NEW DAWN' : dusk ? 'CHRONO GEAR · TWILIGHT' : 'CHRONO GEAR · SHIFT'}</small>
            <b>${newDay ? `제${d1}일 · ${esc(s1)}` : `제${d1}일 · ${esc(s0)} ▸ ${esc(s1)}`}</b>
          </div>
        </div>`;
      document.body.appendChild(el);
      if (typeof SFX !== 'undefined') setTimeout(() => SFX.play(newDay ? 'stamp' : 'select'), 180 * k);
      let done = false;
      const fin = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => el.remove(), 260 * k); ok(); };
      const t = setTimeout(fin, (newDay ? 920 : 740) * k);
      el.addEventListener('click', () => { clearTimeout(t); fin(); });
    });
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preload); else preload();
  return { shatter, bossPlate, strike, pieces, armor, pillar, seal, preloadDuel, victory, levelUp, rankSeal, preloadWin, power, gateBreak, portal, saveRing, daySlide };
})();

'use strict';
// 왕도 아르카디아 제1~3구역 — 메트로바니아 맵 연결망(2026.12.04 주인님: 「3장까지는 구성이 가능하다고 했는데 한번 해보겠니?」)
//  설계 초안: 전체 지도 오버뷰 v0.1의 제1~3구역(대본 ch00~09 · 율령의 힘 1~7). arcadia.js 다음에 읽는다(그쪽 맵의 출구를 고쳐 잇는다).
//  · 지역은 맵 끝 출구·문으로 잇는다. 이야기 잠금 = 그 장을 끝낸 뒤(chDone_장) · 힘 잠금 = gates(need)·숨은 발판(gauge)·이동 스킬(높이·틈).
//  · 힘 8 이후(부력·결정 공명·유압 승강·초정밀 해정·고공 도약·대기어)가 필요한 곳도 미리 둔다 — 「저기는 나중에」를 처음 지날 때 보여 주는 자리.
//  · 대사·장면·인물 배치는 쓰지 않았다(라이터 몫). 상자 보상은 임시로 은화. 맵 사이 위치는 mini(지도 칸)로 적었다.
window.MAPS = window.MAPS || {};
(function () {
  const M = window.MAPS;
  const chest = (id, x, y, money) => ({ id, kind: 'chest', x, ...(y != null ? { y } : {}), once: 1, run: [['money', money]] });
  const door = (id, x, name, to, opt = {}) => ({ id, kind: 'door', x, ...(opt.y != null ? { y: opt.y } : {}), name,
    run: opt.cond ? [['if', opt.cond, [['go', ...to]], [['msg', '', opt.lock || '지금은 들어갈 수 없다.']]]] : [['go', ...to]] });
  // 지역 색(지도 화면)
  window.MINIMAP = { cell: 12, ...(window.MINIMAP || {}), regions: { ...(window.MINIMAP?.regions || {}),
    d1: { name: '제1구역 · 하층 공방가', color: '#e0a84a', battleBg: 'forge_street' }, d2: { name: '제2구역 · 강철 성채', color: '#9db3cf', battleBg: 'steel_yard' }, d3: { name: '제3구역 · 귀족가·증기역', color: '#ec6f7d', battleBg: 'water_canal' } } };
  const D1 = { bg: ['pxl_town_far'], bgNight: ['pxl_town_dusk'], floor: 'pxg_cobble' };
  const D2 = { bg: ['pxl_steel_far'], bgNight: ['pxl_steel_night'], floor: 'pxg_steel_grate' };
  const D3 = { bg: ['pxl_noble_far'], bgNight: ['pxl_noble_night'], floor: 'pxg_marble_noble' };

  // 탑뷰 맵을 횡스크롤로 바꾸기 — 이벤트·몬스터 내용은 그대로, 자리만(pos에 없는 것은 옮기지 않는다)
  function toSide(id, def, pos, add = [], patch = {}) {
    const old = M[id], keep = (list) => (list || []).filter(e => pos[e.id] != null).map(e => { const p = pos[e.id], o = { ...e, ...(patch[e.id] || {}) }; o.x = Array.isArray(p) ? p[0] : p; if (Array.isArray(p) && p[1] != null) o.y = p[1]; else delete o.y; return o; });
    M[id] = { id, name: def.name || old.name, bgm: old.bgm, onEnter: old.onEnter, side: true, pixel: true, ...def, events: [...keep(old.events), ...add], monsters: keep(old.monsters).map(m => m.move === 'wander' ? { ...m, move: 'patrol', r: m.r ?? 2 } : m) };
    return old;
  }
  const evOf = (mid, eid) => (M[mid]?.events || []).find(e => e.id === eid);

  // ═════════ 제1구역 ═════════
  // 외곽 배수로 강변 — 서장에 눈뜨는 곳. 눈금 투시로 보이는 발판 위 상자 · 녹슨 밸브 뒤 배수관(→ 수문 배수로 지름길) · 깊은 웅덩이 바닥 상자(부력)
  M['arcadia-river'] = { id: 'arcadia-river', side: true, pixel: true, name: '제1구역 외곽 · 배수로 강변', bgm: 'bgm_outing',
    w: 46, h: 8, ground: 7, bg: ['pxl_sluice_far'], floor: 'pxg_sewer_stone', mini: { x: 8, y: 7, region: 'd1' },
    plats: [[11, 5, 3], [24, 5, 4], [27.6, 3.2, 3]],
    secret: { plats: [[15.4, 3.6, 2.4], [18.8, 2.2, 2.6]] },
    water: [[33, 5.2, 4.4, 1.8]],
    gates: [{ id: 'valve', x: 41.3, h: 2.6, need: 'torque' }],
    exits: { right: ['arcadia-gate', 1.2, 7, 'right'] },
    events: [
      { id: 'save', kind: 'save', x: 5 },
      chest('c-gauge', 20.1, 2.2, 40),
      chest('c-ledge', 28.9, 3.2, 25),
      chest('c-pool', 35.2, null, 120),     // 웅덩이 바닥 — 부력(힘 8)으로 잠수해야 닿는다
      door('pipe', 44.2, '배수관', ['arcadia-sluice', 29.6, 7, 'left']),
    ],
    monsters: [
      { id: 'r1', pool: { parts: ['0-1'], n: [1, 2] }, x: 9, move: 'patrol', r: 2.5 },
      { id: 'r2', pool: { parts: ['0-1'], n: [1, 2] }, x: 22, y: 3.6, move: 'fly', r: 3 },
      { id: 'r3', pool: { concepts: ['unit-prefix'], n: [1, 3] }, x: 30, move: 'patrol', r: 1.6 },
    ] };

  // 대성문 광장 — 강변과 길드 거리 사이. 포탈 · 성문 옆 공사장 통로(제2구역 성벽 보수 현장)
  M['arcadia-gate'] = { id: 'arcadia-gate', side: true, pixel: true, name: '제1구역 · 대성문 광장', bgm: 'bgm_daily',
    w: 40, h: 7, ground: 6, ...D1, mini: { x: 12, y: 7, region: 'd1' },
    props: [['pxb_lamp', 4], ['pxf_street_banner', 11], ['pxb_crates', 15], ['pxb_lamp', 22], ['pxb_gate_arch', 30], ['pxf_carriage', 36.4], ['pxb_lamp', 38.6]],
    exits: { left: ['arcadia-river', 44.8, 7, 'left'], right: ['arcadia-d1', 1.2, 6, 'right'] },
    events: [
      door('to-wall', 8, '성벽 공사장 통로', ['arcadia-wall', 2, 10, 'right'], { cond: 'chDone_ch01', lock: '「외벽 보수 공사 중 — 관계자 외 출입 금지」 팻말이 걸려 있다.' }),
      { id: 'save', kind: 'save', x: 17 },
      { id: 'portal', kind: 'portal', x: 20, name: '대성문 광장' },
    ],
    monsters: [] };

  // 제1구역 길드 거리(arcadia.js) — 왼쪽 끝은 대성문 광장으로. 숨은 사다리(눈금 투시) → 지붕길 · 시장 2층 금 간 벽(응력 집중) · 지하 서고 · 귀족가 언덕 계단
  {
    const d1 = M['arcadia-d1'];
    d1.exits = { ...d1.exits, left: ['arcadia-gate', 38.8, 6, 'left'], right: ['arcadia-sluice', 1.2, 7, 'right'] };
    if (d1.exitLock) delete d1.exitLock.left;
    d1.mini = { x: 16, y: 7, region: 'd1' };
    d1.plats = [...(d1.plats || []), [8.4, 2.6, 2.4], [50.6, 3.4, 5.4]];
    d1.ladders = [...(d1.ladders || []), [50.4, 3.4, 6]];
    d1.secret = { ...(d1.secret || {}), ladders: [...(d1.secret?.ladders || []), [9.6, 2.6, 6]] };
    d1.gates = [...(d1.gates || []), { id: 'market-crack', x: 52.5, y: 1, h: 2.4, need: 'shatter' }];
    d1.events.push(
      door('to-roof', 9.2, '지붕길', ['arcadia-roof', 3, 4, 'right'], { y: 2.6 }),
      door('to-archive', 30.4, '지하 서고 계단', ['arcadia-archive', 2, 8, 'right'], { cond: 'chDone_ch01', lock: '지하 서고는 길드 직원만 드나든다. 지금은 문이 잠겨 있다.' }),
      chest('c-market', 54.8, 3.4, 60),     // 사기 상인의 비밀 창고
      door('to-noble', 60.4, '귀족가 언덕 계단', ['arcadia-noble', 56, 7, 'left'], { cond: 'chDone_ch02', lock: '언덕 위 귀족가로 오르는 계단이다. 아직 그쪽에 볼일이 없다.' }),
    );
    const W = window.WORLD?.nodes || {}; if (W['arcadia-d1']) W['arcadia-d1'].at = [3, 6, 'right'];
  }
  // 하숙집·온실(arcadia.js) — 지도 자리만
  if (M['arcadia-inn']) M['arcadia-inn'].mini = { x: 15, y: 9, w: 2, region: 'd1' };
  if (M['arcadia-greenhouse']) M['arcadia-greenhouse'].mini = { x: 11, y: 9, w: 2, region: 'd1' };

  // 지붕길 — 지붕을 타고 언덕 위 귀족가 뒷담까지. 가운데 8칸 틈 = 활공 · 종탑 꼭대기 = 상승 기류. 떨어지면 아래 골목(사다리로 처음 지붕에 돌아온다)
  M['arcadia-roof'] = { id: 'arcadia-roof', side: true, pixel: true, name: '제1구역 · 지붕길', bgm: 'bgm_outing',
    w: 52, h: 10, ground: 9.4, ...D1, floor: undefined, look: { floor: '#2a2216', trim: '#8a6a3a' }, mini: { x: 15, y: 5, w: 5, region: 'd1' },
    blocks: [[0, 4, 12, 5.4], [15, 4.6, 8, 4.8], [31, 4, 11, 5.4], [44, 3.6, 8, 5.8]],
    plats: [[46, 0.6, 3]],
    ladders: [[14.4, 4.6, 9.4], [23.6, 4.6, 9.4]],
    exits: {},
    events: [
      door('down', 2, '아래 거리로', ['arcadia-d1', 9.2, 2.6, 'right'], { y: 4 }),
      chest('c-alley', 27, null, 30),
      chest('c-belfry', 47.5, 0.6, 90),     // 종탑 꼭대기 — 상승 기류(힘 6)
      door('to-noble', 40.6, '귀족가 뒷담', ['arcadia-noble', 4, 3.2, 'right'], { y: 4 }),
    ],
    monsters: [
      { id: 'f1', pool: { parts: ['0-3'], n: [1, 2] }, x: 19, y: 4.6, move: 'patrol', r: 2.5 },
      { id: 'f2', pool: { parts: ['0-6'], n: [1, 2] }, x: 27, y: 3, move: 'fly', r: 3.5 },
      { id: 'f3', pool: { parts: ['0-6'], n: [1, 3] }, x: 36, y: 4, move: 'patrol', r: 2.5 },
    ] };

  // 길드 지하 서고 — 서가 사이 사다리. 위층 금서 서가는 초정밀 해정(힘 14) · 맨 안쪽 잠긴 문은 대기어(힘 18): 0부부터 늘 보이는 「언젠가 열릴 문」
  M['arcadia-archive'] = { id: 'arcadia-archive', side: true, pixel: true, name: '길드 지부 · 지하 서고', bgm: 'bgm_daily',
    w: 28, h: 9, ground: 8, view: 300, wall: 'pxl_guild_wall', look: { floor: '#2e2418', ceil: '#1c160e', under: '#1a120a' }, mini: { x: 19, y: 9, w: 2, region: 'd1' },
    props: [['pxf_bookshelf_tall', 5], ['pxf_bookshelf_tall', 8.4], ['pxf_desk', 12.6], ['pxf_bookshelf_tall', 16.4], ['pxf_bookshelf_tall', 20.6], ['pxf_walllamp', 14.4, 4.3]],
    plats: [[3, 4.6, 8], [14, 3.4, 10]],
    ladders: [[10.6, 4.6, 8], [14.6, 3.4, 8]],
    secret: { plats: [[6, 2.6, 3]] },
    gates: [{ id: 'gear-shelf', x: 20.7, y: 0.8, h: 2.6, need: 'micro_key' },
            { id: 'spine-door', x: 24.8, h: 3, need: 'master_gear', note: '도시 한가운데를 꿰뚫는 승강축의 문이다. 거대한 톱니가 맞물리지 않은 채 멈춰 있다.' }],
    exits: {},
    events: [
      door('up', 1.6, '길드 거리로', ['arcadia-d1', 30.4, 6, 'right']),
      chest('c-high', 7.5, 2.6, 35),
      chest('c-forbidden', 23, 3.4, 150),
    ],
    monsters: [
      { id: 'a1', pool: { parts: ['0-8'], n: [1, 2] }, x: 18, move: 'patrol', r: 2 },
      { id: 'a2', pool: { parts: ['0-2'], n: [1, 2] }, x: 6, y: 4.6, move: 'patrol', r: 1.6 },
    ] };

  // 수문 배수로(탑뷰 → 횡스크롤) — 배관 다리 · 깊은 수로 · 대장 개체 둥지. 오른쪽 끝 금 간 벽(응력 집중) 너머 = 강철 광산 갱도로 이어지는 옛 배수 터널
  toSide('arcadia-sluice', { w: 48, h: 8, ground: 7, bg: ['pxl_sluice_far'], floor: 'pxg_sewer_stone', mini: { x: 22, y: 7, region: 'd1' },
    props: [['pxf_steam_pipe', 12], ['pxf_waterwheel', 25.4], ['pxf_steam_pipe', 40]],
    plats: [[7, 4.6, 7], [17, 4.4, 9]],
    ladders: [[6.6, 4.6, 7]],
    water: [[21.4, 5.4, 3.6, 1.6]],
    gates: [{ id: 'crack', x: 42.9, h: 2.8, need: 'shatter', note: '금이 간 벽 너머로 찬 바람이 분다. 한 점에 힘을 모으면 부서질 것 같은데…' }],
    exits: { left: ['arcadia-d1', 68.8, 6, 'left'], right: ['arcadia-mine', 1.2, 9, 'right'] } },
    { save: 3, 'lab-prefix': 9.4, 'sluice-sign': 5,
      sp1: [10, 4.6], sp2: 15, sp3: [21, 4.4], sp4: 28, sn1: 32, sboss: 37.6 },
    [door('pipe', 29.6, '배수관', ['arcadia-river', 44.2, 7, 'left'], { cond: 'power:torque', lock: '배수관 안쪽에서 녹슨 밸브가 길을 막고 있다. 반대편에서 돌려야 열릴 것 같다.' }),
     chest('c-channel', 23.2, null, 80)],  // 수로 바닥 — 부력(힘 8)
    { 'lab-prefix': { y: 4.6 } });

  // ═════════ 제2구역 ═════════
  // 성벽 보수 현장(2장) — 비계 사다리로 성벽 위까지. 지렛대 바위 · 오른쪽 끝 = 강철 성채 마당(4장 뒤) · 갱도 승강장(4장 뒤)
  M['arcadia-wall'] = { id: 'arcadia-wall', side: true, pixel: true, name: '제2구역 · 성벽 보수 현장', bgm: 'bgm_outing',
    w: 46, h: 11, ground: 10, ...D2, mini: { x: 7, y: 4, region: 'd2' },
    props: [['pxf_boulder', 13], ['pxb_crates', 22], ['pxf_crane', 33]],
    plats: [[16, 7.4, 6], [21, 5, 7], [15, 2.6, 9], [26, 1.4, 20]],
    ladders: [[16.4, 2.6, 10], [27.4, 5, 10], [25.6, 1.4, 5]],
    secret: { plats: [[37, -0.2, 3]] },
    exits: { right: ['arcadia-d2', 1.2, 8, 'right'] },
    exitLock: { right: ['chDone_ch04', '성채 문 앞을 근위병이 지키고 있다. 근위기사단의 지령서가 있어야 들어갈 수 있다.'] },
    events: [
      door('to-gate', 1.6, '대성문 광장으로', ['arcadia-gate', 8, 6, 'right']),
      { id: 'save', kind: 'save', x: 6 },
      { id: 'lab-lever', kind: 'lab', x: 11, concept: 'moment' },
      chest('c-scaffold', 17.2, 2.6, 30),
      chest('c-crane', 38.5, 0, 70),
      door('to-mine', 36, '갱도 승강장', ['arcadia-mine', 25, 9, 'right'], { cond: 'chDone_ch04', lock: '광산 승강 바구니가 멈춰 있다. 성채 쪽 허가가 나야 움직인다.' }),
    ],
    monsters: [
      { id: 'w1', pool: { parts: ['0-4'], n: [1, 2] }, x: 20, move: 'patrol', r: 2.5 },
      { id: 'w2', pool: { parts: ['0-5'], n: [1, 2] }, x: 24, y: 5, move: 'patrol', r: 2 },
      { id: 'w3', pool: { parts: ['0-5'], n: [1, 3] }, x: 34, y: 1.4, move: 'patrol', r: 3 },
      { id: 'w4', pool: { parts: ['0-4'], n: [1, 2] }, x: 40, move: 'patrol', r: 2 },
    ] };

  // 강철 성채 마당(탑뷰 → 횡스크롤, 같은 id라 세이브가 이어진다) — 각인 비석·수련석·공방 · 병영 · 용광로 · 2층 무기고 압착문(유압 승강, 힘 12) · 오른쪽 = 북측 망루(5장 뒤)
  const oldD2 = toSide('arcadia-d2', { name: '제2구역 · 강철 성채 마당', w: 62, h: 9, ground: 8, ...D2, mini: { x: 2, y: 4, region: 'd2' },
    props: [['pxb_lamp', 3], ['pxb_shop', 12], ['pxb_barracks', 24], ['pxb_crates', 31], ['pxb_lamp', 34], ['pxf_anvil_furnace', 44], ['pxb_lamp', 58]],
    plats: [[50, 4.2, 9]],
    ladders: [[49.6, 4.2, 8]],
    gates: [{ id: 'armory', x: 54.3, y: 1.6, h: 2.6, need: 'hyd_lift' }],
    exits: { left: ['arcadia-wall', 44.8, 10, 'left'], right: ['arcadia-tower', 1.2, 21, 'right'] },
    exitLock: { right: ['chDone_ch05', '북측 망루로 가는 길은 보강 공사로 막혀 있다.'] } },
    { save: 6, 'steel-shop-door': 12, 'steel-smith': 14.4, 'steel-tablet': 17, 'rune-stress': 19, 'rune-vessel': 20.6, 'lab-d2-stress': 30, 'lab-d2-beam': 32,
      'seal-altar': 37, d2m1: 27, d2m2: 40, d2m3: 47, d2boss: 52 },
    [door('to-barracks', 24, '병영', ['arcadia-barracks', 1.6, 5, 'right'], { cond: 'chDone_ch04', lock: '병영 문은 굳게 닫혀 있다.' }),
     door('to-furnace', 44, '용광로', ['arcadia-furnace', 1.6, 8, 'right']),
     chest('c-armory', 57, 4.2, 140)]);
  {
    const W = window.WORLD?.nodes || {}; if (W['arcadia-d2']) W['arcadia-d2'].at = [3, 8, 'right'];
  }

  // 용광로 — 테사 결계의 방(4장). 안쪽 노심은 고열 증기 = 단열 돌파(힘 7)로 되돌아와 연다
  M['arcadia-furnace'] = { id: 'arcadia-furnace', side: true, pixel: true, name: '강철 성채 · 용광로', bgm: 'bgm_tension',
    w: 34, h: 9, ground: 8, view: 300, wall: 'pxl_smithy_wall', look: { floor: '#2a1c14', ceil: '#1c120c', under: '#140c08' }, mini: { x: 4.5, y: 6, w: 3, region: 'd2' },
    props: [['pxf_anvil_furnace', 8], ['pxf_steam_boiler', 15], ['pxf_steam_pipe', 21], ['pxf_steam_boiler', 30]],
    plats: [[10, 6, 6]],
    gates: [{ id: 'core-heat', x: 25.8, h: 3, need: 'thermo_veil' }],
    exits: {},
    events: [
      door('out', 1.6, '성채 마당으로', ['arcadia-d2', 44, 8, 'left']),
      chest('c-core', 30.6, null, 160),
    ],
    monsters: [
      { id: 'u1', pool: { concepts: ['stress'], n: [1, 2] }, x: 12, y: 6, move: 'patrol', r: 2 },
      { id: 'u2', pool: { parts: ['1-1'], n: [1, 3] }, x: 18, move: 'patrol', r: 2.5 },
    ] };
  // 테사 결전 자리를 성채 마당에서 용광로로(대본 4장의 그 방) — 이벤트 내용은 그대로
  { const t = (oldD2.events || []).find(e => e.id === 'tessa-duel'); if (t) { const o = { ...t, x: 22 }; delete o.y; M['arcadia-furnace'].events.splice(1, 0, o); } }

  // 병영 · 지하 연병장(5장) — 위층 숙소(들어오는 곳) → 사다리 → 아래층 연병장. 무기 창고 녹슨 셔터 = 비틀림 토크(힘 3)
  M['arcadia-barracks'] = { id: 'arcadia-barracks', side: true, pixel: true, name: '강철 성채 · 병영과 지하 연병장', bgm: 'bgm_outing',
    w: 28, h: 11, ground: 10, view: 300, wall: 'pxl_smithy_wall', look: { floor: '#262a30', ceil: '#181b20', under: '#121418' }, mini: { x: 1, y: 6, w: 3, region: 'd2' },
    props: [['pxf_bed', 6, 5], ['pxf_bed', 9, 5], ['pxf_table', 13, 5], ['pxf_shelf', 4, 10], ['pxf_crane', 24, 10]],
    plats: [[0, 5, 22]],
    ladders: [[21.4, 5, 10]],
    gates: [{ id: 'store', x: 7.7, h: 2.6, need: 'torque' }],
    exits: {},
    events: [
      door('out', 1.6, '성채 마당으로', ['arcadia-d2', 24, 8, 'left'], { y: 5 }),
      chest('c-store', 4.6, null, 70),
    ],
    monsters: [
      { id: 'b1', pool: { parts: ['1-3'], n: [1, 2] }, x: 15, move: 'patrol', r: 3 },
      { id: 'b2', pool: { parts: ['1-4'], n: [1, 3] }, x: 19, move: 'patrol', r: 2 },
      { id: 'b3', pool: { parts: ['1-3'], n: [1, 2] }, x: 12, y: 2.4, move: 'fly', r: 3 },
    ] };

  // 강철 광산 갱도 — 성벽 현장 승강장으로 내려오거나, 수문 배수로의 금 간 벽 너머 옛 배수 터널로 들어온다. 갈림길 던전 입구 · 빙결갱(열팽창, 힘 5)
  M['arcadia-mine'] = { id: 'arcadia-mine', side: true, pixel: true, name: '제2구역 · 강철 광산 갱도', bgm: 'bgm_tension',
    w: 50, h: 10, ground: 9, bg: ['pxl_steel_night'], floor: 'pxg_sewer_stone', haze: 0, look: { sky: '#0a0c12', floor: '#24201c', trim: '#6a5a40' }, mini: { x: 26, y: 7, region: 'd2' },
    props: [['pxf_minecart', 10], ['pxf_crane', 25], ['pxf_minecart', 33, null, { flip: 1 }]],
    plats: [[14, 7, 5], [18, 5.2, 5]],
    gates: [{ id: 'ice', x: 38.8, h: 3, need: 'melt', note: '빙결갱 입구가 두꺼운 얼음으로 막혀 있다. 열을 가하면 풀릴 것 같다.' }],
    exits: { left: ['arcadia-sluice', 46.6, 7, 'left'] },
    events: [
      { id: 'save', kind: 'save', x: 28 },
      { ...(evOf('arcadia-d2', 'mine-gate') || (oldD2.events || []).find(e => e.id === 'mine-gate') || { id: 'mine-gate', kind: 'sign', run: [['dungeon', 'arcadia-mine-dg']] }), x: 31 },
      chest('c-shelf', 20.5, 5.2, 45),
      chest('c-ice', 44, null, 130),
    ],
    monsters: [
      { id: 'n1', pool: { parts: ['1-2'], n: [1, 2] }, x: 8, move: 'patrol', r: 2.5 },
      { id: 'n2', pool: { parts: ['1-1'], n: [1, 2] }, x: 16, y: 7, move: 'patrol', r: 1.5 },
      { id: 'n3', pool: { parts: ['1-2'], n: [1, 3] }, x: 35, y: 3, move: 'hang' },
    ] };
  M['arcadia-mine'].events.push(door('lift', 25, '승강장 — 성벽 현장으로', ['arcadia-wall', 36, 10, 'left']));

  // 성벽 북측 망루(6장) — 세로로 긴 탑. 숨은 사다리(눈금 투시)가 지름길 · 첨탑 끝에서 활공(힘 4)하면 담 너머 공작저 정원으로
  M['arcadia-tower'] = { id: 'arcadia-tower', side: true, pixel: true, name: '제2구역 · 성벽 북측 망루', bgm: 'bgm_outing',
    w: 20, h: 22, ground: 21, ...D2, mini: { x: 0, y: 1, w: 2, h: 4, region: 'd2' },
    plats: [[1, 17.4, 9], [8, 14.2, 10], [2, 11, 10], [8, 7.8, 11], [1, 4.6, 10], [8, 1.6, 11]],
    ladders: [[2, 17.4, 21], [9, 14.2, 17.4], [11, 11, 14.2], [9, 7.8, 11], [10.4, 4.6, 7.8], [8.6, 1.6, 4.6]],
    secret: { ladders: [[17.6, 7.8, 21]] },
    exits: { left: ['arcadia-d2', 60.8, 8, 'left'] },
    events: [
      { id: 'save', kind: 'save', x: 4, y: 17.4 },
      chest('c-mid', 3.6, 11, 50),
      { id: 'glide', kind: 'door', x: 18.4, y: 1.6, name: '첨탑 끝', run: [['if', 'power:glide', [['go', 'arcadia-garden', 3, 2, 'right']], [['msg', '', '첨탑 끝이다. 성벽 너머 언덕 위 정원이 내려다보이지만, 뛰어내리기엔 너무 멀다.']]]] },
    ],
    monsters: [
      { id: 't1', pool: { parts: ['1-5'], n: [1, 2] }, x: 14, y: 14.2, move: 'patrol', r: 2.5 },
      { id: 't2', pool: { parts: ['1-6'], n: [1, 2] }, x: 7, y: 9, move: 'fly', r: 3 },
      { id: 't3', pool: { parts: ['1-5'], n: [1, 3] }, x: 14, y: 1.6, move: 'patrol', r: 2.5 },
      { id: 't4', pool: { parts: ['1-6'], n: [1, 2] }, x: 6, y: 1, move: 'hang' },
    ] };

  // ═════════ 제3구역 ═════════
  // 귀족가 대로(3장) — 제1구역 언덕 계단으로 오른다. 살롱(6장 뒤) · 오페라 극장(8장 뒤) · 높은 발코니(고공 도약, 힘 15) · 왼쪽 = 공작저 정원(7장 뒤) · 오른쪽 = 중앙 증기역(8장 뒤) · 뒷담 = 지붕길
  M['arcadia-noble'] = { id: 'arcadia-noble', side: true, pixel: true, name: '제3구역 · 귀족가 대로', bgm: 'bgm_daily',
    w: 64, h: 8, ground: 7, ...D3, mini: { x: 16, y: 2, region: 'd3' },
    props: [['pxb_lamp', 9], ['pxf_carriage', 15], ['pxb_lamp', 21], ['pxb_commerce_hall', 28], ['pxf_fountain', 37], ['pxb_lamp', 42], ['pxb_opera_hall', 49], ['pxb_lamp', 59]],
    plats: [[1.4, 3.2, 6], [40, 1.6, 4]],
    ladders: [[7, 3.2, 7]],
    exits: { left: ['arcadia-garden', 54.8, 9, 'left'], right: ['arcadia-station', 1.2, 8, 'right'] },
    exitLock: { left: ['chDone_ch07', '공작저 정문은 닫혀 있다. 초대 없이는 들어갈 수 없다.'], right: ['chDone_ch08', '증기역 쪽 길은 공사 울타리로 막혀 있다.'] },
    events: [
      door('roof-in', 4, '지붕길', ['arcadia-roof', 40.6, 4, 'left'], { y: 3.2 }),
      { id: 'save', kind: 'save', x: 23 },
      door('to-salon', 28, '상회가 살롱', ['arcadia-salon', 1.6, 6.4, 'right'], { cond: 'chDone_ch06', lock: '살롱 문지기가 고개를 젓는다. 초대장이 있는 손님만 들어간다.' }),
      chest('c-balcony', 42, 1.6, 120),     // 높은 발코니 — 고공 도약(힘 15)
      door('to-opera', 49, '오페라 극장', ['arcadia-opera', 38.4, 11, 'left'], { cond: 'chDone_ch08', lock: '오늘은 공연이 없다. 극장 문이 잠겨 있다.' }),
      door('to-d1', 56, '언덕 계단 — 길드 거리로', ['arcadia-d1', 60.4, 6, 'left']),
    ],
    monsters: [
      { id: 'o1', pool: { parts: ['0-7'], n: [1, 2] }, x: 13, move: 'patrol', r: 2.5 },
      { id: 'o2', pool: { parts: ['0-8'], n: [1, 2] }, x: 33, move: 'patrol', r: 2 },
      { id: 'o3', pool: { parts: ['0-7'], n: [1, 2] }, x: 45, y: 3.4, move: 'fly', r: 3 },
    ] };

  // 상회가 살롱(7장) — 안쪽 와인 저장고는 얼어붙은 냉각관 = 열팽창(힘 5)
  M['arcadia-salon'] = { id: 'arcadia-salon', side: true, pixel: true, name: '제3구역 · 상회가 살롱', bgm: 'bgm_daily',
    w: 24, h: 7, ground: 6.4, view: 280, wall: 'pxl_manor_wall', look: { floor: '#3a1e22', ceil: '#24121a', under: '#1a0c10' }, mini: { x: 15.5, y: 0, w: 2, region: 'd3' },
    props: [['pxf_door', 1.6], ['pxf_velvet_sofa', 7], ['pxf_table', 10.4], ['pxf_fireplace', 13.6], ['pxf_velvet_sofa', 16.6, null, { flip: 1 }], ['pxf_frame', 10.4, 4.4]],
    gates: [{ id: 'cellar-ice', x: 19.3, h: 2.4, need: 'melt' }],
    exits: {},
    events: [
      door('out', 1.6, '귀족가 대로로', ['arcadia-noble', 28, 7, 'left']),
      chest('c-cellar', 22.2, null, 90),
    ],
    monsters: [] };

  // 벨몬트 공작저 정원(8장) — 생울타리 위 숨은 발판(눈금 투시) · 저택 안으로 · 망루 첨탑에서 활공해 오면 왼쪽 위에서 내려선다
  M['arcadia-garden'] = { id: 'arcadia-garden', side: true, pixel: true, name: '제3구역 · 벨몬트 공작저 정원', bgm: 'bgm_daily',
    w: 56, h: 10, ground: 9, ...D3, mini: { x: 10, y: 2, w: 5, region: 'd3' },
    props: [['pxf_potted', 8], ['pxf_fountain', 18], ['pxf_potted', 26], ['pxb_noble_manor', 38], ['pxb_lamp', 50]],
    plats: [[2, 4, 5], [10, 7, 4]],
    secret: { plats: [[22, 7.2, 2.6], [25.6, 5.4, 2.6], [29.2, 3.6, 3]] },
    exits: { right: ['arcadia-noble', 1.2, 7, 'right'] },
    events: [
      { id: 'save', kind: 'save', x: 46 },
      chest('c-hedge', 30.7, 3.6, 75),
      door('to-manor', 38, '공작저', ['arcadia-manor', 1.6, 5, 'right'], { cond: 'chDone_ch07', lock: '저택 문이 닫혀 있다.' }),
    ],
    monsters: [
      { id: 'g1', pool: { parts: ['2-3'], n: [1, 2] }, x: 14, move: 'patrol', r: 3 },
      { id: 'g2', pool: { parts: ['2-4'], n: [1, 2] }, x: 28, move: 'patrol', r: 2.5 },
      { id: 'g3', pool: { parts: ['2-3'], n: [1, 2] }, x: 24, y: 3, move: 'fly', r: 3 },
    ] };

  // 공작저 안 — 위층 서재(들어오는 곳, 금고 = 초정밀 해정 힘 14) · 사다리 아래 보일러실(얼어붙은 배관 = 열팽창 힘 5)
  M['arcadia-manor'] = { id: 'arcadia-manor', side: true, pixel: true, name: '벨몬트 공작저 · 서재와 보일러실', bgm: 'bgm_tension',
    w: 34, h: 11, ground: 10, view: 300, wall: 'pxl_manor_wall', look: { floor: '#2e2018', ceil: '#1e140e', under: '#140c08' }, mini: { x: 11, y: 0, w: 3, region: 'd3' },
    props: [['pxf_bookshelf_tall', 7, 5], ['pxf_desk', 12, 5], ['pxf_bookshelf_tall', 17, 5], ['pxf_steam_boiler', 12], ['pxf_steam_pipe', 18], ['pxf_steam_boiler', 28]],
    plats: [[0, 5, 30]],
    ladders: [[3.4, 5, 10]],
    gates: [{ id: 'vault', x: 22.7, y: 2.4, h: 2.6, need: 'micro_key' },
            { id: 'pipe-ice', x: 20.8, h: 3, need: 'melt' }],
    exits: {},
    events: [
      door('out', 1.6, '정원으로', ['arcadia-garden', 38, 9, 'left'], { y: 5 }),
      chest('c-vault', 26, 5, 150),
      chest('c-boiler', 26, null, 85),
    ],
    monsters: [
      { id: 'h1', pool: { parts: ['2-4'], n: [1, 2] }, x: 10, move: 'patrol', r: 3 },
      { id: 'h2', pool: { parts: ['2-3'], n: [1, 3] }, x: 16, move: 'patrol', r: 2 },
    ] };

  // 중앙 증기역 — 포탈 · 증기탕(8장 뒤) · 증기 분출구 위 높은 발판(상승 기류 힘 6) · 증기관 점검구(단열 돌파 힘 7) · 케이블카(멈춤)
  M['arcadia-station'] = { id: 'arcadia-station', side: true, pixel: true, name: '제3구역 · 중앙 증기역', bgm: 'bgm_outing',
    w: 52, h: 9, ground: 8, ...D3, mini: { x: 22.5, y: 2, w: 5, region: 'd3' },
    props: [['pxb_lamp', 4], ['pxb_crates', 9], ['pxb_steam_station', 24], ['pxf_steam_pipe', 38], ['pxf_gondola', 46, 3.4]],
    plats: [[35, 6, 3], [37.6, 4, 3], [39.4, 1, 4]],
    gates: [{ id: 'steam-heat', x: 47.2, h: 3, need: 'thermo_veil' }],
    exits: { left: ['arcadia-noble', 62.8, 7, 'left'] },
    events: [
      { id: 'portal', kind: 'portal', x: 12, name: '중앙 증기역' },
      { id: 'save', kind: 'save', x: 16 },
      door('to-bath', 30, '증기탕', ['arcadia-bath', 1.6, 8, 'right'], { cond: 'chDone_ch08', lock: '「영업 준비 중」 팻말이 걸려 있다.' }),
      chest('c-vent', 41.4, 1, 95),
      { id: 'cable', kind: 'sign', x: 44, name: '케이블카 승강장', run: [['msg', '', '하늘항구로 가는 케이블카다. 운행이 멈춰 있다.']] },
      chest('c-steam', 50.4, null, 140),
    ],
    monsters: [
      { id: 's1', pool: { parts: ['2-5'], n: [1, 2] }, x: 20, move: 'patrol', r: 3 },
      { id: 's2', pool: { parts: ['2-5'], n: [1, 3] }, x: 33, move: 'patrol', r: 2 },
      { id: 's3', pool: { parts: ['2-6'], n: [1, 2] }, x: 28, y: 3.6, move: 'fly', r: 3 },
    ] };

  // 오페라 극장(9장) — 무대 위 플라이 타워(상승 기류 힘 6로 꼭대기) · 분장실 봉인(결정 공명 힘 11)
  M['arcadia-opera'] = { id: 'arcadia-opera', side: true, pixel: true, name: '제3구역 · 오페라 극장', bgm: 'bgm_tension',
    w: 40, h: 12, ground: 11, view: 320, wall: 'pxl_manor_wall', look: { floor: '#3a1418', ceil: '#200a0e', under: '#16070a' }, mini: { x: 19.5, y: 0, w: 4, region: 'd3' },
    props: [['pxf_velvet_sofa', 30], ['pxf_velvet_sofa', 34], ['pxf_pipe_organ', 18], ['pxf_walllamp', 26, 7]],
    plats: [[12, 8.2, 14], [14, 6.2, 4], [19, 4.4, 5], [15, 0.8, 5]],
    ladders: [[25.4, 8.2, 11]],
    gates: [{ id: 'dressing', x: 5.8, h: 3, need: 'prism' }],
    exits: {},
    events: [
      door('out', 38.4, '귀족가 대로로', ['arcadia-noble', 49, 7, 'left']),
      chest('c-fly', 17, 0.8, 110),
      chest('c-dressing', 3, null, 160),
    ],
    monsters: [
      { id: 'p1', pool: { parts: ['2-6'], n: [1, 2] }, x: 18, y: 8.2, move: 'patrol', r: 3 },
      { id: 'p2', pool: { parts: ['2-7'], n: [1, 2] }, x: 10, move: 'patrol', r: 2.5 },
      { id: 'p3', pool: { parts: ['2-6'], n: [1, 2] }, x: 22, y: 2, move: 'hang' },
    ] };

  // 증기탕(9장) — 안쪽 보일러실은 고열 증기 = 단열 돌파(힘 7)
  M['arcadia-bath'] = { id: 'arcadia-bath', side: true, pixel: true, name: '제3구역 · 증기탕', bgm: 'bgm_daily',
    w: 30, h: 9, ground: 8, view: 300, wall: 'pxl_manor_wall', look: { floor: '#2a3036', ceil: '#1a2026', under: '#10161a' }, mini: { x: 25, y: 0, w: 3, region: 'd3' },
    props: [['pxf_steam_pipe', 8], ['pxf_potted', 12], ['pxf_steam_boiler', 26]],
    plats: [[10, 6, 6]],
    gates: [{ id: 'boiler-heat', x: 19.8, h: 3, need: 'thermo_veil' }],
    exits: {},
    events: [
      door('out', 1.6, '증기역으로', ['arcadia-station', 30, 8, 'left']),
      chest('c-shelf', 13, 6, 40),
      chest('c-boiler', 25, null, 120),
    ],
    monsters: [
      { id: 'v1', pool: { parts: ['2-7'], n: [1, 2] }, x: 15, move: 'patrol', r: 2.5 },
    ] };

  // 전투 배경(assets/bbg_*.webp) — 맵에 battleBg가 없으면 몬스터 속성 기본 그림이 나와 장소와 어긋난다(2026.12.04).
  // 장소에 맞춰 고른 초안: 시나리오에서 장소 분위기가 바뀌면 여기만 고치면 된다. 지역 기본값은 MINIMAP.regions[].battleBg
  const BATTLE_BG = {
    'arcadia-sluice': 'water_dam', 'arcadia-river': 'water_canal', 'arcadia-roof': 'forge_street', 'arcadia-archive': 'dungeon_ruin',
    'arcadia-d2': 'steel_yard', 'arcadia-wall': 'steel_yard', 'arcadia-furnace': 'fire_boiler', 'arcadia-barracks': 'forge_hall',
    'arcadia-mine': 'steel_mine', 'arcadia-tower': 'thunder_roof',
    'arcadia-noble': 'water_canal', 'arcadia-garden': 'rul_meadow', 'arcadia-manor': 'forge_hall', 'arcadia-station': 'forge_street',
    'arcadia-opera': 'thunder_tower', 'arcadia-bath': 'fire_boiler',
  };
  for (const [id, bg] of Object.entries(BATTLE_BG)) if (M[id] && !M[id].battleBg) M[id].battleBg = bg;
})();

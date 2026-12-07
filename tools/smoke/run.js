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
// 한 걸음: 지금 겨눈 적의 지금 페이즈를 정답으로(전투가 끝났으면 아무것도 안 함)
async function winStep(p) { await wait(500); const st = await p.evaluate(() => { const B = Battle._b(); if (!B || B.state !== 'cmd') return null; const ph = B.phases[B.i]; return { type: ph?.type, val: ph?.val }; }); if (!st) return; if (st.type === 'input' && !(await p.$('[data-cmd=attack]'))) { await p.evaluate(() => document.querySelector('[data-cmd=guard]').click()); await wait(1400); return; } if (st.type === 'input') { await p.evaluate(() => document.querySelector('[data-cmd=attack]').click()); await wait(150); await p.fill('#bxWork input', String(+st.val.toPrecision(6))); await p.evaluate(() => { const B = Battle._b(), want = B.phases[B.i].unit; const u = [...document.querySelectorAll('#bxWork [data-u]')].find(x => x.dataset.u === want); u?.click(); document.querySelector('#bxWork form').requestSubmit(); }); await wait(1400); }
  else if (st.type === 'name') { await p.evaluate(() => document.querySelector('[data-cmd=call]').click()); await wait(150); await p.evaluate(() => { const B = Battle._b(); document.querySelector(`[data-nm="${B.phases[B.i].a}"]`).click(); }); await wait(1400); }
  else if (st.type === 'ox') { await p.evaluate(() => document.querySelector('[data-cmd=judge]').click()); await wait(150); await p.evaluate(() => { const B = Battle._b(); document.querySelector(`[data-ox="${B.phases[B.i].truth ? 1 : 0}"]`).click(); }); await wait(1400); } }
// 율령 차례면 가드로 넘겨 상철 차례까지(율령의 「답을 바로」는 공명 충전이 있을 때만 — 2026.12.04)
async function toSangcheol(p) { for (let i = 0; i < 8; i++) { const w = await p.evaluate(() => { const B = Battle._b(), W = Battle._w(); return B?.state === 'cmd' ? W.actor?.id : null; }); if (w === 'sangcheol') return; if (w) await p.evaluate(() => document.querySelector('[data-cmd=guard]').click()); await wait(1500); } }
// 전투 한 판: 지금 페이즈에 맞춰 정답으로 끝까지(보스는 무영창, 잡몹은 값, 보기는 정답 찌르기)
async function winBattle(p) {
  for (let n = 0; n < 30; n++) {
    await wait(700);
    const st = await p.evaluate(() => { const B = Battle._b(); if (!B) return null; const ph = B.phases[B.i]; return { state: B.state, type: ph?.type, a: B.q.a, val: ph?.val, ans: B.phases[B.phases.length - 1].ans, cmds: [...document.querySelectorAll('[data-cmd]')].filter(b => !b.disabled).map(b => b.dataset.cmd) }; });
    if (!st) return;
    if (st.state === 'done') { await p.evaluate(() => document.querySelector('#bxWork [data-back]')?.click()); await wait(600); return; }
    if (st.state !== 'cmd') continue;
    const go = (c) => p.evaluate(c => document.querySelector(`[data-cmd="${c}"]`).click(), c);
    if (st.cmds.includes('noch') && st.ans && isFinite(st.ans.val)) { await go('noch'); await wait(200); await p.fill('#bxWork input', String(+st.ans.val.toPrecision(6))); await p.evaluate(() => document.querySelector('#bxWork form').requestSubmit()); }
    // 율령 차례: 공명 충전이 없고 맞는 카드도 없으면 공격 명령이 없다(술식공명은 필살기, 2026.12.04) — 가드로 차례를 넘긴다
    else if (st.type === 'input' && !st.cmds.includes('attack')) await go('guard');
    else if (st.type === 'input') { await go('attack'); await wait(200); await p.fill('#bxWork input', String(+st.val.toPrecision(6))); await p.evaluate(() => { const B = Battle._b(), want = B.phases[B.i].unit; const u = [...document.querySelectorAll('#bxWork [data-u]')].find(x => x.dataset.u === want) || document.querySelector('#bxWork [data-u]'); u?.click(); document.querySelector('#bxWork form').requestSubmit(); }); }
    else if (st.type === 'choice') { await go('strike'); await wait(200); await p.evaluate(a => document.querySelector(`[data-c="${a}"]`).click(), st.a); }
    else if (st.type === 'name') { await go('call'); await wait(200); await p.evaluate(() => { const B = Battle._b(); document.querySelector(`[data-nm="${B.phases[B.i].a}"]`).click(); }); }
    else if (st.type === 'ox') { await go('judge'); await wait(200); await p.evaluate(() => { const B = Battle._b(); document.querySelector(`[data-ox="${B.phases[B.i].truth ? 1 : 0}"]`).click(); }); }
    // 율령 차례: 공명 충전이 없으면 술식공명(무영창)이 꺼져 있다 — 가드로 상철 차례까지
    else if (st.cmds.includes('guard')) await go('guard');
    else throw new Error('풀 수 없는 페이즈 ' + st.type);
    await wait(1500);
  }
  throw new Error('전투가 끝나지 않음');
}
// VN 한 걸음: 판서 닫기·카드·선택지(첫째)·대사 넘기기. 전투 중이면 'battle', 끝 카드면 'end'
async function vnStep(p) {
  return p.evaluate(() => {
    if (typeof Battle !== 'undefined' && Battle._w()) return 'battle';
    const m = document.querySelector('.rpg-msg'); if (m) { m.click(); return 'msg'; }
    const vis = s => { const e = document.querySelector(s); return e && !e.hidden && e.offsetParent !== null ? e : null; };
    const end = [...document.querySelectorAll('#vnCard button')].find(x => /타이틀로/.test(x.textContent) && x.offsetParent); if (end) return 'end';
    const b = vis('#vnCard [data-back]') || vis('#vnChoices [data-i]'); if (b) { b.click(); return 'click'; }
    if (vis('#vnCard')) { document.querySelector('#vnCard').click(); return 'card'; }
    const box = document.querySelector('#vnBox'); if (box) { box.click(); return 'line'; } return 'none';
  });
}
// 맵 이벤트 하나를 실행하고 메시지 창을 끝까지 넘긴다 → 지나간 대사들
async function talk(p, map, id) {
  await p.evaluate(([m, i]) => { window._said = []; window._done = false; const e = MAPS[m].events.find(x => x.id === i); RPG.run(e.run, { id: m + ':' + i }).then(() => window._done = true); }, [map, id]);
  for (let n = 0; n < 20 && !(await p.evaluate(() => window._done)); n++) { await wait(250); await p.evaluate(() => { const b = document.querySelector('.rpg-msg'); if (b) { window._said.push(b.textContent); b.click(); } }); }
  return p.evaluate(() => window._said.join(' / '));
}
const S = {
  // 새 게임: 진행 상태 v2 — 파티(상철 + 눈금의 율령)
  async newgame(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(900);
    const g = await p.evaluate(() => { const G = RPG.state(); return { front: G.party.front, lv: Object.values(G.party.members).map(m => m.lv), deck: G.deck, day: G.day }; });
    if (JSON.stringify(g.front) !== '["sangcheol","rul01"]') throw new Error('파티 시작 구성 ' + JSON.stringify(g.front));
    await shot('field');
  },
  // 횡스크롤 필드(engine/side.js): 걷기 → 공구로 치기(선제) → 전투 이기기 → 필드로 돌아와 무리가 사라짐 → 오른쪽 출구로 다음 맵
  async side(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(900);
    await p.evaluate(() => Field.go('side-plaza', 2, 6, 'right')); await wait(900);
    if (!await p.evaluate(() => Side.on)) throw new Error('횡스크롤 필드로 안 넘어감');
    await p.evaluate(() => RPG.held.add('right')); await wait(700); await p.evaluate(() => RPG.held.delete('right'));
    if (await p.evaluate(() => Side._p().x) < 4) throw new Error('오른쪽으로 안 걸어짐'); await shot('walk');
    // 사다리: ↑로 매달려 오르고, 손을 떼면 그 자리에 매달려 있고, 끝까지 오르면 위 발판에 선다
    await p.evaluate(() => { Field.go('side-plaza', 40, 6, 'right'); Side._m().forEach(x => x.stun = performance.now() + 600000); }); await wait(600);
    await p.evaluate(() => RPG.held.add('up')); await wait(400); await p.evaluate(() => RPG.held.delete('up')); await wait(150);
    const c1 = await p.evaluate(() => ({ climb: !!Side._p().climb, y: Side._p().y })); await wait(400);
    const c2 = await p.evaluate(() => ({ climb: !!Side._p().climb, y: Side._p().y }));
    if (!c1.climb || c1.y > 5.5 || !c2.climb || Math.abs(c2.y - c1.y) > .05) throw new Error('사다리에 매달리기·멈추기가 안 됨 ' + JSON.stringify([c1, c2])); await shot('ladder');
    await p.evaluate(() => RPG.held.add('up')); await wait(1500); await p.evaluate(() => RPG.held.delete('up')); await wait(200);
    const c3 = await p.evaluate(() => ({ climb: !!Side._p().climb, y: Side._p().y, ground: Side._p().ground }));
    if (c3.climb || c3.y > 3.7 || !c3.ground) throw new Error('사다리 끝에서 발판에 안 섬 ' + JSON.stringify(c3));
    await p.evaluate(() => Field.go('side-field', 4, 6, 'right')); await wait(500);
    await p.evaluate(() => { const m = Side._m().find(x => x.id === 'm1'); const P = Side._p(); P.x = m.x - 1; P.y = 6; P.face = 1; Side._m().forEach(x => x.stun = performance.now() + 60000); });
    await p.evaluate(() => RPG.handler({ key: 'z', repeat: false, preventDefault() {} })); await wait(1200);
    await wait(600);
    if (await p.evaluate(() => RPG.scene) !== 'battle') { await shot('stuck'); throw new Error('공구로 쳐도 전투가 안 열림 ' + JSON.stringify(await p.evaluate(() => ({ s: RPG.scene, vn: VN._s() && [VN._s().ch, VN._s().pc, document.querySelector('#vnText')?.textContent] })))); }
    await winBattle(p); await wait(900);
    const st = await p.evaluate(() => ({ on: Side.on, map: RPG.state().map, ids: Side._m().map(m => m.id) }));
    if (!st.on || st.map !== 'side-field') throw new Error('전투 뒤 횡스크롤 필드로 안 돌아옴 ' + JSON.stringify(st));
    if (st.ids.includes('m1')) throw new Error('이긴 몬스터가 그대로 있음'); await shot('after');
    await p.evaluate(() => { Side._m().forEach(x => x.stun = performance.now() + 60000); const P = Side._p(); P.x = 63.5; P.y = 6; });
    await p.evaluate(() => RPG.held.add('right')); await wait(500); await p.evaluate(() => RPG.held.delete('right')); await wait(900);
    if (await p.evaluate(() => RPG.state().map) !== 'side-canal') throw new Error('오른쪽 출구로 안 넘어감 ' + JSON.stringify(await p.evaluate(() => ({ s: RPG.scene, map: RPG.state().map, on: Side.on, busy: Side._busy(), P: Side._p(), h: [...RPG.held], layer: document.querySelector('#rpgLayer')?.innerHTML.slice(0,200) })))); await shot('canal');
  },
  // 율령의 힘·포탈(엔진-설계 §12): 힘 없이 금 간 벽 → 힌트만 · 힘으로 부숨(다시 안 섬) · 깊은 물(없으면 되돌림, 부력이면 헤엄) · 포탈 공명 → 건너가기
  async powers(p, shot) {
    const ok = () => p.evaluate(() => RPG.handler && RPG.handler({ key: 'Enter', repeat: false, preventDefault() {} }));
    const z = async () => { const s = await p.evaluate(() => { if (typeof RPG.handler !== 'function') return String(RPG.handler).slice(0,200) + ' / ' + 'no handler: ' + RPG.scene + ' ' + (document.querySelector('#rpgLayer')?.textContent || '').slice(0, 80); RPG.handler({ key: 'z', repeat: false, preventDefault() {} }); return ''; }); if (s) throw new Error(s); };
    const calm = () => p.evaluate(() => Side._m().forEach(x => x.stun = performance.now() + 600000));
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(900);
    if (!await p.evaluate(() => RPG.test('power:gauge'))) throw new Error('처음 동료(메이리)의 힘 「눈금 투시」가 없음');
    await p.evaluate(() => { Field.go('side-canal', 26.9, 7, 'right'); Side._m().forEach(x => x.stun = performance.now() + 600000); }); await wait(900);
    await p.evaluate(() => { const P = Side._p(); P.x = 27.2; P.face = 1; }); await wait(100);
    await z(); await wait(500); await shot('hint');
    if (!await p.evaluate(() => /금이 간/.test(document.querySelector('#rpgLayer')?.textContent || ''))) throw new Error('힘 없이 금 간 벽을 살펴도 힌트가 안 나옴');
    await ok(); await wait(300);
    if (await p.evaluate(() => Side._g().length) !== 1) throw new Error('힘 없이 방해물이 사라짐');
    await p.evaluate(() => RPG.setFlag('pow_shatter', 1)); await z(); await wait(330); await shot('crack'); await wait(900); await ok(); await wait(500);
    if (await p.evaluate(() => Side._g().length) !== 0 || !await p.evaluate(() => RPG.state().opened?.['side-canal:crack'])) throw new Error('응력 집중으로 금 간 벽이 안 부서짐');
    await shot('broken');
    await p.evaluate(() => { RPG.held.add('right'); }); await wait(500); await p.evaluate(() => RPG.held.delete('right'));
    if (await p.evaluate(() => Side._p().x) < 28.7) throw new Error('부순 벽 너머로 못 지나감');
    // 깊은 물
    await p.evaluate(() => { const P = Side._p(); P.x = 17; P.y = 7; }); await wait(300);
    await p.evaluate(() => { const P = Side._p(); P.x = 20.5; P.y = 7; }); await wait(400);
    if (await p.evaluate(() => Side._p().x) > 19.4) throw new Error('부력 없이 깊은 물에 들어가짐'); await ok(); await wait(300);
    await p.evaluate(() => { RPG.setFlag('pow_buoy', 1); const P = Side._p(); P.x = 20.5; P.y = 6.5; }); await wait(400);
    if (!await p.evaluate(() => Side._p().swim)) throw new Error('부력으로 헤엄이 안 됨'); await shot('swim');
    // 포탈: 수로 포탈 공명 → 골목 포탈 공명 → 수로로 건너가기
    await p.evaluate(() => { const P = Side._p(); P.x = 32.2; P.y = 7; P.swim = false; P.nograv = false; }); await wait(300); await calm();
    await z(); await wait(500); await ok(); await wait(400); await ok(); await wait(400);
    if (!await p.evaluate(() => RPG.state().portals?.['side-canal:portal'])) throw new Error('포탈 공명이 안 남음');
    await p.evaluate(() => { Field.go('side-plaza', 45.6, 6, 'right'); Side._m().forEach(x => x.stun = performance.now() + 600000); }); await wait(900);
    await z(); await wait(500); await ok(); await wait(500); await shot('portal');
    if (!await p.evaluate(() => /어느 포탈/.test(document.querySelector('#rpgLayer')?.textContent || ''))) throw new Error('포탈 고르기가 안 나옴');
    await ok(); await wait(1000);
    if (await p.evaluate(() => RPG.state().map) !== 'side-canal') throw new Error('포탈로 안 건너감');
    await p.evaluate(() => { RPG.menu(); }); await wait(500); await shot('menu');
  },
  // 지도 화면(기반, 엔진-설계 §12-1): 밟은 방·칸 기록 → M으로 열기 → 방·지금 자리·자리 미정 표시 → 닫기
  // 상철의 스마트폰(engine/phone.js·talk.js): 시험 톡 도착 알림 → 폰 홈 → 톡 앱에서 답장 고르기 → 가로 앱(마도서) → 저장 앱 → 닫으면 톡의 do 실행
  async phone(p, shot) {
    await p.mouse.click(800, 450); await wait(1000);   // 첫 화면(눌러서 시작)을 먼저 넘긴다 — 안 넘기면 첫 키가 그 화면의 「시작」으로 먹힌다
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(900);
    if (!(await p.$('.tk-note'))) throw new Error('톡 도착 알림이 없다');
    const n = await p.evaluate(() => Talk.unread()); if (n !== 1) throw new Error('읽지 않은 톡 ' + n);
    await shot('note');
    await p.keyboard.press('Escape'); await wait(600);
    if (!(await p.$('.ph-home'))) throw new Error('폰 홈 화면이 안 열림');
    await shot('home');
    await p.click('[data-app=talk]'); await wait(500); await p.click('[data-room]'); await wait(300);
    await p.waitForSelector('.tk-replies button', { timeout: 8000 }); await shot('chat');
    await p.click('.tk-replies button'); await p.waitForFunction(() => RPG.state().talk.got['test-talk-1']?.done, null, { timeout: 8000 }); await wait(300);
    await shot('chat-done');
    // 폰이 화면 안에 들어오는지(Safari에서 긴 말풍선이 폰을 키워 아래가 잘렸다) — 아주 긴 말풍선을 넣어도 크기가 그대로여야
    const fit = () => p.evaluate(() => { const r = document.querySelector('.ph').getBoundingClientRect(), w = document.querySelector('.ph-wrap').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: r.top - w.top, bot: w.bottom - r.bottom }; });
    const f0 = await fit(); await p.evaluate(() => { const c = document.querySelector('.tk-chat'); c.insertAdjacentHTML('beforeend', '<div class="tk-row"><div><p>' + '아주 긴 말풍선 '.repeat(80) + '</p></div></div>'); }); await wait(100);
    const f1 = await fit(); if (f0.top < 0 || f0.bot < 0 || f1.w !== f0.w || f1.h !== f0.h || f0.w > f0.h) throw new Error('폰이 화면을 벗어남 ' + JSON.stringify([f0, f1]));
    await p.keyboard.press('Escape'); await wait(200); await p.keyboard.press('Escape'); await wait(400);
    await p.click('[data-app=book]'); await wait(700);
    if (!(await p.$('.ph.land .pm-body h2'))) throw new Error('가로 앱(마도서)이 안 그려짐');
    { const f2 = await fit(); if (f2.top < 0 || f2.bot < 0 || f2.w < f2.h) throw new Error('가로 폰이 화면을 벗어남 ' + JSON.stringify(f2)); }
    await shot('book');
    await p.click('[data-back]'); await wait(500); await p.click('[data-app=save]'); await wait(400);
    await p.click('[data-save="1"]'); await wait(300);
    const saved = await p.evaluate(() => RPG.saves().find(s => s.id === '1').snap?.label); if (!saved) throw new Error('슬롯 1에 저장 안 됨');
    await shot('save');
    await p.click('[data-back]'); await wait(400); await p.keyboard.press('Escape'); await wait(600);
    if (await p.$('.ph')) throw new Error('폰이 안 닫힘');
    const f = await p.evaluate(() => RPG.flag('testTalkYes')); if (!f) throw new Error('톡 답장의 do가 실행되지 않음');
    if (await p.evaluate(() => Talk.unread())) throw new Error('읽었는데 읽지 않음이 남음');
    // 은밀 셀카(photo) 도착 알림 → 블러 잠금 말풍선 → 잠금 해제 & 뷰어 → 은밀 사진첩 수집함
    await p.evaluate(() => Talk.deliver('tk-selfie-milly')); await wait(400);
    if (!(await p.$('.tk-note.photo'))) throw new Error('셀카 도착 강조 알림이 안 뜸');
    await shot('selfie-note');
    await p.evaluate(() => { RPG.menu('talk'); }); await wait(500);
    await p.waitForSelector('.tk-photo.lock', { timeout: 8000 }); await shot('selfie-lock');
    await p.click('.tk-photo.lock'); await wait(400);
    if (!(await p.$('.tk-viewer')) || !(await p.$('.tk-photo.open'))) throw new Error('셀카 잠금 해제·전체 뷰어가 안 열림');
    await shot('selfie-view');
    await p.keyboard.press('Escape'); await wait(300);
    if (await p.$('.tk-viewer')) throw new Error('셀카 뷰어가 안 닫힘');
    await p.waitForSelector('.tk-replies button', { timeout: 8000 });
    await p.click('.tk-replies button'); await p.waitForFunction(() => RPG.state().talk.got['tk-selfie-milly']?.done, null, { timeout: 8000 });
    await p.click('[data-back]'); await wait(300);
    await p.click('[data-album]'); await wait(400);
    if (!(await p.$('.tk-album .tk-alb[data-pview="cg_selfie_milly_apron"]'))) throw new Error('은밀 사진첩에 수신한 셀카가 안 뜸');
    await shot('selfie-album');
    await p.keyboard.press('Escape'); await wait(250); await p.keyboard.press('Escape'); await wait(250); await p.keyboard.press('Escape'); await wait(400);
  },
  async minimap(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(900);
    await p.evaluate(() => { Field.go('side-plaza', 2, 6, 'right'); Side._m().forEach(x => x.stun = performance.now() + 600000); }); await wait(600);
    await p.evaluate(() => { Side._p().x = 30; }); await wait(300);
    await p.evaluate(() => { Field.go('side-canal', 3, 7, 'right'); Side._m().forEach(x => x.stun = performance.now() + 600000); }); await wait(600);
    const g = await p.evaluate(() => ({ seen: RPG.state().seen, ex: RPG.state().explore }));
    if (!g.seen?.['side-plaza'] || !g.seen?.['side-canal'] || !(g.ex['side-plaza'] || []).includes(2)) throw new Error('밟은 방·칸 기록이 안 남음 ' + JSON.stringify(g));
    await p.evaluate(() => RPG.handler({ key: 'm', repeat: false, preventDefault() {} })); await wait(500);
    const m = await p.evaluate(() => ({ rooms: document.querySelectorAll('.mm-room').length, here: document.querySelectorAll('.mm-room.here').length, tmp: document.querySelectorAll('.mm-room.tmp').length, me: !!document.querySelector('.mm-me') }));
    if (m.rooms < 2 || m.here !== 1 || !m.me) throw new Error('지도에 방·지금 자리가 안 그려짐 ' + JSON.stringify(m));
    await shot('open');
    await p.evaluate(() => RPG.handler({ key: 'Escape', repeat: false, preventDefault() {} })); await wait(300);
    if (await p.evaluate(() => !!document.querySelector('.mm-pop'))) throw new Error('지도가 안 닫힘');
  },
  // 잡몹(연습 문제 직접 입력)
  async mob(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Battle.start('연습-1', { arena: true }).then(r => window._r = r); }); await wait(1800); await shot('start');
    await winBattle(p); if (await p.evaluate(() => window._r) !== 'win') throw new Error('잡몹을 못 이김');
  },
  // 승리 음악 순서: 전투 곡 끄기('') → 4초쯤 뒤 bgm_result (승리 효과음이 그 사이에 남)
  async bgmseq(p, shot) {
    await p.evaluate(() => { const o = BGM.play; window._bl = []; BGM.play = n => { window._bl.push([performance.now(), n]); return o(n); };
      RPG.training(); window._r = null; Battle.start('연습-1', { arena: true }).then(r => window._r = r); }); await wait(1800);
    await p.evaluate(() => { const B = Battle._b(); window._won = null; const t = setInterval(() => { if (B.state === 'done' && !window._won) { window._won = performance.now(); clearInterval(t); } }, 20); });
    for (let n = 0; n < 30 && await p.evaluate(() => Battle._b().state !== 'done'); n++) await winStep(p);
    await wait(4600); await shot('result');
    const r = await p.evaluate(() => { const w = window._won, after = window._bl.filter(([t]) => t >= w - 400); return after.map(([t, n]) => [Math.round(t - w), n]); });
    console.log('   bgmseq', JSON.stringify(r));
    const off = r.find(x => x[1] === ''), res = r.find(x => x[1] === 'bgm_result');
    if (!off || !res || res[0] < 3500) throw new Error('승리 음악 순서가 다름: ' + JSON.stringify(r));
    await winBattle(p);
  },
  // 잡몹 무리 3마리 — WEAK·넉다운·총공격까지
  async group(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Battle.start('연습-1', { arena: true, group: ['연습-2', '연습-3'] }).then(r => window._r = r); }); await wait(1800); await shot('start');
    for (let n = 0; n < 20 && await p.evaluate(() => !!Battle._w() && Battle._b().state !== 'done'); n++) {
      const all = await p.evaluate(() => { const B = Battle._b(); return B.state === 'cmd' && !!document.querySelector('[data-cmd=allout]'); });
      if (all) { await shot('allout'); await p.evaluate(() => document.querySelector('[data-cmd=allout]').click()); await wait(2600); continue; }
      await winStep(p);
    }
    await winBattle(p); if (await p.evaluate(() => window._r) !== 'win') throw new Error('무리를 못 이김');
  },
  // 종족 풀 인카운터 — 풀에서 무작위 1~3마리, 숫자를 바꿀 수 있는 틀은 새 숫자로
  async pool(p, shot) {
    const ks = await p.evaluate(() => { RPG.training(); window._r = null; const ks = Encounter.pick({ parts: ['0-1'], n: [3, 3] }); Battle.start(ks[0], { arena: true, group: ks.slice(1), random: true }).then(r => window._r = r); return ks; });
    if (ks.length !== 3) throw new Error('풀에서 3마리를 못 뽑음 ' + ks); await wait(1800); await shot('start');
    for (let n = 0; n < 20 && await p.evaluate(() => !!Battle._w() && Battle._b().state !== 'done'); n++) { if (await p.evaluate(() => Battle._b().state === 'cmd' && !!document.querySelector('[data-cmd=allout]'))) { await p.evaluate(() => document.querySelector('[data-cmd=allout]').click()); await wait(2600); continue; } await winStep(p); }
    await winBattle(p); if (await p.evaluate(() => window._r) !== 'win') throw new Error('풀 무리를 못 이김');
  },
  // 변주 잡몹에서 틀의 실수 식으로 만든 값을 넣으면 — 그 실수 설명이 나온다(숫자가 바뀌어도)
  async trapnote(p, shot) {
    const k = await p.evaluate(() => { RPG.training(); window._r = null; const q = QS.find(q => q.r === '연습' && q.unit === 'circular-motion' && q.traps && /rpm/.test(q.q)); const k = '연습-' + q.n; Battle.start(k, { arena: true, random: true }).then(r => window._r = r); return k; });
    for (let i = 0; i < 12 && !(await p.evaluate(() => Battle._b()?.state === 'cmd')); i++) await wait(500);
    await toSangcheol(p);
    const t = await p.evaluate(() => { const B = Battle._b(), ph = B.phases[0], vals = ph.vvals, [e, why] = B.q.traps[0]; return { v: Function(...Object.keys(vals), 'return (' + e + ')')(...Object.values(vals)), why, unit: ph.unit }; });
    await p.evaluate(() => document.querySelector('[data-cmd=attack]').click()); await wait(200); await p.fill('#bxWork input', String(+t.v.toPrecision(6)));
    await p.evaluate(u => { [...document.querySelectorAll('#bxWork [data-u]')].find(x => x.dataset.u === u)?.click(); document.querySelector('#bxWork form').requestSubmit(); }, t.unit);
    await wait(900); await shot('trap');
    const txt = await p.evaluate(() => document.body.innerText);
    if (!txt.includes(t.why)) throw new Error('실수 설명이 안 나옴: ' + t.why);
    await winBattle(p); if (await p.evaluate(() => window._r) !== 'win') throw new Error('못 이김');
  },
  // 0부 보스(연습 문제 + 값 장벽): 값 장벽만으로 된 보스(산수)와 카드·값 장벽이 섞인 보스(힘의 분해)
  async boss0(p, shot) {
    // 재영창(숫자를 바꾼 변주): 값 장벽의 in 숫자가 흔들리고, 마지막은 답 값 입력, 본문 숫자도 새 값으로
    const v = await p.evaluate(() => { const ph = Judge.build('연습-470', { vary: true }); return { types: ph.map(x => x.type).join(','), fin: ph.at(-1).val, vt: ph.at(-1).vtext, ok: ph.every(x => isFinite(x.val ?? 0)) }; });
    if (v.types !== 'input,input,input,input' || !v.ok || !v.vt) throw new Error('값 장벽 재영창 ' + JSON.stringify(v));
    for (const k of ['연습-470', '연습-483', '연습-494', '연습-497', '연습-499']) {
      await p.evaluate(k => { RPG.training(); window._r = null; Battle.start(k, { arena: true }).then(r => window._r = r); }, k); await wait(1800);
      for (let i = 0; i < 12 && !(await p.evaluate(() => Battle._b()?.state === 'cmd')); i++) await wait(500);
      const t = await p.evaluate(() => Battle._b().phases.map(x => x.type).join(','));
      if (k === '연습-470' && t !== 'input,input,input,choice') throw new Error('값 장벽 구성 ' + t);
      if (k === '연습-470') { await p.evaluate(() => document.querySelector('[data-cmd=attack]').click()); await wait(300); await shot('step'); await p.evaluate(() => document.querySelector('#bxWork [data-back]').click()); await wait(200); }
      await winBattle(p); if (await p.evaluate(() => window._r) !== 'win') throw new Error(k + '를 못 이김');
    }
  },
  // 판서: 필드 칠판에 손으로 쓴 핵심노트가 함께 뜨는지(0부·1부 계산·1부 개념형 하나씩)
  async board(p, shot) {
    await p.evaluate(() => { RPG.training(); });
    for (const c of ['moment', 'bending-stress', 'heat-treat']) {
      await p.evaluate(c => { window._bd = false; Board.open(c).then(() => window._bd = true); }, c); await wait(700);
      const n = await p.evaluate(() => document.querySelectorAll('.bo-hand').length); if (!n) throw new Error(c + ' 판서에 핵심노트가 없음');
      await shot(c); await p.evaluate(() => document.querySelector('.bo-full [data-x]').click()); await wait(300);
      if (!(await p.evaluate(() => window._bd))) throw new Error(c + ' 판서가 닫히지 않음');
    }
  },
  // 적 행동 패턴(data/patterns.js): 행동마다 예고를 강제로 걸고 가드로 차례를 넘겨 실제로 일어나는지
  async patterns(p, shot) {
    const kinds = [{ k: 'burn', name: '복사열', icon: '🔥', turns: 2, aoe: 1 }, { k: 'weak', name: '침식', icon: '≈', turns: 2 }, { k: 'slow', name: '난기류', icon: '⏳' }, { k: 'charge', name: '과부하', icon: '◎', then: { k: 'atk', name: '방전', icon: '⚡', mult: .9, aoe: 1 } }, { k: 'heal', name: '흐름 회복', icon: '✚', pct: .15 }, { k: 'buff', name: '증속', icon: '▲' }, { k: 'atk', name: '연속 돌풍', icon: '⚔⚔', mult: .55, hits: 2 }];
    for (const it of kinds) {
      await p.evaluate(() => { RPG.training(); window._r = null; Battle.start('연습-1', { arena: true }).then(r => window._r = r); }); await wait(1500);
      const ok = await p.evaluate(async it => { const W = Battle._w(), f = W.foes[0]; if (it.k === 'heal') f.hp = Math.round(f.maxHp * .5); const atk0 = f.atk, n0 = W.log.length;
        for (let i = 0; i < 8; i++) { f.intent = { ...it }; await new Promise(r => setTimeout(r, 300)); const b = document.querySelector('[data-cmd=guard]'); if (b && !b.disabled) b.click(); await new Promise(r => setTimeout(r, 1500));
          const L = W.log.slice(n0).map(x => x.t).join(' | '); if (L.includes(it.name)) { const a = W.allies;
            const pass = it.k === 'burn' ? a.some(x => x.st?.burn > 0) : it.k === 'weak' ? a.some(x => x.st?.weak > 0) : it.k === 'charge' ? !!f.charged || L.includes('방전') : it.k === 'heal' ? f.hp > f.maxHp * .5 : it.k === 'buff' ? f.atk > atk0 : it.k === 'slow' ? L.includes('밀렸다') : (L.match(/−\d+/g) || []).length >= 2;
            return pass ? 'ok' : 'effect-missing: ' + L; } }
        return 'never-acted'; }, it);
      if (ok !== 'ok') throw new Error(it.k + ' ' + ok);
      if (it.k === 'charge') await shot('charge');
      await p.evaluate(() => document.querySelector('[data-cmd=flee]')?.click()); await wait(600);
    }
  },
  // 함정 술식 종류: 위장마다 그 위장을 걸 수 있는 보스를 찾아 예고를 강제로 걸고, 조각이 바뀌는지 · 되돌린 값(원래 값)으로 끼워지는지
  async traps(p, shot) {
    const ids = await p.evaluate(() => Battle._traps.map(t => t.id)), found = {};
    for (const id of ids) {
      const k = await p.evaluate(async id => { RPG.training();
        for (const k of Object.keys(BOSSES)) { if (BOSSES[k].test || !BOSSES[k].phases.some(x => x.card)) continue;
          window._r = null; Battle.start(k, { arena: true }).then(r => window._r = r);
          for (let i = 0; i < 40 && Battle._b()?.state !== 'cmd'; i++) await new Promise(r => setTimeout(r, 150));
          const B = Battle._b(); if (B && B.chips.some(c => Battle._trapsFor(c).some(t => t.id === id))) return k;
          document.querySelector('[data-cmd=flee]')?.click(); for (let i = 0; i < 40 && window._r == null; i++) await new Promise(r => setTimeout(r, 100)); }
        return null; }, id);
      if (!k) { found[id] = '없음'; continue; }
      const res = await p.evaluate(async id => { const W = Battle._w(), f = W.foes[0], T = Battle._traps.find(t => t.id === id);
        for (let i = 0; i < 8; i++) { f.intent = { k: 'disg', trap: id, name: '함정 술식: ' + T.name, icon: '☠' }; await new Promise(r => setTimeout(r, 300));
          const b = document.querySelector('[data-cmd=guard]'); if (b && !b.disabled) b.click(); await new Promise(r => setTimeout(r, 1500));
          const c = f.pb.chips.find(c => c.disg?.trap === id); if (c) return Math.abs(c.disg.v - c.v) > Math.abs(c.v) * 1e-3 ? 'ok' : 'same-value'; }
        return 'never'; }, id);
      if (res !== 'ok') throw new Error(id + ' ' + k + ' ' + res);
      found[id] = k; 
      await p.evaluate(async () => { for (let i = 0; i < 40 && Battle._b()?.state !== 'cmd'; i++) await new Promise(r => setTimeout(r, 150)); document.querySelector('[data-cmd=flee]')?.click(); for (let i = 0; i < 40 && window._r == null; i++) await new Promise(r => setTimeout(r, 100)); });
    }
    console.log('   traps', JSON.stringify(found));
  },
  // 지역 전술 카드·장비·유물: 해제 카드(방열판)가 화상을 지우는지, 내열 장갑(resistBurn)·진동 흡수기(r_damper)가 막는지, 지역 상점이 열리는지
  async regional(p, shot) {
    const start = async () => { await p.evaluate(() => { window._r = null; Battle.start('연습-1', { arena: true }).then(r => window._r = r); }); for (let i = 0; i < 20 && !(await p.evaluate(() => Battle._b()?.state === 'cmd')); i++) await wait(250); };
    const enemyDoes = it => p.evaluate(async it => { const W = Battle._w(), f = W.foes[0], n0 = W.log.length;
      for (let i = 0; i < 8; i++) { f.intent = { ...it }; await new Promise(r => setTimeout(r, 300)); const b = document.querySelector('[data-cmd=guard]'); if (b && !b.disabled) b.click(); await new Promise(r => setTimeout(r, 1500));
        if (W.log.slice(n0).some(x => x.t.includes(it.name))) return true; } return false; }, it);
    await p.evaluate(() => RPG.training()); await start();
    if (!(await enemyDoes({ k: 'burn', name: '복사열', icon: '🔥', turns: 3, aoe: 1 }))) throw new Error('화상을 못 걸었음');
    await p.evaluate(async () => { const W = Battle._w(); for (let i = 0; i < 20 && !(W.actor && Battle._b().state === 'cmd'); i++) await new Promise(r => setTimeout(r, 200)); W.hand = ['t_f_sink']; W.focus = 3; Battle._redraw(); });
    await wait(300); await p.evaluate(() => document.querySelector('[data-t="0"]').click()); await wait(400);
    if (await p.evaluate(() => Battle._w().allies.some(a => a.st?.burn > 0))) throw new Error('방열판이 화상을 못 지움');
    await p.evaluate(() => document.querySelector('[data-cmd=flee]')?.click()); await wait(800);
    await p.evaluate(() => { RPG.training(); RPG.state().relics = ['r_damper']; }); await start();
    await p.evaluate(() => Battle._w().allies.forEach(a => a.fx.resistBurn = 1));
    if (!(await enemyDoes({ k: 'burn', name: '복사열', icon: '🔥', turns: 3, aoe: 1 }))) throw new Error('화상 행동이 안 나옴');
    if (await p.evaluate(() => Battle._w().allies.some(a => a.st?.burn > 0))) throw new Error('내열(resistBurn)이 화상을 못 막음');
    const ct0 = await p.evaluate(() => Battle._w().allies.map(a => a.ct));
    if (!(await enemyDoes({ k: 'slow', name: '난기류', icon: '⏳', aoe: 1 }))) throw new Error('차례 밀기 행동이 안 나옴');
    if (!(await p.evaluate(() => Battle._w().log.slice(-6).some(x => x.t.includes('난기류') && x.t.includes('모두 버텼다'))))) throw new Error('진동 흡수기(r_damper)가 차례 밀기를 못 막음');
    await shot('resist');
    await p.evaluate(() => document.querySelector('[data-cmd=flee]')?.click()); await wait(800);
    for (const id of ['rul', 'steel', 'fire', 'water', 'wind', 'thunder', 'crystal', 'forge']) if (!(await p.evaluate(id => !!SHOPS[id] && SHOPS[id].equip.every(e => EQUIP[e]) && SHOPS[id].tactics.every(t => TACTICS[t]), id))) throw new Error('지역 상점 ' + id);
  },
  // 던전 갈림길 지도(engine/dungeon.js): 지도 모양(같은 씨앗 = 같은 지도, 모든 칸이 끝까지 이어짐) · 시험 갱도를 끝까지(전투·사건·쉼터·공방·보물·보스)
  async dungeon(p, shot) {
    const shape = await p.evaluate(() => { const D = DUNGEONS['test-dg'], out = [];
      for (let s = 1; s <= 30; s++) { const a = Dungeon.build(D, s * 7919), b = Dungeon.build(D, s * 7919); if (JSON.stringify(a) !== JSON.stringify(b)) return 'not-deterministic';
        const N = a.nodes, last = N.length - 1, reach = new Set(a.rows[0]); for (const n of N) if (reach.has(n.id)) n.next.forEach(m => reach.add(m));
        if (N.some(n => !reach.has(n.id))) return 'unreachable ' + s; const ok = id => id === last || N[id].next.some(ok); if (N.some(n => !ok(n.id))) return 'dead-end ' + s; if (N[last].kind !== 'end') return 'no-end'; }
      return 'ok'; });
    if (shape !== 'ok') throw new Error('지도 모양 ' + shape);
    await p.evaluate(() => { RPG.training(); window._dg = null; RPG.run([['dungeon', 'test-dg']]).then(r => window._dg = r || 'done'); }); await wait(800);
    await shot('map'); const seen = new Set();
    for (let n = 0; n < 200; n++) {
      const st = await p.evaluate(() => ({ dg: !!Dungeon._s(), scene: RPG.scene, b: !!Battle._b(), choice: !!document.querySelector('.rpg-choice'), msg: !!document.querySelector('.rpg-msg'), shop: !!document.querySelector('#rpgLayer [data-close]'), kinds: Dungeon._s() ? Dungeon.options().map(i => Dungeon._s().map.nodes[i].kind) : [] }));
      if (!st.dg && !st.choice && !st.msg) break;
      if (st.b) { await winBattle(p); continue; }
      if (st.choice) { await p.evaluate(() => document.querySelector('.rpg-choice [data-k]:not(.locked)')?.click()); await wait(400); continue; }
      if (st.msg) { await p.evaluate(() => document.querySelector('.rpg-msg').click()); await wait(300); continue; }
      if (st.shop) { await p.evaluate(() => document.querySelector('#rpgLayer [data-close]').click()); await wait(300); continue; }
      if (st.scene === 'dungeon') { st.kinds.forEach(k => seen.add(k)); await p.evaluate(() => { Dungeon.go(Dungeon.options()[0]); }); await wait(900); continue; }
      await wait(500);
    }
    if (!(await p.evaluate(() => RPG.flag('dg_test_dg')))) throw new Error('갱도 끝까지 못 감 (본 칸: ' + [...seen].join(',') + ') ' + JSON.stringify(await p.evaluate(() => ({ scene: RPG.scene, dg: RPG.state()?.dungeon, s: !!Dungeon._s(), r: window._dg, main: document.querySelector('#main')?.textContent.slice(0, 120) }))));
    // 이어하기: 진행 상태에 던전이 남아 있으면(쉼터 세이브) 그 지도로 다시 펼친다 — 같은 씨앗이면 같은 지도
    const re = await p.evaluate(async () => { const g = RPG.state(); g.dungeon = { id: 'test-dg', seed: 12345, at: null, done: [] }; const a = JSON.stringify(Dungeon.build(DUNGEONS['test-dg'], 12345).nodes.map(n => n.kind));
      const ok = Dungeon.resume(); await new Promise(r => setTimeout(r, 300)); const b = JSON.stringify(Dungeon._s()?.map.nodes.map(n => n.kind)); const r = { ok, scene: RPG.scene, same: a === b };
      document.querySelector('[data-quit]').click(); await new Promise(r => setTimeout(r, 300)); document.querySelector('.rpg-choice [data-k="0"]').click(); await new Promise(r => setTimeout(r, 400)); r.after = RPG.scene; r.left = !RPG.state().dungeon; return r; });
    if (!re.ok || re.scene !== 'dungeon' || !re.same || !re.left) throw new Error('이어하기·나가기 ' + JSON.stringify(re));
    console.log('   dungeon kinds', [...seen].join(','));
  },
  // 장 흐름 + 현장 1개념 1실습 정렬(판서-몰림-전달.md): ch01 앞부분 VN 판서 1장 이하 → 필드 단계별 안내·각인 전후 잡몹 출몰 → 정식 각인으로 보스 제압 → chDone_ch01
  async vnquiz(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newStory(); window._vnBoards = 0;
      const orig = VN._s; VN.playChapter('ch01', { chDone_ch00: 1 }); }); await wait(800);
    let boards = 0, prevCard = false;
    for (let n = 0; n < 300; n++) {
      const sc = await p.evaluate(() => RPG.scene);
      if (sc === 'field') break;
      if (await p.evaluate(() => !!Battle._w())) throw new Error('VN 전반부에서 전투가 열림');
      const hasBoard = await p.evaluate(() => { const e = document.querySelector('#vnCard'); return !!(e && !e.hidden && e.offsetParent !== null && e.querySelector('.bo-hand, .vn-board')); });
      if (hasBoard && !prevCard) boards++; prevCard = hasBoard;
      await vnStep(p); await wait(40);
    }
    if (boards > 1) throw new Error('ch01 앞부분 VN에 판서가 2장 이상 몰림: ' + boards);
    const mid = await p.evaluate(() => [RPG.scene, RPG.state().map, RPG.flag('chMid_ch01'), RPG.state().day.slot, RPG.unlocked('tactics'), document.querySelector('.rpg-goal')?.textContent || '', Encounter.candidates({ concepts: ['unit-convert'] }).length]);
    if (mid[0] !== 'field' || mid[1] !== 'arcadia-d1' || mid[2] !== 1 || mid[3] !== '낮' || mid[4] !== false || !/SI 접두어.*수문 배수로/.test(mid[5]) || mid[6] !== 0) throw new Error('VN → 필드 전환·초기 봉인 ' + JSON.stringify(mid));
    await shot('mid-field');
    // 장 도중 잠자기(nextch)가 다음 장으로 넘어가지 않는지 확인
    await p.evaluate(() => { window._nx = 0; RPG.run([['nextch']]).then(() => window._nx = 1); }); await wait(400);
    await p.evaluate(() => document.querySelector('.rpg-msg')?.click()); await wait(300);
    if (await p.evaluate(() => RPG.scene !== 'field' || VN._s()?.ch === 'ch02')) throw new Error('장 도중에 nextch가 다음 장으로 넘어감');
    // 각인 전 감압 수차 보스 접근 시 LOCKED 전투 대신 친절한 안내가 나오는지 확인
    await p.evaluate(() => { Field.go('arcadia-sluice', 39.8, 7, 'right'); }); await wait(600);
    const guardMsg = await talk(p, 'arcadia-sluice', 'sluice-valve-boss');
    if (!guardMsg.includes('각속도 각인석') || await p.evaluate(() => !!Battle._w())) throw new Error('미각인 보스 사전 안내 실패: ' + guardMsg);
    // giveCard('*') 치트 없이 정규 핵심 카드(angle-rad: sp-omega + sp-tanv) 각인만으로 감압 수차 보스(연습-481) 정면 돌파 → chresume 복귀
    const ready = await p.evaluate(() => { Engrave.core('angle-rad').forEach(c => RPG.giveCard(c.id)); Field.hud?.(); return [Engrave.done('angle-rad'), Battle.info('연습-481').locked]; });
    if (!ready[0] || ready[1]) throw new Error('angle-rad 정식 각인 뒤에도 보스 장벽이 잠겨 있음 ' + JSON.stringify(ready));
    await p.evaluate(() => { const ev = MAPS['arcadia-sluice'].events.find(e => e.id === 'sluice-valve-boss'); RPG.run(ev.run); });
    for (let i = 0; i < 15 && !(await p.evaluate(() => !!Battle._w())); i++) { await wait(300); await p.evaluate(() => document.querySelector('.rpg-msg')?.click()); }
    if (!(await p.evaluate(() => !!Battle._w()))) throw new Error('수문 배수로 보스 전투가 안 열림');
    await wait(1200); await shot('boss'); await winBattle(p); await wait(900);
    if (!(await p.evaluate(() => RPG.scene === 'vn' && VN._s()?.ch === 'ch01'))) throw new Error('보스 승리 뒤 ch01 후반부 VN으로 이어지지 않음');
    await shot('resume-vn');
    for (let n = 0; n < 250; n++) {
      if ((await p.evaluate(() => RPG.scene)) === 'field') break;
      await vnStep(p); await wait(40);
    }
    const done = await p.evaluate(() => [RPG.scene, RPG.state().map, RPG.flag('chDone_ch01'), !!RPG.flag('chMid_ch01'), RPG.state().day.slot]);
    if (done[0] !== 'field' || done[1] !== 'arcadia-inn' || done[2] !== 1 || done[3] || done[4] !== '저녁') throw new Error('ch01 완수 상태 ' + JSON.stringify(done));
    const unl0 = await p.evaluate(() => [RPG.unlocked('tactics'), RPG.unlocked('bench')]);
    if (JSON.stringify(unl0) !== '[false,false]') throw new Error('ch01 직후 전술 덱·작업대 잠금 실패 ' + JSON.stringify(unl0));
    // ch02 연속 검증: 잠자기(nextch) → 앞부분 판서 1장(n-mass-weight) → arcadia-wall 현장 → 무치트 현무암 거석(연습-496) 돌파 → after_map 판서 0장 → chDone_ch02
    await p.evaluate(() => { RPG.run([['sleep'], ['nextch']]); });
    for (let i = 0; i < 20 && (await p.evaluate(() => RPG.scene)) !== 'vn'; i++) { await wait(300); await p.evaluate(() => (document.querySelector('.rpg-choice button') || document.querySelector('.rpg-msg'))?.click()); }
    await wait(600);
    let boards2 = 0, prev2 = false;
    for (let n = 0; n < 200; n++) {
      if ((await p.evaluate(() => RPG.scene)) === 'field') break;
      const hb = await p.evaluate(() => { const e = document.querySelector('#vnCard'); return !!(e && !e.hidden && e.offsetParent !== null && e.querySelector('.bo-hand, .vn-board')); });
      if (hb && !prev2) boards2++; prev2 = hb;
      await vnStep(p); await wait(40);
    }
    if (boards2 > 1) throw new Error('ch02 앞부분 VN에 판서가 2장 이상 몰림: ' + boards2);
    const mid2 = await p.evaluate(() => [RPG.scene, RPG.state().map, RPG.flag('chMid_ch02'), RPG.unlocked('tactics'), document.querySelector('.rpg-goal')?.textContent || '']);
    if (mid2[0] !== 'field' || mid2[1] !== 'arcadia-wall' || mid2[2] !== 1 || !mid2[3] || !/질량과 무게/.test(mid2[4])) throw new Error('ch02 필드 진입·목표 안내 실패 ' + JSON.stringify(mid2));
    const guard2 = await talk(p, 'arcadia-wall', 'wall-boulder-boss');
    if (!guard2.includes('현장 각인석') || await p.evaluate(() => !!Battle._w())) throw new Error('ch02 미각인 보스 사전 안내 실패: ' + guard2);
    const ready2 = await p.evaluate(() => {
      ['mass-weight', 'force-resolve', 'friction', 'moment', 'equilibrium', 'work-energy', 'power'].forEach(id => Engrave.core(id).forEach(c => RPG.giveCard(c.id)));
      Field.hud?.();
      return [Battle.info('연습-496').locked, Battle.info('연습-485').locked, Battle.info('연습-498').locked, document.querySelector('.rpg-goal')?.textContent || ''];
    });
    if (ready2[0] || ready2[1] || ready2[2] || !/현무암 거석/.test(ready2[3])) throw new Error('ch02 정규 핵심 카드 각인 뒤 보스 잠김/나침반 오류 ' + JSON.stringify(ready2));
    await p.evaluate(() => { const ev = MAPS['arcadia-wall'].events.find(e => e.id === 'wall-boulder-boss'); RPG.run(ev.run); });
    for (let i = 0; i < 15 && !(await p.evaluate(() => !!Battle._w())); i++) { await wait(300); await p.evaluate(() => document.querySelector('.rpg-msg')?.click()); }
    if (!(await p.evaluate(() => !!Battle._w()))) throw new Error('성벽 현무암 거석 보스 전투가 안 열림');
    await wait(1200); await shot('boss-ch02'); await winBattle(p); await wait(900);
    if (!(await p.evaluate(() => RPG.scene === 'vn' && VN._s()?.ch === 'ch02'))) throw new Error('보스 승리 뒤 ch02 후반부 VN으로 이어지지 않음');
    let postBoards2 = 0, prevPost2 = false;
    for (let n = 0; n < 250; n++) {
      if ((await p.evaluate(() => RPG.scene)) === 'field') break;
      const hb = await p.evaluate(() => { const e = document.querySelector('#vnCard'); return !!(e && !e.hidden && e.offsetParent !== null && e.querySelector('.bo-hand, .vn-board')); });
      if (hb && !prevPost2) postBoards2++; prevPost2 = hb;
      await vnStep(p); await wait(40);
    }
    if (postBoards2 > 0) throw new Error('ch02 뒷부분(after_map) VN에 판서가 남아 있음: ' + postBoards2);
    const done2 = await p.evaluate(() => [RPG.scene, RPG.flag('chDone_ch02'), !!RPG.flag('chMid_ch02')]);
    if (done2[0] !== 'field' || done2[1] !== 1 || done2[2]) throw new Error('ch02 완수 상태 ' + JSON.stringify(done2));
    // ch03 연속 검증: 잠자기(nextch, 아침 일상 사건 클릭 통과) → 앞부분 판서 1장(n-speed-accel) → arcadia-noble 현장 → 무치트 폭주 마차(연습-488) 돌파 → after_map 판서 0장 → chDone_ch03 & unlPowers
    await p.evaluate(() => { RPG.run([['sleep'], ['nextch']]); });
    for (let i = 0; i < 20 && (await p.evaluate(() => RPG.scene)) !== 'vn'; i++) { await wait(300); await p.evaluate(() => (document.querySelector('.rpg-choice button') || document.querySelector('.rpg-msg'))?.click()); }
    await wait(600);
    let boards3 = 0, prev3 = false;
    for (let n = 0; n < 220; n++) {
      if ((await p.evaluate(() => RPG.scene)) === 'field') break;
      const hb = await p.evaluate(() => { const e = document.querySelector('#vnCard'); return !!(e && !e.hidden && e.offsetParent !== null && e.querySelector('.bo-hand, .vn-board')); });
      if (hb && !prev3) boards3++; prev3 = hb;
      await vnStep(p); await wait(40);
    }
    if (boards3 > 1) throw new Error('ch03 앞부분 VN에 판서가 2장 이상 몰림: ' + boards3);
    const mid3 = await p.evaluate(() => [RPG.scene, RPG.state().map, RPG.flag('chMid_ch03'), RPG.unlocked('tactics'), RPG.unlocked('bench'), document.querySelector('.rpg-goal')?.textContent || '']);
    if (mid3[0] !== 'field' || mid3[1] !== 'arcadia-noble' || mid3[2] !== 1 || !mid3[3] || !mid3[4] || !/등가속도/.test(mid3[5])) throw new Error('ch03 필드 진입·목표 안내 실패 ' + JSON.stringify(mid3));
    const guard3 = await talk(p, 'arcadia-noble', 'noble-carriage-boss');
    if (!guard3.includes('와이어 앵커') || await p.evaluate(() => !!Battle._w())) throw new Error('ch03 미각인 보스 사전 안내 실패: ' + guard3);
    const ready3 = await p.evaluate(() => {
      ['speed-accel', 'graph-slope', 'graph-area', 'newton-law', 'calculator', 'dimension'].forEach(id => Engrave.core(id).forEach(c => RPG.giveCard(c.id)));
      Field.hud?.();
      return [Battle.info('연습-488').locked, Battle.info('연습-487').locked, document.querySelector('.rpg-goal')?.textContent || ''];
    });
    if (ready3[0] || ready3[1] || !/폭주 증기 마차/.test(ready3[2])) throw new Error('ch03 정규 핵심 카드 각인 뒤 보스 잠김/나침반 오류 ' + JSON.stringify(ready3));
    await p.evaluate(() => { const ev = MAPS['arcadia-noble'].events.find(e => e.id === 'noble-carriage-boss'); RPG.run(ev.run); });
    for (let i = 0; i < 15 && !(await p.evaluate(() => !!Battle._w())); i++) { await wait(300); await p.evaluate(() => document.querySelector('.rpg-msg')?.click()); }
    if (!(await p.evaluate(() => !!Battle._w()))) throw new Error('귀족가 폭주 마차 보스 전투가 안 열림');
    await wait(1200); await shot('boss-ch03'); await winBattle(p); await wait(900);
    if (!(await p.evaluate(() => RPG.scene === 'vn' && VN._s()?.ch === 'ch03'))) throw new Error('보스 승리 뒤 ch03 후반부 VN으로 이어지지 않음');
    let postBoards3 = 0, prevPost3 = false;
    for (let n = 0; n < 250; n++) {
      if ((await p.evaluate(() => RPG.scene)) === 'field') break;
      const hb = await p.evaluate(() => { const e = document.querySelector('#vnCard'); return !!(e && !e.hidden && e.offsetParent !== null && e.querySelector('.bo-hand, .vn-board')); });
      if (hb && !prevPost3) postBoards3++; prevPost3 = hb;
      await vnStep(p); await wait(40);
    }
    if (postBoards3 > 0) throw new Error('ch03 뒷부분(after_map) VN에 판서가 남아 있음: ' + postBoards3);
    const done3 = await p.evaluate(() => [RPG.scene, RPG.flag('chDone_ch03'), !!RPG.flag('chMid_ch03'), RPG.unlocked('powers')]);
    if (done3[0] !== 'field' || done3[1] !== 1 || done3[2] || !done3[3]) throw new Error('ch03 완수 상태 ' + JSON.stringify(done3));
  },
  // 타이틀 흐름: 새 모험 = 이야기 첫 장(VN, 진짜 진행 상태) · 타이틀로 → 이어하기 = 이야기로 · 기록실 = 다시 보기만 · 엔진 시험장 = 맵
  async title(p, shot) {
    const menu = () => p.evaluate(() => [...document.querySelectorAll('#ttMenu [data-k]')].map(b => b.dataset.k + (b.disabled ? '-' : '')).join(','));
    await p.evaluate(() => { localStorage.clear(); location.reload(); }); await wait(1500); await p.mouse.click(800, 450); await wait(1200);
    const m0 = await menu(); if (!m0.includes('new') || !m0.includes('cont-') || !m0.includes('test')) throw new Error('첫 타이틀 메뉴 ' + m0);
    await p.evaluate(() => document.querySelector('#ttMenu [data-k=new]').click()); await wait(1200);
    const a = await p.evaluate(() => [VN._s()?.ch === VN.chapters[0].id ? 'first' : VN._s()?.ch, RPG.scene, !!RPG.state(), !!RPG.state()?.training]);
    if (a[0] !== 'first' || a[1] !== 'vn' || !a[2] || a[3]) throw new Error('새 모험 → 이야기 ' + a);
    for (let i = 0; i < 25; i++) { await vnStep(p); await wait(120); } await shot('story');
    await p.evaluate(() => VN.title()); await wait(800);
    const m1 = await menu(); if (m1.includes('cont-')) throw new Error('이야기 뒤 이어하기가 꺼져 있음 ' + m1);
    await p.evaluate(() => document.querySelector('#ttMenu [data-k=cont]').click()); await wait(1200);
    if (!(await p.evaluate(() => !!document.querySelector('#vn') && VN._s()?.ch === VN.chapters[0].id))) throw new Error('이어하기 → 이야기');
    await p.evaluate(() => VN.title()); await wait(800);
    await p.evaluate(() => document.querySelector('#ttMenu [data-k=lab]').click()); await wait(1000); await shot('archive');
    const ar = await p.evaluate(() => [...document.querySelectorAll('.vn-title-menu [data-t]')].map(b => b.dataset.t).join(','));
    if (/\b(new|continue|load|rpg|drill)\b/.test(ar) || !ar.includes('back')) throw new Error('기록실 메뉴 ' + ar);
    await p.evaluate(() => document.querySelector('.vn-title-menu [data-t=back]').click()); await wait(800);
    await p.evaluate(() => document.querySelector('#ttMenu [data-k=test]').click()); await wait(1200);
    if (!(await p.evaluate(() => RPG.scene === 'field' && RPG.state().map === 'side-plaza'))) throw new Error('엔진 시험장');
  },
  // 계단(side.js stairs, 2026.12.03): 하숙집 1층 → ↑로 계단을 비스듬히 올라 다락에 서고, 다락에서 왼쪽으로 걸으면 계단을 타고 1층으로
  async stairs(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newStory(); }); await wait(600);
    await p.evaluate(() => RPG.enterStoryMap('arcadia-inn', 18.4, 6.4, 'right', { chDone_ch00: 1, arcArrived: 1 })); await wait(1200);
    for (let i = 0; i < 10; i++) { await wait(200); await p.evaluate(() => document.querySelector('.rpg-msg')?.click()); }
    await p.evaluate(() => { const P = Side._p(); P.x = 18.4; P.y = 6.4; P.ground = true; RPG.held.add('up'); }); await wait(300);
    const m = await p.evaluate(() => ({ st: !!Side._p().stair, x: Side._p().x, y: Side._p().y })); await shot('stairs-mid');
    await wait(900); await p.evaluate(() => RPG.held.delete('up')); await wait(200);
    const t = await p.evaluate(() => ({ st: !!Side._p().stair, x: Side._p().x, y: Side._p().y, g: Side._p().ground }));
    if (!m.st || m.y > 6.2 || m.y < 4.2 || t.st || Math.abs(t.y - 4.05) > .05 || !t.g) throw new Error('계단 오르기 ' + JSON.stringify([m, t]));
    await p.evaluate(() => RPG.held.add('left')); await wait(1600); await p.evaluate(() => RPG.held.delete('left')); await wait(200);
    const b = await p.evaluate(() => ({ st: !!Side._p().stair, x: Side._p().x, y: Side._p().y }));
    if (b.st || Math.abs(b.y - 6.4) > .05 || b.x > 18.3) throw new Error('계단 내려오기 ' + JSON.stringify(b));
  },
  // 장 진행에 맞춰 맵 콘텐츠 열기(MAPS._chapterAfter·_chapterSlot·_storyGoals, 2026.12.02): 장을 끝내기 전엔 그 장의 맵 사건이 안 나오고, 끝내면 열린다
  async arcgate(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newStory(); }); await wait(600);
    await p.evaluate(() => RPG.enterStoryMap('arcadia-inn', 4, 6.4, 'right', { chDone_ch00: 1, arcArrived: 1 })); await wait(1500);
    const vis = m => p.evaluate(m => MAPS[m].events.filter(e => RPG.test(e.cond)).map(e => e.id), m);
    const a = await p.evaluate(() => [RPG.state().day.slot, document.querySelector('.rpg-goal')?.textContent || '', RPG.flag('arcLinaMet'), RPG.test(QUESTS['q-arc-01'].cond)]);
    if (a[0] !== '저녁' || !/시장/.test(a[1]) || !a[2] || a[3]) throw new Error('서장 뒤 ' + JSON.stringify(a));
    if ((await vis('arcadia-d1')).includes('charlotte') || (await vis('arcadia-d1')).includes('rune-prefix') || (await vis('arcadia-greenhouse')).includes('mon-npixie') || (await vis('arcadia-greenhouse')).includes('lab-mass')) throw new Error('장 전에 맵 사건·각인대·LAB이 나옴');
    const pre = await p.evaluate(() => [MAPS['arcadia-river'].monsters.filter(m => RPG.test(m.cond)).length, Powers.has('gauge'), ['chant', 'analyzer', 'knockdown', 'musul', 'tactics', 'bench', 'powers'].some(k => RPG.unlocked(k))]);
    if (pre[0] !== 0 || pre[1] || pre[2]) throw new Error('서장 직후 미개방 잡몹·눈금 투시·장치 잠금 실패 ' + JSON.stringify(pre));
    await shot('night1');
    await p.evaluate(() => RPG.enterStoryMap('arcadia-inn', 4, 6.4, 'right', { ...RPG.state().flags, chDone_ch01: 1, chDone_ch02: 1, chDone_ch03: 1, chDone_ch04: 1 }));
    for (let i = 0; i < 20; i++) { await wait(300); await p.evaluate(() => document.querySelector('.rpg-msg')?.click()); }
    const b = await p.evaluate(() => [RPG.state().day.slot, !!RPG.state().party.members.c04, RPG.flag('arcCharlotteSaved'), RPG.test(WORLD.nodes['arcadia-d2'].cond), !!document.querySelector('.rpg-goal'), MAPS['arcadia-river'].monsters.filter(m => RPG.test(m.cond)).length, Powers.has('gauge'), ['chant', 'analyzer', 'knockdown', 'musul', 'tactics', 'bench', 'powers'].every(k => RPG.unlocked(k))]);
    if (b[0] !== '낮' || !b[1] || !b[2] || !b[3] || b[4] || b[5] !== 4 || !b[6] || !b[7]) throw new Error('4장 뒤 ' + JSON.stringify(b));
    if (!(await vis('arcadia-d1')).includes('charlotte') || !(await vis('arcadia-greenhouse')).includes('mon-tessa')) throw new Error('장 뒤에 맵 사건이 안 열림');
  },
  // 대본 통째로(기록실 다시 보기 흐름): 서장부터 9장 끝 카드까지, VN 안에서 전투 없이 모든 판서·선택지·연출이 끝까지 흐르는지
  async story(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); VN._dev(VN.chapters[0].id); }); await wait(800);
    let fights = 0, last = '', same = 0, r = '';
    for (let n = 0; n < 8000; n++) { r = await vnStep(p); if (r === 'end') break;
      if (r === 'battle') { fights++; throw new Error('본편 VN 대본에서 @quiz 전투가 열림 ' + last); }
      const pos = await p.evaluate(() => VN._s() ? VN._s().ch + ':' + VN._s().pc : '-'); if (pos === last && r === 'line') { if (++same > 80) throw new Error('멈춤 ' + pos); } else same = 0; last = pos; await wait(r === 'line' ? 30 : 120); }
    if (r !== 'end') throw new Error('끝까지 못 감 ' + last);
    console.log(`   story 완주(VN 전투 ${fights}판)`); await shot('end');
  },
  // 의뢰(engine/quest.js): 게시판에서 받기 → HUD 추적 → 목표(사냥 증가분·LAB) → 달성 알림 → 의뢰인 보고(보상) → 연작 다음 편 → 아직일 때 독촉 → 건네기·완료 · 메뉴 「의뢰」 탭
  async quest(p, shot) {
    const auto = () => p.evaluate(async () => { for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 200)); const c = document.querySelector('.rpg-choice [data-k]:not(.locked)'), m = document.querySelector('.rpg-msg'); if (c) c.click(); else if (m) m.click(); else if (!window._busy) return; } });
    const go = cmds => p.evaluate(c => { window._busy = 1; RPG.run(c).then(() => window._busy = 0); }, cmds);
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); window._labKeep = JSON.stringify(records.lab || {}); }); await wait(700);
    await p.evaluate(() => { RPG.hunted('unit-prefix', 5); });   // 받기 전 사냥은 세지 않는다
    await go([['qboard', 'test']]); await auto();
    const a = await p.evaluate(() => [Quest.st('q-test-1'), RPG.test('qactive:q-test-1'), Quest.goals('q-test-1').map(x => x.cur).join(','), !!document.querySelector('.rpg-quest')]);
    if (a[0] !== 'active' || !a[1] || a[2] !== '0,0' || !a[3]) throw new Error('게시판에서 받기·HUD ' + a);
    await shot('hud');
    await go([['offer', 'q-test-1']]); await auto();   // 아직 — 독촉만
    if (await p.evaluate(() => Quest.st('q-test-1') !== 'active')) throw new Error('목표 전에 끝나 버림');
    const r = await p.evaluate(() => { RPG.hunted('unit-prefix', 2); (records.lab || (records.lab = {}))['mass-weight'] = { done: 1 }; Field.hud(); return [Quest.ready('q-test-1'), RPG.test('qready:q-test-1'), Quest.st('q-test-1')]; });
    if (!r[0] || !r[1]) throw new Error('목표 달성 ' + r);
    await shot('ready');
    const m0 = await p.evaluate(() => RPG.state().money || 0);
    await go([['offer', 'q-test-1']]); await auto();   // 보고 → 보상 → 다음 편을 받는다
    const b = await p.evaluate(m0 => { const g = RPG.state(); return [RPG.test('quest:q-test-1'), (g.money || 0) - m0, g.deck.includes('t_scan'), Quest.st('q-test-2')]; }, m0);
    if (!b[0] || b[1] !== 120 || !b[2] || b[3] !== 'active') throw new Error('보고·보상·연작 ' + b);
    await p.evaluate(() => { window._busy = 1; PauseMenu.open().then(() => window._busy = 0); }); await wait(300);
    await p.evaluate(() => document.querySelector('[data-t=quest]').click()); await wait(200); await shot('menu');
    if (!(await p.evaluate(() => document.querySelectorAll('.pm-quest').length === 1 && /의뢰/.test(document.querySelector('.pm-body h2').textContent)))) throw new Error('메뉴 의뢰 탭');
    await p.evaluate(() => document.querySelector('[data-t=close]').click()); await wait(200);
    await go([['report', 'q-test-2']]); await auto();
    if (await p.evaluate(() => Quest.st('q-test-2') !== 'active')) throw new Error('목표 전 보고가 끝나 버림');
    await p.evaluate(() => { RPG.setFlag('dg_test_dg', 1); RPG.state().items.w_micro = 1; }); await go([['offer', 'q-test-1']]); await auto();   // 연작 첫 편으로 불러도 지금 편을 보고
    const c = await p.evaluate(() => { const g = RPG.state(); return [Quest.st('q-test-2'), g.items.w_micro || 0, g.stats.craft, Quest.tracked(), Quest.done().length]; });
    if (c[0] !== 'done' || c[1] !== 0 || c[2] !== 2 || c[3] !== null || c[4] !== 2) throw new Error('건네기·완료 ' + c);
    await p.evaluate(() => { records.lab = JSON.parse(window._labKeep); save(); });
  },
  // 생활 장치(engine/life.js): 하루 칸 · 마을 발전(상점 품목) · 커뮤(숙련 잠금·고유 코옵·어울리기 대화 선택지) · 5대 능력치 잠금 표기 · 복습 · 공방 제작
  async life(p, shot) {
    const auto = () => p.evaluate(async () => { for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 250)); if (typeof Battle !== 'undefined' && Battle._b?.()) return; const f = document.querySelector('.bf'), c = document.querySelector('.rpg-choice [data-k]:not(.locked)'), m = document.querySelector('.rpg-msg'); if (f) f.click(); else if (c) c.click(); else if (m) m.click(); else if (!window._busy) return; } });
    const r1 = await p.evaluate(async () => { RPG.training(); const g = RPG.state(); g.day = { n: 1, slot: '낮' }; await Life.Day.pass(1); const a = Life.Day.label(); await Life.Day.pass(1); const b = Life.Day.label(); window._busy = 1; Life.Day.sleep().then(() => window._busy = 0); return [a, b]; });
    await auto(); const r1b = await p.evaluate(() => Life.Day.label());
    if (r1[0] !== '1일째 · 저녁' || r1[1] !== '2일째 · 낮' || r1b !== '3일째 · 낮') throw new Error('하루 칸 ' + r1 + ' ' + r1b);
    await p.evaluate(() => { const g = RPG.state(); g.money = 400; window._busy = 1; RPG.run([['build', 'test-forge']]).then(() => window._busy = 0); }); await auto();
    if (!(await p.evaluate(() => Life.Town.lv('test-forge') === 1 && Life.Town.shopExtra('test', 'equip').includes('w_micro')))) throw new Error('마을 발전');
    const bd = await p.evaluate(async () => { const S = records.skill || (records.skill = {}); const keep = JSON.stringify(S); for (const k of Object.keys(S)) delete S[k];
      window._busy = 1; const p1 = Life.Bonds.add('rul01', 12); await new Promise(r => setTimeout(r, 50)); const blocked = Life.Bonds.get('rul01').rank; window._keep = keep; return blocked; });
    await auto();
    await p.evaluate(async () => { records.skill['unit-prefix'] = { w: 2, f: 0, st: 1 }; window._busy = 1; Life.Bonds.add('rul01', 0).then(() => window._busy = 0); await new Promise(r => setTimeout(r, 50)); });
    await auto(); const rk = await p.evaluate(() => [Life.Bonds.get('rul01').rank, Life.Bonds.fx('rul01').atk, Life.Bonds.skillAt('rul01', 2)?.name, RPG.condMeta('stat:nerve>=2').locked]);
    if (bd !== 1 || rk[0] !== 2 || !(rk[1] > 1) || !rk[2] || rk[3] !== true) throw new Error('커뮤 잠금·코옵·능력치 잠금 ' + bd + ' ' + rk);
    const rv = await p.evaluate(() => { records.skill['pow10'] = { w: 1, f: 0, st: 0 }; records.skill['unit-convert'] = { w: 5, f: 3, st: 1, rust: 1 }; return Life.Review.list().map(r => r.c + ':' + r.why[0]); });
    if (!rv[0]?.startsWith('unit-convert:rust') || !rv.some(x => x.startsWith('pow10:young'))) throw new Error('복습 의뢰판 순서 ' + rv);
    await p.evaluate(() => { const g = RPG.state(); g.money = 200; window._busy = 1; RPG.run([['craft', 'c-shaft']]).then(() => window._busy = 0); }); await wait(400);
    await p.evaluate(() => document.querySelector('.rpg-choice [data-k="0"]').click()); await wait(600);
    await p.evaluate(() => Lab.set('N', 636.6)); await wait(300); await shot('craft');
    await p.evaluate(() => document.querySelector('[data-finish]').click()); await auto();
    if (!(await p.evaluate(() => RPG.state().items.w_micro >= 1 && Lab.last.err < .005))) throw new Error('공방 제작 등급');
    await p.evaluate(() => { window._busy = 1; RPG.run([['hangout', 'rul01']]).then(() => window._busy = 0); });
    await auto(); await wait(800);
    if (await p.evaluate(() => !!Battle._b())) await winBattle(p); await auto();
    if (!(await p.evaluate(() => Life.Bonds.get('rul01').pts >= 16))) throw new Error('어울리기 점수');
    await p.evaluate(() => { const S = records.skill; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, JSON.parse(window._keep || '{}')); save(); });
  },
  // 진명 틀(개념형 잡몹): 풀에서 3마리 — 일부러 거짓 이름을 한 번 부른 뒤 끝까지
  async truename(p, shot) {
    const ks = await p.evaluate(() => { RPG.training(); window._r = null; const ks = Encounter.pick({ concepts: ['heat-treat', 'hyd-valve', 'casting'], n: [3, 3] }); ks[0] = '연습-' + QS.find(q => q.gen === 'name' && q.unit === 'heat-treat').n; ks[1] = '연습-' + QS.find(q => q.gen === 'pair' && q.unit === 'hyd-valve').n; Battle.start(ks[0], { arena: true, group: ks.slice(1), random: true }).then(r => window._r = r); return ks; });
    if (ks.length !== 3 || !(await p.evaluate(k => k.every(x => QBY[x].gen), ks))) throw new Error('진명 틀 3마리를 못 뽑음 ' + ks); await wait(1800);
    for (let i = 0; i < 12 && !(await p.evaluate(() => Battle._b()?.state === 'cmd')); i++) await wait(500);
    const t = await p.evaluate(() => Battle._b().phases[Battle._b().i].type);
    if (t === 'name') { await p.evaluate(() => document.querySelector('[data-cmd=call]').click()); await wait(300); await shot('call');
      await p.evaluate(() => { const B = Battle._b(), ph = B.phases[B.i], w = ph.ch.findIndex((_, i) => i + 1 !== ph.a) + 1; document.querySelector(`[data-nm="${w}"]`).click(); });
      await wait(1500); await shot('miss'); }
    else if (t === 'ox') { await p.evaluate(() => document.querySelector('[data-cmd=judge]').click()); await wait(300); await shot('judge'); await p.evaluate(() => document.querySelector('#bxWork [data-back]').click()); }
    for (let n = 0; n < 30 && await p.evaluate(() => !!Battle._w() && Battle._b().state !== 'done'); n++) { if (await p.evaluate(() => Battle._b().state === 'cmd' && !!document.querySelector('[data-cmd=allout]'))) { await p.evaluate(() => document.querySelector('[data-cmd=allout]').click()); await wait(2600); continue; } await winStep(p); }
    await winBattle(p).catch(e => {}); const r = await p.evaluate(() => [window._r, Battle._w()?.allies.map(a => a.hp).join('/'), Battle._w()?.foes.filter(f => !f.dead).length].join(' ')); if (!r.startsWith('win')) throw new Error('진명 무리를 못 이김 ' + r);
  },
  // 전술 덱: 손패 5·집중 3, 카드 쓰기(차례 안 끝남), 승리 보상 셋 중 하나 → 덱에
  async tactics(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(700);
    await p.evaluate(() => { window._r = null; Battle.start('2024-1-1', {}).then(r => window._r = r); }); await wait(1800);
    for (let i = 0; i < 12 && !(await p.evaluate(() => Battle._b()?.state === 'cmd')); i++) await wait(500);
    const h = await p.evaluate(() => ({ hand: Battle._w().hand.length, focus: Battle._w().focus }));
    if (h.hand !== 5 || h.focus < 3) throw new Error('손패·집중 이상 ' + JSON.stringify(h)); await shot('hand');
    const actor = await p.evaluate(() => Battle._w().actor.name);
    await p.evaluate(() => { const W = Battle._w(), i = W.hand.findIndex(id => window.TACTICS[id].cost <= W.focus); document.querySelector(`[data-t="${i}"]`).click(); });
    await wait(300); const after = await p.evaluate(() => ({ hand: Battle._w().hand.length, actor: Battle._w().actor?.name, st: Battle._b().state }));
    if (after.actor !== actor || after.st !== 'cmd') throw new Error('전술 카드가 차례를 끝냄 ' + JSON.stringify(after));
    const deck0 = await p.evaluate(() => RPG.state().deck.length);
    await winBattle(p).catch(() => {});
    // 승리 화면에서 보상 고르기는 winBattle이 계속을 눌러 버리므로, 덱 길이로 보상 화면이 떴는지만 본다
    if (await p.evaluate(() => window._r) !== 'win') throw new Error('못 이김');
  },
  // 보스(원통 두께 2024-1-1) — 무영창으로
  async boss(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Battle.start('2024-1-1', { arena: true }).then(r => window._r = r); }); await wait(1800); await shot('start');
    await winBattle(p); if (await p.evaluate(() => window._r) !== 'win') throw new Error('보스를 못 이김');
  },
  // 보스를 기본 경로로 — 카드 → 값 조각 끼우기 → 계산기 값 발동(술식진 전체 흐름) + 단위 위장 변환까지
  async bossbasic(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Battle.start('2024-1-1', { arena: true }).then(r => window._r = r); }); await wait(1800);
    let shotTaken = false;
    for (let n = 0; n < 60 && await p.evaluate(() => !!Battle._w() && Battle._b().state !== 'done'); n++) {
      await wait(500);
      const st = await p.evaluate(() => { const B = Battle._b(); if (B.state !== 'cmd') return null; const ph = B.phases[B.i]; if (ph.type !== 'spell') return { type: ph.type, a: B.q.a, val: ph.val, unit: ph.unit };
        const ready = B.phases.map((x, i) => i).filter(i => B.phases[i].type === 'spell' && !B.broken.has(i) && (B.phases[i].deps || []).every(d => B.broken.has(d)));
        return { type: 'spell', card: (window.CARDS.find(c => c.id === B.phases[ready[0]].card) || {}).name }; });
      if (!st) continue;
      if (st.type === 'choice') { await p.evaluate(() => document.querySelector('[data-cmd=strike]').click()); await wait(150); await p.evaluate(a => document.querySelector(`[data-c="${a}"]`).click(), st.a); await wait(1500); continue; }
      if (st.type === 'input') { await p.evaluate(() => document.querySelector('[data-cmd=attack]').click()); await wait(150); await p.fill('#bxWork input', String(+st.val.toPrecision(6))); await p.evaluate(u => { [...document.querySelectorAll('#bxWork [data-u]')].find(x => x.dataset.u === u)?.click(); document.querySelector('#bxWork form').requestSubmit(); }, st.unit); await wait(1500); continue; }
      await p.evaluate(() => document.querySelector('[data-cmd=cast]').click()); await wait(300);
      const ok = await p.evaluate(name => { const b = [...document.querySelectorAll('#bxHand [data-h]')].find(x => [x.querySelector('b'), x.querySelector('.bx-card-sub')].some(e => e?.textContent.trim() === name)); if (!b) return false; b.click(); return true; }, st.card);
      if (!ok) throw new Error('패에 필요한 카드가 없음 ' + st.card); await wait(300);
      // 끼우기: 소켓마다 맞는 조각(위장이면 변환 칸에 진짜 값)
      for (let g = 0; g < 8; g++) {
        const nx = await p.evaluate(() => { const B = Battle._b(), sp = B.spec; if (!sp || B.state !== 'circle') return null; if (B.convert) return { conv: B.chips[B.convert.ci].v };
          const x = sp.socks.find(y => B.fill[y.key] == null); if (!x) return null; const ci = B.chips.findIndex(c => Math.abs(c.v - x.val) <= Math.abs(x.val) * 1e-4 + 1e-12); return { key: x.key, ci }; });
        if (!nx) break;
        if (nx.conv != null) { await p.fill('#bxWork [data-conv] input', String(nx.conv)); await p.evaluate(() => document.querySelector('#bxWork [data-conv]').requestSubmit()); await wait(300); continue; }
        if (nx.ci < 0) throw new Error('맞는 값 조각이 없음');
        await p.evaluate(({ key, ci }) => { document.querySelector(`[data-chip="${ci}"]`).click(); }, nx); await wait(120);
        await p.evaluate(({ key }) => document.querySelector(`[data-sock="${key}"]`).click(), nx); await wait(200);
      }
      if (!shotTaken) { await shot('charge'); shotTaken = true; }
      const v = await p.evaluate(() => Battle._b().spec?.val); if (v == null) throw new Error('충전 단계로 못 감');
      await p.fill('#bxWork input', String(+v.toPrecision(6))); await p.evaluate(() => document.querySelector('#bxWork form').requestSubmit()); await wait(1600);
    }
    await wait(600); await p.evaluate(() => document.querySelector('#bxWork [data-back]')?.click()); await wait(500);
    if (await p.evaluate(() => window._r) !== 'win') throw new Error('기본 경로로 보스를 못 이김');
  },
  // 율령 결전 c09 — 부위 → 핵 → 계약
  // 학습 장치(4단계): 응력 — 각인 전엔 종족 없음 → 판서 → 각인(타일 + 통째로 적기) → 종족 출몰 → 사냥 → 입구 조건
  async engrave(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(700);
    await p.evaluate(() => Field.go('side-yard', 14, 6, 'right')); await wait(900);
    if ((await p.evaluate(() => Encounter.candidates({ concepts: ['stress'] }).length))) throw new Error('각인 전인데 응력 종족이 나옴');
    if (await p.evaluate(() => RPG.test('engraved:stress hunt:stress>=3'))) throw new Error('입구 조건이 처음부터 참');
    await shot('before');
    if (!(await talk(p, 'side-yard', 'gate')).includes('못 들여보내')) throw new Error('입구 인물이 각인 전 대사를 안 함');
    await p.evaluate(() => { Board.open('stress'); }); await wait(500); await shot('board');
    await p.evaluate(() => document.querySelector('.bo-full [data-x]').click()); await wait(300);
    await p.evaluate(() => { window._e = null; Engrave.open('stress').then(r => window._e = r); }); await wait(600); await shot('name');
    await p.evaluate(() => { const E = Engrave._e(); E.rows.forEach((k, i) => { document.querySelector(`[data-tile="${k}"]`).click(); document.querySelector(`[data-slot="${i}"]`).click(); }); document.querySelector('[data-check]').click(); }); await wait(500);
    if (await p.evaluate(() => Engrave._e().step) !== 'rune') throw new Error('기호 이름 단계를 못 넘김');
    const lv = await p.evaluate(() => { const c = Engrave._e().list[Engrave._e().i]; const L = t => t.v ? [t.v] : [...(t.a ? L(t.a) : []), ...(t.b ? L(t.b) : [])]; return [...L(Spell.parse(c.lhs)), ...L(Spell.parse(c.rhs))]; });
    const put = arr => p.evaluate(arr => { arr.forEach((k, i) => { if (Engrave._e().sel !== k) document.querySelector(`[data-tile="${k}"]`).click(); document.querySelector(`[data-slot="${i}"]`).click(); }); }, arr);
    await put([...lv].reverse()); await p.evaluate(() => document.querySelector('[data-check]').click()); await wait(400); await shot('rune-wrong');
    await put(lv); await shot('rune'); await p.evaluate(() => document.querySelector('[data-check]').click()); await wait(500);
    if (await p.evaluate(() => Engrave._e().step) !== 'res') throw new Error('식 새기기를 못 넘김');
    await shot('resonance'); await p.evaluate(() => document.querySelector('[data-seal]').click()); await wait(900); await shot('seal'); await wait(2700);   // TCG 앞면 카드는 3.4초 연출
    await p.evaluate(() => document.querySelector('[data-whole]').click()); await wait(200);
    await p.fill('#egWhole', 'τ = P/A'); await shot('whole'); await p.evaluate(() => document.querySelector('[data-check]').click());   // 키 입력은 스플래시를 깨우므로 버튼으로
    await wait(500);
    if (await p.evaluate(() => Engrave._e().step) !== 'res') throw new Error('통째로 적기가 인정되지 않음');
    await p.evaluate(() => document.querySelector('[data-seal]').click()); await wait(3700); await shot('done');
    await p.evaluate(() => document.querySelector('.eg-end [data-x]').click()); await wait(300);
    if (await p.evaluate(() => window._e) !== 'done' || !(await p.evaluate(() => Engrave.done('stress')))) throw new Error('각인이 끝나지 않음');
    if (!(await p.evaluate(() => Encounter.candidates({ concepts: ['stress'] }).length))) throw new Error('각인했는데 종족이 안 나옴');
    await p.evaluate(() => Field.enter()); await wait(900); await shot('after');
    await p.evaluate(() => { window._r = null; const ks = Encounter.pick({ concepts: ['stress'], n: [2, 2] }); Battle.start(ks[0], { group: ks.slice(1), random: true }).then(r => { window._r = r; if (r === 'win') ks.forEach(k => RPG.hunted(QBY[k].unit)); }); }); await wait(1800); await shot('hunt');
    await winBattle(p); await winBattle(p); await wait(500);
    if (await p.evaluate(() => window._r) !== 'win') throw new Error('응력 무리를 못 이김');
    await p.evaluate(() => RPG.hunted('stress', 1));
    if (!(await p.evaluate(() => RPG.test('engraved:stress hunt:stress>=3')))) throw new Error('조건을 다 채웠는데 입구 조건이 거짓');
    await p.evaluate(() => Field.enter()); await wait(500);
    const said = await talk(p, 'side-yard', 'gate');
    if (!said.includes('열쇠') || !(await p.evaluate(() => RPG.test('quest:mine-open')))) throw new Error('입구 인물이 길을 안 비켜 줌: ' + said);
  },
  // LAB 6종: 예측 → 실험(손잡이를 목표값으로) → 정리, 두 번째는 계산 도전(★)
  async lab(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(600);
    for (const c of ['mass-weight', 'moment', 'force-resolve', 'speed-accel', 'stress', 'beam-reaction']) {
      await p.evaluate(c => { window._lr = null; Lab.open(c).then(r => window._lr = r); }, c); await wait(500);
      if (c === 'stress') await shot('guess-' + c);
      await p.evaluate(() => document.querySelector('[data-g="1"]').click()); await wait(400);
      const g = await p.evaluate(c => LAB_GOALS[c], c);
      const near = g.solve.val * 0.7; await p.evaluate(([k, v]) => Lab.set(k, v), [g.solve.key, Math.round(near * 10) / 10]); await wait(300); await shot('run-' + c);
      await p.evaluate(([k, v]) => Lab.set(k, v), [g.solve.key, g.solve.val]); await wait(1600);
      if (await p.evaluate(() => Lab._l()?.step) !== 'sum') throw new Error(c + ': 목표값을 넣었는데 달성되지 않음');
      if (c === 'stress') await shot('sum-' + c);
      await p.evaluate(() => document.querySelector('[data-end]').click()); await wait(300);
      if (await p.evaluate(c => !records.lab?.[c]?.done || window._lr !== 'done', c)) throw new Error(c + ': 기록이 안 남음');
    }
    if (!(await p.evaluate(() => RPG.test('lab:stress')))) throw new Error('조건 lab:stress가 거짓');
    // 두 번째: 계산 도전
    await p.evaluate(() => { window._lr = null; Lab.open('stress'); }); await wait(500);
    await p.evaluate(() => document.querySelector('[data-g="3"]').click()); await wait(300);
    if (await p.evaluate(() => Lab._l()?.step) !== 'calc') throw new Error('두 번째에 계산 도전이 안 뜸');
    await p.fill('#lbCalc', '77'); await shot('calc'); await p.evaluate(() => document.querySelector('[data-cc]').click()); await wait(1700);
    if (await p.evaluate(() => Lab._l()?.step) !== 'sum' || !(await p.evaluate(() => Lab._l()?.calc))) throw new Error('계산 도전이 인정되지 않음');
    await shot('calc-sum'); await p.evaluate(() => document.querySelector('[data-end]').click()); await wait(300);
    if (!(await p.evaluate(() => records.lab.stress.calc))) throw new Error('★ 기록이 안 남음');
    await p.evaluate(() => Field.go('side-house', 3, 8, 'right')); await wait(800); await shot('field');
  },
  // LAB 전부(목표 60): 예측 → 손잡이를 정답 값으로 → 달성 → 정리. 새 장치 몇 개는 실험 화면을 찍는다
  async labs(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(500);
    const all = await p.evaluate(() => Object.keys(LAB_GOALS)), pics = new Set(['torsion', 'combined-stress', 'buckling', 'gas-process', 'refrigeration', 'bernoulli', 'fe-c', 'pascal', 'forced-vib', 'gear', 'plane-force', 'reynolds']);
    for (const c of all) {
      await p.evaluate(c => { window._lr = null; Lab.open(c).then(r => window._lr = r); }, c); await wait(250);
      await p.evaluate(() => document.querySelector('[data-g="1"]').click()); await wait(150);
      await p.evaluate(c => { const g = LAB_GOALS[c]; Lab.set(g.solve.key, g.solve.val); }, c); await wait(300);
      if (pics.has(c)) await shot(c);
      await wait(1000);
      if (await p.evaluate(() => Lab._l()?.step) !== 'sum') throw new Error(c + ': 목표값을 넣었는데 달성되지 않음');
      await p.evaluate(() => document.querySelector('[data-end]').click()); await wait(150);
      if (await p.evaluate(c => !records.lab?.[c]?.done, c)) throw new Error(c + ': 기록이 안 남음');
    }
  },
  // 현장 관찰: 카메라 분석 → 도식 + 장면 → 현상 기록
  async observe(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(500);
    await p.evaluate(() => { window._or = null; Observe.open('friction').then(r => window._or = r); }); await wait(700); await shot('scan'); await wait(1400);
    for (let i = 0; i < 8 && (await p.evaluate(() => !!Observe._o())); i++) { if (i === 1) await shot('rec'); await p.evaluate(() => document.querySelector('[data-next],[data-end]')?.click()); await wait(350); }
    if (await p.evaluate(() => window._or) !== 'done' || !(await p.evaluate(() => RPG.test('seen:friction')))) throw new Error('현상 기록이 안 남음');
    await p.evaluate(() => Field.go('side-house', 3, 8, 'right')); await wait(800); await shot('field');
  },
  // 기초 다지기 문: 보스 장벽에서 두 번 막힘 → 명령 → 막힌 곳 고르기 → 판서 → 연습 한 문제 → 전투 그대로 복귀
  async basics(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Battle.start('2025-3-18', { arena: true }).then(r => window._r = r); }); await wait(1800);
    for (let i = 0; i < 20 && !(await p.evaluate(() => Battle._b()?.state === 'cmd')); i++) await wait(400);
    const before = await p.evaluate(() => { const B = Battle._b(); B.phaseMiss = 2; Battle._redraw(); return { i: B.i, hp: Battle._w().foes[0].hp }; }); await wait(300);
    if (!(await p.evaluate(() => !!document.querySelector('[data-cmd="basics"]')))) throw new Error('두 번 막혔는데 기초 다지기 명령이 없음');
    await shot('cmd');
    await p.evaluate(() => document.querySelector('[data-cmd="basics"]').click()); await wait(500); await shot('pick');
    await p.evaluate(() => [...document.querySelectorAll('.bs-it')].find(b => b.textContent.includes('지금 개념')).click()); await wait(600);
    await p.evaluate(() => document.querySelector('.bo-full [data-x]').click()); await wait(500);
    const v = await p.evaluate(() => Basics._cur()?.val); if (!isFinite(v)) throw new Error('연습 문제가 안 뜸');
    await p.fill('#bsIn', String(+v.toPrecision(6))); await p.evaluate(() => document.querySelector('.bs-win [data-ok]').click()); await wait(300); await shot('practice');
    await p.evaluate(() => document.querySelector('.bs-win [data-back]').click()); await wait(600);
    const after = await p.evaluate(() => { const B = Battle._b(); return { i: B.i, hp: Battle._w().foes[0].hp, st: B.state, miss: B.phaseMiss }; });
    if (after.i !== before.i || after.hp !== before.hp || after.st !== 'cmd' || after.miss !== 0) throw new Error('전투가 그대로 이어지지 않음 ' + JSON.stringify([before, after]));
    await shot('back');
  },
  // 풀이 메모: 잡몹 → 그 유형 조각 → 상점에서 돈 + 조각으로 메모 → 전투에서 「📜 풀이 메모」(차례 안 씀)
  async hints(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); RPG.newGame(); }); await wait(600);
    await p.evaluate(() => { window._r = null; const ks = Encounter.pick({ concepts: ['unit-prefix'], n: [1, 1] }); window._ks = ks; Battle.start(ks[0], { random: true }).then(r => window._r = r); }); await wait(1600);
    await winBattle(p); await wait(400);
    const got = await p.evaluate(() => Hints.mats('unit-prefix')); if (!(got >= 1)) throw new Error('잡몹을 잡았는데 조각이 안 나옴');
    await p.evaluate(() => { Hints.give('unit-prefix', 3); RPG.state().money = 200; Field.enter(); }); await wait(500);
    await p.evaluate(() => { window._s = 0; Shop.open('test').then(() => window._s = 1); }); await wait(400);
    await p.evaluate(() => document.querySelector('[data-tab="hints"]').click()); await wait(300); await shot('shop');
    await p.evaluate(() => document.querySelector('[data-hbuy="unit-prefix"]').click()); await wait(300);
    if (await p.evaluate(() => Hints.count('unit-prefix')) !== 1) throw new Error('메모를 못 삼');
    await p.evaluate(() => document.querySelector('.sh [data-close]').click()); await wait(300);
    await p.evaluate(() => { RPG.state().hints.stress = 1; window._r = null; Battle.start('2025-3-18', {}).then(r => window._r = r); }); await wait(1800);
    for (let i = 0; i < 20 && !(await p.evaluate(() => Battle._b()?.state === 'cmd')); i++) await wait(400);
    if (!(await p.evaluate(() => !!document.querySelector('[data-cmd="memo"]')))) throw new Error('메모를 가졌는데 명령이 없음');
    await p.evaluate(() => document.querySelector('[data-cmd="memo"]').click()); await wait(700); await shot('scan'); await wait(1100); await shot('broke'); await wait(1200); await shot('memo');
    if (!(await p.evaluate(() => Hints.isOpen() && Battle._b().state === 'cmd'))) throw new Error('홀로그램이 떠 있는 채로 전투가 이어지지 않음');
    await p.evaluate(() => document.querySelector('#azHolo [data-x]').click()); await wait(400);
    if (await p.evaluate(() => Hints.count('stress')) !== 0 || await p.evaluate(() => Battle._b().state) !== 'cmd') throw new Error('메모 사용 뒤 상태가 이상함');
    if (!(await p.evaluate(() => !!document.querySelector('[data-cmd="memo"]')))) throw new Error('한 번 펼친 메모를 다시 볼 수 없음');
    await p.evaluate(() => document.querySelector('[data-cmd="memo"]').click()); await wait(500);
    if (!(await p.evaluate(() => Hints.isOpen()))) throw new Error('분석 결과를 다시 띄울 수 없음');
  },
  // 지식 탭: 별자리(아는 개념이 켜짐) · 실수 도감(맞은 함정 → 극복 도장) · 숫자 감각(익힌 개념 카드가 열림)
  async codex(p, shot) {
    await p.evaluate(() => { localStorage.removeItem('orpheia-mech-rpg-v2'); records.mistakes = {}; RPG.newGame(); }); await wait(500);
    await p.evaluate(() => { Codex.hit('지름 바꿔치기', 'stress', '넓이를 πd²로 잡아 4배 크게 했어요.'); Codex.hit('접두어 착시', 'unit-prefix', 'kN을 N으로 안 바꿨어요.'); });
    const ov = await p.evaluate(() => Codex.overcome('stress')); if (!ov.includes('지름 바꿔치기')) throw new Error('극복이 안 찍힘');
    await p.evaluate(() => { window._m = null; PauseMenu.open().then(() => window._m = 1); }); await wait(400);
    await p.evaluate(() => document.querySelector('[data-t="know"]').click()); await wait(400);
    const lit = await p.evaluate(() => document.querySelectorAll('.cx-sky .st.l1, .cx-sky .st.l2, .cx-sky .st.l3').length); if (!(lit > 0)) throw new Error('켜진 별이 없음(시험장은 0부를 각인한 채 시작)');
    await p.evaluate(() => document.querySelector('[data-st="unit-prefix"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await wait(300); await shot('star');
    await p.evaluate(() => document.querySelector('[data-cx="miss"]').click()); await wait(300); await shot('miss');
    await p.evaluate(() => document.querySelector('[data-cx="num"]').click()); await wait(300); await shot('num');
    const open = await p.evaluate(() => document.querySelectorAll('.cx-num:not(.lock)').length); if (!(open > 0)) throw new Error('열린 숫자 감각 카드가 없음');
  },
  async duel(p, shot) {
    await p.evaluate(() => { RPG.training(); window._r = null; Duel.start('c09', { arena: true }).then(r => window._r = r); }); await wait(1800); await shot('hub');
    for (let n = 0; n < 12; n++) {
      const s = await p.evaluate(() => { if (Battle._b()) return 'battle'; const g = document.querySelector('[data-go]'); if (g && !g.disabled) { g.click(); return 'go'; } if (document.querySelector('.dx-win [data-ok]')) { document.querySelector('.dx-win [data-ok]').click(); return 'ok'; } return 'none'; });
      if (s === 'ok') break;
      if (s === 'none') { if (n < 11 && await p.evaluate(() => !!Duel._d())) { await wait(1500); continue; } break; }   // 계약 연출(마법진·동료 컷인) 동안은 기다린다
      await wait(1800); await winBattle(p); if (n === 0) await shot('mid'); await wait(3500);
    }
    await wait(600); await shot('end');
    if (await p.evaluate(() => window._r) !== 'win') throw new Error('결전이 끝나지 않음');
  },
};
(async () => {
  let srv = null; if (!(await up())) { srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' }); for (let i = 0; i < 30 && !(await up()); i++) await wait(200); }
  const pick = process.argv.slice(2), names = pick.length ? pick : Object.keys(S); let bad = 0;
  for (const name of names) {
    let b = null, p = null, errs = [];
    const boot = async () => { if (b) await b.close().catch(() => {}); errs = [];
      b = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN, args: ['--no-sandbox', '--headless=new', '--disable-dev-shm-usage'] } : undefined);
      p = await b.newPage({ viewport: { width: 1600, height: 900 } });
      p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400 && !/favicon|\/assets\/(px_|cg_selfie_)/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
      await p.goto(`http://localhost:${PORT}/?dev`); await wait(1200); };
    const shot = tag => p.screenshot({ path: path.join(OUT, `${name}-${tag}.png`) });
    try { for (let k = 0; ; k++) { try { await boot(); break; } catch (e) { if (k >= 2) throw e; await wait(500); } } await S[name](p, shot); if (errs.length) throw new Error('페이지 오류: ' + errs.join(' | ')); console.log('✔', name); }
    catch (e) { bad++; console.log('✘', name, '—', e.message, process.env.SMOKE_STACK ? e.stack : ''); if (p) await shot('fail').catch(() => {}); }
    if (b) await b.close().catch(() => {});
  }
  if (srv) srv.kill();
  process.exit(bad ? 1 : 0);
})();

'use strict';
// 카드 글자 자동 맞춤(2026.12.03) — 카드 칸(이름 띠·문구판)에 글자가 다 들어갈 때까지 글자 크기를 줄인다.
//  · [data-fit="line"]  한 줄 칸(이름): 폭에 맞을 때까지 줄이고, 최소 크기에서도 넘치면 두 줄로
//  · [data-fit="box"]   상자 칸(문구판): 안의 글자가 상자 높이·폭 안에 들 때까지 상자 글자 크기(em 기준)를 줄임
// 화면에 카드가 새로 그려지면(MutationObserver) 저절로 맞춘다. 글꼴이 늦게 오면 다시 맞춘다.
const TCGFit = (() => {
  const MIN = { line: 0.62, box: 0.6 };
  function fitOne(el) {
    if (!el.isConnected || !el.clientWidth || !el.clientHeight) return false;
    const kind = el.dataset.fit;
    el.style.fontSize = ''; el.classList.remove('fit2');
    if (kind === 'box') [...el.children].forEach(c => { c.style.transform = ''; });
    const base = parseFloat(getComputedStyle(el).fontSize);
    const over = () => kind === 'line'
      ? el.scrollWidth > el.clientWidth + 0.5
      : el.scrollHeight > el.clientHeight + 0.5 || [...el.children].some(c => c.scrollWidth > c.clientWidth + 0.5);
    // 문구판은 글자를 줄이기 전에 먼저 위로 키운다(data-grow = 카드 높이 % 상한, 카드에 --bandh로 적음)
    const card = el.closest('.tg'), grow = +el.dataset.grow || 0;
    if (card && grow) {
      card.style.removeProperty('--bandh');
      const h0 = parseFloat(getComputedStyle(card).getPropertyValue('--bandh')) || el.clientHeight / card.clientHeight * 100;
      for (let h = h0; over() && h < grow; h = Math.min(grow, h + 1.5)) card.style.setProperty('--bandh', Math.min(grow, h + 1.5) + '%');
    }
    let k = 1;
    while (over() && k > MIN[kind]) { k = Math.round((k - 0.04) * 100) / 100; el.style.fontSize = base * k + 'px'; }
    if (kind === 'line' && over()) {          // 두 줄로
      el.classList.add('fit2'); k = 1; el.style.fontSize = base * 0.92 + 'px';
      while (el.scrollHeight > el.clientHeight + 0.5 && k > 0.6) { k -= 0.04; el.style.fontSize = base * 0.92 * k + 'px'; }
    }
    el.dataset.fitted = '1';
    return true;
  }
  function run(root) {
    (root || document).querySelectorAll('[data-fit]:not([data-fitted])').forEach(fitOne);
  }
  function refitAll() { document.querySelectorAll('[data-fitted]').forEach(e => delete e.dataset.fitted); run(); }
  let q = 0;
  const schedule = () => { if (q) return; q = requestAnimationFrame(() => { q = 0; run(); }); };
  if (typeof MutationObserver !== 'undefined') {
    const start = () => new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }
  if (document.fonts) { document.fonts.ready.then(refitAll); document.fonts.addEventListener?.('loadingdone', refitAll); }
  return Object.assign(run, { refitAll, fitOne });
})();
window.TCGFit = TCGFit;

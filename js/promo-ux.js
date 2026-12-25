const card = document.querySelector('#promoCard');
const next = document.querySelector('#nextPromo');
if (card && next) {
  const style = document.createElement('style');
  style.textContent = '#promoCard{touch-action:pan-y;cursor:pointer;transition:opacity .24s ease,transform .24s ease}#promoCard.promo-changing{opacity:.72;transform:translateY(2px)}#trendingRail{touch-action:pan-y;overscroll-behavior-inline:contain}';
  document.head.append(style);

  let timer = null;
  let paused = false;
  let startX = 0;
  let dragging = false;

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = () => {
    clearInterval(timer);
    if (!reduced()) timer = setInterval(() => { if (!paused) next.click(); }, 4000);
  };
  const pause = () => { paused = true; clearInterval(timer); };
  const resume = () => { paused = false; start(); };
  const change = direction => {
    if (!reduced()) {
      card.classList.add('promo-changing');
      setTimeout(() => card.classList.remove('promo-changing'), 260);
    }
    direction < 0 ? document.querySelector('#prevPromo')?.click() : next.click();
  };

  // IMPORTANT: Do NOT call setPointerCapture on #promoCard so child clicks & card navigation always fire!
  card.addEventListener('pointerdown', event => {
    if (event.target.closest('button, a')) return;
    dragging = true;
    startX = event.clientX;
    pause();
  }, { passive: true });

  card.addEventListener('pointerup', event => {
    if (!dragging) return;
    dragging = false;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 45) {
      card.dataset.justSwiped = '1';
      setTimeout(() => { delete card.dataset.justSwiped; }, 120);
      change(delta > 0 ? -1 : 1);
    }
    resume();
  }, { passive: true });

  card.addEventListener('pointercancel', () => { dragging = false; resume(); });
  card.addEventListener('mouseenter', pause);
  card.addEventListener('mouseleave', resume);
  card.addEventListener('focusin', pause);
  card.addEventListener('focusout', resume);
  start();
}

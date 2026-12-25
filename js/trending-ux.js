const rail = document.querySelector('#trendingRail');
if (rail) {
  let timer = null;
  let paused = false;
  let startX = 0;
  let dragging = false;

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = () => [...rail.querySelectorAll('.product-card')];
  const step = () => {
    const item = cards()[0];
    return item ? item.getBoundingClientRect().width + 12 : 0;
  };
  const go = direction => {
    const distance = step();
    if (!distance) return;
    const max = Math.max(0, rail.scrollWidth - rail.clientWidth);
    const current = Math.abs(rail.scrollLeft);
    let target = current + direction * distance;
    if (target >= max - 4) target = 0;
    if (target < 0) target = max;
    rail.scrollTo({ left: document.dir === 'rtl' ? -target : target, behavior: reduced() ? 'auto' : 'smooth' });
  };
  const start = () => {
    clearInterval(timer);
    if (!reduced()) timer = setInterval(() => { if (!paused) go(1); }, 4500);
  };
  const pause = () => { paused = true; clearInterval(timer); };
  const resume = () => { paused = false; start(); };

  // IMPORTANT: Do NOT call setPointerCapture on #trendingRail!
  // Capturing the pointer hijacks click events from child product cards, + add buttons, and heart icons.
  rail.addEventListener('pointerdown', event => {
    if (event.target.closest('button, a, [data-add], [data-wish]')) return;
    dragging = true;
    startX = event.clientX;
    pause();
  }, { passive: true });

  rail.addEventListener('pointerup', event => {
    if (!dragging) return;
    dragging = false;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 40) {
      rail.dataset.justSwiped = '1';
      setTimeout(() => { delete rail.dataset.justSwiped; }, 120);
      go(delta > 0 ? -1 : 1);
    }
    resume();
  }, { passive: true });

  rail.addEventListener('pointercancel', () => { dragging = false; resume(); });
  rail.addEventListener('mouseenter', pause);
  rail.addEventListener('mouseleave', resume);
  rail.addEventListener('focusin', pause);
  rail.addEventListener('focusout', resume);

  document.querySelectorAll('[data-scroll="trendingRail"]').forEach(button => {
    button.addEventListener('click', () => go(button.textContent.trim() === '‹' ? -1 : 1));
  });

  new MutationObserver(() => start()).observe(rail, { childList: true });
  start();
}

// Lightweight GPU-accelerated Micro-Interactions:
// 1) Universal Tap/Click Glow & Tactile Ripple (single event delegation)
// 2) Magnetic Heart Pop for Favorites
// 3) Scroll-Linked Flowing SVG Ribbon (stroke-dashoffset via requestAnimationFrame)

const INTERACTIVE_SELECTOR = [
  'button',
  'a',
  '.product-card',
  '.rack-card',
  '.perfume-card',
  '.perfume-spotlight',
  '.bundle-card',
  '.policy-card',
  '.brand-avatar',
  '.category-chip',
  '.nav-circle-btn',
  '.nav-all-btn',
  '.dock-btn',
  '.pay-option',
  '.gov-chip',
  '.detail-chip',
  '.color-circle',
  '.size-pill'
].join(',');

let installed = false;
let ribbonCleanup = null;

function prefersReduced() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function animationsOn() {
  return !prefersReduced() && document.documentElement.dataset.animEnabled !== 'off';
}

export function initUniversalTapGlow() {
  if (installed) return;
  installed = true;

  document.addEventListener('pointerdown', e => {
    if (!animationsOn()) return;
    const target = e.target.closest(INTERACTIVE_SELECTOR);
    if (!target || target.disabled || target.getAttribute('aria-disabled') === 'true') return;

    const tapGlowOn = document.documentElement.dataset.animTapGlow !== 'off';
    const rippleOn = document.documentElement.dataset.animRipple !== 'off';
    if (!tapGlowOn && !rippleOn) return;

    // Tactile scale + soft brushed-gold/navy glow ring
    if (tapGlowOn) {
      target.classList.remove('mkym-tap-glow');
      // Force reflow minimally only on press for immediate feedback
      void target.offsetWidth;
      target.classList.add('mkym-tap-glow');
      clearTimeout(target._tapGlowTimer);
      target._tapGlowTimer = setTimeout(() => {
        target.classList.remove('mkym-tap-glow');
      }, 360);
    }

    // Glass ripple wave from exact tap point
    if (rippleOn) {
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const computed = window.getComputedStyle(target);
      if (computed.position === 'static') {
        target.classList.add('mkym-ripple-host');
      }
      const size = Math.max(rect.width, rect.height) * 1.45;
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;

      const wave = document.createElement('span');
      wave.className = 'mkym-ripple-wave';
      wave.style.width = `${size}px`;
      wave.style.height = `${size}px`;
      wave.style.transform = `translate3d(${x}px, ${y}px, 0) scale(0)`;
      wave.style.setProperty('--rx', `${x}px`);
      wave.style.setProperty('--ry', `${y}px`);
      target.appendChild(wave);
      setTimeout(() => wave.remove(), 460);
    }
  }, { passive: true });
}

export function triggerHeartPop(btn) {
  if (!btn || !animationsOn() || document.documentElement.dataset.animHeart === 'off') return;
  btn.classList.remove('heart-pop-burst');
  void btn.offsetWidth;
  btn.classList.add('heart-pop-burst');
  setTimeout(() => btn.classList.remove('heart-pop-burst'), 460);
}

export function initScrollRibbon() {
  if (typeof ribbonCleanup === 'function') {
    ribbonCleanup();
    ribbonCleanup = null;
  }

  const section = document.querySelector('#builderSection');
  const mainPath = document.querySelector('#ribbonMainPath');
  const goldPath = document.querySelector('#ribbonGoldPath');
  if (!section || !mainPath || !goldPath) return;

  const mainLen = mainPath.getTotalLength?.() || 1000;
  const goldLen = goldPath.getTotalLength?.() || 1000;
  mainPath.style.strokeDasharray = `${mainLen}`;
  goldPath.style.strokeDasharray = `${goldLen}`;

  let ticking = false;

  const update = () => {
    ticking = false;
    if (prefersReduced() || document.documentElement.dataset.animEnabled === 'off' || document.documentElement.dataset.animScrollRibbon === 'off') {
      mainPath.style.strokeDashoffset = '0';
      goldPath.style.strokeDashoffset = '0';
      return;
    }
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height * 0.65)));
    mainPath.style.strokeDashoffset = String(mainLen * (1 - progress));
    goldPath.style.strokeDashoffset = String(goldLen * (1 - progress));
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();

  ribbonCleanup = () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
  };
}

export function initHeaderScrollGlass() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    header.classList.toggle('scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

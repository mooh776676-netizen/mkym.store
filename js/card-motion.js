const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let observer = null;

export function initCardMotion(root = document) {
  const catalogCards = [...root.querySelectorAll('#catalog .product-card')];
  if (!catalogCards.length) return;

  if (observer) {
    observer.disconnect();
    observer = null;
  }

  if (reduceMotion() || !('IntersectionObserver' in window)) {
    catalogCards.forEach(card => {
      card.classList.remove('spiral-ready', 'spiral-left', 'spiral-right');
      card.classList.add('spiral-visible');
    });
    return;
  }

  catalogCards.forEach((card, index) => {
    card.classList.remove('spiral-visible');
    card.classList.add('spiral-ready', index % 2 === 0 ? 'spiral-right' : 'spiral-left');
    card.style.transitionDelay = `${Math.min((index % 6) * 45, 220)}ms`;
  });

  observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('spiral-visible');
          observer?.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px -4% 0px' }
  );

  catalogCards.forEach(card => observer.observe(card));
}

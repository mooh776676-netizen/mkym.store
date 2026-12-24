const nav = document.querySelector('#filters');
const brandRail = document.querySelector('#brandRail');
const categoryPanel = () => document.querySelector('#categoryPanel');

let categories = [];

const TAB_ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>`,
  trend: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16l5.5-5.5 4 4L20.5 6.5"/><path d="M15 6.5h5.5V12"/></svg>`,
  tag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>`,
  brand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.8-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3z"/></svg>`,
  gift: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5.5 12.5V20h13v-7.5M12 8.5V20"/></svg>`
};

const KEY_TO_ICON = {
  all: 'home',
  home: 'home',
  products: 'grid',
  trending: 'trend',
  sale: 'tag',
  brands: 'brand',
  gift: 'gift'
};

let tabsConfig = [
  { key: 'all', label: 'الرئيسية', icon: 'home', visible: true },
  { key: 'products', label: 'المنتجات', icon: 'grid', visible: true },
  { key: 'trending', label: 'ترند اليوم', icon: 'trend', visible: true },
  { key: 'sale', label: 'العروض', icon: 'tag', visible: true },
  { key: 'brands', label: 'البرندات', icon: 'brand', visible: true },
  { key: 'gift', label: 'نسّق', icon: 'gift', visible: true }
];

const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

function dispatch(filter) {
  document.dispatchEvent(new CustomEvent('catalog-filter', { detail: { filter } }));
}

function positionPill(activeBtn) {
  const row = nav?.querySelector('.nav-all-row');
  const pill = nav?.querySelector('.liquid-tab-pill');
  if (!row || !pill || !activeBtn) return;
  const rowRect = row.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  const left = btnRect.left - rowRect.left + row.scrollLeft;
  pill.style.width = `${Math.max(48, btnRect.width)}px`;
  pill.style.transform = `translate3d(${left}px, 0, 0)`;
}

function setActive(button) {
  if (!button) return;
  nav?.querySelectorAll('[data-ux]').forEach(x => x.classList.remove('active'));
  button.classList.add('active');
  requestAnimationFrame(() => positionPill(button));
}

function showCategories() {
  const panel = categoryPanel();
  if (!panel) return;
  const mains = categories.filter(x => x.parent_id == null);
  panel.innerHTML = `<div class="category-level">${
    mains.length
      ? mains.map(x => `<button type="button" class="category-chip" data-cat="${esc(x.id)}">${esc(String(x.name || '').trim())}</button>`).join('')
      : '<span class="muted-empty">لا توجد أقسام مضافة بعد.</span>'
  }</div><div class="subcategory-level hidden"></div>`;
  panel.classList.add('expanded');
  panel.querySelectorAll('[data-cat]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.cat;
      const subs = categories.filter(x => String(x.parent_id) === String(id));
      panel.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      if (!subs.length) {
        dispatch(`category:${id}`);
        return;
      }
      const sub = panel.querySelector('.subcategory-level');
      sub.innerHTML = `<button type="button" class="category-back" data-back>‹ الأقسام</button><button type="button" class="category-chip active" data-sub="${esc(id)}">الكل</button>${subs.map(x => `<button type="button" class="category-chip" data-sub="${esc(x.id)}">${esc(String(x.name || '').trim())}</button>`).join('')}`;
      sub.classList.remove('hidden');
      panel.querySelector('.category-level').classList.add('hidden');
      sub.querySelector('[data-back]').onclick = () => {
        sub.classList.add('hidden');
        panel.querySelector('.category-level').classList.remove('hidden');
      };
      sub.querySelectorAll('[data-sub]').forEach(s => {
        s.onclick = () => {
          sub.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
          s.classList.add('active');
          dispatch(`category:${s.dataset.sub}`);
        };
      });
    };
  });
}

function normalizeLabel(t) {
  if (t.key === 'all' && (!t.label || t.label === 'الكل')) return 'الرئيسية';
  if (t.key === 'gift' && t.label === 'نسّق هديتك') return 'نسّق';
  return t.label;
}

function install() {
  if (!nav) return;
  const visibleTabs = (tabsConfig || []).filter(t => t && t.visible !== false && t.key !== 'cart');
  const currentActive = nav.querySelector('[data-ux].active')?.dataset.ux || 'all';
  nav.innerHTML = `
    <div class="nav-all-row" role="tablist">
      <span class="liquid-tab-pill" aria-hidden="true"></span>
      ${visibleTabs.map((t, i) => {
        const iconKey = t.icon || KEY_TO_ICON[t.key] || 'home';
        const svg = TAB_ICONS[iconKey] || TAB_ICONS.home;
        const label = normalizeLabel(t);
        const isActive = t.key === currentActive || (i === 0 && !visibleTabs.some(x => x.key === currentActive));
        return `
        <button type="button" role="tab" class="liquid-tab-btn has-icon ${isActive ? 'active' : ''}" data-ux="${esc(t.key)}">
          <span class="tab-ico">${svg}</span>
          <span>${esc(label)}</span>
        </button>`;
      }).join('')}
    </div>
  `;

  requestAnimationFrame(() => {
    const active = nav.querySelector('[data-ux].active') || nav.querySelector('[data-ux]');
    if (active) positionPill(active);
  });
}

nav?.addEventListener('click', event => {
  const button = event.target.closest('[data-ux]');
  if (!button) return;
  setActive(button);
  const action = button.dataset.ux;
  const panel = categoryPanel();

  if (action === 'brands') {
    brandRail?.classList.remove('hidden');
    panel?.classList.remove('expanded');
    dispatch('brands');
  } else if (action === 'gift') {
    brandRail?.classList.add('hidden');
    panel?.classList.remove('expanded');
    document.querySelector('#openGift')?.click();
  } else if (action === 'products') {
    brandRail?.classList.add('hidden');
    if (panel?.classList.contains('expanded')) {
      panel.classList.remove('expanded');
    } else {
      showCategories();
    }
    dispatch('products');
  } else if (action === 'all') {
    brandRail?.classList.add('hidden');
    panel?.classList.remove('expanded');
    dispatch('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    brandRail?.classList.add('hidden');
    panel?.classList.remove('expanded');
    dispatch(action);
  }
});

window.addEventListener('resize', () => {
  const active = nav?.querySelector('[data-ux].active');
  if (active) positionPill(active);
}, { passive: true });

document.addEventListener('site-config-tabs', event => {
  if (Array.isArray(event.detail) && event.detail.length) {
    tabsConfig = event.detail;
    install();
  }
});

document.addEventListener('brand-data', event => {
  const list = event.detail || [];
  if (!brandRail) return;
  brandRail.innerHTML = list.length
    ? list.map(b => {
        const name = String(b.name || '').trim();
        const logo = b.logo_url || b.logo_path || '';
        const fallback = name.replace(/\s+/g, '').charAt(0) || 'م';
        return `<button type="button" class="brand-avatar" data-brand="${esc(b.id)}"><span>${logo ? `<img src="${esc(logo)}" alt="${esc(name)}" loading="lazy">` : `<b class="brand-monogram">${esc(fallback)}</b>`}</span><b>${esc(name)}</b></button>`;
      }).join('')
    : '<p class="muted-empty">لا توجد براندات مضافة بعد.</p>';
  brandRail.querySelectorAll('[data-brand]').forEach(b => {
    b.onclick = () => dispatch(`brand:${b.dataset.brand}`);
  });
});

document.addEventListener('category-data', event => {
  categories = event.detail || [];
});

document.addEventListener('nav-reset-all', () => {
  const allBtn = nav?.querySelector('[data-ux="all"]');
  setActive(allBtn);
  brandRail?.classList.add('hidden');
  categoryPanel()?.classList.remove('expanded');
});

install();

const nav = document.querySelector('#filters');
const brandRail = document.querySelector('#brandRail');
const categoryPanel = () => document.querySelector('#categoryPanel');

let categories = [];

const ICONS = {
  products: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>`,
  trending: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16l5.5-5.5 4 4L20.5 6.5"/><path d="M15 6.5h5.5V12"/></svg>`,
  sale: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 5L5 19"/><circle cx="7.5" cy="7.5" r="2.2"/><circle cx="16.5" cy="16.5" r="2.2"/></svg>`,
  brands: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.8-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3z"/></svg>`,
  gift: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5.5 12.5V20h13v-7.5M12 8.5V20"/><path d="M12 8.5c-1.8 0-3.5-1.2-3.5-2.6 0-1.1.8-1.9 1.8-1.9 1.1 0 1.7 1.3 1.7 4.5zm0 0c1.8 0 3.5-1.2 3.5-2.6 0-1.1-.8-1.9-1.8-1.9-1.1 0-1.7 1.3-1.7 4.5z"/></svg>`
};

const CIRCLE_ITEMS = [
  ['products', 'المنتجات'],
  ['trending', 'ترند اليوم'],
  ['sale', 'العروض'],
  ['brands', 'البرندات'],
  ['gift', 'نسّق هديتك']
];

const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

function dispatch(filter) {
  document.dispatchEvent(new CustomEvent('catalog-filter', { detail: { filter } }));
}

function setActive(button) {
  nav?.querySelectorAll('[data-ux]').forEach(x => x.classList.remove('active'));
  button?.classList.add('active');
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

function install() {
  if (!nav) return;
  nav.innerHTML = `
    <div class="nav-all-row">
      <button type="button" class="nav-all-btn active" data-ux="all">الكل</button>
    </div>
    <div class="nav-circles-row">
      ${CIRCLE_ITEMS.map(([key, label]) => `
        <button type="button" class="nav-circle-btn" data-ux="${key}">
          <span class="nav-circle-icon">${ICONS[key]}</span>
          <span class="nav-circle-label">${label}</span>
        </button>
      `).join('')}
    </div>
  `;

  nav.addEventListener('click', event => {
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
    } else {
      brandRail?.classList.add('hidden');
      panel?.classList.remove('expanded');
      dispatch(action);
    }
  });
}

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

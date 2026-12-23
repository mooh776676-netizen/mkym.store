import './ui-cleanup.js';
import './grid-layout.js';
import './navigation-ux.js';
import './trending-ux.js';
import './promo-ux.js';
import { STORE, DEFAULT_EXCHANGE_RATE } from './config.js';
import { getProducts, getSettings, getBrands, getReviews, getCategories, getPromoCards, normalizeArabicDb, normalizeImages } from './db.js';
import { sendMessageToAI } from './chatApi.js';
import { openGiftWizard } from './giftWizard2.js';
import { claimScratchCard } from './scratchCard.js';
import { initVoiceBot } from './voiceBot.js';
import { animateCartAdd } from './cart-ux.js';
import { initCardMotion } from './card-motion.js';

let products = [];
let brands = [];
let reviews = [];
let categories = [];
let livePromos = [];
let filter = 'all';
let query = '';
let promo = 0;
let currency = localStorage.getItem('mkym_currency') === 'SAR' ? 'SAR' : 'YER';
let exchangeRate = DEFAULT_EXCHANGE_RATE;
let cart = readJson('mkym_cart', []);
let wishlist = readJson('mkym_wish', []).map(String);

const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

function readJson(key, fallback) {
  try {
    const val = JSON.parse(localStorage.getItem(key) || 'null');
    return Array.isArray(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

const SUN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>`;
const MOON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A8.8 8.8 0 1 1 11.2 3a6.9 6.9 0 0 0 9.8 9.8z"/></svg>`;

function fmt(yer) {
  const num = Number(yer || 0);
  if (currency === 'SAR') {
    const sar = num / (exchangeRate || DEFAULT_EXCHANGE_RATE);
    return `${sar.toLocaleString('en-US', { minimumFractionDigits: sar % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })} ر.س`;
  }
  return `${Math.round(num).toLocaleString('en-US')} ر.ي`;
}

function effectivePrice(p) {
  return p.sale_price > 0 && p.sale_price < p.price ? p.sale_price : p.price;
}

function coverImage(p) {
  if (p.image_url) return p.image_url;
  if (p.image_path) return p.image_path;
  if (Array.isArray(p.images) && p.images[0]) return p.images[0];
  return '';
}

function card(p, isNew = false) {
  const sale = p.sale_price > 0 && p.sale_price < p.price;
  const img = coverImage(p);
  const liked = wishlist.includes(String(p.id));
  const badges = [
    isNew ? '<span class="new-badge">جديد</span>' : '',
    sale ? `<span class="sale-badge">-${Math.round((1 - p.sale_price / p.price) * 100)}%</span>` : '',
    p.is_out_of_stock ? '<span class="stock-badge">انتهت الكمية</span>' : ''
  ].filter(Boolean).join('');

  return `
    <article class="product-card ${p.is_out_of_stock ? 'out' : ''}" data-id="${esc(p.id)}">
      <div class="product-image">
        ${badges ? `<div class="badge-stack">${badges}</div>` : ''}
        <button type="button" class="heart ${liked ? 'liked' : ''}" data-wish="${esc(p.id)}" aria-label="إضافة للمفضلة">${liked ? '♥' : '♡'}</button>
        ${img
          ? `<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy" decoding="async" draggable="false">`
          : `<div class="img-placeholder">MKYM</div>`}
      </div>
      <div class="product-info">
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.brand || p.category || 'MKYM store')}</p>
        <div class="product-meta-row">
          <div class="price-block">
            <span class="price">${fmt(effectivePrice(p))}</span>
            ${sale ? `<span class="old">${fmt(p.price)}</span>` : ''}
          </div>
          <button type="button" class="add-btn" data-add="${esc(p.id)}" aria-label="إضافة للسلة" ${p.is_out_of_stock ? 'disabled' : ''}>+</button>
        </div>
      </div>
    </article>
  `;
}

function categoryIdsWithChildren(rootId) {
  const ids = new Set([String(rootId)]);
  let changed = true;
  while (changed) {
    changed = false;
    categories.forEach(c => {
      if (c.parent_id != null && ids.has(String(c.parent_id)) && !ids.has(String(c.id))) {
        ids.add(String(c.id));
        changed = true;
      }
    });
  }
  return ids;
}

function matches(p) {
  if (filter === 'wishlist') return wishlist.includes(String(p.id));
  if (filter === 'sale') return p.sale_price > 0 && p.sale_price < p.price;
  if (filter === 'trending') return p.is_trending;
  if (filter.startsWith('brand:')) {
    const id = filter.slice(6);
    const brand = brands.find(b => String(b.id) === String(id));
    return String(p.brand_id) === String(id) || (brand && normalizeArabicDb(p.brand) === normalizeArabicDb(brand.name));
  }
  if (filter.startsWith('category:')) {
    const id = filter.slice(9);
    const ids = categoryIdsWithChildren(id);
    const names = categories.filter(c => ids.has(String(c.id))).map(c => normalizeArabicDb(c.name));
    return (p.category_id != null && ids.has(String(p.category_id)))
      || names.includes(normalizeArabicDb(p.category))
      || names.includes(normalizeArabicDb(p.subcategory));
  }
  if (['all', 'brands', 'gift', 'products'].includes(filter)) return true;
  return normalizeArabicDb(p.category) === normalizeArabicDb(filter);
}

function matchesSearch(p) {
  if (!query.trim()) return true;
  const q = normalizeArabicDb(query);
  return normalizeArabicDb(`${p.name} ${p.id} ${p.product_id || ''} ${p.sku || ''} ${p.brand || ''} ${p.category || ''}`).includes(q);
}

function renderCatalogTitle(full) {
  if (full) return 'المنتجات';
  if (query.trim()) return `نتائج البحث: ${query.trim()}`;
  if (filter === 'sale') return 'العروض والتخفيضات';
  if (filter === 'trending') return 'ترند اليوم';
  if (filter === 'wishlist') return 'المفضلة';
  if (filter === 'products') return 'المنتجات';
  if (filter === 'brands') return 'البرندات';
  if (filter.startsWith('brand:')) {
    const b = brands.find(x => String(x.id) === filter.slice(6));
    return b ? b.name : 'البرند';
  }
  if (filter.startsWith('category:')) {
    const c = categories.find(x => String(x.id) === filter.slice(9));
    return c ? c.name : 'القسم';
  }
  return filter;
}

function render() {
  const list = products.filter(p => matches(p) && matchesSearch(p));
  const full = filter === 'all' && !query.trim();

  $('#catalog').innerHTML = list.length
    ? list.map(p => card(p, false)).join('')
    : '<p class="cart-empty" style="grid-column:1/-1">لا توجد منتجات مطابقة حالياً.</p>';

  $('#resultCount').textContent = `${list.length} منتج`;
  $('#catalogTitle').textContent = renderCatalogTitle(full);
  $('#clearFilter').classList.toggle('hidden', full);

  const trendingItems = products.filter(p => p.is_trending);
  const offerItems = products.filter(p => p.sale_price > 0 && p.sale_price < p.price);
  const newestItems = [...products].slice(0, 12);

  $('#trendingSection')?.classList.toggle('hidden', !full || !trendingItems.length);
  $('#offersSection')?.classList.toggle('hidden', !full || !offerItems.length);
  $('#newSection')?.classList.toggle('hidden', !full || !newestItems.length);
  $('#builderSection')?.classList.toggle('hidden', !full);

  if (full) {
    $('#trendingRail').innerHTML = trendingItems.map(p => card(p, false)).join('');
    $('#offersRail').innerHTML = offerItems.map(p => card(p, false)).join('');
    $('#newRail').innerHTML = newestItems.map(p => card(p, true)).join('');
  }

  bindCards();
  initCardMotion(document);
  renderCart();
}

function bindCards() {
  document.querySelectorAll('[data-add]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      add(btn.dataset.add, btn);
    };
  });

  document.querySelectorAll('[data-wish]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const id = String(btn.dataset.wish);
      wishlist = wishlist.includes(id) ? wishlist.filter(x => x !== id) : [...wishlist, id];
      localStorage.setItem('mkym_wish', JSON.stringify(wishlist));
      render();
    };
  });

  document.querySelectorAll('.product-card').forEach(el => {
    el.onclick = () => openDetail(el.dataset.id);
  });
}

function add(id, source, extra = {}) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p || p.is_out_of_stock) return;
  const key = `${p.id}|${extra.color || ''}|${extra.size || ''}`;
  const existing = cart.find(x => (x._key || `${x.id}||`) === key);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      _key: key,
      id: p.id,
      name: p.name,
      price: p.price,
      sale_price: p.sale_price,
      image_url: coverImage(p),
      color: extra.color || '',
      size: extra.size || '',
      quantity: 1
    });
  }
  saveCart();
  animateCartAdd(source);
}

function saveCart() {
  localStorage.setItem('mkym_cart', JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const container = $('#cartItems');
  if (!container) return;
  if (!cart.length) {
    container.innerHTML = '<p class="cart-empty">سلة المشتريات فارغة حالياً.</p>';
    $('#cartTotal').textContent = fmt(0);
    return;
  }

  container.innerHTML = cart.map((item, idx) => {
    const img = item.image_url || item.image_path || '';
    const unit = item.sale_price > 0 && item.sale_price < item.price ? item.sale_price : item.price;
    const meta = [item.color, item.size].filter(Boolean).join(' · ');
    return `
      <div class="cart-card">
        ${img ? `<img src="${esc(img)}" alt="${esc(item.name)}">` : '<div style="width:64px;height:64px;border-radius:9px;background:var(--surface);display:grid;place-items:center;font-size:11px;color:var(--muted)">MKYM</div>'}
        <div class="cart-card-body">
          <h3 class="cart-card-title">${esc(item.name)}</h3>
          ${meta ? `<small style="color:var(--muted);font-size:11px">${esc(meta)}</small>` : ''}
          <div class="cart-card-price">${fmt(unit * item.quantity)}</div>
          <div class="cart-card-actions">
            <div class="stepper">
              <button type="button" data-q="-1" data-idx="${idx}" aria-label="إنقاص">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-q="1" data-idx="${idx}" aria-label="زيادة">+</button>
            </div>
            <button type="button" class="delete-item" data-delete="${idx}" aria-label="حذف المنتج">حذف</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  const total = cart.reduce((sum, item) => {
    const unit = item.sale_price > 0 && item.sale_price < item.price ? item.sale_price : item.price;
    return sum + unit * item.quantity;
  }, 0);
  $('#cartTotal').textContent = fmt(total);
}

function openDetail(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;

  const { gallery } = normalizeImages(p);
  const colors = (Array.isArray(p.colors) ? p.colors : []).filter(Boolean).map(c => (typeof c === 'string' ? { name: c, hex: '#C8A24A', image: '' } : c));
  const sizes = (Array.isArray(p.sizes) ? p.sizes : []).filter(Boolean).map(s => (typeof s === 'string' ? s : s?.name || '')).filter(Boolean);
  const sale = p.sale_price > 0 && p.sale_price < p.price;

  let activeIndex = 0;
  let selectedColor = '';
  let selectedSize = '';
  const allImages = [...gallery];

  const paintGallery = () => {
    const imgEl = $('#modalContent [data-detail-image]');
    if (imgEl) imgEl.src = allImages[activeIndex] || '';
    const counter = $('#modalContent [data-gallery-counter]');
    if (counter) counter.textContent = allImages.length > 1 ? `${activeIndex + 1} / ${allImages.length}` : '';
    $('#modalContent').querySelectorAll('[data-gallery-index]').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.galleryIndex) === activeIndex);
    });
  };

  $('#modalContent').innerHTML = `
    ${allImages.length ? `
      <div class="detail-gallery">
        ${allImages.length > 1 ? '<button type="button" class="gallery-arrow" data-gallery-prev aria-label="السابق">‹</button>' : '<span></span>'}
        <img class="detail-image" data-detail-image src="${esc(allImages[0])}" alt="${esc(p.name)}">
        ${allImages.length > 1 ? '<button type="button" class="gallery-arrow" data-gallery-next aria-label="التالي">›</button>' : '<span></span>'}
      </div>
      ${allImages.length > 1 ? `<div class="detail-counter" data-gallery-counter>1 / ${allImages.length}</div>` : ''}
      ${allImages.length > 1 ? `<div class="detail-thumbs">${allImages.map((src, i) => `<button type="button" class="detail-thumb ${i === 0 ? 'active' : ''}" data-gallery-index="${i}"><img src="${esc(src)}" alt="${esc(p.name)} ${i + 1}"></button>`).join('')}</div>` : ''}
    ` : ''}
    <h2 style="margin:12px 0 6px;font-size:19px;color:var(--text)">${esc(p.name)}</h2>
    <p style="margin:0 0 8px;color:var(--muted);font-size:13px">${esc(p.brand || p.category || '')}${p.product_id ? ` · كود ${esc(p.product_id)}` : ''}</p>
    <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:10px">
      <span class="price" style="font-size:18px">${fmt(effectivePrice(p))}</span>
      ${sale ? `<span class="old" style="font-size:13px">${fmt(p.price)}</span>` : ''}
    </div>
    ${p.description ? `<p style="font-size:13.5px;line-height:1.75;white-space:pre-line;color:var(--text);margin:8px 0 12px">${esc(p.description)}</p>` : ''}
    ${colors.length ? `
      <div class="detail-colors">
        <b style="font-size:13px">الألوان المتاحة</b>
        <div>${colors.map((c, i) => `<button type="button" class="color-circle" data-color-index="${i}" title="${esc(c.name)}" aria-label="${esc(c.name)}" style="background:${esc(c.hex || '#C8A24A')}"></button>`).join('')}</div>
      </div>
    ` : ''}
    ${sizes.length ? `
      <div style="margin:10px 0">
        <b style="font-size:13px">المقاسات</b>
        <div class="detail-chips">${sizes.map((s, i) => `<button type="button" class="detail-chip" data-size-index="${i}">${esc(s)}</button>`).join('')}</div>
      </div>
    ` : ''}
    <button type="button" class="gold-btn full" style="margin-top:12px" id="detailAdd" ${p.is_out_of_stock ? 'disabled' : ''}>${p.is_out_of_stock ? 'انتهت الكمية — غير متوفر حالياً' : 'إضافة للسلة'}</button>
  `;

  $('#modalContent').querySelectorAll('[data-gallery-index]').forEach(b => {
    b.onclick = () => { activeIndex = Number(b.dataset.galleryIndex); paintGallery(); };
  });
  $('#modalContent [data-gallery-prev]')?.addEventListener('click', () => {
    activeIndex = (activeIndex - 1 + allImages.length) % allImages.length;
    paintGallery();
  });
  $('#modalContent [data-gallery-next]')?.addEventListener('click', () => {
    activeIndex = (activeIndex + 1) % allImages.length;
    paintGallery();
  });
  $('#modalContent').querySelectorAll('[data-color-index]').forEach(b => {
    b.onclick = () => {
      $('#modalContent').querySelectorAll('[data-color-index]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      const color = colors[Number(b.dataset.colorIndex)];
      selectedColor = color?.name || '';
      if (color?.image) {
        const found = allImages.indexOf(color.image);
        if (found >= 0) {
          activeIndex = found;
        } else {
          allImages.unshift(color.image);
          activeIndex = 0;
        }
        paintGallery();
      }
    };
  });
  $('#modalContent').querySelectorAll('[data-size-index]').forEach(b => {
    b.onclick = () => {
      $('#modalContent').querySelectorAll('[data-size-index]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      selectedSize = sizes[Number(b.dataset.sizeIndex)] || '';
    };
  });

  $('#detailAdd').onclick = () => {
    add(p.id, $('#detailAdd'), { color: selectedColor, size: selectedSize });
    $('#modal').classList.add('hidden');
  };

  $('#modal').classList.remove('hidden');
}

function openCart() {
  $('#cartDrawer').classList.add('open');
  $('#drawerShade').classList.remove('hidden');
  renderCart();
}

function closeCart() {
  $('#cartDrawer').classList.remove('open');
  $('#drawerShade').classList.add('hidden');
}

function setFilter(next) {
  filter = next;
  query = '';
  if ($('#searchInput')) $('#searchInput').value = '';
  render();
}

function checkout() {
  if (!cart.length) return;
  const total = cart.reduce((sum, item) => {
    const unit = item.sale_price > 0 && item.sale_price < item.price ? item.sale_price : item.price;
    return sum + unit * item.quantity;
  }, 0);
  const lines = cart.map(item => {
    const unit = item.sale_price > 0 && item.sale_price < item.price ? item.sale_price : item.price;
    const extra = [item.color, item.size].filter(Boolean).join(' - ');
    return `• ${item.name}${extra ? ` (${extra})` : ''} × ${item.quantity} = ${fmt(unit * item.quantity)}`;
  }).join('\n');
  const message = `طلب جديد من MKYM store\nالعملة: ${currency === 'SAR' ? 'SAR / ر.س' : 'YER / ر.ي'}\nسعر الصرف: 1 ر.س = ${exchangeRate} ر.ي\n\n${lines}\n\nالإجمالي: ${fmt(total)}`;
  window.open(`https://wa.me/${STORE.ordersWhatsapp}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
}

const defaultPromos = [
  { tag: 'اختيارات MKYM', title: 'أناقة تليق بلحظتك', subtitle: 'عطور فاخرة وتجميل وإكسسوارات مختارة بعناية', action: 'products' },
  { tag: 'ترند اليوم', title: 'القطع الأكثر طلباً', subtitle: 'اكتشف ما يختاره عملاؤنا اليوم', action: 'trending' },
  { tag: 'الهدايا', title: 'نسّق هديتك بنفسك', subtitle: '4 خطوات سهلة لهدية جاهزة ومميزة', action: 'gift' },
  { tag: 'مسابقة اليوم', title: 'اكشط بطاقتك واربح خصمك', subtitle: 'هدية ترحيبية لمرة واحدة', action: 'scratch' }
];

function promoList() {
  return livePromos.length ? livePromos : defaultPromos;
}

function showPromo() {
  const items = promoList();
  const x = items[promo % items.length];
  $('#promoKicker').textContent = x.tag || 'MKYM store';
  $('#promoTitle').textContent = x.title || 'اكتشف اختيارات MKYM';
  $('#promoText').textContent = x.subtitle || '';
  $('#promoAction').onclick = () => {
    if (x.action === 'gift') openGift();
    else if (x.action === 'scratch') claimScratchCard().then(d => alert(d ? `مبروك! حصلت على خصم ${d}%` : 'لقد استخدمت البطاقة مسبقاً.'));
    else if (x.action === 'trending') $('#trendingSection')?.scrollIntoView({ behavior: 'smooth' });
    else if (x.action === 'offers') setFilter('sale');
    else $('#catalogSection')?.scrollIntoView({ behavior: 'smooth' });
  };
}

function openGift() {
  openGiftWizard({
    fmt,
    onAdd: gift => {
      cart.push({ ...gift, _key: gift.id });
      saveCart();
      animateCartAdd($('#openGift'));
    }
  });
}

async function chat(message) {
  const log = $('#chatLog');
  log.insertAdjacentHTML('beforeend', `<div class="user-msg">${esc(message)}</div>`);
  let reply = await sendMessageToAI({
    message,
    storeContext: { productsCount: products.length, brandsCount: brands.length, currency, exchangeRate }
  }).catch(() => null);
  if (!reply) {
    const q = normalizeArabicDb(message);
    if (q.includes('صرف') || q.includes('ريال') || q.includes('سعودي')) {
      reply = `سعر الصرف المعتمد في المتجر: 1 ر.س = ${exchangeRate} ر.ي.`;
    } else if (q.includes('واتساب') || q.includes('طلب') || q.includes('توصيل')) {
      reply = `للطلب والاستفسار تواصل معنا عبر واتساب: ${STORE.ordersWhatsapp}`;
    } else if (q.includes('عرض') || q.includes('خصم')) {
      reply = 'يمكنك تصفح العروض المتاحة من قسم العروض في أعلى الصفحة.';
    } else {
      reply = `لدينا ${products.length} منتجاً متوفراً للتصفح والطلب مباشرة عبر واتساب.`;
    }
  }
  log.insertAdjacentHTML('beforeend', `<div class="bot-msg">${esc(reply)}</div>`);
  log.scrollTop = log.scrollHeight;
}

function setTheme(next) {
  const isDark = next === 'dark';
  if (isDark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  localStorage.setItem('mkym_theme', isDark ? 'dark' : 'light');
  const btn = $('#themeBtn');
  if (btn) btn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
}

function setCurrency(next) {
  currency = next === 'SAR' ? 'SAR' : 'YER';
  localStorage.setItem('mkym_currency', currency);
  document.querySelectorAll('[data-currency]').forEach(b => b.classList.toggle('active', b.dataset.currency === currency));
  render();
  window.dispatchEvent(new Event('currencychange'));
}

function bindUI() {
  // Default theme: Crisp White + Deep Navy (light)
  setTheme(localStorage.getItem('mkym_theme') === 'dark' ? 'dark' : 'light');
  $('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

  $('#socialBtn').onclick = e => {
    e.stopPropagation();
    const open = $('#socialPopover').classList.toggle('hidden');
    $('#socialBtn').setAttribute('aria-expanded', String(!open));
  };

  $('#wishlistBtn').onclick = () => setFilter(filter === 'wishlist' ? 'all' : 'wishlist');
  $('#cartBtn').onclick = openCart;
  $('#checkoutBtn').onclick = checkout;
  $('#openGift').onclick = openGift;
  $('#modalClose').onclick = () => $('#modal').classList.add('hidden');
  $('#modal').addEventListener('click', e => {
    if (e.target === $('#modal')) $('#modal').classList.add('hidden');
  });

  $('#prevPromo').onclick = () => {
    const len = promoList().length;
    promo = (promo - 1 + len) % len;
    showPromo();
  };
  $('#nextPromo').onclick = () => {
    const len = promoList().length;
    promo = (promo + 1) % len;
    showPromo();
  };

  $('#robotBtn').onclick = () => $('#robotDrawer').classList.add('open');
  $('#robotClose').onclick = () => $('#robotDrawer').classList.remove('open');
  $('#chatForm').onsubmit = e => {
    e.preventDefault();
    const input = $('#chatInput');
    if (input.value.trim()) chat(input.value.trim());
    input.value = '';
  };

  $('#searchInput').oninput = e => {
    query = e.target.value;
    render();
  };

  $('#clearFilter').onclick = () => {
    document.dispatchEvent(new CustomEvent('nav-reset-all'));
    setFilter('all');
  };

  document.querySelectorAll('[data-currency]').forEach(b => {
    b.onclick = () => setCurrency(b.dataset.currency);
  });

  document.addEventListener('catalog-filter', e => setFilter(e.detail.filter));

  document.addEventListener('click', e => {
    if (e.target.closest('[data-close="cartDrawer"]') || e.target === $('#drawerShade')) {
      closeCart();
      return;
    }
    const step = e.target.closest('[data-q]');
    if (step) {
      const idx = Number(step.dataset.idx);
      const item = cart[idx];
      if (!item) return;
      item.quantity += Number(step.dataset.q);
      if (item.quantity < 1) cart.splice(idx, 1);
      saveCart();
      return;
    }
    const del = e.target.closest('[data-delete]');
    if (del) {
      const idx = Number(del.dataset.delete);
      if (idx >= 0 && idx < cart.length) {
        cart.splice(idx, 1);
        saveCart();
      }
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeCart();
      $('#robotDrawer').classList.remove('open');
      $('#modal').classList.add('hidden');
    }
  });
}

async function init() {
  bindUI();
  setCurrency(currency);
  showPromo();
  initVoiceBot(chat);

  const [p, s, b, r, c, pr] = await Promise.all([
    getProducts(),
    getSettings(),
    getBrands(),
    getReviews(),
    getCategories(),
    getPromoCards()
  ]);

  products = p.data || [];
  brands = b.data || [];
  reviews = r.data || [];
  categories = c.data || [];
  livePromos = pr.data || [];

  const rate = Number(s.data?.exchange_rate);
  exchangeRate = rate > 0 ? rate : DEFAULT_EXCHANGE_RATE;

  document.dispatchEvent(new CustomEvent('brand-data', { detail: brands }));
  document.dispatchEvent(new CustomEvent('category-data', { detail: categories }));
  showPromo();
  render();
}

init();

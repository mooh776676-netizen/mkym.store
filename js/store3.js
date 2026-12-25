import './ui-cleanup.js';
import './grid-layout.js';
import './navigation-ux.js';
import './trending-ux.js';
import './promo-ux.js';
import { STORE, DEFAULT_EXCHANGE_RATE } from './config.js';
import {
  getProducts, getSettings, getBrands, getReviews, getCategories, getPromoCards,
  normalizeArabicDb, normalizeImages, isVideoUrl, submitReview, logOrder, uploadImage
} from './db.js';
import { DEFAULT_SITE_CONFIG, loadSiteConfig, applySiteConfigToDOM } from './siteConfig.js';
import { initUniversalTapGlow, triggerHeartPop, initScrollRibbon, initHeaderScrollGlass } from './interactions.js';
import { sendMessageToAI } from './chatApi.js';
import { openGiftWizard } from './giftWizard2.js';
import { claimScratchCard } from './scratchCard.js';
import { initVoiceBot } from './voiceBot.js';
import { animateCartAdd } from './cart-ux.js';
import { initCardMotion } from './card-motion.js';

let siteConfig = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));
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
let selectedGovId = localStorage.getItem('mkym_gov') || '';
let activeDockKey = 'home';
let pendingDeleteIdx = null;
let upsellTimerInterval = null;
let currentUpsellPct = 0;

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

function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 2600);
}

const SUN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>`;
const MOON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A8.8 8.8 0 1 1 11.2 3a6.9 6.9 0 0 0 9.8 9.8z"/></svg>`;

const DOCK_ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>`,
  tag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>`,
  gift: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5.5 12.5V20h13v-7.5M12 8.5V20"/></svg>`,
  cart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2.2l2.1 10.6a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.5L21.5 8H6.1"/></svg>`
};

function fmt(yer) {
  const num = Number(yer || 0);
  const label1 = siteConfig?.store?.currencyPrimaryLabel || 'ر.ي';
  const label2 = siteConfig?.store?.currencySecondaryLabel || 'ر.س';
  if (currency === 'SAR') {
    const sar = num / (exchangeRate || DEFAULT_EXCHANGE_RATE);
    return `${sar.toLocaleString('en-US', { minimumFractionDigits: sar % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })} ${label2}`;
  }
  return `${Math.round(num).toLocaleString('en-US')} ${label1}`;
}

function getWhatsappNumber() {
  return String(siteConfig?.store?.ordersWhatsapp || STORE.ordersWhatsapp || '967776676326').replace(/\D/g, '') || '967776676326';
}

function effectivePrice(p) {
  return p.sale_price > 0 && p.sale_price < p.price ? p.sale_price : p.price;
}

function productVideoUrl(p) {
  if (p?.video_url && isVideoUrl(p.video_url)) return p.video_url;
  const arr = Array.isArray(p?.images) ? p.images : [];
  const found = arr.find(u => isVideoUrl(u));
  if (found) return found;
  if (isVideoUrl(p?.image_url)) return p.image_url;
  return '';
}

function coverImage(p) {
  const candidates = [p?.poster_url, p?.image_url, p?.image_path, ...(Array.isArray(p?.images) ? p.images : [])].filter(Boolean);
  const img = candidates.find(u => !isVideoUrl(u));
  return img || candidates[0] || '';
}

function renderMediaHTML(p, className = '') {
  const video = productVideoUrl(p);
  const poster = coverImage(p);
  if (video) {
    return `<video class="${className}" src="${esc(video)}" ${poster && !isVideoUrl(poster) ? `poster="${esc(poster)}"` : ''} autoplay muted loop playsinline preload="metadata"></video><span class="video-badge">▶ فيديو</span>`;
  }
  if (poster) {
    return `<img class="${className}" src="${esc(poster)}" alt="${esc(p.name)}" loading="lazy" decoding="async" draggable="false">`;
  }
  return `<div class="img-placeholder">MKYM</div>`;
}

function card(p, isNew = false) {
  const sale = p.sale_price > 0 && p.sale_price < p.price;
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
        ${renderMediaHTML(p)}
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
  if (full) return siteConfig.sectionTitles?.catalog || 'المنتجات';
  if (query.trim()) return `نتائج البحث: ${query.trim()}`;
  if (filter === 'sale') return siteConfig.sectionTitles?.offers || 'العروض والتخفيضات';
  if (filter === 'trending') return siteConfig.sectionTitles?.trending || 'ترند اليوم';
  if (filter === 'wishlist') return 'المفضلة';
  if (filter === 'products') return siteConfig.sectionTitles?.catalog || 'المنتجات';
  if (filter === 'brands') return 'البرندات';
  if (filter.startsWith('brand:')) return brands.find(x => String(x.id) === filter.slice(6))?.name || 'البرند';
  if (filter.startsWith('category:')) return categories.find(x => String(x.id) === filter.slice(9))?.name || 'القسم';
  return filter;
}

function applyAdminVisibilityAndLabels() {
  const sec = siteConfig.sections || {};
  const titles = siteConfig.sectionTitles || {};
  const btns = siteConfig.buttons || {};

  if ($('#brandNameText')) $('#brandNameText').textContent = siteConfig.store?.name || STORE.name;
  if ($('#brandHomeLink')) $('#brandHomeLink').href = `https://wa.me/${getWhatsappNumber()}`;

  $('#promoSection')?.classList.toggle('hidden', sec.promo === false);
  $('#searchSection')?.classList.toggle('hidden', sec.search === false);
  $('#filters')?.classList.toggle('hidden', sec.liquidTabs === false);
  $('#catalogSection')?.classList.toggle('hidden', sec.catalog === false);
  $('#reviewsSection')?.classList.toggle('hidden', sec.reviews === false);
  $('#policiesSection')?.classList.toggle('hidden', sec.policies === false);
  $('#mobileDock')?.classList.toggle('hidden', sec.floatingDock === false);
  $('#robotBtn')?.classList.toggle('hidden', sec.robotAssistant === false);

  if ($('#trendingTitle')) $('#trendingTitle').textContent = titles.trending || 'ترند اليوم';
  if ($('#offersTitle')) $('#offersTitle').textContent = titles.offers || 'العروض والتخفيضات';
  if ($('#newTitle')) $('#newTitle').textContent = titles.newArrivals || 'المضاف حديثاً';
  if ($('#rackTitle')) $('#rackTitle').textContent = titles.clothingRack || 'رف الأزياء المختار';
  if ($('#perfumeTitle')) $('#perfumeTitle').textContent = titles.perfumeShowcase || 'عطور فاخرة · Editorial';
  if ($('#bundlesTitle')) $('#bundlesTitle').textContent = titles.bundles || 'الباقات الجاهزة';
  if ($('#giftBuilderTitle')) $('#giftBuilderTitle').textContent = titles.giftBuilder || 'نسّق هديتك بنفسك';
  if ($('#reviewsTitle')) $('#reviewsTitle').textContent = titles.reviews || 'آراء العملاء';
  if ($('#policiesTitle')) $('#policiesTitle').textContent = titles.policies || 'سياسة الطلب والتوصيل';

  if ($('#openGift')) {
    $('#openGift').textContent = btns.giftCtaText || 'ابدأ التنسيق';
    $('#openGift').classList.toggle('hidden', btns.giftCtaVisible === false);
  }
  if ($('#checkoutBtn')) {
    $('#checkoutBtn').textContent = btns.checkoutCtaText || 'إتمام الطلب عبر واتساب';
    $('#checkoutBtn').classList.toggle('hidden', btns.checkoutCtaVisible === false);
  }
  if ($('#copyOrderBtn')) {
    $('#copyOrderBtn').textContent = btns.copyOrderText || 'نسخ الطلب';
    $('#copyOrderBtn').classList.toggle('hidden', btns.copyOrderVisible === false);
  }
  if ($('#promoAction')) {
    $('#promoAction').classList.toggle('hidden', btns.promoActionVisible === false);
  }

  document.dispatchEvent(new CustomEvent('site-config-tabs', { detail: siteConfig.tabs }));
  renderMobileDock();
  renderPolicies();
  renderReviews();
}

function renderMobileDock() {
  // Bottom dock removed — keep only the single top-header Cart badge dot in sync
  const count = cart.reduce((s, i) => s + Number(i.quantity || 1), 0);
  const dot = $('#headerCartBadge');
  if (dot) dot.classList.toggle('hidden', count <= 0);
}

function isClothingProduct(p) {
  const txt = normalizeArabicDb(`${p.category || ''} ${p.subcategory || ''} ${p.name || ''}`);
  return ['ملابس', 'فستان', 'عباية', 'جاكيت', 'قميص', 'بنطلون', 'تيشيرت', 'ثوب', 'بدلة', 'لبس', 'هودي', 'بلوزة', 'تنورة', 'طقم'].some(k => txt.includes(normalizeArabicDb(k)));
}

function isPerfumeProduct(p) {
  const txt = normalizeArabicDb(`${p.category || ''} ${p.subcategory || ''} ${p.name || ''}`);
  return ['عطر', 'عطور', 'برفان', 'عود', 'مسك', 'بخور', 'معطر', 'perfume', 'oud', 'parfum'].some(k => txt.includes(normalizeArabicDb(k)));
}

function renderClothingRack() {
  const sec = $('#rackSection');
  const rail = $('#clothingRack');
  if (!sec || !rail) return;
  const full = filter === 'all' && !query.trim();
  const enabled = siteConfig.sections?.clothingRack !== false;
  const adminRackIds = Array.isArray(siteConfig.showcase?.rackProductIds) ? siteConfig.showcase.rackProductIds.map(String) : [];
  const adminRack = adminRackIds.map(id => products.find(p => String(p.id) === id)).filter(Boolean);
  const list = adminRack.length ? adminRack : products.filter(isClothingProduct).slice(0, 12);
  sec.classList.toggle('hidden', !full || !enabled || !list.length);
  if (!full || !enabled || !list.length) return;

  rail.innerHTML = list.map(p => `
    <article class="rack-card" data-quick-add="${esc(p.id)}">
      <div class="rack-hook" aria-hidden="true"></div>
      <div class="rack-media">${renderMediaHTML(p)}</div>
      <h3>${esc(p.name)}</h3>
      <span class="price">${fmt(effectivePrice(p))}</span>
    </article>
  `).join('');
}

function renderPerfumeShowcase() {
  const sec = $('#perfumeSection');
  const box = $('#perfumeShowcase');
  if (!sec || !box) return;
  const full = filter === 'all' && !query.trim();
  const enabled = siteConfig.sections?.perfumeShowcase !== false;
  const autoPerfumes = products.filter(isPerfumeProduct);
  const chosenId = String(siteConfig.showcase?.luxuryPerfumeId || '').trim();
  const chosenSpot = chosenId ? products.find(p => String(p.id) === chosenId) : null;
  const spot = chosenSpot || autoPerfumes[0];
  const rest = autoPerfumes.filter(p => !spot || String(p.id) !== String(spot.id)).slice(0, 6);
  const list = spot ? [spot, ...rest] : rest;
  sec.classList.toggle('hidden', !full || !enabled || !list.length);
  if (!full || !enabled || !list.length) return;

  const spotLabel = siteConfig.showcase?.luxuryPerfumeLabel || '★ أفخم عطر · SPOTLIGHT';
  box.innerHTML = `
    <article class="perfume-spotlight" data-id="${esc(spot.id)}">
      <div class="perfume-spotlight-media">${renderMediaHTML(spot)}</div>
      <div>
        <small>${esc(spotLabel)}</small>
        <h3>${esc(spot.name)}</h3>
        <p>${esc(spot.description?.slice(0, 110) || spot.brand || 'رائحة فاخرة بثبات طويل وحضور لا يُنسى.')}</p>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <b style="font-size:19px;color:#C9A24A">${fmt(effectivePrice(spot))}</b>
          <button type="button" class="gold-btn promo-glass-cta" data-add="${esc(spot.id)}" ${spot.is_out_of_stock ? 'disabled' : ''}>أضف للسلة</button>
        </div>
      </div>
    </article>
    ${rest.length ? `<div class="perfume-subgrid">${rest.slice(0, 6).map(p => card(p, false)).join('')}</div>` : ''}
  `;
}

function computeBundlePricing(bundle) {
  let originalTotal = 0;
  let finalTotal = 0;
  const resolved = [];

  (bundle.items || []).forEach(bi => {
    const p = products.find(x => String(x.id) === String(bi.product_id));
    if (!p) return;
    const basePrice = effectivePrice(p);
    let itemFinal = basePrice;
    let saved = 0;
    if (bi.discount_enabled && Number(bi.discount_value) > 0) {
      if (bi.discount_type === 'amount') {
        saved = Math.min(basePrice, Number(bi.discount_value));
      } else {
        saved = Math.round(basePrice * Math.min(90, Number(bi.discount_value)) / 100);
      }
      itemFinal = Math.max(0, basePrice - saved);
    }
    originalTotal += basePrice;
    finalTotal += itemFinal;
    resolved.push({ product: p, basePrice, itemFinal, saved, bi });
  });

  return {
    resolved,
    originalTotal,
    finalTotal,
    totalSavings: Math.max(0, originalTotal - finalTotal)
  };
}

function renderBundles() {
  const sec = $('#bundlesSection');
  const grid = $('#bundlesGrid');
  if (!sec || !grid) return;
  const full = filter === 'all' && !query.trim();
  const activeBundles = (siteConfig.bundles?.items || []).filter(b => b && b.active !== false);
  const show = full && siteConfig.sections?.bundles !== false && siteConfig.bundles?.enabled !== false && activeBundles.length > 0;
  sec.classList.toggle('hidden', !show);
  if (!show) return;

  grid.innerHTML = activeBundles.map(bundle => {
    const calc = computeBundlePricing(bundle);
    if (!calc.resolved.length) return '';
    return `
      <article class="bundle-card">
        <div class="bundle-head">
          <div>
            <h3>${esc(bundle.title)}</h3>
            ${bundle.subtitle ? `<small style="color:var(--muted)">${esc(bundle.subtitle)}</small>` : ''}
          </div>
          ${calc.totalSavings > 0 ? `<span class="bundle-save-badge">وفّر ${fmt(calc.totalSavings)}</span>` : ''}
        </div>
        <div class="bundle-items-list">
          ${calc.resolved.map(r => `
            <div class="bundle-item-row">
              ${coverImage(r.product) ? `<img src="${esc(coverImage(r.product))}" alt="" loading="lazy">` : ''}
              <div class="b-name">
                ${esc(r.product.name)}
                ${r.saved > 0 ? `<span class="b-tag">${r.bi.discount_type === 'amount' ? `خصم ${fmt(r.bi.discount_value)}` : `خصم ${r.bi.discount_value}%`}</span>` : ''}
              </div>
              <div class="b-price">
                ${fmt(r.itemFinal)}
                ${r.saved > 0 ? `<span class="b-old">${fmt(r.basePrice)}</span>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
        <div class="bundle-totals">
          <span style="font-size:12.5px;color:var(--muted)">الإجمالي ${calc.totalSavings > 0 ? `<s style="margin-right:4px">${fmt(calc.originalTotal)}</s>` : ''}</span>
          <b style="font-size:17px;color:var(--navy)">${fmt(calc.finalTotal)}</b>
        </div>
        <button type="button" class="gold-btn full" data-add-bundle="${esc(bundle.id)}">أضف الباقة للسلة</button>
      </article>
    `;
  }).join('');
}

function renderReviews() {
  const listEl = $('#reviewsList');
  const pill = $('#reviewsScorePill');
  const bar = $('#reviewsRatingBar .rating-bar-fill');
  if (!listEl) return;

  const approved = reviews.filter(r => r.is_approved !== false);
  const avg = approved.length
    ? approved.reduce((s, r) => s + Math.min(5, Math.max(1, Number(r.rating || 5))), 0) / approved.length
    : 5;
  const word = avg >= 4.5 ? 'ممتاز' : avg >= 3.8 ? 'جيد جداً' : 'جيد';
  if (pill) pill.textContent = `★ ${avg.toFixed(1)} · ${word}`;
  if (bar) bar.style.width = `${Math.round((avg / 5) * 100)}%`;

  if (!approved.length) {
    listEl.innerHTML = `<div class="review-card"><div class="stars">★★★★★</div><p>يسعدنا سماع رأيك حول تجربتك مع MKYM store!</p><small>عميلنا العزيز</small></div>`;
    return;
  }

  listEl.innerHTML = approved.slice(0, 6).map(r => {
    const st = Math.min(5, Math.max(1, Number(r.rating || 5)));
    return `
      <article class="review-card">
        <div class="stars">${'★'.repeat(st)}${'☆'.repeat(5 - st)}</div>
        <p>${esc(r.body || r.comment || '')}</p>
        <small>${esc(r.customer_name || 'عميل MKYM')}</small>
      </article>
    `;
  }).join('');
}

function renderPolicies() {
  const grid = $('#policiesGrid');
  if (!grid) return;
  const active = (siteConfig.policies || DEFAULT_SITE_CONFIG.policies).filter(p => p && p.active !== false);
  grid.innerHTML = active.map(p => `
    <article class="policy-card">
      <span class="p-icon">${esc(p.icon || '✓')}</span>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.text)}</p>
    </article>
  `).join('');
}

function render() {
  const list = products.filter(p => matches(p) && matchesSearch(p));
  const full = filter === 'all' && !query.trim();
  const sec = siteConfig.sections || {};

  $('#catalog').innerHTML = list.length
    ? list.map(p => card(p, false)).join('')
    : '<p class="cart-empty" style="grid-column:1/-1">لا توجد منتجات مطابقة حالياً.</p>';

  $('#resultCount').textContent = `${list.length} منتج`;
  $('#catalogTitle').textContent = renderCatalogTitle(full);
  $('#clearFilter').classList.toggle('hidden', full);

  const trendingItems = products.filter(p => p.is_trending);
  const offerItems = products.filter(p => p.sale_price > 0 && p.sale_price < p.price);
  const newestItems = [...products].slice(0, 12);

  $('#trendingSection')?.classList.toggle('hidden', !full || sec.trending === false || !trendingItems.length);
  $('#offersSection')?.classList.toggle('hidden', !full || sec.offers === false || !offerItems.length);
  $('#newSection')?.classList.toggle('hidden', !full || sec.newArrivals === false || !newestItems.length);
  $('#builderSection')?.classList.toggle('hidden', !full || sec.giftBuilder === false);

  if (full) {
    if ($('#trendingRail')) $('#trendingRail').innerHTML = trendingItems.map(p => card(p, false)).join('');
    if ($('#offersRail')) $('#offersRail').innerHTML = offerItems.map(p => card(p, false)).join('');
    if ($('#newRail')) $('#newRail').innerHTML = newestItems.map(p => card(p, true)).join('');
  }

  renderClothingRack();
  renderPerfumeShowcase();
  renderBundles();

  bindCards();
  initCardMotion(document);
  initScrollRibbon();
  renderCart();
}

function bindCards() {
  // Delegated handlers for product cards, add-to-cart (+), favorites (♡),
  // quick-add, and bundles are attached once in bindUI() so dynamically
  // rendered rails like #trendingRail always stay 100% interactive.
}

function add(id, source, extra = {}) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p || p.is_out_of_stock) return;
  const key = `${p.id}|${extra.color || ''}|${extra.size || ''}|${extra.discountPct || 0}`;
  const existing = cart.find(x => (x._key || `${x.id}||`) === key);
  if (existing) {
    existing.quantity += 1;
  } else {
    let baseSale = p.sale_price > 0 && p.sale_price < p.price ? p.sale_price : 0;
    let finalUnit = baseSale > 0 ? baseSale : p.price;
    if (extra.discountPct > 0) {
      finalUnit = Math.max(0, Math.round(finalUnit * (1 - extra.discountPct / 100)));
      baseSale = finalUnit < p.price ? finalUnit : 0;
    }
    cart.push({
      _key: key,
      id: p.id,
      name: p.name,
      price: p.price,
      sale_price: baseSale,
      image_url: coverImage(p),
      color: extra.color || '',
      size: extra.size || '',
      quantity: 1
    });
  }
  saveCart();
  // Start countdown timer on first cart add when configured by Admin
  const upsellCfg = siteConfig.upsell || DEFAULT_SITE_CONFIG.upsell;
  if (upsellCfg.enabled !== false && upsellCfg.startTrigger === 'first_cart_add' && !sessionStorage.getItem('mkym_upsell_end')) {
    const duration = Math.max(60, Number(upsellCfg.timerSeconds || 900));
    sessionStorage.setItem('mkym_upsell_end', String(Date.now() + duration * 1000));
  }
  animateCartAdd(source);
}

function saveCart() {
  localStorage.setItem('mkym_cart', JSON.stringify(cart));
  renderCart();
  renderMobileDock();
}

function getCartMetrics(govId = selectedGovId) {
  const totalQty = cart.reduce((s, i) => s + Number(i.quantity || 1), 0);
  const rawSubtotal = cart.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 1), 0);
  const discountedSubtotal = cart.reduce((s, i) => {
    const unit = i.sale_price > 0 && i.sale_price < i.price ? i.sale_price : i.price;
    return s + Number(unit || 0) * Number(i.quantity || 1);
  }, 0);
  const savings = Math.max(0, rawSubtotal - discountedSubtotal);

  const govs = (siteConfig.delivery?.governorates || []).filter(g => g && g.active !== false);
  const gov = govs.find(g => String(g.id) === String(govId)) || null;
  const freeEnabled = Boolean(siteConfig.delivery?.freeShippingEnabled);
  const freeThreshold = Math.max(1, Number(siteConfig.delivery?.freeShippingQtyThreshold || 3));
  const isFree = freeEnabled && totalQty >= freeThreshold;
  const deliveryFee = isFree ? 0 : (gov ? Number(gov.fee || 0) : 0);

  return {
    totalQty,
    rawSubtotal,
    discountedSubtotal,
    savings,
    gov,
    isFree,
    freeThreshold,
    deliveryFee,
    finalTotal: discountedSubtotal + deliveryFee
  };
}

function renderCart() {
  const container = $('#cartItems');
  if (!container) return;
  if (!cart.length) {
    container.innerHTML = '<p class="cart-empty">سلة المشتريات فارغة حالياً.</p>';
    $('#cartSubtotal').textContent = fmt(0);
    $('#cartSavingsRow')?.classList.add('hidden');
    $('#cartDelivery').textContent = 'يُحدد بالمحافظة';
    $('#cartTotal').textContent = fmt(0);
    return;
  }

  const splitOn = siteConfig.animations?.splitDelete !== false;
  container.innerHTML = cart.map((item, idx) => {
    const img = item.image_url || item.image_path || '';
    const unit = item.sale_price > 0 && item.sale_price < item.price ? item.sale_price : item.price;
    const meta = [item.bundleTitle, item.color, item.size].filter(Boolean).join(' · ');
    const isConfirming = splitOn && pendingDeleteIdx === idx;
    return `
      <div class="cart-card">
        ${img && !isVideoUrl(img) ? `<img src="${esc(img)}" alt="${esc(item.name)}">` : '<div style="width:64px;height:64px;border-radius:9px;background:var(--surface);display:grid;place-items:center;font-size:11px;color:var(--muted)">MKYM</div>'}
        <div class="cart-card-body">
          <h3 class="cart-card-title">${esc(item.name)}</h3>
          ${meta ? `<small style="color:var(--muted);font-size:11px">${esc(meta)}</small>` : ''}
          <div class="cart-card-price">
            ${fmt(unit * item.quantity)}
            ${item.sale_price > 0 && item.sale_price < item.price ? `<s style="font-size:11px;color:var(--muted);margin-right:4px">${fmt(item.price * item.quantity)}</s>` : ''}
          </div>
          <div class="cart-card-actions">
            <div class="stepper">
              <button type="button" data-q="-1" data-idx="${idx}" aria-label="إنقاص">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-q="1" data-idx="${idx}" aria-label="زيادة">+</button>
            </div>
            ${isConfirming
              ? `<div class="split-delete">
                   <button type="button" class="split-cancel" data-del-cancel>إلغاء</button>
                   <button type="button" class="split-confirm" data-del-confirm="${idx}">تأكيد</button>
                 </div>`
              : `<button type="button" class="delete-item" data-delete="${idx}" aria-label="حذف المنتج">حذف</button>`
            }
          </div>
        </div>
      </div>
    `;
  }).join('');

  const m = getCartMetrics();
  $('#cartSubtotal').textContent = fmt(m.rawSubtotal);
  $('#cartSavingsRow')?.classList.toggle('hidden', m.savings <= 0);
  if ($('#cartSavings')) $('#cartSavings').textContent = `− ${fmt(m.savings)}`;
  if ($('#cartDelivery')) {
    if (m.isFree) $('#cartDelivery').textContent = 'مجاني 🎉';
    else if (m.gov) $('#cartDelivery').textContent = `${fmt(m.deliveryFee)} (${m.gov.name})`;
    else $('#cartDelivery').textContent = 'يُحدد بالمحافظة';
  }
  $('#cartTotal').textContent = fmt(m.finalTotal);
}

function buildOrderText({ invoiceNo = '', customerName = '', phone = '', gov = null, areaLandmark = '', notes = '', paymentLabel = '', receiptUrl = '' } = {}) {
  const m = getCartMetrics(gov?.id || selectedGovId);
  const lines = cart.map(item => {
    const unit = item.sale_price > 0 && item.sale_price < item.price ? item.sale_price : item.price;
    const extra = [item.bundleTitle, item.color, item.size].filter(Boolean).join(' - ');
    return `• ${item.name}${extra ? ` (${extra})` : ''} × ${item.quantity} = ${fmt(unit * item.quantity)}`;
  }).join('\n');

  const parts = [`فاتورة طلب من متجر MKYMSTORE`];
  if (invoiceNo) parts.push(`رقم الفاتورة: ${invoiceNo}`);
  if (customerName) parts.push(`العميل: ${customerName}`);
  if (phone) parts.push(`الجوال: ${phone}`);
  if (gov) parts.push(`المحافظة: ${gov.name}`);
  if (areaLandmark) parts.push(`المنطقة / الحارة / جوار من: ${areaLandmark}`);
  if (notes) parts.push(`ملاحظات العميل: ${notes}`);
  parts.push(`العملة: ${currency === 'SAR' ? 'SAR / ر.س' : 'YER / ر.ي'} (1 ر.س = ${exchangeRate} ر.ي)`);
  parts.push('', lines, '');
  parts.push(`المجموع الفرعي: ${fmt(m.rawSubtotal)}`);
  if (m.savings > 0) parts.push(`الخصومات والتوفير: − ${fmt(m.savings)}`);
  parts.push(`رسوم التوصيل: ${m.isFree ? 'مجاني' : (gov ? fmt(m.deliveryFee) : 'يُحدد بالمحافظة')}`);
  parts.push(`الإجمالي النهائي: ${fmt(m.finalTotal)}`);
  if (paymentLabel) parts.push(`طريقة الدفع: ${paymentLabel}`);
  if (receiptUrl) parts.push(`رابط صورة السند: ${receiptUrl}`);
  return parts.join('\n');
}

function openQuickAddSheet(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;
  const { gallery } = normalizeImages(p);
  const imgs = gallery.filter(u => !isVideoUrl(u));
  const video = productVideoUrl(p);
  const rawSizes = Array.isArray(p.sizes) && p.sizes.length ? p.sizes : ['S', 'M', 'L', 'XL'];
  const sizes = rawSizes.map(s => typeof s === 'string' ? s : s?.name || '').filter(Boolean);
  let selectedSize = sizes[0] || '';
  let side = 0;

  $('#modalContent').innerHTML = `
    <div class="quick-sheet">
      <div class="rack-media" style="max-height:300px;margin-bottom:8px">
        ${video && side === 0 ? `<video src="${esc(video)}" autoplay muted loop playsinline preload="metadata"></video>` : `<img id="quickImg" src="${esc(imgs[0] || coverImage(p))}" alt="${esc(p.name)}">`}
      </div>
      ${imgs.length >= 2 ? `
        <div class="quick-toggle">
          <button type="button" class="active" data-side="0">الأمام</button>
          <button type="button" data-side="1">الخلف</button>
        </div>
      ` : ''}
      <h3 style="margin:6px 0 2px">${esc(p.name)}</h3>
      <b style="color:var(--navy);font-size:17px">${fmt(effectivePrice(p))}</b>
      <div style="margin-top:8px"><small style="font-weight:700">اختر المقاس:</small></div>
      <div class="size-pills">
        ${sizes.map((s, i) => `<button type="button" class="size-pill ${i === 0 ? 'active' : ''}" data-qsize="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>
      <button type="button" id="quickAddBtn" class="gold-btn full" ${p.is_out_of_stock ? 'disabled' : ''}>${p.is_out_of_stock ? 'انتهت الكمية' : 'أضف للسلة'}</button>
    </div>
  `;

  $('#modalContent').querySelectorAll('[data-side]').forEach(b => {
    b.onclick = () => {
      side = Number(b.dataset.side);
      $('#modalContent').querySelectorAll('[data-side]').forEach(x => x.classList.toggle('active', x === b));
      const img = $('#quickImg');
      if (img && imgs[side]) img.src = imgs[side];
    };
  });
  $('#modalContent').querySelectorAll('[data-qsize]').forEach(b => {
    b.onclick = () => {
      selectedSize = b.dataset.qsize;
      $('#modalContent').querySelectorAll('[data-qsize]').forEach(x => x.classList.toggle('active', x === b));
    };
  });
  $('#quickAddBtn').onclick = () => {
    add(p.id, $('#quickAddBtn'), { size: selectedSize });
    $('#modal').classList.add('hidden');
  };
  $('#modal').classList.remove('hidden');
}

function openDetail(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;

  const { gallery } = normalizeImages(p);
  const video = productVideoUrl(p);
  const allMedia = [...new Set([video, ...gallery].filter(Boolean))];
  const colors = (Array.isArray(p.colors) ? p.colors : []).filter(Boolean).map(c => (typeof c === 'string' ? { name: c, hex: '#C9A24A', image: '' } : c));
  const sizes = (Array.isArray(p.sizes) ? p.sizes : []).filter(Boolean).map(s => (typeof s === 'string' ? s : s?.name || '')).filter(Boolean);
  const sale = p.sale_price > 0 && p.sale_price < p.price;

  let activeIndex = 0;
  let selectedColor = '';
  let selectedSize = '';

  const renderMainMedia = src => isVideoUrl(src)
    ? `<video class="detail-image detail-image-video" src="${esc(src)}" autoplay muted loop playsinline controls preload="metadata"></video>`
    : `<img class="detail-image" data-detail-image src="${esc(src)}" alt="${esc(p.name)}">`;

  const paintGallery = () => {
    const slot = $('#modalContent [data-media-slot]');
    if (slot) slot.innerHTML = renderMainMedia(allMedia[activeIndex] || '');
    const counter = $('#modalContent [data-gallery-counter]');
    if (counter) counter.textContent = allMedia.length > 1 ? `${activeIndex + 1} / ${allMedia.length}` : '';
    $('#modalContent').querySelectorAll('[data-gallery-index]').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.galleryIndex) === activeIndex);
    });
  };

  $('#modalContent').innerHTML = `
    ${allMedia.length ? `
      <div class="detail-gallery">
        ${allMedia.length > 1 ? '<button type="button" class="gallery-arrow" data-gallery-prev aria-label="السابق">‹</button>' : '<span></span>'}
        <div data-media-slot style="width:100%">${renderMainMedia(allMedia[0])}</div>
        ${allMedia.length > 1 ? '<button type="button" class="gallery-arrow" data-gallery-next aria-label="التالي">›</button>' : '<span></span>'}
      </div>
      ${allMedia.length > 1 ? `<div class="detail-counter" data-gallery-counter>1 / ${allMedia.length}</div>` : ''}
      ${allMedia.length > 1 ? `<div class="detail-thumbs">${allMedia.map((src, i) => `<button type="button" class="detail-thumb ${i === 0 ? 'active' : ''}" data-gallery-index="${i}">${isVideoUrl(src) ? '▶' : `<img src="${esc(src)}" alt="">`}</button>`).join('')}</div>` : ''}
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
        <div>${colors.map((c, i) => `<button type="button" class="color-circle" data-color-index="${i}" title="${esc(c.name)}" aria-label="${esc(c.name)}" style="background:${esc(c.hex || '#C9A24A')}"></button>`).join('')}</div>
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
    activeIndex = (activeIndex - 1 + allMedia.length) % allMedia.length;
    paintGallery();
  });
  $('#modalContent [data-gallery-next]')?.addEventListener('click', () => {
    activeIndex = (activeIndex + 1) % allMedia.length;
    paintGallery();
  });
  $('#modalContent').querySelectorAll('[data-color-index]').forEach(b => {
    b.onclick = () => {
      $('#modalContent').querySelectorAll('[data-color-index]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      const color = colors[Number(b.dataset.colorIndex)];
      selectedColor = color?.name || '';
      if (color?.image) {
        const found = allMedia.indexOf(color.image);
        if (found >= 0) activeIndex = found;
        else { allMedia.unshift(color.image); activeIndex = 0; }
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

function openUpsellThenCheckout() {
  if (!cart.length) return;
  const upsellCfg = siteConfig.upsell || DEFAULT_SITE_CONFIG.upsell;
  const enabled = upsellCfg.enabled !== false && siteConfig.animations?.upsellModal !== false;
  const inCartIds = new Set(cart.map(c => String(c.id)));
  const adminUpsellIds = Array.isArray(siteConfig.showcase?.upsellProductIds) ? siteConfig.showcase.upsellProductIds.map(String).filter(Boolean) : [];
  const adminUpsells = adminUpsellIds
    .map(id => products.find(p => String(p.id) === id && !p.is_out_of_stock && !inCartIds.has(String(p.id))))
    .filter(Boolean);
  const filler = products.filter(p => !p.is_out_of_stock && !inCartIds.has(String(p.id)) && !adminUpsells.some(a => String(a.id) === String(p.id)));
  const suggestions = [...adminUpsells, ...filler].slice(0, 3);

  if (!enabled || !suggestions.length) {
    openCheckoutModal();
    return;
  }

  enterCheckoutHistoryState();

  const duration = Math.max(60, Number(upsellCfg.timerSeconds || 900));
  let endAt = Number(sessionStorage.getItem('mkym_upsell_end') || 0);
  const expired = endAt > 0 && endAt <= Date.now();
  if (expired && upsellCfg.onExpire === 'hide') {
    openCheckoutModal();
    return;
  }
  if (!endAt || expired) {
    endAt = Date.now() + duration * 1000;
    sessionStorage.setItem('mkym_upsell_end', String(endAt));
  }
  currentUpsellPct = Math.max(0, Math.min(60, Number(upsellCfg.discountPct || 10)));

  const formatTimer = ms => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  closeCart();
  $('#modalContent').innerHTML = `
    <div class="checkout-back-row">
      <button type="button" class="checkout-back-btn" data-checkout-back>→ العودة للمتجر</button>
      <div class="upsell-timer-pill">⏳ <span id="upsellClock">${formatTimer(endAt - Date.now())}</span></div>
    </div>
    <div style="text-align:center">
      <h2 style="margin:4px 0 4px;font-size:18px">${esc(upsellCfg.headline || 'عرض خاص قبل إتمام الطلب!')}</h2>
      <p style="margin:0;color:var(--muted);font-size:12.5px">${esc(upsellCfg.subline || `خصم فوري ${currentUpsellPct}% على القطعة المضافة`)}</p>
    </div>
    <div class="upsell-grid">
      ${suggestions.map(p => {
        const orig = effectivePrice(p);
        const disc = Math.round(orig * (1 - currentUpsellPct / 100));
        return `
          <div class="upsell-item">
            ${coverImage(p) ? `<img src="${esc(coverImage(p))}" alt="${esc(p.name)}" loading="lazy">` : ''}
            <h4>${esc(p.name)}</h4>
            <div style="font-size:12.5px"><b style="color:var(--navy)">${fmt(disc)}</b> <s style="color:var(--muted);font-size:11px">${fmt(orig)}</s></div>
            <button type="button" class="gold-btn" style="padding:6px 10px;font-size:12px" data-upsell-add="${esc(p.id)}">أضف بخصم ${currentUpsellPct}%</button>
          </div>
        `;
      }).join('')}
    </div>
    <button type="button" id="upsellContinue" class="ghost-btn full">${esc(siteConfig.buttons?.upsellDeclineText || 'لا شكراً، متابعة إتمام الطلب')}</button>
  `;

  clearInterval(upsellTimerInterval);
  upsellTimerInterval = setInterval(() => {
    const clock = $('#upsellClock');
    if (!clock) { clearInterval(upsellTimerInterval); return; }
    clock.textContent = formatTimer(endAt - Date.now());
  }, 1000);

  $('#modalContent').querySelectorAll('[data-upsell-add]').forEach(btn => {
    btn.onclick = () => {
      add(btn.dataset.upsellAdd, btn, { discountPct: currentUpsellPct });
      btn.disabled = true;
      btn.textContent = '✓ تمت الإضافة';
    };
  });
  $('#upsellContinue').onclick = () => {
    clearInterval(upsellTimerInterval);
    openCheckoutModal();
  };
  $('#modal').classList.remove('hidden');
}

function enterCheckoutHistoryState() {
  try {
    if (!history.state || !history.state.mkymCheckout) {
      history.pushState({ mkymGuard: true, mkymCheckout: true }, '', location.href);
    }
  } catch {
    // Ignore history API restrictions
  }
}

function leaveCheckoutToStore() {
  clearInterval(upsellTimerInterval);
  $('#modal')?.classList.add('hidden');
  closeCart();
  try {
    if (history.state?.mkymCheckout) {
      history.back();
    }
  } catch {
    // Ignore history API restrictions
  }
}

function openCheckoutModal() {
  enterCheckoutHistoryState();
  const govs = (siteConfig.delivery?.governorates || []).filter(g => g && g.active !== false);
  const wallets = (siteConfig.payments?.wallets || DEFAULT_SITE_CONFIG.payments.wallets).filter(w => w && w.active !== false);
  const cashPoints = (siteConfig.payments?.cashPoints || DEFAULT_SITE_CONFIG.payments.cashPoints).filter(c => c && c.active !== false);

  if (!selectedGovId && govs[0]) selectedGovId = String(govs[0].id);
  let payType = 'wallet';
  let selectedWalletId = wallets[0]?.id || '';
  let selectedCashId = cashPoints[0]?.id || '';
  let receiptFile = null;
  let receiptDataUrl = '';

  const renderModal = () => {
    const m = getCartMetrics(selectedGovId);
    const activeWallet = wallets.find(w => w.id === selectedWalletId) || wallets[0];
    const activeCash = cashPoints.find(c => c.id === selectedCashId) || cashPoints[0];

    $('#modalContent').innerHTML = `
      <div class="checkout-back-row">
        <button type="button" class="checkout-back-btn" data-checkout-back>→ العودة للمتجر</button>
        <span style="font-size:12px;color:var(--gold);font-weight:800">خطوة واحدة لإصدار الفاتورة</span>
      </div>
      <h2 style="margin:0 0 10px;font-size:19px">إتمام الطلب والفاتورة</h2>
      <form id="checkoutForm" class="checkout-form">
        <div class="checkout-field">
          <label>اسم العميل *</label>
          <input name="customer_name" required placeholder="الاسم الكامل">
        </div>
        <div class="checkout-field">
          <label>رقم الجوال / واتساب *</label>
          <input name="customer_phone" type="tel" required placeholder="77xxxxxxx">
        </div>

        <div class="checkout-field">
          <label>اختر الموقع / المحافظة *</label>
          <div class="gov-grid">
            ${govs.map(g => `
              <button type="button" class="gov-chip ${String(g.id) === String(selectedGovId) ? 'active' : ''}" data-gov="${esc(g.id)}">
                <span>${esc(g.name)}</span>
                <small>${m.isFree ? 'مجاني' : fmt(g.fee)}</small>
              </button>
            `).join('')}
          </div>
          ${siteConfig.delivery?.freeShippingEnabled
            ? `<small style="color:var(--success)">التوصيل مجاني عند شراء ${m.freeThreshold} قطع أو أكثر (لديك ${m.totalQty})</small>`
            : ''}
        </div>

        <div class="checkout-field">
          <label>المنطقة أو الحارة / جوار من *</label>
          <input name="area_landmark" required placeholder="مثال: شارع تعز - جوار مسجد...">
        </div>

        <div class="checkout-field">
          <label>ملاحظات العميل (اختياري)</label>
          <textarea name="customer_notes" rows="2" placeholder="أي ملاحظة حول التوصيل أو التغليف..."></textarea>
        </div>

        <div class="cart-calc-box" style="background:var(--surface2);padding:10px;border-radius:12px;border:0">
          <div class="calc-row"><span>المجموع الفرعي</span><b>${fmt(m.rawSubtotal)}</b></div>
          ${m.savings > 0 ? `<div class="calc-row savings"><span>التوفير والخصومات</span><b>− ${fmt(m.savings)}</b></div>` : ''}
          <div class="calc-row"><span>رسوم التوصيل (${esc(m.gov?.name || '')})</span><b>${m.isFree ? 'مجاني' : fmt(m.deliveryFee)}</b></div>
          <div class="calc-row total"><span>الإجمالي النهائي</span><b>${fmt(m.finalTotal)}</b></div>
        </div>

        <div class="checkout-field">
          <label>طريقة الدفع *</label>
          <div class="pay-tabs">
            <button type="button" class="pay-option ${payType === 'wallet' ? 'active' : ''}" data-ptype="wallet">تحويل عبر المحافظ</button>
            <button type="button" class="pay-option ${payType === 'cash' ? 'active' : ''}" data-ptype="cash">دفع نقدي بنقطة استلام</button>
          </div>
        </div>

        ${payType === 'wallet' ? `
          <div class="wallet-grid">
            ${wallets.map(w => `<button type="button" class="pay-option ${w.id === selectedWalletId ? 'active' : ''}" data-wid="${esc(w.id)}">${esc(w.name)}</button>`).join('')}
          </div>
          ${activeWallet ? `
            <div class="wallet-detail-box">
              <b>${esc(activeWallet.name)}</b>
              ${activeWallet.account ? `<span>رقم الحساب / المحفظة: <strong dir="ltr">${esc(activeWallet.account)}</strong></span>` : '<span>يرجى التواصل عبر واتساب لتأكيد رقم الحساب</span>'}
              ${activeWallet.holder ? `<span>باسم: ${esc(activeWallet.holder)}</span>` : ''}
            </div>
          ` : ''}
        ` : `
          <div class="wallet-grid">
            ${cashPoints.map(c => `<button type="button" class="pay-option ${c.id === selectedCashId ? 'active' : ''}" data-cid="${esc(c.id)}">${esc(c.name)}</button>`).join('')}
          </div>
          ${activeCash ? `
            <div class="wallet-detail-box">
              <b>${esc(activeCash.name)}</b>
              <span>العنوان: ${esc(activeCash.address || activeCash.name)}</span>
              ${activeCash.phone ? `<span>الهاتف: ${esc(activeCash.phone)}</span>` : ''}
            </div>
          ` : ''}
        `}

        <div class="checkout-field">
          <label>إرفاق/حفظ صورة السند (اختياري الآن، مطلوب للتحويل)</label>
          <input id="receiptInput" type="file" accept="image/*">
          ${receiptDataUrl ? `<img class="receipt-preview" src="${esc(receiptDataUrl)}" alt="معاينة السند">` : ''}
        </div>

        <button type="submit" id="submitOrderBtn" class="gold-btn full">إنشاء الفاتورة وإرسال الطلب</button>
      </form>
    `;

    $('#modalContent').querySelectorAll('[data-gov]').forEach(b => {
      b.onclick = () => {
        selectedGovId = b.dataset.gov;
        localStorage.setItem('mkym_gov', selectedGovId);
        renderCart();
        renderModal();
      };
    });
    $('#modalContent').querySelectorAll('[data-ptype]').forEach(b => {
      b.onclick = () => { payType = b.dataset.ptype; renderModal(); };
    });
    $('#modalContent').querySelectorAll('[data-wid]').forEach(b => {
      b.onclick = () => { selectedWalletId = b.dataset.wid; renderModal(); };
    });
    $('#modalContent').querySelectorAll('[data-cid]').forEach(b => {
      b.onclick = () => { selectedCashId = b.dataset.cid; renderModal(); };
    });
    $('#receiptInput')?.addEventListener('change', e => {
      const f = e.target.files?.[0];
      if (!f) return;
      receiptFile = f;
      const reader = new FileReader();
      reader.onload = () => { receiptDataUrl = reader.result; renderModal(); };
      reader.readAsDataURL(f);
    });

    $('#checkoutForm').onsubmit = async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const customerName = String(fd.get('customer_name') || '').trim();
      const phone = String(fd.get('customer_phone') || '').trim();
      const areaLandmark = String(fd.get('area_landmark') || '').trim();
      const notes = String(fd.get('customer_notes') || '').trim();
      const btn = $('#submitOrderBtn');
      btn.disabled = true;
      btn.textContent = 'جارٍ تجهيز الفاتورة وحفظ الطلب...';

      const invoiceNo = `MKYM-${new Date().getFullYear().toString().slice(-2)}${String(Date.now()).slice(-6)}`;
      let receiptUrl = '';
      if (receiptFile) {
        try {
          receiptUrl = await uploadImage(receiptFile, 'receipts');
        } catch (err) {
          console.warn('[MKYM] Receipt upload fallback:', err);
        }
      }

      const paymentLabel = payType === 'wallet'
        ? `تحويل محفظة: ${activeWallet?.name || ''}`
        : `دفع نقدي: ${activeCash?.name || ''}`;
      const metrics = getCartMetrics(selectedGovId);
      const timestamp = new Date().toLocaleString('ar-YE');

      const summary = {
        invoice_number: invoiceNo,
        customer_name: customerName,
        customer_phone: phone,
        governorate: metrics.gov?.name || '',
        area_landmark: areaLandmark,
        customer_notes: notes,
        delivery_fee: metrics.deliveryFee,
        is_free_delivery: metrics.isFree,
        subtotal: metrics.rawSubtotal,
        savings: metrics.savings,
        final_total: metrics.finalTotal,
        currency,
        exchange_rate: exchangeRate,
        payment_method: paymentLabel,
        receipt_url: receiptUrl || '',
        status: 'قيد التحقق',
        timestamp,
        items: cart.map(i => ({
          id: i.id,
          name: i.name,
          quantity: i.quantity,
          price: i.price,
          sale_price: i.sale_price,
          color: i.color || '',
          size: i.size || '',
          bundleTitle: i.bundleTitle || ''
        }))
      };

      try {
        await logOrder({
          visitor_id: localStorage.getItem('mkym_visitor') || (() => { const v = crypto.randomUUID(); localStorage.setItem('mkym_visitor', v); return v; })(),
          summary,
          total: metrics.finalTotal
        });
      } catch (err) {
        console.warn('[MKYM] logOrder:', err);
      }

      const waMsg = buildOrderText({
        invoiceNo,
        customerName,
        phone,
        gov: metrics.gov,
        areaLandmark,
        notes,
        paymentLabel,
        receiptUrl
      });

      showInvoiceModal({ invoiceNo, customerName, phone, areaLandmark, notes, metrics, paymentLabel, receiptUrl, receiptDataUrl, timestamp, waMsg });
    };
  };

  renderModal();
  $('#modal').classList.remove('hidden');
}

function showInvoiceModal({ invoiceNo, customerName, phone, areaLandmark = '', notes = '', metrics, paymentLabel, receiptUrl, receiptDataUrl, timestamp, waMsg }) {
  const waHref = `https://wa.me/${getWhatsappNumber()}?text=${encodeURIComponent(waMsg)}`;
  $('#modalContent').innerHTML = `
    <div class="invoice-card" id="readyInvoice">
      <div class="invoice-head">
        <div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px">
          <img class="invoice-logo" src="mkym-logo.jpeg" alt="MKYMSTORE">
          <div style="font-size:11px;color:#5A6B84;font-weight:700">${esc(timestamp)}</div>
        </div>
        <div style="text-align:left">
          <b style="color:#0F1F3D;font-size:14px">فاتورة طلب من متجر MKYMSTORE</b>
          <div style="font-weight:800;color:#C9A24A;margin-top:2px">#${esc(invoiceNo)}</div>
        </div>
      </div>
      <div><b>العميل:</b> ${esc(customerName)} · <b>الجوال:</b> ${esc(phone)}</div>
      <div><b>المحافظة:</b> ${esc(metrics.gov?.name || '—')}${areaLandmark ? ` · <b>المنطقة/جوار:</b> ${esc(areaLandmark)}` : ''}</div>
      ${notes ? `<div><b>ملاحظات:</b> ${esc(notes)}</div>` : ''}
      <div><b>طريقة الدفع:</b> ${esc(paymentLabel)}</div>
      <table class="invoice-items">
        <thead><tr><th>المنتج</th><th>الكمية</th><th>الإجمالي</th></tr></thead>
        <tbody>
          ${cart.map(item => {
            const unit = item.sale_price > 0 && item.sale_price < item.price ? item.sale_price : item.price;
            const extra = [item.color, item.size].filter(Boolean).join(' / ');
            return `<tr><td>${esc(item.name)}${extra ? ` <small>(${esc(extra)})</small>` : ''}</td><td>${item.quantity}</td><td>${fmt(unit * item.quantity)}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
      <div style="display:grid;gap:3px;text-align:left">
        <div>المجموع الفرعي: ${fmt(metrics.rawSubtotal)}</div>
        ${metrics.savings > 0 ? `<div style="color:#16794C">الخصم والتوفير: − ${fmt(metrics.savings)}</div>` : ''}
        <div>رسوم التوصيل: ${metrics.isFree ? 'مجاني' : fmt(metrics.deliveryFee)}</div>
        <div style="font-size:16px;font-weight:800;color:#0F1F3D">الإجمالي النهائي: ${fmt(metrics.finalTotal)}</div>
      </div>
      ${receiptUrl || receiptDataUrl ? `<div><b>السند المرفق:</b><br><img class="receipt-preview" src="${esc(receiptUrl || receiptDataUrl)}" alt="سند التحويل"></div>` : ''}
    </div>
    <div class="invoice-actions" style="margin-top:12px">
      <a href="${esc(waHref)}" target="_blank" rel="noopener" class="gold-btn" style="text-decoration:none">إرسال عبر واتساب</a>
      <button type="button" id="shareInvoiceBtn" class="ghost-btn">مشاركة / حفظ</button>
      <button type="button" id="printInvoiceBtn" class="ghost-btn">طباعة / PDF</button>
      <button type="button" id="copyInvoiceBtn" class="ghost-btn">نسخ نص الطلب</button>
    </div>
  `;

  $('#printInvoiceBtn').onclick = () => window.print();
  $('#copyInvoiceBtn').onclick = async () => {
    await navigator.clipboard?.writeText(waMsg).catch(() => {});
    toast('تم نسخ نص الطلب والبيانات');
  };
  $('#shareInvoiceBtn').onclick = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `فاتورة ${invoiceNo}`, text: waMsg, url: receiptUrl || undefined });
        return;
      } catch {
        // Fallback to print/download
      }
    }
    window.print();
  };
}

function openReviewModal() {
  $('#modalContent').innerHTML = `
    <h2 style="margin:0 0 10px">أضف تقييمك</h2>
    <form id="reviewForm" class="checkout-form">
      <label class="checkout-field">الاسم<input name="customer_name" required placeholder="اسمك"></label>
      <label class="checkout-field">التقييم
        <select name="rating">
          <option value="5">★★★★★ (5/5 ممتاز)</option>
          <option value="4">★★★★☆ (4/5 جيد جداً)</option>
          <option value="3">★★★☆☆ (3/5 جيد)</option>
        </select>
      </label>
      <label class="checkout-field">رأيك<textarea name="body" required rows="3" placeholder="شاركنا تجربتك..."></textarea></label>
      <button type="submit" class="gold-btn full">إرسال التقييم</button>
    </form>
  `;
  $('#reviewForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = await submitReview({
      customer_name: fd.get('customer_name'),
      rating: fd.get('rating'),
      body: fd.get('body')
    });
    if (res?.error) toast('تعذر إرسال التقييم حالياً');
    else {
      toast('شكراً لك! سيظهر تقييمك بعد المراجعة.');
      $('#modal').classList.add('hidden');
    }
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
  pendingDeleteIdx = null;
}

function setFilter(next) {
  filter = next;
  query = '';
  if ($('#searchInput')) $('#searchInput').value = '';
  render();
}

const defaultPromos = [
  { tag: 'اختيارات MKYM', title: 'أناقة تليق بلحظتك', subtitle: 'عطور فاخرة وتجميل وإكسسوارات مختارة بعناية', action: 'products' },
  { tag: 'ترند اليوم', title: 'القطع الأكثر طلباً', subtitle: 'اكتشف ما يختاره عملاؤنا اليوم', action: 'trending' },
  { tag: 'الهدايا', title: 'نسّق هديتك بنفسك', subtitle: '4 خطوات سهلة لهدية جاهزة ومميزة', action: 'gift' },
  { tag: 'مسابقة اليوم', title: 'اكشط بطاقتك واربح خصمك', subtitle: 'هدية ترحيبية لمرة واحدة', action: 'scratch' }
];

function promoList() {
  return livePromos.filter(p => p.action !== '__mkym_config__' && p.is_active !== false).length
    ? livePromos.filter(p => p.action !== '__mkym_config__' && p.is_active !== false)
    : defaultPromos;
}

function executePromoAction(x) {
  if (!x) return;
  const rawAction = String(x.action || '').trim();
  const link = String(siteConfig.buttons?.promoActionLink || '').trim();
  const target = rawAction || link;

  // 1) External or internal URL
  if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(target)) {
    window.open(target, target.startsWith('/') ? '_self' : '_blank', 'noopener');
    return;
  }
  if (target.startsWith('#')) {
    document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
    return;
  }

  // 2) Specific product ID or SKU
  if (target.startsWith('product:')) {
    const pid = target.slice(8).trim();
    if (pid) { openDetail(pid); return; }
  }
  const byProduct = products.find(p => String(p.id) === target || String(p.product_id || '') === target);
  if (byProduct) {
    openDetail(byProduct.id);
    return;
  }

  // 3) Category / Brand / Section names
  if (target.startsWith('category:') || target.startsWith('brand:')) {
    setFilter(target);
    $('#catalogSection')?.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  const low = normalizeArabicDb(target);
  if (low === 'gift' || low.includes('هدي')) { openGift(); return; }
  if (low === 'scratch' || low.includes('خدش')) {
    claimScratchCard().then(d => toast(d ? `مبروك! حصلت على خصم ${d}%` : 'لقد استخدمت البطاقة مسبقاً.'));
    return;
  }
  if (low === 'trending' || low.includes('ترند')) { $('#trendingSection')?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (low === 'offers' || low === 'sale' || low.includes('عرض')) { setFilter('sale'); $('#catalogSection')?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (low === 'brands' || low.includes('برند')) { setFilter('brands'); $('#brandRail')?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (low === 'bundles' || low.includes('باقات')) { $('#bundlesSection')?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (low === 'reviews' || low.includes('اراء')) { $('#reviewsSection')?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (low === 'policies' || low.includes('سياسة')) { $('#policiesSection')?.scrollIntoView({ behavior: 'smooth' }); return; }

  const catMatch = categories.find(c => normalizeArabicDb(c.name) === low);
  if (catMatch) {
    setFilter(`category:${catMatch.id}`);
    $('#catalogSection')?.scrollIntoView({ behavior: 'smooth' });
    return;
  }

  if (link && /^(https?:\/\/|\/)/i.test(link)) {
    window.open(link, link.startsWith('/') ? '_self' : '_blank', 'noopener');
    return;
  }
  $('#catalogSection')?.scrollIntoView({ behavior: 'smooth' });
}

function showPromo() {
  const items = promoList();
  const x = items[promo % items.length];
  $('#promoKicker').textContent = x.tag || 'MKYM store';
  $('#promoTitle').textContent = x.title || 'اكتشف اختيارات MKYM';
  $('#promoText').textContent = x.subtitle || '';

  const mediaUrl = x.media_url || x.image_path || '';
  const mediaBox = $('#promoMedia');
  if (mediaBox) {
    if (mediaUrl && isVideoUrl(mediaUrl)) {
      mediaBox.innerHTML = `<video src="${esc(mediaUrl)}" ${x.poster_url ? `poster="${esc(x.poster_url)}"` : ''} autoplay muted loop playsinline preload="metadata"></video>`;
    } else if (mediaUrl) {
      mediaBox.innerHTML = `<img src="${esc(mediaUrl)}" alt="" loading="lazy">`;
    } else {
      mediaBox.innerHTML = '';
    }
  }

  const cardEl = $('#promoCard');
  if (cardEl) {
    cardEl.style.cursor = 'pointer';
    cardEl.onclick = e => {
      if (e.target.closest('#prevPromo, #nextPromo')) return;
      if (cardEl.dataset.justSwiped === '1') return;
      executePromoAction(x);
    };
  }

  const cta = $('#promoAction');
  if (cta) {
    cta.textContent = x.cta_text || siteConfig.buttons?.promoActionText || 'تسوّق الآن';
    cta.onclick = e => {
      e.stopPropagation();
      executePromoAction(x);
    };
  }
}

function openGift() {
  openGiftWizard({
    fmt,
    products,
    giftConfig: siteConfig.giftBuilder,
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
  const botCfg = siteConfig.botTraining || DEFAULT_SITE_CONFIG.botTraining;
  const activeFaqs = (botCfg.faqs || []).filter(f => f && f.active !== false);
  const govs = (siteConfig.delivery?.governorates || []).filter(g => g && g.active !== false);
  const wallets = (siteConfig.payments?.wallets || DEFAULT_SITE_CONFIG.payments.wallets).filter(w => w && w.active !== false);
  const cashPoints = (siteConfig.payments?.cashPoints || DEFAULT_SITE_CONFIG.payments.cashPoints).filter(c => c && c.active !== false);

  let reply = await sendMessageToAI({
    message,
    storeContext: {
      productsCount: products.length,
      brandsCount: brands.length,
      currency,
      exchangeRate,
      whatsapp: getWhatsappNumber(),
      botTone: botCfg.tone,
      botInstructions: botCfg.instructions,
      faqs: activeFaqs,
      governorates: govs.map(g => ({ name: g.name, fee: g.fee })),
      wallets: wallets.map(w => w.name),
      cashPoints: cashPoints.map(c => c.name),
      offersSample: products.filter(p => p.sale_price > 0 && p.sale_price < p.price).slice(0, 5).map(p => ({ name: p.name, price: p.price, sale_price: p.sale_price }))
    }
  }).catch(() => null);

  if (!reply) {
    const q = normalizeArabicDb(message);
    // 1) Check Admin-trained FAQs first
    const faqMatch = activeFaqs.find(f => {
      const words = normalizeArabicDb(f.q).split(' ').filter(w => w.length >= 3);
      return words.some(w => q.includes(w));
    });
    // 2) Check live Supabase products by name
    const prodMatch = products.find(p => q.length >= 3 && normalizeArabicDb(p.name).includes(q));

    if (faqMatch) {
      reply = faqMatch.a;
    } else if (prodMatch) {
      const sale = prodMatch.sale_price > 0 && prodMatch.sale_price < prodMatch.price;
      reply = `${prodMatch.name}: ${fmt(effectivePrice(prodMatch))}${sale ? ` (بدلاً من ${fmt(prodMatch.price)})` : ''} — ${prodMatch.is_out_of_stock ? 'غير متوفر حالياً' : 'متوفر للطلب'}.`;
    } else if (q.includes('توصيل') || q.includes('رسوم') || q.includes('محافظة')) {
      reply = govs.length
        ? `رسوم التوصيل حسب المحافظة: ${govs.map(g => `${g.name} (${fmt(g.fee)})`).join(' · ')}.`
        : 'تظهر رسوم التوصيل تلقائياً عند اختيار المحافظة.';
    } else if (q.includes('محفظ') || q.includes('دفع') || q.includes('كريمي') || q.includes('نقدي') || q.includes('اساطير')) {
      reply = `المحافظ المتاحة: ${wallets.map(w => w.name).join('، ')}. والدفع النقدي: ${cashPoints.map(c => c.name).join('، ')}.`;
    } else if (q.includes('صرف') || q.includes('ريال') || q.includes('سعودي')) {
      reply = `سعر الصرف المعتمد في المتجر: 1 ر.س = ${exchangeRate} ر.ي.`;
    } else if (q.includes('واتساب') || q.includes('طلب')) {
      reply = `للطلب والاستفسار تواصل معنا عبر واتساب: ${getWhatsappNumber()}`;
    } else if (q.includes('عرض') || q.includes('خصم')) {
      const offers = products.filter(p => p.sale_price > 0 && p.sale_price < p.price);
      reply = offers.length
        ? `يوجد حالياً ${offers.length} عرضاً متاحاً! يمكنك تصفحها من تبويب العروض.`
        : 'يمكنك تصفح العروض والباقات الجاهزة في أعلى الصفحة.';
    } else {
      reply = `لدينا ${products.length} منتجاً متوفراً للتصفح والطلب مباشرة عبر واتساب (${getWhatsappNumber()}). اسألني عن أي منتج أو التوصيل أو طرق الدفع!`;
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
  applySiteConfigToDOM(siteConfig);
}

function setCurrency(next) {
  currency = next === 'SAR' ? 'SAR' : 'YER';
  localStorage.setItem('mkym_currency', currency);
  document.querySelectorAll('[data-currency]').forEach(b => b.classList.toggle('active', b.dataset.currency === currency));
  render();
  window.dispatchEvent(new Event('currencychange'));
}

function bindUI() {
  initUniversalTapGlow();
  initHeaderScrollGlass();
  setTheme(localStorage.getItem('mkym_theme') === 'dark' ? 'dark' : 'light');
  $('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

  $('#socialBtn').onclick = e => {
    e.stopPropagation();
    const open = $('#socialPopover').classList.toggle('hidden');
    $('#socialBtn').setAttribute('aria-expanded', String(!open));
  };

  $('#wishlistBtn').onclick = () => setFilter(filter === 'wishlist' ? 'all' : 'wishlist');
  $('#cartBtn').onclick = openCart;
  $('#checkoutBtn').onclick = openUpsellThenCheckout;
  $('#copyOrderBtn').onclick = async () => {
    if (!cart.length) { toast('السلة فارغة'); return; }
    await navigator.clipboard?.writeText(buildOrderText()).catch(() => {});
    toast('تم نسخ تفاصيل الطلب ✓');
  };
  $('#openGift').onclick = openGift;
  $('#openReviewBtn').onclick = openReviewModal;
  $('#modalClose').onclick = () => {
    clearInterval(upsellTimerInterval);
    $('#modal').classList.add('hidden');
  };
  $('#modal').addEventListener('click', e => {
    if (e.target === $('#modal')) {
      clearInterval(upsellTimerInterval);
      $('#modal').classList.add('hidden');
    }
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
    // Back button inside Checkout / Upsell modals -> return straight to storefront
    if (e.target.closest('[data-checkout-back]')) {
      leaveCheckoutToStore();
      return;
    }

    // Delegated Add-to-Cart (+) for ALL rails (including Today's Trend!) & Catalog
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) {
      e.stopPropagation();
      add(addBtn.dataset.add, addBtn);
      return;
    }

    // Delegated Add Bundle button
    const bundleBtn = e.target.closest('[data-add-bundle]');
    if (bundleBtn) {
      e.stopPropagation();
      const bundle = (siteConfig.bundles?.items || []).find(b => String(b.id) === String(bundleBtn.dataset.addBundle));
      if (!bundle) return;
      const calc = computeBundlePricing(bundle);
      calc.resolved.forEach(r => {
        const p = r.product;
        const unit = r.itemFinal;
        const key = `${p.id}|bundle:${bundle.id}`;
        const existing = cart.find(x => x._key === key);
        if (existing) existing.quantity += 1;
        else {
          cart.push({
            _key: key,
            id: p.id,
            name: p.name,
            price: p.price,
            sale_price: unit < p.price ? unit : 0,
            image_url: coverImage(p),
            bundleTitle: bundle.title,
            quantity: 1
          });
        }
      });
      saveCart();
      animateCartAdd(bundleBtn);
      toast(`تمت إضافة "${bundle.title}" إلى السلة`);
      return;
    }

    // Delegated Favorites Heart (♡) for ALL rails (including Today's Trend!) & Catalog
    const wishBtn = e.target.closest('[data-wish]');
    if (wishBtn) {
      e.stopPropagation();
      const id = String(wishBtn.dataset.wish);
      const willLike = !wishlist.includes(id);
      wishlist = willLike ? [...wishlist, id] : wishlist.filter(x => x !== id);
      localStorage.setItem('mkym_wish', JSON.stringify(wishlist));
      // Sync heart state across all copies of the same product (e.g. Trending + Catalog)
      document.querySelectorAll(`[data-wish="${CSS.escape(id)}"]`).forEach(el => {
        el.classList.toggle('liked', willLike);
        el.textContent = willLike ? '♥' : '♡';
      });
      if (willLike) triggerHeartPop(wishBtn);
      if (filter === 'wishlist') render();
      return;
    }

    // Delegated Clothing Rack Quick Add
    const quickCard = e.target.closest('[data-quick-add]');
    if (quickCard && !e.target.closest('button')) {
      openQuickAddSheet(quickCard.dataset.quickAdd);
      return;
    }

    // Delegated Product Details Open for ALL product cards (including Today's Trend!)
    const prodCard = e.target.closest('.product-card, .perfume-spotlight');
    if (prodCard && !e.target.closest('button, a')) {
      if (prodCard.closest('#trendingRail')?.dataset.justSwiped === '1') return;
      if (prodCard.dataset.id) openDetail(prodCard.dataset.id);
      return;
    }

    if (e.target.closest('[data-close="cartDrawer"]') || e.target === $('#drawerShade')) {
      closeCart();
      return;
    }
    const dockBtn = e.target.closest('[data-dock]');
    if (dockBtn) {
      const k = dockBtn.dataset.dock;
      activeDockKey = k;
      if (k === 'cart') { openCart(); }
      else if (k === 'gift') { openGift(); }
      else if (k === 'sale') { setFilter('sale'); $('#catalogSection')?.scrollIntoView({ behavior: 'smooth' }); }
      else if (k === 'products') { setFilter('products'); $('#catalogSection')?.scrollIntoView({ behavior: 'smooth' }); }
      else { setFilter('all'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      renderMobileDock();
      return;
    }
    const step = e.target.closest('[data-q]');
    if (step) {
      const idx = Number(step.dataset.idx);
      const item = cart[idx];
      if (!item) return;
      item.quantity += Number(step.dataset.q);
      if (item.quantity < 1) cart.splice(idx, 1);
      pendingDeleteIdx = null;
      saveCart();
      return;
    }
    const del = e.target.closest('[data-delete]');
    if (del) {
      const idx = Number(del.dataset.delete);
      if (siteConfig.animations?.splitDelete !== false) {
        pendingDeleteIdx = idx;
        renderCart();
      } else if (idx >= 0 && idx < cart.length) {
        cart.splice(idx, 1);
        saveCart();
      }
      return;
    }
    if (e.target.closest('[data-del-cancel]')) {
      pendingDeleteIdx = null;
      renderCart();
      return;
    }
    const confirmDel = e.target.closest('[data-del-confirm]');
    if (confirmDel) {
      const idx = Number(confirmDel.dataset.delConfirm);
      if (idx >= 0 && idx < cart.length) cart.splice(idx, 1);
      pendingDeleteIdx = null;
      saveCart();
      toast('تم حذف المنتج من السلة');
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeCart();
      clearInterval(upsellTimerInterval);
      $('#robotDrawer').classList.remove('open');
      $('#modal').classList.add('hidden');
    }
  });
}

function showExitConfirmModal() {
  $('#modalContent').innerHTML = `
    <div style="text-align:center;padding:8px 4px">
      <h2 style="margin:0 0 8px;font-size:19px">هل تريد الخروج من الموقع؟</h2>
      <p style="margin:0;color:rgba(255,255,255,0.82);font-size:13.5px">يمكنك البقاء لتصفح أحدث العطور والعروض والهدايا.</p>
      <div class="exit-confirm-actions">
        <button type="button" id="stayOnSiteBtn" class="gold-btn">البقاء في الموقع</button>
        <button type="button" id="confirmExitBtn" class="ghost-btn">خروج</button>
      </div>
    </div>
  `;
  $('#modal').classList.remove('hidden');
  $('#stayOnSiteBtn').onclick = () => {
    $('#modal').classList.add('hidden');
  };
  $('#confirmExitBtn').onclick = () => {
    window.__mkymAllowExit = true;
    $('#modal').classList.add('hidden');
    history.back();
  };
}

function initBackExitGuard() {
  window.__mkymAllowExit = false;
  try {
    if (!history.state || !history.state.mkymGuard) {
      history.pushState({ mkymGuard: true }, '', location.href);
    }
  } catch {
    // Ignore history API restrictions
  }

  window.addEventListener('popstate', () => {
    if (window.__mkymAllowExit) return;

    const modalOpen = !$('#modal')?.classList.contains('hidden');
    const cartOpen = $('#cartDrawer')?.classList.contains('open');
    const robotOpen = $('#robotDrawer')?.classList.contains('open');
    const popoverOpen = !$('#socialPopover')?.classList.contains('hidden');

    if (modalOpen) {
      clearInterval(upsellTimerInterval);
      $('#modal').classList.add('hidden');
      closeCart();
      // If we popped off mkymCheckout, we are already cleanly back on mkymGuard (main storefront)
      if (!history.state || !history.state.mkymGuard) {
        history.pushState({ mkymGuard: true }, '', location.href);
      }
      return;
    }
    if (cartOpen) {
      closeCart();
      history.pushState({ mkymGuard: true }, '', location.href);
      return;
    }
    if (robotOpen) {
      $('#robotDrawer').classList.remove('open');
      history.pushState({ mkymGuard: true }, '', location.href);
      return;
    }
    if (popoverOpen) {
      $('#socialPopover').classList.add('hidden');
      history.pushState({ mkymGuard: true }, '', location.href);
      return;
    }
    if (filter !== 'all' || query.trim()) {
      document.dispatchEvent(new CustomEvent('nav-reset-all'));
      setFilter('all');
      history.pushState({ mkymGuard: true }, '', location.href);
      return;
    }

    // Root/home view with no open overlays -> show exit confirmation modal
    history.pushState({ mkymGuard: true }, '', location.href);
    showExitConfirmModal();
  });
}

async function init() {
  bindUI();
  initBackExitGuard();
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

  siteConfig = await loadSiteConfig(s.data || null);
  exchangeRate = Number(siteConfig.store?.exchangeRate || s.data?.exchange_rate || DEFAULT_EXCHANGE_RATE) || DEFAULT_EXCHANGE_RATE;
  applySiteConfigToDOM(siteConfig);
  applyAdminVisibilityAndLabels();

  document.dispatchEvent(new CustomEvent('brand-data', { detail: brands }));
  document.dispatchEvent(new CustomEvent('category-data', { detail: categories }));
  showPromo();
  render();
}

init();

import { supabase } from './supabaseClient.js';
import { uploadImage, isVideoUrl } from './db.js';
import { ADMIN_EMAIL, DEFAULT_EXCHANGE_RATE, STORE } from './config.js';
import { DEFAULT_SITE_CONFIG, loadSiteConfig, saveSiteConfig } from './siteConfig.js';
import {
  renderAppearanceView,
  renderAnimationsView,
  renderBundlesView,
  renderDeliveryView,
  renderPaymentsView,
  renderGiftBuilderView,
  renderBotTrainingView,
  renderShowcaseView
} from './admin-control.js';

const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

const state = {
  user: null,
  operation: 'manage',
  entity: 'products',
  data: {
    products: [],
    product_costs: new Map(),
    brands: [],
    categories: [],
    promo_cards: [],
    reviews: [],
    merchants: [],
    stores: [],
    product_requests: [],
    orders_log: [],
    store_settings: null,
    exchange_rates: [],
    site_config: JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG))
  }
};

const ENTITY_LABELS = {
  products: 'المنتجات',
  brands: 'البرندات',
  categories: 'الأقسام',
  promo_cards: 'الكروت المتقلبة',
  showcase: 'أفخم عطر ورف الأزياء وUpsell',
  appearance: 'الأزرار والمظهر والزجاج',
  animations: 'الحركات والمؤثرات والـ Upsell',
  gift_builder: 'خيارات نسّق هديتك',
  bundles: 'الباقات الجاهزة',
  delivery: 'رسوم التوصيل',
  payments: 'المحافظ ونقاط الدفع',
  bot_training: 'تدريب الروبوت',
  reviews: 'آراء العملاء',
  merchants: 'التجار والموردين',
  stores: 'المتاجر',
  product_requests: 'طلبات المنتجات',
  orders_log: 'سجل الطلبات والسندات',
  settings: 'الإعدادات وسعر الصرف'
};

const ARABIC_COLORS = {
  'أحمر': '#e53935', 'اسود': '#111111', 'أسود': '#111111', 'أبيض': '#ffffff', 'ابيض': '#ffffff',
  'أزرق': '#1e88e5', 'ازرق': '#1e88e5', 'أخضر': '#43a047', 'اخضر': '#43a047', 'ذهبي': '#C8A24A',
  'فضي': '#bfc4c8', 'وردي': '#ec407a', 'زهري': '#ec407a', 'بيج': '#d8c3a5', 'بني': '#795548',
  'كحلي': '#0F1F3D', 'عنابي': '#800020', 'رمادي': '#808080', 'بنفسجي': '#8e44ad', 'أصفر': '#fdd835'
};

function notify(message, type = 'ok') {
  const el = $('#adminStatus');
  if (!el) return;
  el.textContent = message;
  el.className = `status-banner ${type}`;
  el.classList.remove('hidden');
  clearTimeout(notify._t);
  notify._t = setTimeout(() => el.classList.add('hidden'), 5000);
}

function setTheme(next) {
  const isDark = next === 'dark';
  if (isDark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  localStorage.setItem('mkym_admin_theme', isDark ? 'dark' : 'light');
  const btn = $('#adminThemeBtn');
  if (btn) btn.textContent = isDark ? 'وضع نهاري' : 'وضع داكن';
}

function openModal(html) {
  $('#adminModalBody').innerHTML = html;
  $('#adminModal').classList.remove('hidden');
}

function closeModal() {
  $('#adminModal').classList.add('hidden');
  $('#adminModalBody').innerHTML = '';
}

function clearAnyLocalDemoState() {
  sessionStorage.removeItem('mkym_admin_demo_mode');
  localStorage.removeItem('mkym_admin_local_demo');
}

async function verifyAdminAccess(user) {
  if (!user) return { ok: false, reason: 'لم يتم العثور على بيانات المستخدم بعد تسجيل الدخول.' };
  if (String(user.email || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return { ok: true, reason: '' };
  }
  const { data, error } = await supabase.rpc('is_admin');
  if (error) {
    console.error('[MKYM/Admin] is_admin RPC error:', error);
    return { ok: false, reason: `تعذر التحقق من صلاحية الإدارة (user_roles / is_admin): ${error.message}` };
  }
  return { ok: data === true, reason: data === true ? '' : 'ليس لديك صلاحية إدارة لهذا الحساب.' };
}

function formatAuthError(error) {
  const msg = String(error?.message || error || '');
  const low = msg.toLowerCase();
  if (low.includes('invalid login credentials')) {
    return 'بيانات الدخول غير صحيحة. تأكد من كلمة المرور لحساب storemkym@gmail.com أو أعد تعيينها من Supabase → Authentication → Users.';
  }
  if (low.includes('email not confirmed')) {
    return 'البريد الإلكتروني غير مُفعّل في Supabase. افتح Authentication → Users واضغط Confirm email.';
  }
  if (low.includes('too many requests') || low.includes('rate limit')) {
    return 'محاولات دخول متكررة، انتظر دقيقة ثم أعد المحاولة.';
  }
  if (low.includes('failed to fetch') || low.includes('network')) {
    return 'تعذر الاتصال بخادم Supabase. تحقق من اتصال الإنترنت وأعد المحاولة.';
  }
  return `تعذر تسجيل الدخول: ${msg || 'خطأ غير معروف'}`;
}

async function fetchLiveTable(table, orderCol = 'id') {
  const q = supabase.from(table).select('*');
  const res = orderCol ? await q.order(orderCol, { ascending: false }) : await q;
  if (res.error) {
    console.warn(`[MKYM/Admin] Table ${table}:`, res.error.message);
    return [];
  }
  return res.data || [];
}

async function loadAllLive() {
  notify('جارٍ تحميل البيانات الحية من Supabase...', 'ok');
  const [
    products, costs, brands, categories, promos, reviews, merchants, stores, requests, orders, settingsRows, exchangeRates
  ] = await Promise.all([
    fetchLiveTable('products', 'id'),
    fetchLiveTable('product_costs', null),
    fetchLiveTable('brands', 'name'),
    fetchLiveTable('categories', 'id'),
    fetchLiveTable('promo_cards', 'sort_order'),
    fetchLiveTable('reviews', 'created_at'),
    fetchLiveTable('merchants', 'id'),
    fetchLiveTable('stores', 'id'),
    fetchLiveTable('product_requests', 'created_at'),
    fetchLiveTable('orders_log', 'created_at'),
    fetchLiveTable('store_settings', null),
    fetchLiveTable('exchange_rates', null)
  ]);

  state.data.products = products;
  state.data.product_costs = new Map((costs || []).map(c => [String(c.product_id), Number(c.wholesale_price || 0)]));
  state.data.brands = brands;
  state.data.categories = categories.map(c => ({ ...c, name: String(c.name || '').trim() }));
  state.data.promo_cards = promos;
  state.data.reviews = reviews;
  state.data.merchants = merchants;
  state.data.stores = stores;
  state.data.product_requests = requests;
  state.data.orders_log = orders;
  state.data.store_settings = settingsRows[0] || {
    id: 1,
    orders_whatsapp: STORE.ordersWhatsapp,
    inventory_whatsapp: '',
    exchange_rate: DEFAULT_EXCHANGE_RATE,
    global_discount_pct: 0
  };
  state.data.exchange_rates = exchangeRates;
  state.data.site_config = await loadSiteConfig(state.data.store_settings);
  state.data.promo_cards = (promos || []).filter(p => p.action !== '__mkym_config__');

  const opt = $('#entitySelect option[value="products"]');
  if (opt) opt.textContent = `المنتجات (${products.length})`;
  if (state.user) {
    $('#adminMeta').textContent = `${state.user.email} · 1 ر.س = ${getSarRate()} ر.ي`;
  }

  renderWorkspace();
  notify(`تم تحديث البيانات الحية (${products.length} منتج · ${brands.length} براند · ${categories.length} قسم)`, 'ok');
}

function getSarRate() {
  const sar = state.data.exchange_rates.find(r => String(r.id).toLowerCase() === 'sar');
  const fromSettings = Number(state.data.store_settings?.exchange_rate);
  return Number(sar?.sar_to_yer) || (fromSettings > 0 ? fromSettings : DEFAULT_EXCHANGE_RATE);
}

function brandName(id) {
  return state.data.brands.find(b => String(b.id) === String(id))?.name || '—';
}

function categoryName(id) {
  return state.data.categories.find(c => String(c.id) === String(id))?.name || '—';
}

function productCover(p) {
  if (p.image_url) return p.image_url;
  if (p.image_path) return p.image_path;
  if (Array.isArray(p.images) && p.images[0]) return p.images[0];
  return '';
}

function wholesaleFor(p) {
  const fromCost = state.data.product_costs.get(String(p.id));
  if (fromCost !== undefined) return fromCost;
  return Number(p.purchase_price || 0);
}

function renderWorkspace() {
  const q = ($('#adminSearch')?.value || '').trim().toLowerCase();
  const entity = state.entity;
  const showToolbar = !['settings', 'appearance', 'animations', 'showcase', 'gift_builder', 'bundles', 'delivery', 'payments', 'bot_training'].includes(entity);
  $('#toolbarBar').classList.toggle('hidden', !showToolbar);

  document.querySelectorAll('#adminQuickTabs .qtab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.qentity === entity);
  });

  const box = $('#workspace');
  const onSaved = nextCfg => { state.data.site_config = nextCfg; };
  if (entity === 'appearance') return renderAppearanceView(box, state.data.site_config, notify, onSaved);
  if (entity === 'animations') return renderAnimationsView(box, state.data.site_config, notify, onSaved);
  if (entity === 'showcase') return renderShowcaseView(box, state.data.site_config, state.data.products, notify, onSaved);
  if (entity === 'gift_builder') return renderGiftBuilderView(box, state.data.site_config, notify, onSaved);
  if (entity === 'bundles') return renderBundlesView(box, state.data.site_config, state.data.products, notify, onSaved);
  if (entity === 'delivery') return renderDeliveryView(box, state.data.site_config, notify, onSaved);
  if (entity === 'payments') return renderPaymentsView(box, state.data.site_config, notify, onSaved);
  if (entity === 'bot_training') return renderBotTrainingView(box, state.data.site_config, notify, onSaved);
  if (entity === 'settings') {
    renderSettingsView(box);
    return;
  }

  if (entity === 'products') return renderProductsTable(box, q);
  if (entity === 'brands') return renderBrandsTable(box, q);
  if (entity === 'categories') return renderCategoriesTable(box, q);
  if (entity === 'promo_cards') return renderPromosTable(box, q);
  if (entity === 'reviews') return renderReviewsTable(box, q);
  if (entity === 'merchants') return renderMerchantsTable(box, q);
  if (entity === 'stores') return renderStoresTable(box, q);
  if (entity === 'product_requests') return renderRequestsTable(box, q);
  if (entity === 'orders_log') return renderOrdersTable(box, q);
}

function renderProductsTable(box, q) {
  const rate = getSarRate();
  const rows = state.data.products.filter(p =>
    !q || `${p.id} ${p.product_id || ''} ${p.name || ''} ${brandName(p.brand_id)} ${categoryName(p.category_id)}`.toLowerCase().includes(q)
  );
  $('#tableCount').textContent = `${rows.length} / ${state.data.products.length}`;

  box.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>الصورة</th>
          <th>المنتج / ID</th>
          <th>القسم / البراند</th>
          <th>البيع (ر.ي / ر.س)</th>
          <th>الجملة (سري)</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(p => {
          const cover = productCover(p);
          const oos = Boolean(p.is_out_of_stock || p.out_of_stock);
          const trend = Boolean(p.is_trending || p.trending);
          const sale = Number(p.sale_price || 0);
          const cost = wholesaleFor(p);
          const sar = (Number(p.price || 0) / rate).toFixed(2);
          return `
            <tr>
              <td>${cover ? `<img class="admin-thumb" src="${esc(cover)}" alt="">` : '<div class="admin-thumb"></div>'}</td>
              <td><b>${esc(p.name)}</b><br><small style="color:var(--muted)">ID: ${esc(p.id)}${p.product_id ? ` · ${esc(p.product_id)}` : ''}</small></td>
              <td>${esc(categoryName(p.category_id))}<br><small style="color:var(--muted)">${esc(brandName(p.brand_id))}</small></td>
              <td><b>${Number(p.price || 0).toLocaleString('en-US')} ر.ي</b><br><small style="color:var(--muted)">${sar} ر.س${sale > 0 && sale < p.price ? ` · عرض ${sale.toLocaleString('en-US')}` : ''}</small></td>
              <td>${cost > 0 ? `${cost.toLocaleString('en-US')} ر.ي` : '—'}</td>
              <td>
                <span class="status-pill ${oos ? 'off' : 'on'}">${oos ? 'نفد' : 'متوفر'}</span>
                ${trend ? '<span class="status-pill gold">ترند</span>' : ''}
              </td>
              <td>
                <div class="row-actions">
                  <button type="button" class="row-btn" data-edit="products" data-id="${esc(p.id)}">تعديل</button>
                  <button type="button" class="row-btn" data-toggle-trend="${esc(p.id)}">${trend ? 'إلغاء ترند' : 'ترند'}</button>
                  <button type="button" class="row-btn" data-toggle-stock="${esc(p.id)}">${oos ? 'توفير' : 'نفد'}</button>
                  <button type="button" class="row-btn danger" data-del="products" data-id="${esc(p.id)}">حذف</button>
                </div>
              </td>
            </tr>
          `;
        }).join('') || '<tr><td colspan="7">لا توجد منتجات مطابقة.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderBrandsTable(box, q) {
  const rows = state.data.brands.filter(b => !q || `${b.id} ${b.name}`.toLowerCase().includes(q));
  $('#tableCount').textContent = `${rows.length} براند`;
  box.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>الشعار</th><th>الاسم</th><th>الوصف</th><th>إجراءات</th></tr></thead>
      <tbody>
        ${rows.map(b => `
          <tr>
            <td>${b.logo_url ? `<img class="admin-thumb" src="${esc(b.logo_url)}" alt="" style="border-radius:50%">` : '—'}</td>
            <td><b>${esc(b.name)}</b><br><small>ID: ${esc(b.id)}</small></td>
            <td>${esc(b.description || '—')}</td>
            <td><div class="row-actions">
              <button type="button" class="row-btn" data-edit="brands" data-id="${esc(b.id)}">تعديل</button>
              <button type="button" class="row-btn danger" data-del="brands" data-id="${esc(b.id)}">حذف</button>
            </div></td>
          </tr>
        `).join('') || '<tr><td colspan="4">لا توجد براندات.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderCategoriesTable(box, q) {
  const rows = state.data.categories.filter(c => !q || `${c.id} ${c.name}`.toLowerCase().includes(q));
  $('#tableCount').textContent = `${rows.length} قسم`;
  box.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>ID</th><th>الاسم</th><th>القسم الأب</th><th>الترتيب</th><th>إجراءات</th></tr></thead>
      <tbody>
        ${rows.map(c => `
          <tr>
            <td>${esc(c.id)}</td>
            <td><b>${esc(c.name)}</b></td>
            <td>${c.parent_id ? esc(categoryName(c.parent_id)) : 'رئيسي'}</td>
            <td>${esc(c.sort_order ?? 0)}</td>
            <td><div class="row-actions">
              <button type="button" class="row-btn" data-edit="categories" data-id="${esc(c.id)}">تعديل</button>
              <button type="button" class="row-btn danger" data-del="categories" data-id="${esc(c.id)}">حذف</button>
            </div></td>
          </tr>
        `).join('') || '<tr><td colspan="5">لا توجد أقسام.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderPromosTable(box, q) {
  const rows = state.data.promo_cards.filter(p => !q || `${p.title} ${p.subtitle}`.toLowerCase().includes(q));
  $('#tableCount').textContent = `${rows.length} كارت`;
  box.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>الصورة</th><th>العنوان</th><th>الإجراء</th><th>الحالة</th><th>إجراءات</th></tr></thead>
      <tbody>
        ${rows.map(p => `
          <tr>
            <td>${p.image_path ? `<img class="admin-thumb" src="${esc(p.image_path)}" alt="">` : '—'}</td>
            <td><b>${esc(p.title || '—')}</b><br><small>${esc(p.subtitle || '')}</small></td>
            <td>${esc(p.action || '—')}</td>
            <td><span class="status-pill ${p.is_active !== false ? 'on' : 'off'}">${p.is_active !== false ? 'نشط' : 'موقوف'}</span></td>
            <td><div class="row-actions">
              <button type="button" class="row-btn" data-edit="promo_cards" data-id="${esc(p.id)}">تعديل</button>
              <button type="button" class="row-btn danger" data-del="promo_cards" data-id="${esc(p.id)}">حذف</button>
            </div></td>
          </tr>
        `).join('') || '<tr><td colspan="5">لا توجد كروت متقلبة.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderReviewsTable(box, q) {
  const rows = state.data.reviews.filter(r => !q || `${r.customer_name || ''} ${r.body || r.comment || ''}`.toLowerCase().includes(q));
  $('#tableCount').textContent = `${rows.length} رأي`;
  box.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>العميل</th><th>النص</th><th>الحالة</th><th>إجراءات</th></tr></thead>
      <tbody>
        ${rows.map(r => `
          <tr>
            <td><b>${esc(r.customer_name || '—')}</b></td>
            <td>${esc(r.body || r.comment || '—')}</td>
            <td><span class="status-pill ${r.is_approved ? 'on' : 'off'}">${r.is_approved ? 'معتمد' : 'بانتظار'}</span></td>
            <td><div class="row-actions">
              <button type="button" class="row-btn" data-edit="reviews" data-id="${esc(r.id)}">تعديل</button>
              <button type="button" class="row-btn danger" data-del="reviews" data-id="${esc(r.id)}">حذف</button>
            </div></td>
          </tr>
        `).join('') || '<tr><td colspan="4">لا توجد آراء.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderMerchantsTable(box, q) {
  const rows = state.data.merchants.filter(m => !q || `${m.name} ${m.phone || ''} ${m.product_types || ''}`.toLowerCase().includes(q));
  $('#tableCount').textContent = `${rows.length} تاجر`;
  box.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>ID</th><th>الاسم</th><th>الهاتف</th><th>الأنواع</th><th>إجراءات</th></tr></thead>
      <tbody>
        ${rows.map(m => `
          <tr>
            <td>${esc(m.id)}</td>
            <td><b>${esc(m.name)}</b></td>
            <td>${esc(m.phone || '—')}</td>
            <td>${esc(m.product_types || '—')}</td>
            <td><div class="row-actions">
              <button type="button" class="row-btn" data-edit="merchants" data-id="${esc(m.id)}">تعديل</button>
              <button type="button" class="row-btn danger" data-del="merchants" data-id="${esc(m.id)}">حذف</button>
            </div></td>
          </tr>
        `).join('') || '<tr><td colspan="5">لا يوجد تجار مسجلون.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderStoresTable(box, q) {
  const rows = state.data.stores.filter(s => !q || `${s.name} ${s.owner_name || ''}`.toLowerCase().includes(q));
  $('#tableCount').textContent = `${rows.length} متجر`;
  box.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>ID</th><th>المتجر</th><th>المالك</th><th>واتساب</th><th>إجراءات</th></tr></thead>
      <tbody>
        ${rows.map(s => `
          <tr>
            <td>${esc(s.id)}</td>
            <td><b>${esc(s.name)}</b></td>
            <td>${esc(s.owner_name || '—')}</td>
            <td>${esc(s.whatsapp_phone || '—')}</td>
            <td><div class="row-actions">
              <button type="button" class="row-btn" data-edit="stores" data-id="${esc(s.id)}">تعديل</button>
              <button type="button" class="row-btn danger" data-del="stores" data-id="${esc(s.id)}">حذف</button>
            </div></td>
          </tr>
        `).join('') || '<tr><td colspan="5">لا توجد متاجر.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderRequestsTable(box, q) {
  const rows = state.data.product_requests.filter(r => !q || `${r.name || ''} ${r.notes || ''}`.toLowerCase().includes(q));
  $('#tableCount').textContent = `${rows.length} طلب`;
  box.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>المنتج المطلوب</th><th>ملاحظات</th><th>التاريخ</th><th>إجراء</th></tr></thead>
      <tbody>
        ${rows.map(r => `
          <tr>
            <td><b>${esc(r.name)}</b></td>
            <td>${esc(r.notes || '—')}</td>
            <td>${esc((r.created_at || '').slice(0, 10))}</td>
            <td><button type="button" class="row-btn danger" data-del="product_requests" data-id="${esc(r.id)}">حذف</button></td>
          </tr>
        `).join('') || '<tr><td colspan="4">لا توجد طلبات منتجات جديدة.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderOrdersTable(box, q) {
  const rows = state.data.orders_log.filter(o => !q || `${o.id} ${JSON.stringify(o.summary || '')}`.toLowerCase().includes(q));
  $('#tableCount').textContent = `${rows.length} طلب`;
  box.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>الفاتورة / ID</th><th>العميل / المحافظة</th><th>الإجمالي / الدفع</th><th>السند</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>
        ${rows.map(o => {
          const sum = (o.summary && typeof o.summary === 'object') ? o.summary : {};
          const inv = o.invoice_number || sum.invoice_number || `#${o.id}`;
          const cname = o.customer_name || sum.customer_name || '—';
          const cphone = o.customer_phone || sum.customer_phone || '';
          const gov = o.governorate || sum.governorate || '—';
          const pay = o.payment_method || sum.payment_method || '—';
          const receipt = o.receipt_url || sum.receipt_url || '';
          const status = o.status || sum.status || 'قيد التحقق';
          return `
          <tr>
            <td><b>${esc(inv)}</b><br><small style="color:var(--muted)">${esc((o.created_at || '').slice(0, 10))}</small></td>
            <td><b>${esc(cname)}</b>${cphone ? `<br><small>${esc(cphone)}</small>` : ''}<br><small style="color:var(--muted)">${esc(gov)}</small></td>
            <td><b>${Number(o.total || 0).toLocaleString('en-US')} ر.ي</b><br><small style="color:var(--muted)">${esc(pay)}</small></td>
            <td>${receipt ? `<a href="${esc(receipt)}" target="_blank" rel="noopener"><img class="order-receipt-thumb" src="${esc(receipt)}" alt="سند"></a>` : '—'}</td>
            <td>
              <select class="status-select" data-order-status="${esc(o.id)}">
                <option value="قيد التحقق" ${status === 'قيد التحقق' ? 'selected' : ''}>قيد التحقق</option>
                <option value="تم تأكيد التحويل" ${status === 'تم تأكيد التحويل' ? 'selected' : ''}>تم تأكيد التحويل</option>
                <option value="مرفوض" ${status === 'مرفوض' ? 'selected' : ''}>مرفوض</option>
              </select>
            </td>
            <td><button type="button" class="row-btn danger" data-del="orders_log" data-id="${esc(o.id)}">حذف</button></td>
          </tr>`;
        }).join('') || '<tr><td colspan="6">لا توجد طلبات مسجلة.</td></tr>'}
      </tbody>
    </table>
  `;
}

function renderSettingsView(box) {
  const s = state.data.store_settings || {};
  const cfg = state.data.site_config || DEFAULT_SITE_CONFIG;
  const rate = getSarRate();
  const wa = cfg.store?.ordersWhatsapp || s.orders_whatsapp || '967776676326';
  const policies = Array.isArray(cfg.policies) ? cfg.policies : DEFAULT_SITE_CONFIG.policies;

  box.innerHTML = `
    <h2 style="margin:0 0 12px;color:var(--navy)">الإعدادات العامة وسعر الصرف والسياسات</h2>
    <form id="settingsSaveForm" class="settings-form">
      <label>اسم المتجر
        <input name="store_name" value="${esc(cfg.store?.name || STORE.name)}">
      </label>
      <label>واتساب الطلبات (الافتراضي: 967776676326)
        <input name="orders_whatsapp" required value="${esc(wa)}">
      </label>
      <label>واتساب المخزون
        <input name="inventory_whatsapp" value="${esc(s.inventory_whatsapp || '')}" placeholder="967...">
      </label>
      <label>سعر الصرف الرسمي (1 ر.س كم ر.ي)
        <input name="exchange_rate" type="number" min="1" step="1" required value="${esc(rate)}">
      </label>
      <label>نسبة الخصم العام (%)
        <input name="global_discount_pct" type="number" min="0" max="90" value="${esc(s.global_discount_pct || 0)}">
      </label>
      <div class="cfg-section" style="margin-top:10px">
        <h3>بطاقات سياسة الطلب والتوصيل</h3>
        ${policies.map((p, i) => `
          <div class="list-item-card">
            <div class="list-item-row">
              <input name="pol_icon_${i}" value="${esc(p.icon || '✓')}" style="width:54px;text-align:center">
              <input name="pol_title_${i}" value="${esc(p.title || '')}" style="flex:1" placeholder="عنوان السياسة">
              <label style="display:flex;align-items:center;gap:4px;font-size:12px"><input type="checkbox" name="pol_act_${i}" ${p.active !== false ? 'checked' : ''}> ظاهرة</label>
            </div>
            <input name="pol_text_${i}" value="${esc(p.text || '')}" placeholder="النص المختصر">
          </div>
        `).join('')}
      </div>
      <button type="submit" class="gold-btn">حفظ الإعدادات في Supabase</button>
    </form>
  `;

  $('#settingsSaveForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const exchange_rate = Number(fd.get('exchange_rate') || DEFAULT_EXCHANGE_RATE);
    const orders_whatsapp = String(fd.get('orders_whatsapp') || '967776676326').replace(/\D/g, '') || '967776676326';
    try {
      const nextCfg = JSON.parse(JSON.stringify(cfg));
      nextCfg.store.name = String(fd.get('store_name') || STORE.name).trim();
      nextCfg.store.ordersWhatsapp = orders_whatsapp;
      nextCfg.store.exchangeRate = exchange_rate;
      nextCfg.policies = policies.map((p, i) => ({
        ...p,
        icon: String(fd.get(`pol_icon_${i}`) || p.icon).trim(),
        title: String(fd.get(`pol_title_${i}`) || p.title).trim(),
        text: String(fd.get(`pol_text_${i}`) || p.text).trim(),
        active: fd.has(`pol_act_${i}`)
      }));

      const [r1, r2, r3] = await Promise.all([
        supabase.from('store_settings').upsert({
          id: s.id || 1,
          orders_whatsapp,
          inventory_whatsapp: String(fd.get('inventory_whatsapp') || '').trim() || null,
          exchange_rate,
          global_discount_pct: Number(fd.get('global_discount_pct') || 0),
          updated_at: new Date().toISOString()
        }),
        supabase.from('exchange_rates').upsert({ id: 'sar', sar_to_yer: exchange_rate }),
        saveSiteConfig(nextCfg)
      ]);
      if (r1.error) throw r1.error;
      if (r2.error) throw r2.error;
      state.data.site_config = r3.config;
      notify('تم حفظ الإعدادات وسعر الصرف والسياسات بنجاح.', 'ok');
      await loadAllLive();
    } catch (err) {
      notify(`خطأ في حفظ الإعدادات: ${err.message}`, 'err');
    }
  };
}

function openProductForm(item = null) {
  const initialImages = [...new Set([
    item?.image_url,
    item?.image_path,
    ...(Array.isArray(item?.images) ? item.images : [])
  ].filter(Boolean))].slice(0, 6);

  let gallery = [...initialImages];
  let colors = (Array.isArray(item?.colors) ? item.colors : []).map(c =>
    typeof c === 'string' ? { name: c, hex: ARABIC_COLORS[c] || '#C8A24A', image: '' } : { ...c }
  );
  let pendingFiles = [];

  const catOptions = state.data.categories.map(c =>
    `<option value="${esc(c.id)}" ${String(item?.category_id) === String(c.id) ? 'selected' : ''}>${c.parent_id ? '↳ ' : ''}${esc(c.name)}</option>`
  ).join('');
  const brandOptions = state.data.brands.map(b =>
    `<option value="${esc(b.id)}" ${String(item?.brand_id) === String(b.id) ? 'selected' : ''}>${esc(b.name)}</option>`
  ).join('');
  const storeOptions = state.data.stores.map(s =>
    `<option value="${esc(s.id)}" ${String(item?.store_id ?? 1) === String(s.id) ? 'selected' : ''}>${esc(s.name)}</option>`
  ).join('') || '<option value="1">MKYM store</option>';
  const merchantOptions = state.data.merchants.map(m =>
    `<option value="${esc(m.id)}" ${String(item?.merchant_id ?? 1) === String(m.id) ? 'selected' : ''}>${esc(m.name)}</option>`
  ).join('');

  openModal(`
    <h2>${item ? `تعديل المنتج (ID: ${esc(item.id)})` : 'إضافة منتج جديد'}</h2>
    <form id="productEditor" class="admin-editor">
      <div class="form-grid">
        <label>اسم المنتج *<input name="name" required value="${esc(item?.name || '')}"></label>
        <label>رمز المنتج / الكود<input name="product_id" value="${esc(item?.product_id || '')}"></label>
        <label>القسم *<select name="category_id" required><option value="">اختر القسم</option>${catOptions}</select></label>
        <label>البرند<select name="brand_id"><option value="">بدون برند</option>${brandOptions}</select></label>
        <label>المتجر<select name="store_id">${storeOptions}</select></label>
        <label>التاجر / المورد<select name="merchant_id"><option value="">بدون تحديد (أو الافتراضي)</option>${merchantOptions}</select></label>
        <label>سعر البيع (ر.ي) *<input name="price" type="number" min="0" step="50" required value="${esc(item?.price ?? '')}"></label>
        <label>سعر التخفيض (ر.ي — أقل من البيع)<input name="sale_price" type="number" min="0" step="50" value="${esc(item?.sale_price || 0)}"></label>
        <label>سعر الجملة / الشراء (سري — product_costs)<input name="wholesale_price" type="number" min="0" step="50" value="${esc(wholesaleFor(item || {}))}"></label>
        <label>المقاسات (مفصولة بفاصلة)<input name="sizes" value="${esc((Array.isArray(item?.sizes) ? item.sizes : []).map(s => typeof s === 'string' ? s : s?.name || '').filter(Boolean).join(', '))}" placeholder="S, M, L, 50ml"></label>
      </div>

      <label>الوصف<textarea name="description">${esc(item?.description || '')}</textarea></label>

      <div class="upload-box">
        <label>رفع صور أو فيديو قصير للمنتج (1–6 ملفات — تُرفع مباشرة إلى Supabase Storage)
          <input id="prodImagesInput" type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple>
        </label>
        <small style="color:var(--muted)">يمكنك رفع صور أو فيديو <code>.mp4 / .webm / .mov</code> (يُعرض مكتوماً تلقائياً). الملف الأول هو الغلاف.</small>
        <div id="prodGalleryPreview" class="upload-grid"></div>
      </div>

      <div class="color-builder">
        <b style="font-size:13px;color:var(--navy)">دوائر الألوان (اختياري — مع صورة لكل لون)</b>
        <div class="color-builder-row">
          <input id="colorNameInput" placeholder="اسم اللون (مثال: أسود، ذهبي)">
          <input id="colorHexInput" type="color" value="#0F1F3D" aria-label="اختر اللون">
          <input id="colorFileInput" type="file" accept="image/*" aria-label="صورة اللون">
          <button type="button" id="addColorBtn" class="ghost-btn">+ إضافة</button>
        </div>
        <div id="colorChipList" class="color-chip-list"></div>
      </div>

      <div class="check-row">
        <label><input type="checkbox" name="is_trending" ${item?.is_trending || item?.trending ? 'checked' : ''}> ترند اليوم</label>
        <label><input type="checkbox" name="is_out_of_stock" ${item?.is_out_of_stock || item?.out_of_stock ? 'checked' : ''}> انتهت الكمية</label>
        <label><input type="checkbox" name="is_active" ${item?.is_active !== false ? 'checked' : ''}> ظاهر في المتجر</label>
      </div>

      <button type="submit" class="gold-btn full" id="saveProdBtn">حفظ المنتج مباشرة في Supabase</button>
    </form>
  `);

  const paintGallery = () => {
    const el = $('#prodGalleryPreview');
    if (!el) return;
    const all = [
      ...gallery.map((src, i) => ({ kind: 'url', src, i })),
      ...pendingFiles.map((f, i) => ({ kind: 'file', src: f.preview, i }))
    ].slice(0, 6);
    el.innerHTML = all.map((entry, idx) => {
      const isVid = entry.kind === 'file'
        ? Boolean(pendingFiles[entry.i]?.file?.type?.startsWith('video/'))
        : isVideoUrl(entry.src);
      return `
      <div class="upload-tile ${idx === 0 ? 'cover' : ''}">
        ${isVid
          ? `<video src="${esc(entry.src)}" muted autoplay loop playsinline style="width:100%;height:100%;object-fit:cover"></video>`
          : `<img src="${esc(entry.src)}" alt="">`}
        <div class="upload-tile-actions">
          ${idx > 0 ? `<button type="button" data-make-cover="${entry.kind}:${entry.i}" title="تعيين كغلاف">★</button>` : '<span>غلاف</span>'}
          <button type="button" data-rm-img="${entry.kind}:${entry.i}" title="حذف">×</button>
        </div>
      </div>`;
    }).join('') || '<small style="color:var(--muted)">لم تُضف صور أو فيديوهات بعد.</small>';

    el.querySelectorAll('[data-rm-img]').forEach(b => {
      b.onclick = () => {
        const [kind, i] = b.dataset.rmImg.split(':');
        if (kind === 'url') gallery.splice(Number(i), 1);
        else pendingFiles.splice(Number(i), 1);
        paintGallery();
      };
    });
    el.querySelectorAll('[data-make-cover]').forEach(b => {
      b.onclick = () => {
        const [kind, i] = b.dataset.makeCover.split(':');
        if (kind === 'url') {
          const [moved] = gallery.splice(Number(i), 1);
          gallery.unshift(moved);
        }
        paintGallery();
      };
    });
  };

  const paintColors = () => {
    const el = $('#colorChipList');
    if (!el) return;
    el.innerHTML = colors.map((c, i) => `
      <span class="color-chip">
        <i style="background:${esc(c.hex || '#C8A24A')}"></i>
        ${c.image ? `<img src="${esc(c.image)}" alt="">` : ''}
        <span>${esc(c.name)}</span>
        <button type="button" data-rm-color="${i}" aria-label="حذف">×</button>
      </span>
    `).join('');
    el.querySelectorAll('[data-rm-color]').forEach(b => {
      b.onclick = () => { colors.splice(Number(b.dataset.rmColor), 1); paintColors(); };
    });
  };

  $('#prodImagesInput').onchange = e => {
    const remaining = Math.max(0, 6 - gallery.length - pendingFiles.length);
    [...e.target.files].slice(0, remaining).forEach(file => {
      pendingFiles.push({ file, preview: URL.createObjectURL(file) });
    });
    e.target.value = '';
    paintGallery();
  };

  $('#colorNameInput').oninput = e => {
    const key = e.target.value.trim().toLowerCase();
    if (ARABIC_COLORS[key]) $('#colorHexInput').value = ARABIC_COLORS[key];
  };

  $('#addColorBtn').onclick = async () => {
    const name = $('#colorNameInput').value.trim();
    if (!name) return;
    const hex = $('#colorHexInput').value;
    const file = $('#colorFileInput').files?.[0];
    let image = '';
    if (file) {
      $('#addColorBtn').disabled = true;
      $('#addColorBtn').textContent = 'جارٍ الرفع...';
      try {
        image = await uploadImage(file, 'products');
      } catch (err) {
        notify(`تعذر رفع صورة اللون: ${err.message}`, 'err');
      } finally {
        $('#addColorBtn').disabled = false;
        $('#addColorBtn').textContent = '+ إضافة';
      }
    }
    colors.push({ name, hex, image });
    $('#colorNameInput').value = '';
    $('#colorFileInput').value = '';
    paintColors();
  };

  paintGallery();
  paintColors();

  $('#productEditor').onsubmit = async e => {
    e.preventDefault();
    const btn = $('#saveProdBtn');
    const fd = new FormData(e.target);
    const price = Number(fd.get('price') || 0);
    const sale_price = Number(fd.get('sale_price') || 0);
    if (sale_price > 0 && sale_price >= price) {
      notify('خطأ: يجب أن يكون سعر التخفيض أقل من سعر البيع!', 'err');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'جارٍ رفع الصور وحفظ المنتج...';
    try {
      for (const pFile of pendingFiles) {
        const url = await uploadImage(pFile.file, 'products');
        gallery.push(url);
      }
      gallery = [...new Set(gallery.filter(Boolean))].slice(0, 6);
      const cover = gallery[0] || null;
      const wholesale_price = Number(fd.get('wholesale_price') || 0);
      const sizes = String(fd.get('sizes') || '').split(/[،,\n]/).map(s => s.trim()).filter(Boolean);
      const merchantVal = fd.get('merchant_id') || item?.merchant_id || state.data.merchants[0]?.id || 1;
      const payload = {
        name: String(fd.get('name') || '').trim(),
        product_id: String(fd.get('product_id') || '').trim() || null,
        category_id: Number(fd.get('category_id')),
        brand_id: fd.get('brand_id') ? Number(fd.get('brand_id')) : null,
        store_id: Number(fd.get('store_id') || 1),
        merchant_id: Number(merchantVal),
        price,
        sale_price: sale_price > 0 ? sale_price : 0,
        purchase_price: wholesale_price > 0 ? wholesale_price : null,
        description: String(fd.get('description') || ''),
        image_url: cover,
        image_path: cover,
        images: gallery,
        colors,
        sizes,
        is_trending: fd.has('is_trending'),
        trending: fd.has('is_trending'),
        is_out_of_stock: fd.has('is_out_of_stock'),
        out_of_stock: fd.has('is_out_of_stock'),
        is_active: fd.has('is_active')
      };

      const res = item
        ? await supabase.from('products').update(payload).eq('id', item.id).select('id').single()
        : await supabase.from('products').insert(payload).select('id').single();

      if (res.error) throw res.error;
      const savedId = item?.id || res.data?.id;

      // Sync hidden wholesale price into product_costs table when available
      if (savedId && wholesale_price >= 0) {
        const costRes = await supabase.from('product_costs').upsert({
          product_id: savedId,
          wholesale_price,
          updated_at: new Date().toISOString()
        });
        if (costRes.error) console.warn('[MKYM/Admin] product_costs upsert:', costRes.error.message);
      }

      closeModal();
      notify(item ? 'تم تحديث المنتج بنجاح.' : 'تمت إضافة المنتج بنجاح.', 'ok');
      await loadAllLive();
    } catch (err) {
      notify(`تعذر حفظ المنتج: ${err.message}`, 'err');
      btn.disabled = false;
      btn.textContent = 'حفظ المنتج مباشرة في Supabase';
    }
  };
}

function openSimpleForm(entity, item = null) {
  if (entity === 'products') return openProductForm(item);

  const configs = {
    brands: {
      title: item ? 'تعديل البرند' : 'إضافة برند جديد',
      fileField: { name: 'logo_url', bucket: 'brands', label: 'رفع شعار البرند (ملف مباشر)' },
      fields: `
        <label>اسم البرند *<input name="name" required value="${esc(item?.name || '')}"></label>
        <label>الوصف<textarea name="description">${esc(item?.description || '')}</textarea></label>
      `
    },
    categories: {
      title: item ? 'تعديل القسم' : 'إضافة قسم جديد',
      fields: `
        <label>اسم القسم *<input name="name" required value="${esc(item?.name || '')}"></label>
        <label>القسم الأب<select name="parent_id"><option value="">قسم رئيسي</option>${state.data.categories.filter(c => c.id !== item?.id).map(c => `<option value="${esc(c.id)}" ${String(item?.parent_id) === String(c.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label>المتجر<select name="store_id">${state.data.stores.map(s => `<option value="${esc(s.id)}" ${String(item?.store_id ?? 1) === String(s.id) ? 'selected' : ''}>${esc(s.name)}</option>`).join('') || '<option value="1">MKYM store</option>'}</select></label>
        <label>الترتيب<input name="sort_order" type="number" value="${esc(item?.sort_order ?? 0)}"></label>
      `
    },
    promo_cards: {
      title: item ? 'تعديل الكارت المتقلب / البنر' : 'إضافة كارت متقلب / بنر',
      fileField: { name: 'image_path', bucket: 'banners', label: 'رفع صورة أو فيديو للبنر (.mp4 / .webm / .mov)', accept: 'image/*,video/mp4,video/webm,video/quicktime' },
      fields: `
        <label>العنوان الفرعي الصغير<input name="tag" value="${esc(item?.tag || '')}"></label>
        <label>العنوان الرئيسي *<input name="title" required value="${esc(item?.title || '')}"></label>
        <label>الوصف<input name="subtitle" value="${esc(item?.subtitle || '')}"></label>
        <label>نص زر الدعوة للإجراء (CTA)<input name="cta_text" value="${esc(item?.cta_text || 'تسوّق الآن')}"></label>
        <label>الرابط أو الإجراء عند النقر (action)
          <input name="action" list="promoActionHints" value="${esc(item?.action || 'products')}" placeholder="products | trending | offers | gift | https://... | product:123">
          <datalist id="promoActionHints">
            <option value="products">قسم المنتجات</option>
            <option value="trending">ترند اليوم</option>
            <option value="offers">العروض والتخفيضات</option>
            <option value="brands">البرندات</option>
            <option value="gift">نسّق هديتك</option>
            <option value="bundles">الباقات الجاهزة</option>
            <option value="scratch">كارت الخدش</option>
          </datalist>
        </label>
        <label>الترتيب<input name="sort_order" type="number" value="${esc(item?.sort_order ?? 0)}"></label>
        <div class="check-row"><label><input type="checkbox" name="is_active" ${item?.is_active !== false ? 'checked' : ''}> نشط</label></div>
        <div id="promoLivePreview">${item?.image_path ? (isVideoUrl(item.image_path) ? `<video class="admin-video-preview" src="${esc(item.image_path)}" autoplay muted loop playsinline></video>` : `<img class="banner-preview" src="${esc(item.image_path)}" alt="">`) : ''}</div>
      `
    },
    reviews: {
      title: item ? 'تعديل رأي العميل' : 'إضافة رأي عميل',
      fields: `
        <label>اسم العميل *<input name="customer_name" required value="${esc(item?.customer_name || '')}"></label>
        <label>نص الرأي *<textarea name="body" required>${esc(item?.body || item?.comment || '')}</textarea></label>
        <div class="check-row"><label><input type="checkbox" name="is_approved" ${item?.is_approved !== false ? 'checked' : ''}> معتمد للعرض</label></div>
      `
    },
    merchants: {
      title: item ? 'تعديل التاجر' : 'إضافة تاجر / مورد',
      fields: `
        <label>الاسم *<input name="name" required value="${esc(item?.name || '')}"></label>
        <label>رقم الهاتف<input name="phone" value="${esc(item?.phone || '')}"></label>
        <label>أنواع المنتجات<input name="product_types" value="${esc(item?.product_types || '')}"></label>
        <label>العنوان<textarea name="address">${esc(item?.address || '')}</textarea></label>
      `
    },
    stores: {
      title: item ? 'تعديل المتجر' : 'إضافة متجر',
      fields: `
        <label>اسم المتجر *<input name="name" required value="${esc(item?.name || '')}"></label>
        <label>المالك<input name="owner_name" value="${esc(item?.owner_name || '')}"></label>
        <label>واتساب<input name="whatsapp_phone" value="${esc(item?.whatsapp_phone || '')}"></label>
        <label>الوصف<textarea name="description">${esc(item?.description || '')}</textarea></label>
      `
    }
  };

  const cfg = configs[entity];
  if (!cfg) return;

  openModal(`
    <h2>${cfg.title}</h2>
    <form id="simpleEditor" class="admin-editor">
      ${cfg.fields}
      ${cfg.fileField ? `<label>${cfg.fileField.label}<input type="file" name="__upload" id="simpleUploadInput" accept="${cfg.fileField.accept || 'image/*'}"></label>` : ''}
      <button type="submit" class="gold-btn full">حفظ مباشرة في Supabase</button>
    </form>
  `);

  const uploadInput = $('#simpleUploadInput');
  if (uploadInput && entity === 'promo_cards') {
    uploadInput.onchange = e => {
      const f = e.target.files?.[0];
      const pv = $('#promoLivePreview');
      if (!f || !pv) return;
      const url = URL.createObjectURL(f);
      pv.innerHTML = f.type?.startsWith('video/')
        ? `<video class="admin-video-preview" src="${url}" autoplay muted loop playsinline></video>`
        : `<img class="banner-preview" src="${url}" alt="">`;
    };
  }

  $('#simpleEditor').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {};
    try {
      if (entity === 'brands') {
        payload.name = String(fd.get('name') || '').trim();
        payload.description = String(fd.get('description') || '').trim() || null;
        if (item?.logo_url) payload.logo_url = item.logo_url;
      } else if (entity === 'categories') {
        payload.name = String(fd.get('name') || '').trim();
        payload.parent_id = fd.get('parent_id') ? Number(fd.get('parent_id')) : null;
        payload.store_id = Number(fd.get('store_id') || 1);
        payload.sort_order = Number(fd.get('sort_order') || 0);
      } else if (entity === 'promo_cards') {
        payload.tag = String(fd.get('tag') || '').trim();
        payload.title = String(fd.get('title') || '').trim();
        payload.subtitle = String(fd.get('subtitle') || '').trim();
        payload.action = String(fd.get('action') || 'products');
        payload.sort_order = Number(fd.get('sort_order') || 0);
        payload.is_active = fd.has('is_active');
        if (item?.image_path) payload.image_path = item.image_path;
      } else if (entity === 'reviews') {
        payload.customer_name = String(fd.get('customer_name') || '').trim();
        payload.body = String(fd.get('body') || '').trim();
        payload.is_approved = fd.has('is_approved');
      } else if (entity === 'merchants') {
        payload.name = String(fd.get('name') || '').trim();
        payload.phone = String(fd.get('phone') || '').trim() || null;
        payload.product_types = String(fd.get('product_types') || '').trim() || null;
        payload.address = String(fd.get('address') || '').trim() || null;
      } else if (entity === 'stores') {
        payload.name = String(fd.get('name') || '').trim();
        payload.owner_name = String(fd.get('owner_name') || '').trim() || null;
        payload.whatsapp_phone = String(fd.get('whatsapp_phone') || '').trim() || null;
        payload.description = String(fd.get('description') || '').trim() || null;
      }

      const file = fd.get('__upload');
      if (cfg.fileField && file?.size) {
        payload[cfg.fileField.name] = await uploadImage(file, cfg.fileField.bucket);
      }

      const res = item
        ? await supabase.from(entity).update(payload).eq('id', item.id)
        : await supabase.from(entity).insert(payload);
      if (res.error) throw res.error;
      closeModal();
      notify('تم الحفظ بنجاح.', 'ok');
      await loadAllLive();
    } catch (err) {
      notify(`تعذر الحفظ: ${err.message}`, 'err');
    }
  };
}

async function deleteRecord(entity, id) {
  if (!confirm(`هل أنت متأكد من حذف هذا السجل (${ENTITY_LABELS[entity]} #${id})؟`)) return;
  const { error } = await supabase.from(entity).delete().eq('id', id);
  if (error) {
    notify(`تعذر الحذف: ${error.message}`, 'err');
    return;
  }
  notify('تم الحذف بنجاح.', 'ok');
  await loadAllLive();
}

function handleWorkflow() {
  state.operation = $('#operationSelect').value;
  state.entity = $('#entitySelect').value;

  if (state.operation === 'add') {
    if (['settings', 'product_requests', 'orders_log'].includes(state.entity)) {
      renderWorkspace();
      notify('هذا القسم للعرض أو تعديل الإعدادات فقط.', 'ok');
      return;
    }
    openSimpleForm(state.entity, null);
    return;
  }
  renderWorkspace();
  if (state.operation === 'edit') {
    notify('اختر السجل المطلوب تعديله من الجدول بالأسفل واضغط "تعديل".', 'ok');
  } else if (state.operation === 'delete') {
    notify('اختر السجل المطلوب حذفه من الجدول بالأسفل واضغط "حذف".', 'ok');
  }
}

function showDashboard(user) {
  clearAnyLocalDemoState();
  state.user = user;
  $('#loginView').classList.add('hidden');
  $('#dashboard').classList.remove('hidden');
  $('#adminMeta').textContent = `${user.email} · 1 ر.س = ${DEFAULT_EXCHANGE_RATE} ر.ي`;
  loadAllLive();
}

function bindEvents() {
  setTheme(localStorage.getItem('mkym_admin_theme') === 'dark' ? 'dark' : 'light');
  $('#adminThemeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  $('#adminModalClose').onclick = closeModal;
  $('#adminModal').onclick = e => { if (e.target === $('#adminModal')) closeModal(); };
  $('#runWorkflowBtn').onclick = handleWorkflow;
  $('#entitySelect').onchange = () => {
    state.entity = $('#entitySelect').value;
    renderWorkspace();
  };
  $('#adminQuickTabs')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-qentity]');
    if (!btn) return;
    state.entity = btn.dataset.qentity;
    if ($('#entitySelect')) $('#entitySelect').value = state.entity;
    renderWorkspace();
  });
  document.addEventListener('change', async e => {
    const sel = e.target.closest('[data-order-status]');
    if (!sel) return;
    const id = sel.dataset.orderStatus;
    const nextStatus = sel.value;
    const order = state.data.orders_log.find(o => String(o.id) === String(id));
    if (!order) return;
    const nextSummary = { ...(order.summary && typeof order.summary === 'object' ? order.summary : {}), status: nextStatus };
    const { error } = await supabase.from('orders_log').update({ summary: nextSummary }).eq('id', order.id);
    if (error) notify(`تعذر تحديث حالة الطلب: ${error.message}`, 'err');
    else {
      order.summary = nextSummary;
      notify(`تم تحديث حالة الطلب إلى: ${nextStatus}`, 'ok');
    }
  });
  const updateLoginProgress = () => {
    const hasEmail = Boolean($('#email')?.value.trim().includes('@'));
    const hasPass = Boolean($('#password')?.value.length >= 4);
    const count = (hasEmail ? 1 : 0) + (hasPass ? 1 : 0);
    $('#emailCheck')?.classList.toggle('ok', hasEmail);
    $('#passwordCheck')?.classList.toggle('ok', hasPass);
    if ($('#loginProgressCount')) $('#loginProgressCount').textContent = `${count}/2`;
    if ($('#loginProgressFill')) $('#loginProgressFill').style.width = `${count * 50}%`;
    if ($('#loginProgressLabel')) $('#loginProgressLabel').textContent = count === 2 ? 'جاهز للدخول الآمن' : 'جاهزية الدخول';
  };
  $('#email')?.addEventListener('input', updateLoginProgress);
  $('#password')?.addEventListener('input', updateLoginProgress);
  updateLoginProgress();
  $('#refreshLiveBtn').onclick = loadAllLive;
  $('#adminSearch').oninput = renderWorkspace;
  $('#logoutBtn').onclick = async () => {
    clearAnyLocalDemoState();
    await supabase.auth.signOut();
    location.reload();
  };

  $('#togglePasswordBtn')?.addEventListener('click', () => {
    const pw = $('#password');
    const btn = $('#togglePasswordBtn');
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    btn.textContent = show ? 'إخفاء' : 'إظهار';
    btn.setAttribute('aria-pressed', String(show));
  });

  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    clearAnyLocalDemoState();
    const msgEl = $('#loginMessage');
    const submitBtn = $('#loginSubmitBtn') || e.target.querySelector('button[type="submit"]');
    const email = $('#email').value.trim();
    const password = $('#password').value;

    msgEl.className = 'ok-text';
    msgEl.textContent = 'جارٍ التحقق من بيانات الدخول...';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span> جارٍ التحقق...';
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        console.error('[MKYM/Admin Auth]', { code: error.code, status: error.status, message: error.message });
        msgEl.className = 'error';
        msgEl.textContent = formatAuthError(error);
        if (submitBtn) submitBtn.textContent = 'دخول آمن';
        return;
      }
      const access = await verifyAdminAccess(data.user);
      if (!access.ok) {
        await supabase.auth.signOut();
        msgEl.className = 'error';
        msgEl.textContent = access.reason;
        if (submitBtn) submitBtn.textContent = 'دخول آمن';
        return;
      }
      msgEl.textContent = '';
      if (submitBtn) submitBtn.textContent = '✓ تم الدخول';
      showDashboard(data.user);
    } catch (err) {
      console.error('[MKYM/Admin Auth Unexpected]', err);
      msgEl.className = 'error';
      msgEl.textContent = formatAuthError(err);
      if (submitBtn) submitBtn.textContent = 'دخول آمن';
    } finally {
      if (submitBtn && $('#dashboard')?.classList.contains('hidden')) submitBtn.disabled = false;
    }
  };

  document.addEventListener('click', async e => {
    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) {
      const entity = editBtn.dataset.edit;
      const id = editBtn.dataset.id;
      const item = state.data[entity]?.find(x => String(x.id) === String(id));
      if (item) openSimpleForm(entity, item);
      return;
    }
    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      const entity = delBtn.dataset.del;
      const id = delBtn.dataset.id;
      if (state.data.site_config?.animations?.splitDelete !== false) {
        const wrap = document.createElement('span');
        wrap.className = 'split-delete';
        wrap.innerHTML = `<button type="button" class="split-cancel">إلغاء</button><button type="button" class="split-confirm" data-confirm-del="${esc(entity)}" data-id="${esc(id)}">تأكيد</button>`;
        wrap.querySelector('.split-cancel').onclick = () => wrap.replaceWith(delBtn);
        delBtn.replaceWith(wrap);
      } else {
        await deleteRecord(entity, id);
      }
      return;
    }
    const confDel = e.target.closest('[data-confirm-del]');
    if (confDel) {
      const { error } = await supabase.from(confDel.dataset.confirmDel).delete().eq('id', confDel.dataset.id);
      if (error) notify(`تعذر الحذف: ${error.message}`, 'err');
      else { notify('تم الحذف بنجاح.', 'ok'); await loadAllLive(); }
      return;
    }
    const trendBtn = e.target.closest('[data-toggle-trend]');
    if (trendBtn) {
      const p = state.data.products.find(x => String(x.id) === String(trendBtn.dataset.toggleTrend));
      if (!p) return;
      const next = !(p.is_trending || p.trending);
      const { error } = await supabase.from('products').update({ is_trending: next, trending: next }).eq('id', p.id);
      if (error) notify(error.message, 'err');
      else await loadAllLive();
      return;
    }
    const stockBtn = e.target.closest('[data-toggle-stock]');
    if (stockBtn) {
      const p = state.data.products.find(x => String(x.id) === String(stockBtn.dataset.toggleStock));
      if (!p) return;
      const next = !(p.is_out_of_stock || p.out_of_stock);
      const { error } = await supabase.from('products').update({ is_out_of_stock: next, out_of_stock: next }).eq('id', p.id);
      if (error) notify(error.message, 'err');
      else await loadAllLive();
    }
  });
}

async function boot() {
  bindEvents();
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      console.error('[MKYM/Admin getSession]', error);
      return;
    }
    if (data?.session?.user) {
      const access = await verifyAdminAccess(data.session.user);
      if (access.ok) {
        showDashboard(data.session.user);
      } else {
        await supabase.auth.signOut();
        $('#loginMessage').className = 'error';
        $('#loginMessage').textContent = access.reason;
      }
    }
  } catch (err) {
    console.error('[MKYM/Admin boot]', err);
  }
}

boot();

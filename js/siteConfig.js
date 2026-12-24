import { supabase } from './supabaseClient.js';
import { DEFAULT_EXCHANGE_RATE, STORE, BUNDLE_DISCOUNT_PCT, UPSELL_TIMER_SECONDS } from './config.js';

export const CONFIG_STORAGE_KEY = 'mkym_site_config_v4';

export const DEFAULT_SITE_CONFIG = {
  version: 4,
  theme: {
    navy: '#0F1F3D',
    gold: '#C9A24A',
    glassEnabled: true,
    glassBlur: 14,
    glassOpacity: 0.68,
    glassDarkOpacity: 0.58
  },
  animations: {
    enabled: true,
    intensity: 1, // 0.5 to 1.5
    tapGlow: true,
    ripple: true,
    heartPop: true,
    splitDelete: true,
    liquidTabs: true,
    liquidDock: true,
    rackSwing: true,
    scrollRibbon: true,
    upsellModal: true
  },
  store: {
    name: STORE.name,
    ordersWhatsapp: STORE.ordersWhatsapp || '967776676326',
    exchangeRate: DEFAULT_EXCHANGE_RATE,
    currencyPrimaryLabel: 'ر.ي',
    currencySecondaryLabel: 'ر.س',
    aboutText: 'متجر MKYM store — وجهتك الأولى للعطور الفاخرة، مستحضرات التجميل، الساعات والإكسسوارات الأنيقة، والهدايا المنسقة بعناية. نختار لك كل قطعة بذوق رفيع وجودة عالية مع توصيل سريع وطلب مباشر عبر واتساب.',
    instagram: STORE.instagram,
    snapchat: STORE.snapchat,
    facebook: STORE.facebook,
    email: STORE.email
  },
  sections: {
    promo: true,
    search: true,
    liquidTabs: true,
    trending: true,
    offers: true,
    newArrivals: true,
    clothingRack: true,
    perfumeShowcase: true,
    bundles: true,
    catalog: true,
    giftBuilder: true,
    reviews: true,
    policies: true,
    floatingDock: true,
    robotAssistant: true
  },
  sectionTitles: {
    trending: 'ترند اليوم',
    offers: 'العروض والتخفيضات',
    newArrivals: 'المضاف حديثاً',
    clothingRack: 'رف الأزياء المختار',
    perfumeShowcase: 'عطور فاخرة · Editorial',
    bundles: 'الباقات الجاهزة',
    catalog: 'المنتجات',
    giftBuilder: 'نسّق هديتك بنفسك',
    reviews: 'آراء العملاء',
    policies: 'سياسة الطلب والتوصيل'
  },
  buttons: {
    promoActionText: 'تسوّق الآن',
    promoActionVisible: true,
    promoActionLink: '',
    giftCtaText: 'ابدأ التنسيق',
    giftCtaVisible: true,
    checkoutCtaText: 'إتمام الطلب عبر واتساب',
    checkoutCtaVisible: true,
    copyOrderText: 'نسخ الطلب',
    copyOrderVisible: true,
    upsellDeclineText: 'لا شكراً، متابعة إتمام الطلب'
  },
  tabs: [
    { key: 'all', label: 'الكل', visible: true },
    { key: 'products', label: 'المنتجات', visible: true },
    { key: 'trending', label: 'ترند اليوم', visible: true },
    { key: 'sale', label: 'العروض', visible: true },
    { key: 'brands', label: 'البرندات', visible: true },
    { key: 'gift', label: 'نسّق هديتك', visible: true }
  ],
  dock: [
    { key: 'home', label: 'الرئيسية', icon: 'home', visible: true },
    { key: 'products', label: 'المنتجات', icon: 'grid', visible: true },
    { key: 'sale', label: 'العروض', icon: 'tag', visible: true },
    { key: 'gift', label: 'نسّق', icon: 'gift', visible: true },
    { key: 'cart', label: 'السلة', icon: 'cart', visible: true }
  ],
  upsell: {
    enabled: true,
    timerSeconds: UPSELL_TIMER_SECONDS || 900,
    discountPct: BUNDLE_DISCOUNT_PCT || 10,
    headline: 'عرض خاص قبل إتمام الطلب!',
    subline: 'أضف إحدى القطع المختارة واحصل على خصم فوري قبل انتهاء الوقت'
  },
  bundles: {
    enabled: true,
    items: []
    // Each bundle: { id, title, subtitle, active, items: [{ product_id, discount_enabled, discount_type: 'pct'|'amount', discount_value }] }
  },
  delivery: {
    freeShippingEnabled: false,
    freeShippingQtyThreshold: 3,
    governorates: [
      { id: 'ibb', name: 'إب (داخل المدينة)', fee: 1000, active: true },
      { id: 'sanaa', name: 'صنعاء', fee: 2000, active: true },
      { id: 'taiz', name: 'تعز', fee: 2000, active: true },
      { id: 'aden', name: 'عدن', fee: 2500, active: true },
      { id: 'hodeidah', name: 'الحديدة', fee: 2500, active: true },
      { id: 'dhamar', name: 'ذمار', fee: 2000, active: true },
      { id: 'mukalla', name: 'المكلا / حضرموت', fee: 3000, active: true }
    ]
  },
  payments: {
    wallets: [
      { id: 'kuraimi', name: 'الكريمي', account: '', holder: 'MKYM store', active: true },
      { id: 'jeeb', name: 'جيب', account: '', holder: 'MKYM store', active: true },
      { id: 'jawali', name: 'جوالي', account: '', holder: 'MKYM store', active: true },
      { id: 'onecash', name: 'ون كاش', account: '', holder: 'MKYM store', active: true },
      { id: 'floosak', name: 'فلوسك', account: '', holder: 'MKYM store', active: true }
    ],
    cashPoints: [
      { id: 'ibb_asateer', name: 'إب - شارع تعز - أساطير نت', address: 'إب - شارع تعز - أساطير نت', phone: '967776676326', active: true }
    ]
  },
  policies: [
    { id: 'p1', icon: '⚡', title: 'تأكيد سريع للطلب', text: 'يتم تأكيد طلبك ومراجعته مباشرة عبر واتساب خلال وقت قصير.', active: true },
    { id: 'p2', icon: '🚚', title: 'توصيل لجميع المحافظات', text: 'اختر محافظتك عند إتمام الطلب لمعرفة رسوم التوصيل الدقيقة فوراً.', active: true },
    { id: 'p3', icon: '💳', title: 'دفع مرن وآمن', text: 'تحويل عبر المحافظ المعتمدة أو الدفع النقدي في نقطة الاستلام مع إرفاق السند.', active: true },
    { id: 'p4', icon: '🎁', title: 'تغليف هدايا فاخر', text: 'نوفر تنسيق وتغليف هدايا أنيق جاهز للتقديم في كل المناسبات.', active: true }
  ]
};

function isPlainObject(v) {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}

export function deepMerge(base, override) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  if (!isPlainObject(override)) return out;
  for (const key of Object.keys(override)) {
    const val = override[key];
    if (isPlainObject(base?.[key]) && isPlainObject(val)) {
      out[key] = deepMerge(base[key], val);
    } else if (val !== undefined) {
      out[key] = Array.isArray(val) ? JSON.parse(JSON.stringify(val)) : val;
    }
  }
  return out;
}

export function readCachedSiteConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCachedSiteConfig(cfg) {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeSiteConfig(partial) {
  return deepMerge(DEFAULT_SITE_CONFIG, partial || {});
}

export async function loadSiteConfig(settingsRow = null) {
  let remoteCfg = null;

  // 1) Preferred: store_settings.ui_config (JSONB column after SQL migration)
  if (settingsRow && isPlainObject(settingsRow.ui_config)) {
    remoteCfg = settingsRow.ui_config;
  } else {
    try {
      const { data, error } = await supabase.from('store_settings').select('ui_config').limit(1).maybeSingle();
      if (!error && data && isPlainObject(data.ui_config)) {
        remoteCfg = data.ui_config;
      }
    } catch {
      // Column may not exist yet — safe fallback below
    }
  }

  // 2) Secondary fallback: hidden record in promo_cards (tag='__mkym_config__', is_active=false)
  if (!remoteCfg) {
    try {
      const { data, error } = await supabase
        .from('promo_cards')
        .select('subtitle')
        .eq('action', '__mkym_config__')
        .order('id', { ascending: false })
        .limit(1);
      if (!error && data?.[0]?.subtitle) {
        const parsed = JSON.parse(data[0].subtitle);
        if (isPlainObject(parsed)) remoteCfg = parsed;
      }
    } catch {
      // Fallback to cache/defaults
    }
  }

  const cached = readCachedSiteConfig();
  const merged = mergeSiteConfig(remoteCfg || cached || {});

  // Sync top-level store_settings fields when present
  if (settingsRow) {
    if (settingsRow.orders_whatsapp) merged.store.ordersWhatsapp = String(settingsRow.orders_whatsapp);
    if (Number(settingsRow.exchange_rate) > 0) merged.store.exchangeRate = Number(settingsRow.exchange_rate);
  }

  writeCachedSiteConfig(merged);
  return merged;
}

export async function saveSiteConfig(nextConfig) {
  const clean = mergeSiteConfig(nextConfig);
  writeCachedSiteConfig(clean);

  const errors = [];
  let savedRemote = false;

  // Attempt 1: save directly to store_settings.ui_config
  try {
    const res = await supabase.from('store_settings').upsert({
      id: 1,
      orders_whatsapp: clean.store.ordersWhatsapp || '967776676326',
      exchange_rate: Number(clean.store.exchangeRate || DEFAULT_EXCHANGE_RATE),
      ui_config: clean,
      updated_at: new Date().toISOString()
    });
    if (!res.error) savedRemote = true;
    else errors.push(res.error.message);
  } catch (err) {
    errors.push(err?.message || 'ui_config column unavailable');
  }

  // Attempt 2: fallback to hidden promo_cards record so multi-device sync works immediately
  if (!savedRemote) {
    try {
      const existing = await supabase
        .from('promo_cards')
        .select('id')
        .eq('action', '__mkym_config__')
        .limit(1);
      const serialized = JSON.stringify(clean);
      const row = {
        tag: '__mkym_config__',
        title: 'MKYM Config',
        subtitle: serialized,
        action: '__mkym_config__',
        sort_order: 9999,
        is_active: false
      };
      const res = existing?.data?.[0]?.id
        ? await supabase.from('promo_cards').update(row).eq('id', existing.data[0].id)
        : await supabase.from('promo_cards').insert(row);
      if (!res.error) savedRemote = true;
      else errors.push(res.error.message);
    } catch (err) {
      errors.push(err?.message || 'promo_cards config fallback failed');
    }
  }

  return { ok: true, savedRemote, config: clean, warnings: errors };
}

export function applySiteConfigToDOM(cfg) {
  const root = document.documentElement;
  const theme = cfg?.theme || DEFAULT_SITE_CONFIG.theme;
  const anim = cfg?.animations || DEFAULT_SITE_CONFIG.animations;
  const isDark = root.dataset.theme === 'dark';

  // Brand colors (light mode uses admin navy/gold; dark mode uses gold highlight)
  if (!isDark && theme.navy) root.style.setProperty('--navy', theme.navy);
  else root.style.removeProperty('--navy');
  if (theme.gold) root.style.setProperty('--gold', theme.gold);

  // Frosted Glass controls
  const blur = theme.glassEnabled !== false ? Math.max(0, Math.min(28, Number(theme.glassBlur ?? 14))) : 0;
  const op = Math.max(0.25, Math.min(0.98, Number(theme.glassOpacity ?? 0.68)));
  const darkOp = Math.max(0.25, Math.min(0.98, Number(theme.glassDarkOpacity ?? 0.58)));

  root.style.setProperty('--glass-blur', `${blur}px`);
  if (isDark) {
    root.style.setProperty('--glass-bg', `rgba(15, 31, 61, ${darkOp})`);
    root.style.setProperty('--glass-bg-strong', `rgba(18, 28, 48, ${Math.min(0.96, darkOp + 0.18)})`);
  } else {
    root.style.setProperty('--glass-bg', `rgba(255, 255, 255, ${op})`);
    root.style.setProperty('--glass-bg-strong', `rgba(255, 255, 255, ${Math.min(0.96, op + 0.14)})`);
  }
  root.style.setProperty('--glass-overlay', `rgba(15, 31, 61, ${darkOp})`);

  // Motion & animation data attributes
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const intensity = Math.max(0.4, Math.min(1.6, Number(anim.intensity ?? 1)));
  root.style.setProperty('--motion-scale', String(intensity));
  root.dataset.animEnabled = anim.enabled !== false && !reduced ? 'on' : 'off';
  root.dataset.animTapGlow = anim.tapGlow !== false ? 'on' : 'off';
  root.dataset.animRipple = anim.ripple !== false ? 'on' : 'off';
  root.dataset.animHeart = anim.heartPop !== false ? 'on' : 'off';
  root.dataset.animLiquidTabs = anim.liquidTabs !== false ? 'on' : 'off';
  root.dataset.animLiquidDock = anim.liquidDock !== false ? 'on' : 'off';
  root.dataset.animRackSwing = anim.rackSwing !== false ? 'on' : 'off';
  root.dataset.animScrollRibbon = anim.scrollRibbon !== false ? 'on' : 'off';
}

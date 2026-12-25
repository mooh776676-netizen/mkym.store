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
    glassOpacity: 0.16,
    glassDarkOpacity: 0.42
  },
  background: {
    mode: 'gradient', // 'default' | 'solid' | 'gradient' | 'image'
    solidColor: '#0B1730',
    gradientPreset: 'navy-silk',
    customGradient: 'linear-gradient(135deg, #071022 0%, #0F1F3D 48%, #1B3668 100%)',
    imageUrl: '',
    overlayOpacity: 0.45,
    blur: 0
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
    { key: 'all', label: 'الرئيسية', icon: 'home', visible: true },
    { key: 'products', label: 'المنتجات', icon: 'grid', visible: true },
    { key: 'trending', label: 'ترند اليوم', icon: 'trend', visible: true },
    { key: 'sale', label: 'العروض', icon: 'tag', visible: true },
    { key: 'brands', label: 'البرندات', icon: 'brand', visible: true },
    { key: 'gift', label: 'نسّق', icon: 'gift', visible: true }
  ],
  dock: [],
  upsell: {
    enabled: true,
    timerSeconds: UPSELL_TIMER_SECONDS || 900,
    startTrigger: 'upsell_open', // 'first_cart_add' | 'upsell_open'
    onExpire: 'reset_next_session', // 'hide' | 'reset_next_session'
    discountPct: BUNDLE_DISCOUNT_PCT || 10,
    headline: 'عرض خاص قبل إتمام الطلب!',
    subline: 'أضف إحدى القطع المختارة واحصل على خصم فوري قبل انتهاء الوقت'
  },
  giftBuilder: {
    enabled: true,
    flowers: [
      { id: 'fl_none', name: 'بدون ورد', price: 0, image: '', active: true },
      { id: 'fl_red', name: 'باقة ورد أحمر فاخر', price: 1500, image: '', active: true },
      { id: 'fl_white', name: 'ورد أبيض ناعم', price: 1500, image: '', active: true },
      { id: 'fl_gold', name: 'ورد مجفف بلمسة ذهبية', price: 2000, image: '', active: true }
    ],
    wrapping: [
      { id: 'wr_cello', name: 'قراطيس شفافة وتغليف سلوفان أنيق', price: 500, image: '', active: true },
      { id: 'wr_navy_box', name: 'صندوق كحلي فاخر + شريط ذهبي', price: 1500, image: '', active: true },
      { id: 'wr_white_box', name: 'صندوق أبيض ملكي + شريط حرير', price: 1200, image: '', active: true },
      { id: 'wr_bag', name: 'كيس هدايا فاخر مع بطاقة', price: 700, image: '', active: true }
    ]
  },
  botTraining: {
    enabled: true,
    tone: 'ودود وأنيق ومختصر باللغة العربية',
    instructions: 'ساعد العميل في معرفة أسعار المنتجات، العروض، التوفر، رسوم التوصيل، المحافظ الرقمية، ونقطة الدفع النقدي بدقة.',
    faqs: [
      { id: 'faq_1', q: 'ما هي طرق الدفع المتاحة؟', a: 'نوفر التحويل عبر المحافظ: الكريمي، جيب، جوالي، ون كاش، فلوسك، بالإضافة إلى الدفع النقدي في نقطة الاستلام: إب - شارع تعز - أساطير نت.', active: true },
      { id: 'faq_2', q: 'كم رسوم التوصيل؟', a: 'تختلف رسوم التوصيل حسب المحافظة وتظهر تلقائياً عند اختيار المحافظة في صفحة إتمام الطلب.', active: true },
      { id: 'faq_3', q: 'كيف أطلب عبر واتساب؟', a: 'أضف منتجاتك للسلة ثم اضغط إتمام الطلب لإصدار الفاتورة وإرفاق السند وإرسالها مباشرة إلى واتساب: 967776676326.', active: true }
    ]
  },
  showcase: {
    luxuryPerfumeId: '', // Admin-selected product ID for "أفخم عطر" (falls back to auto perfume if empty)
    luxuryPerfumeLabel: '★ أفخم عطر · SPOTLIGHT',
    rackProductIds: [], // Admin-selected product IDs for Featured Fashion Shelf (falls back to auto clothing if empty)
    upsellProductIds: [] // Admin-selected up to 3 product IDs for checkout upsell (falls back to first 3 in-stock not in cart)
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

  // Ensure background defaults exist and apply cleanly
  const bg = cfg?.background || DEFAULT_SITE_CONFIG.background;
  const presets = {
    'navy-silk': 'linear-gradient(135deg, #071022 0%, #0F1F3D 48%, #1B3668 100%)',
    'midnight-gold': 'radial-gradient(circle at 18% 12%, rgba(201,162,74,0.28), transparent 46%), linear-gradient(145deg, #081226 0%, #0F1F3D 55%, #162C54 100%)',
    'ocean-glass': 'linear-gradient(135deg, #0A192F 0%, #112A4E 50%, #1E4976 100%)',
    'pearl-mist': 'linear-gradient(135deg, #E8EEF7 0%, #F5F7FC 52%, #DCE5F2 100%)'
  };

  let bgLayer = document.getElementById('siteBgLayer');
  let bgOverlay = document.getElementById('siteBgOverlay');
  if (bgLayer) {
    bgLayer.style.backgroundImage = 'none';
    bgLayer.style.backgroundColor = '';
    const bgBlur = Math.max(0, Math.min(24, Number(bg.blur ?? 0)));
    bgLayer.style.filter = bgBlur > 0 ? `blur(${bgBlur}px)` : 'none';
    bgLayer.style.transform = bgBlur > 0 ? 'scale(1.06)' : 'none';

    if (bg.mode === 'solid') {
      bgLayer.style.backgroundColor = bg.solidColor || '#0B1730';
    } else if (bg.mode === 'image' && bg.imageUrl) {
      bgLayer.style.backgroundImage = `url("${String(bg.imageUrl).replace(/"/g, '%22')}")`;
      bgLayer.style.backgroundSize = 'cover';
      bgLayer.style.backgroundPosition = 'center';
    } else if (bg.mode === 'gradient') {
      bgLayer.style.backgroundImage = bg.gradientPreset === 'custom'
        ? (bg.customGradient || presets['navy-silk'])
        : (presets[bg.gradientPreset] || bg.customGradient || presets['navy-silk']);
    } else {
      bgLayer.style.backgroundImage = presets['navy-silk'];
    }
  }
  if (bgOverlay) {
    const ov = Math.max(0, Math.min(0.85, Number(bg.overlayOpacity ?? (bg.mode === 'image' ? 0.5 : 0.2))));
    bgOverlay.style.background = `rgba(7, 16, 34, ${bg.mode === 'solid' || bg.gradientPreset === 'pearl-mist' ? Math.min(0.18, ov) : ov})`;
  }

  // Brand colors (keep deep navy buttons & crisp gold accent)
  root.style.setProperty('--navy', theme.navy || '#0F1F3D');
  if (theme.gold) root.style.setProperty('--gold', theme.gold);

  // Frosted Glass controls
  const blur = theme.glassEnabled !== false ? Math.max(0, Math.min(28, Number(theme.glassBlur ?? 14))) : 0;
  const op = Math.max(0.08, Math.min(0.95, Number(theme.glassOpacity ?? 0.16)));
  const darkOp = Math.max(0.18, Math.min(0.95, Number(theme.glassDarkOpacity ?? 0.42)));

  root.style.setProperty('--glass-blur', `${blur}px`);
  const isLightPreset = bg.mode === 'gradient' && bg.gradientPreset === 'pearl-mist' && !isDark;
  if (isLightPreset) {
    root.style.setProperty('--glass-bg', `rgba(255, 255, 255, ${Math.max(0.45, op)})`);
    root.style.setProperty('--glass-bg-strong', `rgba(255, 255, 255, ${Math.min(0.92, Math.max(0.68, op + 0.18))})`);
    root.style.setProperty('--glass-text', '#0F1F3D');
  } else if (isDark) {
    root.style.setProperty('--glass-bg', `rgba(15, 31, 61, ${darkOp})`);
    root.style.setProperty('--glass-bg-strong', `rgba(12, 24, 48, ${Math.min(0.92, darkOp + 0.24)})`);
    root.style.setProperty('--glass-text', '#F4F7FC');
  } else {
    root.style.setProperty('--glass-bg', `rgba(255, 255, 255, ${op})`);
    root.style.setProperty('--glass-bg-strong', `rgba(15, 31, 61, ${Math.min(0.86, darkOp + 0.24)})`);
    root.style.setProperty('--glass-text', '#FFFFFF');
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

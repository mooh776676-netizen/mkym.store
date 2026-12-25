import { saveSiteConfig, DEFAULT_SITE_CONFIG } from './siteConfig.js';
import { uploadImage } from './db.js';

const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

export function renderAppearanceView(box, cfg, notify, onSaved) {
  const t = cfg.theme || DEFAULT_SITE_CONFIG.theme;
  const bg = cfg.background || DEFAULT_SITE_CONFIG.background;
  const s = cfg.sections || DEFAULT_SITE_CONFIG.sections;
  const titles = cfg.sectionTitles || DEFAULT_SITE_CONFIG.sectionTitles;
  const b = cfg.buttons || DEFAULT_SITE_CONFIG.buttons;
  const tabs = cfg.tabs || DEFAULT_SITE_CONFIG.tabs;

  const sectionLabels = {
    promo: 'البنر والكروت المتقلبة',
    search: 'شريط البحث',
    liquidTabs: 'التبويبات السائلة',
    trending: 'ترند اليوم',
    offers: 'العروض والتخفيضات',
    newArrivals: 'المضاف حديثاً',
    clothingRack: 'رف الأزياء التفاعلي',
    perfumeShowcase: 'عرض العطور Editorial',
    bundles: 'الباقات الجاهزة',
    catalog: 'شبكة المنتجات الرئيسية',
    giftBuilder: 'نسّق هديتك بنفسك',
    reviews: 'آراء العملاء',
    policies: 'سياسة الطلب والتوصيل',
    floatingDock: 'شريط الموبايل السفلي العائم',
    robotAssistant: 'مساعد MKYM الذكي'
  };

  box.innerHTML = `
    <form id="appearanceForm">
      <div class="cfg-section">
        <h3>خلفية الموقع (Store Background)</h3>
        <div class="cfg-grid">
          <label class="cfg-field">نوع الخلفية
            <select name="bgMode" id="bgModeSelect">
              <option value="gradient" ${bg.mode === 'gradient' || !bg.mode ? 'selected' : ''}>تدرج لوني (Gradient)</option>
              <option value="solid" ${bg.mode === 'solid' ? 'selected' : ''}>لون ثابت (Solid)</option>
              <option value="image" ${bg.mode === 'image' ? 'selected' : ''}>صورة خلفية (Supabase Storage)</option>
              <option value="default" ${bg.mode === 'default' ? 'selected' : ''}>افتراضي (كحلي داكن)</option>
            </select>
          </label>
          <label class="cfg-field">لون ثابت
            <input type="color" name="bgSolidColor" value="${esc(bg.solidColor || '#0B1730')}">
          </label>
          <label class="cfg-field">قالب التدرج اللوني
            <select name="bgGradientPreset">
              <option value="navy-silk" ${bg.gradientPreset === 'navy-silk' ? 'selected' : ''}>كحلي حريري (Navy Silk)</option>
              <option value="midnight-gold" ${bg.gradientPreset === 'midnight-gold' ? 'selected' : ''}>منتصف الليل + لمسة ذهبية</option>
              <option value="ocean-glass" ${bg.gradientPreset === 'ocean-glass' ? 'selected' : ''}>أزرق محيطي زجاجي</option>
              <option value="pearl-mist" ${bg.gradientPreset === 'pearl-mist' ? 'selected' : ''}>لؤلؤي فاتح (Pearl Mist)</option>
              <option value="custom" ${bg.gradientPreset === 'custom' ? 'selected' : ''}>تدرج مخصص (CSS)</option>
            </select>
          </label>
          <label class="cfg-field">تدرج مخصص (CSS Gradient)
            <input name="bgCustomGradient" value="${esc(bg.customGradient || 'linear-gradient(135deg, #071022 0%, #0F1F3D 48%, #1B3668 100%)')}">
          </label>
          <label class="cfg-field">تعتيم الطبقة فوق الخلفية (Overlay)
            <input type="range" name="bgOverlayOpacity" min="0" max="0.85" step="0.05" value="${esc(bg.overlayOpacity ?? 0.45)}">
          </label>
          <label class="cfg-field">ضبابية صورة الخلفية (Blur px)
            <input type="range" name="bgBlur" min="0" max="24" value="${esc(bg.blur ?? 0)}">
          </label>
        </div>
        <label class="cfg-field">رفع صورة خلفية جديدة (تُرفع مباشرة إلى Supabase Storage)
          <input type="file" id="bgImageUpload" accept="image/*">
        </label>
        <input type="hidden" name="bgImageUrl" id="bgImageUrlInput" value="${esc(bg.imageUrl || '')}">
        <div id="bgImagePreview">${bg.imageUrl ? `<img class="banner-preview" src="${esc(bg.imageUrl)}" alt="معاينة الخلفية">` : ''}</div>
      </div>

      <div class="cfg-section">
        <h3>الألوان والزجاج الضبابي (Glassmorphism)</h3>
        <div class="cfg-grid">
          <label class="cfg-field">اللون الأساسي (Navy)<input type="color" name="navy" value="${esc(t.navy || '#0F1F3D')}"></label>
          <label class="cfg-field">اللون الذهبي (Gold)<input type="color" name="gold" value="${esc(t.gold || '#C9A24A')}"></label>
          <label class="cfg-field">قوة الضبابية (Blur px)<input type="range" name="glassBlur" min="0" max="26" value="${esc(t.glassBlur ?? 14)}"></label>
          <label class="cfg-field">شفافية الزجاج النهاري<input type="range" name="glassOpacity" min="0.3" max="0.95" step="0.02" value="${esc(t.glassOpacity ?? 0.68)}"></label>
          <label class="cfg-field">شفافية الزجاج الليلي<input type="range" name="glassDarkOpacity" min="0.3" max="0.95" step="0.02" value="${esc(t.glassDarkOpacity ?? 0.58)}"></label>
        </div>
        <label class="switch-row"><span>تفعيل تأثير الزجاج الضبابي (Frosted Glass)</span><input type="checkbox" name="glassEnabled" ${t.glassEnabled !== false ? 'checked' : ''}></label>
      </div>

      <div class="cfg-section">
        <h3>الأزرار الرئيسية (النصوص والظهور والروابط)</h3>
        <div class="cfg-grid">
          <label class="cfg-field">نص زر البنر<input name="promoActionText" value="${esc(b.promoActionText || 'تسوّق الآن')}"></label>
          <label class="cfg-field">رابط مخصص لزر البنر (اختياري)<input name="promoActionLink" value="${esc(b.promoActionLink || '')}" placeholder="https://..."></label>
          <label class="cfg-field">نص زر تنسيق الهدية<input name="giftCtaText" value="${esc(b.giftCtaText || 'ابدأ التنسيق')}"></label>
          <label class="cfg-field">نص زر إتمام الطلب<input name="checkoutCtaText" value="${esc(b.checkoutCtaText || 'إتمام الطلب عبر واتساب')}"></label>
          <label class="cfg-field">نص زر نسخ الطلب<input name="copyOrderText" value="${esc(b.copyOrderText || 'نسخ الطلب')}"></label>
          <label class="cfg-field">نص زر تجاوز عرض Upsell<input name="upsellDeclineText" value="${esc(b.upsellDeclineText || 'لا شكراً، متابعة إتمام الطلب')}"></label>
        </div>
        <div class="cfg-grid">
          <label class="switch-row"><span>إظهار زر البنر</span><input type="checkbox" name="promoActionVisible" ${b.promoActionVisible !== false ? 'checked' : ''}></label>
          <label class="switch-row"><span>إظهار زر تنسيق الهدية</span><input type="checkbox" name="giftCtaVisible" ${b.giftCtaVisible !== false ? 'checked' : ''}></label>
          <label class="switch-row"><span>إظهار زر إتمام الطلب</span><input type="checkbox" name="checkoutCtaVisible" ${b.checkoutCtaVisible !== false ? 'checked' : ''}></label>
          <label class="switch-row"><span>إظهار زر نسخ الطلب</span><input type="checkbox" name="copyOrderVisible" ${b.copyOrderVisible !== false ? 'checked' : ''}></label>
        </div>
      </div>

      <div class="cfg-section">
        <h3>إظهار / إخفاء أقسام المتجر</h3>
        <div class="cfg-grid">
          ${Object.entries(sectionLabels).map(([k, lbl]) => `
            <label class="switch-row"><span>${esc(lbl)}</span><input type="checkbox" name="sec_${k}" ${s[k] !== false ? 'checked' : ''}></label>
          `).join('')}
        </div>
      </div>

      <div class="cfg-section">
        <h3>عناوين الأقسام</h3>
        <div class="cfg-grid">
          ${Object.keys(DEFAULT_SITE_CONFIG.sectionTitles).map(k => `
            <label class="cfg-field">${esc(sectionLabels[k] || k)}<input name="title_${k}" value="${esc(titles[k] || DEFAULT_SITE_CONFIG.sectionTitles[k])}"></label>
          `).join('')}
        </div>
      </div>

      <div class="cfg-section">
        <h3>التبويبات العلوية السائلة (مع الأيقونات)</h3>
        <div class="cfg-grid">
          ${tabs.map((tab, i) => `
            <div class="list-item-card">
              <label class="cfg-field">تبويب ${i + 1} (${esc(tab.key)})<input name="tab_label_${i}" value="${esc(tab.label)}"></label>
              <label class="switch-row"><span>ظاهر</span><input type="checkbox" name="tab_vis_${i}" ${tab.visible !== false ? 'checked' : ''}></label>
            </div>
          `).join('')}
        </div>
      </div>

      <button type="submit" class="gold-btn full">حفظ المظهر والخلفية والأزرار والأقسام</button>
    </form>
  `;

  let pendingBgFile = null;
  box.querySelector('#bgImageUpload')?.addEventListener('change', e => {
    const f = e.target.files?.[0];
    if (!f) return;
    pendingBgFile = f;
    const url = URL.createObjectURL(f);
    box.querySelector('#bgImagePreview').innerHTML = `<img class="banner-preview" src="${url}" alt="معاينة الخلفية">`;
    box.querySelector('#bgModeSelect').value = 'image';
  });

  box.querySelector('#appearanceForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const next = JSON.parse(JSON.stringify(cfg));
    let imageUrl = String(fd.get('bgImageUrl') || '').trim();
    if (pendingBgFile) {
      try {
        imageUrl = await uploadImage(pendingBgFile, 'banners');
      } catch (err) {
        notify(`تعذر رفع صورة الخلفية: ${err.message}`, 'err');
      }
    }
    next.background = {
      mode: String(fd.get('bgMode') || 'gradient'),
      solidColor: String(fd.get('bgSolidColor') || '#0B1730'),
      gradientPreset: String(fd.get('bgGradientPreset') || 'navy-silk'),
      customGradient: String(fd.get('bgCustomGradient') || '').trim(),
      imageUrl,
      overlayOpacity: Number(fd.get('bgOverlayOpacity') ?? 0.45),
      blur: Number(fd.get('bgBlur') ?? 0)
    };
    next.theme = {
      ...next.theme,
      navy: fd.get('navy') || '#0F1F3D',
      gold: fd.get('gold') || '#C9A24A',
      glassEnabled: fd.has('glassEnabled'),
      glassBlur: Number(fd.get('glassBlur') ?? 14),
      glassOpacity: Number(fd.get('glassOpacity') ?? 0.68),
      glassDarkOpacity: Number(fd.get('glassDarkOpacity') ?? 0.58)
    };
    next.buttons = {
      promoActionText: String(fd.get('promoActionText') || 'تسوّق الآن').trim(),
      promoActionLink: String(fd.get('promoActionLink') || '').trim(),
      promoActionVisible: fd.has('promoActionVisible'),
      giftCtaText: String(fd.get('giftCtaText') || 'ابدأ التنسيق').trim(),
      giftCtaVisible: fd.has('giftCtaVisible'),
      checkoutCtaText: String(fd.get('checkoutCtaText') || 'إتمام الطلب عبر واتساب').trim(),
      checkoutCtaVisible: fd.has('checkoutCtaVisible'),
      copyOrderText: String(fd.get('copyOrderText') || 'نسخ الطلب').trim(),
      copyOrderVisible: fd.has('copyOrderVisible'),
      upsellDeclineText: String(fd.get('upsellDeclineText') || 'لا شكراً، متابعة إتمام الطلب').trim()
    };
    Object.keys(sectionLabels).forEach(k => { next.sections[k] = fd.has(`sec_${k}`); });
    Object.keys(DEFAULT_SITE_CONFIG.sectionTitles).forEach(k => {
      next.sectionTitles[k] = String(fd.get(`title_${k}`) || DEFAULT_SITE_CONFIG.sectionTitles[k]).trim();
    });
    next.tabs = tabs.map((t, i) => ({
      ...t,
      label: String(fd.get(`tab_label_${i}`) || t.label).trim(),
      visible: fd.has(`tab_vis_${i}`)
    }));
    next.dock = [];

    const res = await saveSiteConfig(next);
    onSaved(res.config);
    notify(res.savedRemote ? 'تم حفظ إعدادات المظهر والأزرار في Supabase!' : 'تم الحفظ محلياً (نفّذ ملف sql/upgrade_v4_admin_config.sql للمزامنة الكاملة).', 'ok');
  };
}

export function renderAnimationsView(box, cfg, notify, onSaved) {
  const a = cfg.animations || DEFAULT_SITE_CONFIG.animations;
  const u = cfg.upsell || DEFAULT_SITE_CONFIG.upsell;

  const toggles = [
    ['enabled', 'تفعيل جميع الحركات والمؤثرات (مفتاح رئيسي)'],
    ['tapGlow', 'توهج اللمس الذهبي/الكحلي (Universal Tap Glow)'],
    ['ripple', 'موجة اللمس الزجاجية (Tactile Ripple)'],
    ['heartPop', 'انفجار القلب المغناطيسي للمفضلة (Heart Pop)'],
    ['splitDelete', 'الحذف المنقسم الآمن (إلغاء | تأكيد)'],
    ['liquidTabs', 'مؤشر التبويبات السائل (Liquid Tabs Pill)'],
    ['liquidDock', 'شريط الموبايل العائم (Liquid Notch Dock)'],
    ['rackSwing', 'تمايل رف الأزياء (rotateY Rack Swing)'],
    ['scrollRibbon', 'الشريط المنحني المرتبط بالتمرير (Scroll Ribbon)'],
    ['upsellModal', 'نافذة العرض قبل إتمام الطلب (Upsell FOMO Modal)']
  ];

  box.innerHTML = `
    <form id="animForm">
      <div class="cfg-section">
        <h3>التحكم في الحركات والمؤثرات (ON / OFF)</h3>
        <label class="cfg-field">شدة الحركة العالمية (<span id="intensityVal">${a.intensity ?? 1}</span>x)
          <input type="range" id="intensityRange" name="intensity" min="0.5" max="1.5" step="0.1" value="${esc(a.intensity ?? 1)}">
        </label>
        <div class="cfg-grid">
          ${toggles.map(([k, lbl]) => `
            <label class="switch-row"><span>${esc(lbl)}</span><input type="checkbox" name="${k}" ${a[k] !== false ? 'checked' : ''}></label>
          `).join('')}
        </div>
      </div>

      <div class="cfg-section">
        <h3>إعدادات نافذة Upsell قبل إتمام الطلب (FOMO Countdown)</h3>
        <label class="switch-row"><span>تفعيل نافذة العرض</span><input type="checkbox" name="upsellEnabled" ${u.enabled !== false ? 'checked' : ''}></label>
        <div class="cfg-grid">
          <label class="cfg-field">مدة العد التنازلي (بالدقائق)<input type="number" name="upsellMinutes" min="1" max="120" value="${Math.round((u.timerSeconds || 900) / 60)}"></label>
          <label class="cfg-field">نسبة الخصم (%)<input type="number" name="upsellDiscount" min="0" max="60" value="${esc(u.discountPct ?? 10)}"></label>
          <label class="cfg-field">متى يبدأ العداد؟
            <select name="upsellTrigger">
              <option value="upsell_open" ${u.startTrigger !== 'first_cart_add' ? 'selected' : ''}>عند فتح نافذة العرض (Upsell)</option>
              <option value="first_cart_add" ${u.startTrigger === 'first_cart_add' ? 'selected' : ''}>عند إضافة أول منتج للسلة</option>
            </select>
          </label>
          <label class="cfg-field">ماذا يحدث عند انتهاء الوقت (00:00)؟
            <select name="upsellOnExpire">
              <option value="reset_next_session" ${u.onExpire !== 'hide' ? 'selected' : ''}>إعادة التعيين للجلسة التالية</option>
              <option value="hide" ${u.onExpire === 'hide' ? 'selected' : ''}>إخفاء العرض تلقائياً</option>
            </select>
          </label>
          <label class="cfg-field">العنوان الرئيسي<input name="upsellHeadline" value="${esc(u.headline || '')}"></label>
          <label class="cfg-field">النص التوضيحي<input name="upsellSubline" value="${esc(u.subline || '')}"></label>
        </div>
      </div>

      <button type="submit" class="gold-btn full">حفظ إعدادات الحركات والـ Upsell</button>
    </form>
  `;

  box.querySelector('#intensityRange').oninput = e => {
    box.querySelector('#intensityVal').textContent = e.target.value;
  };

  box.querySelector('#animForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const next = JSON.parse(JSON.stringify(cfg));
    next.animations = { intensity: Number(fd.get('intensity') || 1) };
    toggles.forEach(([k]) => { next.animations[k] = fd.has(k); });
    next.upsell = {
      enabled: fd.has('upsellEnabled'),
      timerSeconds: Math.max(60, Number(fd.get('upsellMinutes') || 15) * 60),
      startTrigger: String(fd.get('upsellTrigger') || 'upsell_open'),
      onExpire: String(fd.get('upsellOnExpire') || 'reset_next_session'),
      discountPct: Math.max(0, Math.min(60, Number(fd.get('upsellDiscount') || 10))),
      headline: String(fd.get('upsellHeadline') || 'عرض خاص قبل إتمام الطلب!').trim(),
      subline: String(fd.get('upsellSubline') || '').trim()
    };
    const res = await saveSiteConfig(next);
    onSaved(res.config);
    notify(res.savedRemote ? 'تم حفظ الحركات وإعدادات الـ Upsell بنجاح!' : 'تم الحفظ محلياً بنجاح.', 'ok');
  };
}

export function renderBundlesView(box, cfg, products, notify, onSaved) {
  let working = JSON.parse(JSON.stringify(cfg.bundles || { enabled: true, items: [] }));
  if (!Array.isArray(working.items)) working.items = [];

  const calcBundle = b => {
    let orig = 0, fin = 0;
    (b.items || []).forEach(bi => {
      const p = products.find(x => String(x.id) === String(bi.product_id));
      if (!p) return;
      const base = p.sale_price > 0 && p.sale_price < p.price ? Number(p.sale_price) : Number(p.price || 0);
      let finalItem = base;
      if (bi.discount_enabled && Number(bi.discount_value) > 0) {
        const off = bi.discount_type === 'amount'
          ? Math.min(base, Number(bi.discount_value))
          : Math.round(base * Math.min(90, Number(bi.discount_value)) / 100);
        finalItem = Math.max(0, base - off);
      }
      orig += base;
      fin += finalItem;
    });
    return { orig, fin, save: Math.max(0, orig - fin) };
  };

  const paint = () => {
    const productOpts = products.slice(0, 300).map(p =>
      `<option value="${esc(p.id)}">${esc(p.name)} (${Number(p.price || 0).toLocaleString('en-US')} ر.ي)</option>`
    ).join('');

    box.innerHTML = `
      <div class="cfg-section">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h3 style="border:0;padding:0;margin:0">الباقات الجاهزة (خصم انتقائي لكل منتج)</h3>
          <div style="display:flex;gap:8px;align-items:center">
            <label style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700">
              <input type="checkbox" id="bundlesMasterToggle" ${working.enabled !== false ? 'checked' : ''}> تفعيل القسم
            </label>
            <button type="button" id="addBundleBtn" class="gold-btn">+ باقة جديدة</button>
          </div>
        </div>
        <small style="color:var(--muted)">اختر منتجات الباقة ثم فعّل الخصم على <strong>منتج محدد فقط</strong> (مثلاً: عطر 10,000 بخصم 15% = 8,500 + سلسال 5,000 بدون خصم = <b>13,500</b> وتوفير 1,500).</small>

        <div id="bundlesEditorList" style="display:grid;gap:12px">
          ${working.items.map((b, bi) => {
            const c = calcBundle(b);
            return `
              <div class="list-item-card" data-bidx="${bi}">
                <div class="list-item-row">
                  <input data-bfield="title" value="${esc(b.title || '')}" placeholder="اسم الباقة" style="flex:1;min-width:160px;font-weight:700">
                  <input data-bfield="subtitle" value="${esc(b.subtitle || '')}" placeholder="وصف مختصر" style="flex:1;min-width:140px">
                  <label style="display:flex;align-items:center;gap:4px;font-size:12px;font-weight:700"><input type="checkbox" data-bfield="active" ${b.active !== false ? 'checked' : ''}> نشطة</label>
                  <button type="button" class="row-btn danger" data-rm-bundle="${bi}">حذف الباقة</button>
                </div>

                <div style="display:grid;gap:6px">
                  ${(b.items || []).map((it, ii) => `
                    <div class="bundle-prod-row">
                      <select data-bitem="${bi}:${ii}:product_id">
                        ${products.slice(0, 300).map(p => `<option value="${esc(p.id)}" ${String(it.product_id) === String(p.id) ? 'selected' : ''}>${esc(p.name)} (${Number(p.price || 0).toLocaleString('en-US')})</option>`).join('')}
                      </select>
                      <label style="display:flex;align-items:center;gap:4px;white-space:nowrap"><input type="checkbox" data-bitem="${bi}:${ii}:discount_enabled" ${it.discount_enabled ? 'checked' : ''}> خصم؟</label>
                      <select data-bitem="${bi}:${ii}:discount_type">
                        <option value="pct" ${it.discount_type !== 'amount' ? 'selected' : ''}>%</option>
                        <option value="amount" ${it.discount_type === 'amount' ? 'selected' : ''}>مبلغ</option>
                      </select>
                      <input type="number" min="0" data-bitem="${bi}:${ii}:discount_value" value="${esc(it.discount_value ?? 0)}" placeholder="0">
                      <button type="button" class="row-btn danger" data-rm-bitem="${bi}:${ii}">×</button>
                    </div>
                  `).join('')}
                </div>

                <div class="list-item-row" style="justify-content:space-between">
                  <button type="button" class="ghost-btn" data-add-bitem="${bi}">+ إضافة منتج للباقة</button>
                  <span style="font-size:13px;font-weight:800;color:var(--navy)">
                    السعر قبل: <s>${c.orig.toLocaleString('en-US')}</s> → بعد الخصم: <b>${c.fin.toLocaleString('en-US')} ر.ي</b> (توفير ${c.save.toLocaleString('en-US')})
                  </span>
                </div>
              </div>
            `;
          }).join('') || '<p style="color:var(--muted);text-align:center">لا توجد باقات بعد. اضغط "+ باقة جديدة" للبدء.</p>'}
        </div>

        <button type="button" id="saveBundlesBtn" class="gold-btn full">حفظ الباقات الجاهزة</button>
      </div>
    `;

    box.querySelector('#bundlesMasterToggle').onchange = e => { working.enabled = e.target.checked; };
    box.querySelector('#addBundleBtn').onclick = () => {
      working.items.push({
        id: `bundle_${Date.now()}`,
        title: 'باقة جديدة',
        subtitle: 'توفير خاص على قطعة مختارة',
        active: true,
        items: products[0] ? [{ product_id: products[0].id, discount_enabled: true, discount_type: 'pct', discount_value: 15 }] : []
      });
      paint();
    };
    box.querySelectorAll('[data-rm-bundle]').forEach(btn => {
      btn.onclick = () => { working.items.splice(Number(btn.dataset.rmBundle), 1); paint(); };
    });
    box.querySelectorAll('[data-add-bitem]').forEach(btn => {
      btn.onclick = () => {
        const b = working.items[Number(btn.dataset.addBitem)];
        if (b && products[0]) {
          b.items.push({ product_id: products[0].id, discount_enabled: false, discount_type: 'pct', discount_value: 0 });
          paint();
        }
      };
    });
    box.querySelectorAll('[data-rm-bitem]').forEach(btn => {
      btn.onclick = () => {
        const [bi, ii] = btn.dataset.rmBitem.split(':').map(Number);
        working.items[bi]?.items.splice(ii, 1);
        paint();
      };
    });
    box.querySelectorAll('[data-bfield]').forEach(el => {
      const card = el.closest('[data-bidx]');
      const bi = Number(card.dataset.bidx);
      const field = el.dataset.bfield;
      el.onchange = () => {
        working.items[bi][field] = el.type === 'checkbox' ? el.checked : el.value;
        paint();
      };
    });
    box.querySelectorAll('[data-bitem]').forEach(el => {
      const [bi, ii, field] = el.dataset.bitem.split(':');
      el.onchange = () => {
        const it = working.items[Number(bi)]?.items[Number(ii)];
        if (!it) return;
        it[field] = el.type === 'checkbox' ? el.checked : (field === 'discount_value' ? Number(el.value || 0) : el.value);
        paint();
      };
    });
    box.querySelector('#saveBundlesBtn').onclick = async () => {
      const next = JSON.parse(JSON.stringify(cfg));
      next.bundles = working;
      const res = await saveSiteConfig(next);
      onSaved(res.config);
      notify('تم حفظ الباقات الجاهزة بنجاح!', 'ok');
    };
  };

  paint();
}

export function renderDeliveryView(box, cfg, notify, onSaved) {
  let working = JSON.parse(JSON.stringify(cfg.delivery || DEFAULT_SITE_CONFIG.delivery));
  if (!Array.isArray(working.governorates)) working.governorates = [];

  const paint = () => {
    box.innerHTML = `
      <div class="cfg-section">
        <h3>رسوم التوصيل حسب المحافظة + التوصيل المجاني</h3>
        <div class="cfg-grid">
          <label class="switch-row"><span>تفعيل التوصيل المجاني عند بلوغ عدد قطع محدد</span><input type="checkbox" id="freeShipToggle" ${working.freeShippingEnabled ? 'checked' : ''}></label>
          <label class="cfg-field">عدد القطع المطلوب للتوصيل المجاني<input type="number" id="freeShipQty" min="1" value="${esc(working.freeShippingQtyThreshold || 3)}"></label>
        </div>

        <div style="display:grid;gap:8px;margin-top:6px">
          ${working.governorates.map((g, i) => `
            <div class="list-item-row" data-gidx="${i}">
              <input data-gfield="name" value="${esc(g.name || '')}" placeholder="اسم المحافظة" style="flex:1;min-width:150px">
              <input type="number" min="0" step="50" data-gfield="fee" value="${esc(g.fee ?? 0)}" placeholder="الرسوم ر.ي" style="width:120px">
              <label style="display:flex;align-items:center;gap:4px;font-size:12px"><input type="checkbox" data-gfield="active" ${g.active !== false ? 'checked' : ''}> مفعّل</label>
              <button type="button" class="row-btn danger" data-rm-gov="${i}">حذف</button>
            </div>
          `).join('')}
        </div>

        <div class="list-item-row">
          <button type="button" id="addGovBtn" class="ghost-btn">+ إضافة محافظة</button>
          <button type="button" id="saveDeliveryBtn" class="gold-btn" style="flex:1">حفظ رسوم التوصيل</button>
        </div>
      </div>
    `;

    box.querySelector('#freeShipToggle').onchange = e => { working.freeShippingEnabled = e.target.checked; };
    box.querySelector('#freeShipQty').onchange = e => { working.freeShippingQtyThreshold = Math.max(1, Number(e.target.value || 3)); };
    box.querySelector('#addGovBtn').onclick = () => {
      working.governorates.push({ id: `gov_${Date.now()}`, name: 'محافظة جديدة', fee: 2000, active: true });
      paint();
    };
    box.querySelectorAll('[data-rm-gov]').forEach(btn => {
      btn.onclick = () => { working.governorates.splice(Number(btn.dataset.rmGov), 1); paint(); };
    });
    box.querySelectorAll('[data-gfield]').forEach(el => {
      const i = Number(el.closest('[data-gidx]').dataset.gidx);
      const f = el.dataset.gfield;
      el.onchange = () => {
        working.governorates[i][f] = el.type === 'checkbox' ? el.checked : (f === 'fee' ? Number(el.value || 0) : el.value);
      };
    });
    box.querySelector('#saveDeliveryBtn').onclick = async () => {
      const next = JSON.parse(JSON.stringify(cfg));
      next.delivery = working;
      const res = await saveSiteConfig(next);
      onSaved(res.config);
      notify('تم حفظ رسوم التوصيل بنجاح!', 'ok');
    };
  };
  paint();
}

export function renderPaymentsView(box, cfg, notify, onSaved) {
  let working = JSON.parse(JSON.stringify(cfg.payments || DEFAULT_SITE_CONFIG.payments));
  if (!Array.isArray(working.wallets)) working.wallets = [];
  if (!Array.isArray(working.cashPoints)) working.cashPoints = [];

  const paint = () => {
    box.innerHTML = `
      <div class="cfg-section">
        <h3>المحافظ الرقمية المعتمدة</h3>
        <div style="display:grid;gap:8px">
          ${working.wallets.map((w, i) => `
            <div class="list-item-row" data-widx="${i}">
              <input data-wfield="name" value="${esc(w.name || '')}" placeholder="اسم المحفظة" style="min-width:120px">
              <input data-wfield="account" value="${esc(w.account || '')}" placeholder="رقم الحساب / المحفظة" style="flex:1;min-width:140px">
              <input data-wfield="holder" value="${esc(w.holder || '')}" placeholder="الاسم" style="min-width:120px">
              <label style="display:flex;align-items:center;gap:4px;font-size:12px"><input type="checkbox" data-wfield="active" ${w.active !== false ? 'checked' : ''}> مفعّلة</label>
              <button type="button" class="row-btn danger" data-rm-w="${i}">×</button>
            </div>
          `).join('')}
        </div>
        <button type="button" id="addWalletBtn" class="ghost-btn">+ إضافة محفظة</button>
      </div>

      <div class="cfg-section">
        <h3>نقاط الدفع النقدي</h3>
        <div style="display:grid;gap:8px">
          ${working.cashPoints.map((c, i) => `
            <div class="list-item-row" data-cidx="${i}">
              <input data-cfield="name" value="${esc(c.name || '')}" placeholder="اسم النقطة" style="flex:1;min-width:160px">
              <input data-cfield="address" value="${esc(c.address || '')}" placeholder="العنوان التفصيلي" style="flex:1;min-width:160px">
              <input data-cfield="phone" value="${esc(c.phone || '')}" placeholder="رقم الهاتف" style="width:130px">
              <label style="display:flex;align-items:center;gap:4px;font-size:12px"><input type="checkbox" data-cfield="active" ${c.active !== false ? 'checked' : ''}> مفعّلة</label>
              <button type="button" class="row-btn danger" data-rm-c="${i}">×</button>
            </div>
          `).join('')}
        </div>
        <button type="button" id="addCashBtn" class="ghost-btn">+ إضافة نقطة دفع نقدي</button>
      </div>

      <button type="button" id="savePaymentsBtn" class="gold-btn full">حفظ المحافظ ونقاط الدفع</button>
    `;

    box.querySelector('#addWalletBtn').onclick = () => {
      working.wallets.push({ id: `w_${Date.now()}`, name: 'محفظة جديدة', account: '', holder: 'MKYM store', active: true });
      paint();
    };
    box.querySelector('#addCashBtn').onclick = () => {
      working.cashPoints.push({ id: `c_${Date.now()}`, name: 'نقطة جديدة', address: '', phone: '', active: true });
      paint();
    };
    box.querySelectorAll('[data-rm-w]').forEach(b => { b.onclick = () => { working.wallets.splice(Number(b.dataset.rmW), 1); paint(); }; });
    box.querySelectorAll('[data-rm-c]').forEach(b => { b.onclick = () => { working.cashPoints.splice(Number(b.dataset.rmC), 1); paint(); }; });
    box.querySelectorAll('[data-wfield]').forEach(el => {
      const i = Number(el.closest('[data-widx]').dataset.widx);
      const f = el.dataset.wfield;
      el.onchange = () => { working.wallets[i][f] = el.type === 'checkbox' ? el.checked : el.value; };
    });
    box.querySelectorAll('[data-cfield]').forEach(el => {
      const i = Number(el.closest('[data-cidx]').dataset.cidx);
      const f = el.dataset.cfield;
      el.onchange = () => { working.cashPoints[i][f] = el.type === 'checkbox' ? el.checked : el.value; };
    });
    box.querySelector('#savePaymentsBtn').onclick = async () => {
      const next = JSON.parse(JSON.stringify(cfg));
      next.payments = working;
      const res = await saveSiteConfig(next);
      onSaved(res.config);
      notify('تم حفظ المحافظ ونقاط الدفع بنجاح!', 'ok');
    };
  };
  paint();
}

export function renderGiftBuilderView(box, cfg, notify, onSaved) {
  let working = JSON.parse(JSON.stringify(cfg.giftBuilder || DEFAULT_SITE_CONFIG.giftBuilder));
  if (!Array.isArray(working.flowers)) working.flowers = [];
  if (!Array.isArray(working.wrapping)) working.wrapping = [];

  const renderList = (key, title) => `
    <div class="cfg-section">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h3 style="border:0;padding:0;margin:0">${title}</h3>
        <button type="button" class="ghost-btn" data-gb-add="${key}">+ إضافة خيار</button>
      </div>
      <div style="display:grid;gap:8px">
        ${working[key].map((item, i) => `
          <div class="list-item-card" data-gb-key="${key}" data-gb-idx="${i}">
            <div class="list-item-row">
              ${item.image ? `<img src="${esc(item.image)}" alt="" style="width:44px;height:44px;border-radius:8px;object-fit:cover;border:1px solid var(--gold)">` : ''}
              <input data-gb-field="name" value="${esc(item.name || '')}" placeholder="اسم الخيار" style="flex:1;min-width:150px">
              <input type="number" min="0" step="50" data-gb-field="price" value="${esc(item.price ?? 0)}" placeholder="السعر ر.ي" style="width:110px">
              <label style="display:flex;align-items:center;gap:4px;font-size:12px"><input type="checkbox" data-gb-field="active" ${item.active !== false ? 'checked' : ''}> ظاهر</label>
              <button type="button" class="row-btn danger" data-gb-rm="${key}:${i}">حذف</button>
            </div>
            <label style="font-size:12px;color:var(--muted)">صورة الخيار (رفع إلى Supabase Storage):
              <input type="file" accept="image/*" data-gb-file="${key}:${i}">
            </label>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  const paint = () => {
    box.innerHTML = `
      ${renderList('flowers', '02 · خيارات الورد (الزهور)')}
      ${renderList('wrapping', '03 · القراطيس الشفافة والتغليف والصناديق والأكياس')}
      <button type="button" id="saveGiftBuilderBtn" class="gold-btn full">حفظ خيارات نسّق هديتك</button>
    `;

    box.querySelectorAll('[data-gb-add]').forEach(btn => {
      btn.onclick = () => {
        const key = btn.dataset.gbAdd;
        working[key].push({ id: `${key}_${Date.now()}`, name: 'خيار جديد', price: 500, image: '', active: true });
        paint();
      };
    });
    box.querySelectorAll('[data-gb-rm]').forEach(btn => {
      btn.onclick = () => {
        const [k, idx] = btn.dataset.gbRm.split(':');
        working[k].splice(Number(idx), 1);
        paint();
      };
    });
    box.querySelectorAll('[data-gb-field]').forEach(el => {
      const card = el.closest('[data-gb-key]');
      const k = card.dataset.gbKey;
      const idx = Number(card.dataset.gbIdx);
      const f = el.dataset.gbField;
      el.onchange = () => {
        working[k][idx][f] = el.type === 'checkbox' ? el.checked : (f === 'price' ? Number(el.value || 0) : el.value);
      };
    });
    box.querySelectorAll('[data-gb-file]').forEach(inp => {
      inp.onchange = async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        const [k, idx] = inp.dataset.gbFile.split(':');
        notify('جارٍ رفع الصورة...', 'ok');
        try {
          const url = await uploadImage(file, 'products');
          working[k][Number(idx)].image = url;
          paint();
          notify('تم رفع صورة الخيار بنجاح!', 'ok');
        } catch (err) {
          notify(`تعذر رفع الصورة: ${err.message}`, 'err');
        }
      };
    });
    box.querySelector('#saveGiftBuilderBtn').onclick = async () => {
      const next = JSON.parse(JSON.stringify(cfg));
      next.giftBuilder = working;
      const res = await saveSiteConfig(next);
      onSaved(res.config);
      notify('تم حفظ خيارات نسّق هديتك بنجاح!', 'ok');
    };
  };

  paint();
}

export function renderBotTrainingView(box, cfg, notify, onSaved) {
  let working = JSON.parse(JSON.stringify(cfg.botTraining || DEFAULT_SITE_CONFIG.botTraining));
  if (!Array.isArray(working.faqs)) working.faqs = [];

  const paint = () => {
    box.innerHTML = `
      <div class="cfg-section">
        <h3>تدريب الروبوت / المساعد الذكي</h3>
        <div class="cfg-grid">
          <label class="cfg-field">أسلوب ونبرة الرد
            <input id="botToneInput" value="${esc(working.tone || 'ودود وأنيق ومختصر باللغة العربية')}">
          </label>
          <label class="switch-row"><span>تفعيل الروبوت</span><input type="checkbox" id="botEnabledToggle" ${working.enabled !== false ? 'checked' : ''}></label>
        </div>
        <label class="cfg-field">تعليمات إضافية للروبوت
          <textarea id="botInstructionsInput" rows="2" placeholder="تعليمات عامة حول طريقة الرد والبيع...">${esc(working.instructions || '')}</textarea>
        </label>
        <small style="color:var(--muted)">يقرأ الروبوت تلقائياً من Supabase: المنتجات، الأسعار، التخفيضات، التوفر، رسوم التوصيل، المحافظ (الكريمي، جيب، جوالي، ون كاش، فلوسك)، نقطة الدفع (إب - شارع تعز - أساطير نت)، وواتساب الطلبات.</small>
      </div>

      <div class="cfg-section">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h3 style="border:0;padding:0;margin:0">الأسئلة والأجوبة الشائعة (FAQs)</h3>
          <button type="button" id="addFaqBtn" class="ghost-btn">+ إضافة سؤال وجواب</button>
        </div>
        <div style="display:grid;gap:8px">
          ${working.faqs.map((f, i) => `
            <div class="list-item-card" data-faq-idx="${i}">
              <div class="list-item-row">
                <input data-faq-field="q" value="${esc(f.q || '')}" placeholder="السؤال المتوقع من العميل" style="flex:1;min-width:180px;font-weight:700">
                <label style="display:flex;align-items:center;gap:4px;font-size:12px"><input type="checkbox" data-faq-field="active" ${f.active !== false ? 'checked' : ''}> مفعّل</label>
                <button type="button" class="row-btn danger" data-faq-rm="${i}">حذف</button>
              </div>
              <textarea data-faq-field="a" rows="2" placeholder="الإجابة المعتمدة...">${esc(f.a || '')}</textarea>
            </div>
          `).join('')}
        </div>
      </div>

      <button type="button" id="saveBotTrainingBtn" class="gold-btn full">حفظ تدريب الروبوت</button>
    `;

    box.querySelector('#botToneInput').onchange = e => { working.tone = e.target.value; };
    box.querySelector('#botEnabledToggle').onchange = e => { working.enabled = e.target.checked; };
    box.querySelector('#botInstructionsInput').onchange = e => { working.instructions = e.target.value; };
    box.querySelector('#addFaqBtn').onclick = () => {
      working.faqs.push({ id: `faq_${Date.now()}`, q: '', a: '', active: true });
      paint();
    };
    box.querySelectorAll('[data-faq-rm]').forEach(btn => {
      btn.onclick = () => { working.faqs.splice(Number(btn.dataset.faqRm), 1); paint(); };
    });
    box.querySelectorAll('[data-faq-field]').forEach(el => {
      const i = Number(el.closest('[data-faq-idx]').dataset.faqIdx);
      const f = el.dataset.faqField;
      el.onchange = () => {
        working.faqs[i][f] = el.type === 'checkbox' ? el.checked : el.value;
      };
    });
    box.querySelector('#saveBotTrainingBtn').onclick = async () => {
      const next = JSON.parse(JSON.stringify(cfg));
      next.botTraining = working;
      const res = await saveSiteConfig(next);
      onSaved(res.config);
      notify('تم حفظ إعدادات وتدريب الروبوت بنجاح!', 'ok');
    };
  };

  paint();
}

export function renderShowcaseView(box, cfg, products, notify, onSaved) {
  const sc = cfg.showcase || DEFAULT_SITE_CONFIG.showcase || {};
  const rackSet = new Set((Array.isArray(sc.rackProductIds) ? sc.rackProductIds : []).map(String));
  const upsellIds = Array.isArray(sc.upsellProductIds) ? sc.upsellProductIds.map(String) : [];
  const opts = (selectedId) =>
    `<option value="">— اختيار تلقائي ذكي —</option>` +
    products.slice(0, 300).map(p =>
      `<option value="${esc(p.id)}" ${String(selectedId || '') === String(p.id) ? 'selected' : ''}>${esc(p.name)} (${Number(p.price || 0).toLocaleString('en-US')} ر.ي)</option>`
    ).join('');

  box.innerHTML = `
    <form id="showcaseForm">
      <div class="cfg-section">
        <h3>أفخم عطر (Luxury Perfume Spotlight)</h3>
        <small style="color:var(--muted)">اختر المنتج المستقل الذي يظهر في بطاقة العرض الفاخرة. إذا تُرك على "اختيار تلقائي" يعرض المتجر أول عطر متوفر.</small>
        <div class="cfg-grid">
          <label class="cfg-field">منتج أفخم عطر
            <select name="luxuryPerfumeId">${opts(sc.luxuryPerfumeId)}</select>
          </label>
          <label class="cfg-field">نص الشارة العلوية
            <input name="luxuryPerfumeLabel" value="${esc(sc.luxuryPerfumeLabel || '★ أفخم عطر · SPOTLIGHT')}">
          </label>
        </div>
      </div>

      <div class="cfg-section">
        <h3>المنتجات الـ 3 المقترحة عند إتمام الشراء (Checkout Upsell)</h3>
        <small style="color:var(--muted)">حدّد حتى 3 منتجات تظهر للعميل بخصم فوري في شبكة مدمجة (2 في الصف على الموبايل). إذا لم تحدد يختار النظام تلقائياً 3 منتجات متوفرة.</small>
        <div class="cfg-grid">
          <label class="cfg-field">المنتج المقترح #1<select name="upsell_1">${opts(upsellIds[0])}</select></label>
          <label class="cfg-field">المنتج المقترح #2<select name="upsell_2">${opts(upsellIds[1])}</select></label>
          <label class="cfg-field">المنتج المقترح #3<select name="upsell_3">${opts(upsellIds[2])}</select></label>
        </div>
      </div>

      <div class="cfg-section">
        <h3>رف الأزياء المختار (Featured Fashion Shelf)</h3>
        <small style="color:var(--muted)">اختر المنتجات التي تظهر في رف الأزياء الأفقي. إذا لم تحدد أي منتج، يعرض المتجر منتجات الملابس تلقائياً.</small>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;max-height:260px;overflow:auto;padding:4px;border:1px solid var(--line);border-radius:10px">
          ${products.slice(0, 220).map(p => `
            <label class="switch-row" style="font-size:12px;padding:6px 8px">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}</span>
              <input type="checkbox" name="rack_id" value="${esc(p.id)}" ${rackSet.has(String(p.id)) ? 'checked' : ''}>
            </label>
          `).join('')}
        </div>
      </div>

      <button type="submit" class="gold-btn full">حفظ اختيارات العرض المميزة في Supabase</button>
    </form>
  `;

  box.querySelector('#showcaseForm').onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const next = JSON.parse(JSON.stringify(cfg));
    next.showcase = {
      luxuryPerfumeId: String(fd.get('luxuryPerfumeId') || '').trim(),
      luxuryPerfumeLabel: String(fd.get('luxuryPerfumeLabel') || '★ أفخم عطر · SPOTLIGHT').trim(),
      rackProductIds: fd.getAll('rack_id').map(String),
      upsellProductIds: [fd.get('upsell_1'), fd.get('upsell_2'), fd.get('upsell_3')].map(v => String(v || '').trim()).filter(Boolean)
    };
    const res = await saveSiteConfig(next);
    onSaved(res.config);
    notify(res.savedRemote ? 'تم حفظ اختيارات أفخم عطر ورف الأزياء والـ Upsell في Supabase!' : 'تم الحفظ بنجاح.', 'ok');
  };
}

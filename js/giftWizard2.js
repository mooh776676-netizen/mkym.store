const esc = x => String(x ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

export function openGiftWizard({ onAdd, fmt, products = [], giftConfig = null }) {
  const modal = document.querySelector('#modal');
  const box = document.querySelector('#modalContent');
  if (!modal || !box) return;

  const flowers = (giftConfig?.flowers || [
    { id: 'fl_none', name: 'بدون ورد', price: 0, image: '', active: true },
    { id: 'fl_red', name: 'باقة ورد أحمر فاخر', price: 1500, image: '', active: true },
    { id: 'fl_white', name: 'ورد أبيض ناعم', price: 1500, image: '', active: true }
  ]).filter(x => x && x.active !== false);

  const wrapping = (giftConfig?.wrapping || [
    { id: 'wr_cello', name: 'قراطيس شفافة وتغليف سلوفان أنيق', price: 500, image: '', active: true },
    { id: 'wr_navy_box', name: 'صندوق كحلي فاخر + شريط ذهبي', price: 1500, image: '', active: true },
    { id: 'wr_bag', name: 'كيس هدايا فاخر مع بطاقة', price: 700, image: '', active: true }
  ]).filter(x => x && x.active !== false);

  const availableProducts = (products || []).filter(p => !p.is_out_of_stock).slice(0, 36);

  let step = 0; // 0: products, 1: flowers, 2: wrapping, 3: message & review
  const selectedProductIds = new Set();
  let selectedFlower = flowers[0] || null;
  let selectedWrap = wrapping[0] || null;
  let cardMessage = '';
  let prodQuery = '';

  const productPrice = p => (p.sale_price > 0 && p.sale_price < p.price ? Number(p.sale_price) : Number(p.price || 0));

  const calcTotal = () => {
    const prodsTotal = [...selectedProductIds].reduce((sum, id) => {
      const p = availableProducts.find(x => String(x.id) === String(id));
      return sum + (p ? productPrice(p) : 0);
    }, 0);
    const flTotal = Number(selectedFlower?.price || 0);
    const wrTotal = Number(selectedWrap?.price || 0);
    return { prodsTotal, flTotal, wrTotal, total: prodsTotal + flTotal + wrTotal };
  };

  const render = () => {
    const c = calcTotal();
    const stepLabels = ['01 المنتجات', '02 الورد', '03 التغليف والقراطيس', '04 البطاقة والمراجعة'];

    let body = '';
    if (step === 0) {
      const q = prodQuery.trim().toLowerCase();
      const filtered = availableProducts.filter(p => !q || String(p.name || '').toLowerCase().includes(q));
      body = `
        <h3 style="margin:6px 0">01 · اختر منتج / منتجات الهدية الأساسية</h3>
        <input id="gwSearch" type="search" placeholder="ابحث باسم المنتج..." value="${esc(prodQuery)}" style="width:100%;padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(15,31,61,0.38);color:#fff;margin-bottom:8px">
        <div class="gw-grid">
          ${filtered.slice(0, 12).map(p => {
            const img = p.image_url || p.image_path || (Array.isArray(p.images) ? p.images[0] : '');
            const active = selectedProductIds.has(String(p.id));
            return `
              <button type="button" class="gw-option ${active ? 'active' : ''}" data-gw-prod="${esc(p.id)}">
                ${img ? `<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy">` : '<div class="gw-ph">MKYM</div>'}
                <b>${esc(p.name)}</b>
                <small>${fmt(productPrice(p))}</small>
                ${active ? '<span class="gw-check">✓</span>' : ''}
              </button>
            `;
          }).join('') || '<p style="grid-column:1/-1;text-align:center;opacity:.8">لا توجد منتجات مطابقة</p>'}
        </div>
        <small style="opacity:.8">يمكنك اختيار أكثر من منتج أو المتابعة لتنسيق ورد وتغليف فقط.</small>
      `;
    } else if (step === 1) {
      body = `
        <h3 style="margin:6px 0">02 · اختر الورد (الزهور)</h3>
        <div class="gw-grid">
          ${flowers.map(f => {
            const active = String(selectedFlower?.id) === String(f.id);
            return `
              <button type="button" class="gw-option ${active ? 'active' : ''}" data-gw-flower="${esc(f.id)}">
                ${f.image ? `<img src="${esc(f.image)}" alt="${esc(f.name)}" loading="lazy">` : '<div class="gw-ph">🌹</div>'}
                <b>${esc(f.name)}</b>
                <small>${Number(f.price) > 0 ? fmt(f.price) : 'مجاني'}</small>
                ${active ? '<span class="gw-check">✓</span>' : ''}
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else if (step === 2) {
      body = `
        <h3 style="margin:6px 0">03 · اختر القراطيس الشفافة والتغليف</h3>
        <div class="gw-grid">
          ${wrapping.map(w => {
            const active = String(selectedWrap?.id) === String(w.id);
            return `
              <button type="button" class="gw-option ${active ? 'active' : ''}" data-gw-wrap="${esc(w.id)}">
                ${w.image ? `<img src="${esc(w.image)}" alt="${esc(w.name)}" loading="lazy">` : '<div class="gw-ph">🎁</div>'}
                <b>${esc(w.name)}</b>
                <small>${Number(w.price) > 0 ? fmt(w.price) : 'مجاني'}</small>
                ${active ? '<span class="gw-check">✓</span>' : ''}
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const chosenNames = [...selectedProductIds].map(id => availableProducts.find(x => String(x.id) === String(id))?.name).filter(Boolean);
      body = `
        <h3 style="margin:6px 0">04 · رسالة بطاقة الإهداء والمراجعة النهائية</h3>
        <textarea id="gwMsg" rows="3" placeholder="اكتب رسالتك الجميلة لبطاقة الهدية (اختياري)..." style="width:100%;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(15,31,61,0.38);color:#fff;margin-bottom:10px">${esc(cardMessage)}</textarea>
        <div class="wallet-detail-box" style="gap:6px">
          <div><b>المنتجات المختارة:</b> ${chosenNames.length ? esc(chosenNames.join(' + ')) : 'بدون منتجات (ورد وتغليف فقط)'}</div>
          <div><b>الورد:</b> ${esc(selectedFlower?.name || '—')} (${fmt(c.flTotal)})</div>
          <div><b>التغليف / القراطيس:</b> ${esc(selectedWrap?.name || '—')} (${fmt(c.wrTotal)})</div>
          ${cardMessage ? `<div><b>الرسالة:</b> "${esc(cardMessage)}"</div>` : ''}
          <div style="border-top:1px dashed rgba(255,255,255,0.25);padding-top:6px;font-size:16px"><b>الإجمالي النهائي للهدية: ${fmt(c.total)}</b></div>
        </div>
      `;
    }

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h2 style="margin:0;font-size:19px">نسّق هديتك بنفسك</h2>
        <span class="bundle-save-badge">الإجمالي: ${fmt(c.total)}</span>
      </div>
      <div class="gw-steps">
        ${stepLabels.map((lbl, i) => `<span class="${i === step ? 'active' : (i < step ? 'done' : '')}">${lbl}</span>`).join('')}
      </div>
      ${body}
      <div style="display:flex;gap:8px;margin-top:14px">
        ${step > 0 ? '<button type="button" id="wizardPrev" class="ghost-btn">السابق</button>' : ''}
        <button type="button" id="wizardNext" class="gold-btn" style="flex:1">${step === 3 ? 'إضافة الهدية للسلة' : 'التالي ←'}</button>
      </div>
    `;

    box.querySelector('#gwSearch')?.addEventListener('input', e => {
      prodQuery = e.target.value;
      render();
      const inp = box.querySelector('#gwSearch');
      inp?.focus();
      inp?.setSelectionRange(prodQuery.length, prodQuery.length);
    });

    box.querySelector('#gwMsg')?.addEventListener('input', e => {
      cardMessage = e.target.value;
    });

    box.querySelectorAll('[data-gw-prod]').forEach(b => {
      b.onclick = () => {
        const id = String(b.dataset.gwProd);
        if (selectedProductIds.has(id)) selectedProductIds.delete(id);
        else selectedProductIds.add(id);
        render();
      };
    });

    box.querySelectorAll('[data-gw-flower]').forEach(b => {
      b.onclick = () => {
        selectedFlower = flowers.find(x => String(x.id) === String(b.dataset.gwFlower)) || null;
        render();
      };
    });

    box.querySelectorAll('[data-gw-wrap]').forEach(b => {
      b.onclick = () => {
        selectedWrap = wrapping.find(x => String(x.id) === String(b.dataset.gwWrap)) || null;
        render();
      };
    });

    box.querySelector('#wizardPrev')?.addEventListener('click', () => {
      step = Math.max(0, step - 1);
      render();
    });

    box.querySelector('#wizardNext').onclick = () => {
      if (step < 3) {
        step++;
        render();
      } else {
        const chosenProducts = [...selectedProductIds]
          .map(id => availableProducts.find(x => String(x.id) === String(id)))
          .filter(Boolean);
        const parts = [
          chosenProducts.length ? chosenProducts.map(p => p.name).join(' + ') : '',
          selectedFlower?.name && selectedFlower.price > 0 ? selectedFlower.name : '',
          selectedWrap?.name || ''
        ].filter(Boolean);
        const firstImg = chosenProducts[0]?.image_url || selectedFlower?.image || selectedWrap?.image || '';

        onAdd?.({
          id: `gift-${Date.now()}`,
          name: `هدية منسقة (${parts.join(' · ') || 'حسب الطلب'})`,
          price: Math.max(0, c.total),
          sale_price: 0,
          image_url: firstImg,
          image_path: firstImg,
          color: cardMessage ? `بطاقة: ${cardMessage.slice(0, 60)}` : '',
          quantity: 1
        });
        window.removeEventListener('currencychange', render);
        modal.classList.add('hidden');
      }
    };
  };

  modal.classList.remove('hidden');
  render();
  window.addEventListener('currencychange', render);
  document.querySelector('#modalClose')?.addEventListener('click', () => window.removeEventListener('currencychange', render), { once: true });
}

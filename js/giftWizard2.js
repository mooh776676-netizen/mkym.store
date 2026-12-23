export function openGiftWizard({ onAdd, fmt }) {
  let step = 0;
  const selected = {};
  const choices = [
    ['المنتج الأساسي', ['اختيار من المنتجات المتوفرة', 'تغليف وورد فقط']],
    ['الزهور', ['بدون ورود', 'ورد أحمر فاخر', 'ورد أبيض ناعم', 'ورد مجفف ذهبي']],
    ['التغليف', ['صندوق كحلي فاخر', 'صندوق أبيض بشريط ذهبي', 'تغليف شفاف أنيق']],
    ['المناسبة', ['عيد ميلاد', 'تخرج', 'زواج / خطوبة', 'هدية عامة']]
  ];
  const basePrice = 500;
  const modal = document.querySelector('#modal');
  const box = document.querySelector('#modalContent');

  const render = () => {
    const [title, opts] = choices[step];
    const summary = Object.values(selected).filter(Boolean).join(' · ') || 'لم تختر بعد';
    box.innerHTML = `
      <h2>نسّق هديتك بنفسك</h2>
      <p style="color:var(--muted);margin:4px 0 10px">الخطوة ${step + 1} من 4 · التكلفة المبدئية: <b style="color:var(--navy)">${fmt(basePrice)}</b></p>
      <h3 style="margin:6px 0">${title}</h3>
      <div class="wizard-options">
        ${opts.map((x, i) => `<button type="button" class="ghost-btn ${selected[step] === x ? 'active' : ''}" data-i="${i}">${x}</button>`).join('')}
      </div>
      <p style="font-size:13px;color:var(--muted);background:var(--surface2);padding:10px;border-radius:10px">الملخص: ${summary}</p>
      <div style="display:flex;gap:8px;margin-top:12px">
        ${step > 0 ? '<button type="button" id="wizardPrev" class="ghost-btn">السابق</button>' : ''}
        <button type="button" id="wizardNext" class="gold-btn" style="flex:1">${step === 3 ? 'إضافة الهدية للسلة' : 'التالي ←'}</button>
      </div>
    `;

    box.querySelectorAll('[data-i]').forEach(b => {
      b.onclick = () => {
        selected[step] = opts[Number(b.dataset.i)];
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
        onAdd?.({
          id: 'gift-' + Date.now(),
          name: `هدية منسقة (${Object.values(selected).filter(Boolean).join(' - ') || 'حسب الطلب'})`,
          price: basePrice,
          sale_price: 0,
          image_url: '',
          image_path: '',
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
  const cleanup = () => window.removeEventListener('currencychange', render);
  document.querySelector('#modalClose')?.addEventListener('click', cleanup, { once: true });
}

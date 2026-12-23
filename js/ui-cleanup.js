const popover = document.querySelector('#socialPopover');
const socialBtn = document.querySelector('#socialBtn');

if (popover) {
  popover.innerHTML = `
    <div class="popover-head">
      <strong>من نحن والقنوات</strong>
      <button type="button" class="popover-close" aria-label="إغلاق">×</button>
    </div>
    <p class="about-copy">متجر MKYM store — وجهتك الأولى للعطور الفاخرة، مستحضرات التجميل، الساعات والإكسسوارات الأنيقة، والهدايا المنسقة بعناية. نختار لك كل قطعة بذوق رفيع وجودة عالية مع توصيل سريع وطلب مباشر عبر واتساب.</p>
    <div class="popover-links">
      <a href="https://wa.me/967776676326" target="_blank" rel="noopener">WhatsApp: +967 776 676 326</a>
      <a href="https://instagram.com/mkym.store" target="_blank" rel="noopener">Instagram @mkym.store</a>
      <a href="https://snapchat.com/add/mkym.store" target="_blank" rel="noopener">Snapchat @mkym.store</a>
      <a href="https://www.facebook.com/share/1eKfVBnavd/" target="_blank" rel="noopener">Facebook</a>
      <a href="mailto:storemkym@gmail.com">storemkym@gmail.com</a>
    </div>
  `;

  const close = () => {
    popover.classList.add('hidden');
    socialBtn?.setAttribute('aria-expanded', 'false');
  };

  document.addEventListener('click', event => {
    if (event.target.closest('.popover-close')) {
      close();
    } else if (!event.target.closest('#socialPopover') && !event.target.closest('#socialBtn')) {
      close();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
}

const footer = document.querySelector('.site-footer');
if (footer) {
  footer.innerHTML = '<div class="footer-minimal">© 2026 MKYM store</div>';
}

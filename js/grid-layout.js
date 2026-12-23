const grid = document.querySelector('.product-grid');
const slider = document.querySelector('#zoomSlider');

function applyGrid() {
  if (!grid) return;
  const mobile = window.innerWidth <= 600;
  if (mobile) {
    grid.style.setProperty('--grid-cols', '2');
    return;
  }
  const value = Math.max(2, Math.min(4, Number(slider?.value || 4)));
  grid.style.setProperty('--grid-cols', String(value));
}

if (slider) {
  slider.addEventListener('input', applyGrid);
}
window.addEventListener('resize', applyGrid);
applyGrid();

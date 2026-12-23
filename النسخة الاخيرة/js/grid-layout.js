const grid=document.querySelector('.product-grid');
const slider=document.querySelector('#zoomSlider');
let lastMobile;
function applyGrid(){
  if(!grid)return;
  const mobile=window.innerWidth<=600;
  const max=mobile?2:4;
  if(slider){slider.min=mobile?'1':'2';slider.max=String(max);if(lastMobile!==mobile)slider.value=mobile?'2':'4';if(Number(slider.value)>max)slider.value=String(max);}
  lastMobile=mobile;
  grid.style.setProperty('--grid-cols',slider?.value||'2');
}
if(slider){slider.addEventListener('input',applyGrid);window.addEventListener('resize',()=>setTimeout(applyGrid,0));window.matchMedia('(max-width:600px)').addEventListener?.('change',applyGrid);setTimeout(applyGrid,0)}

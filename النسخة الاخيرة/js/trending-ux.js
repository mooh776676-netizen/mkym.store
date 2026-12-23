const rail=document.querySelector('#trendingRail');
let timer,paused=false;
function cards(){return rail?[...rail.querySelectorAll('.product-card')]:[]}
function rotate(){if(!rail||paused)return;const item=cards()[1]||cards()[0];if(item)rail.scrollBy({left:document.dir==='rtl'?-(item.offsetWidth+10):item.offsetWidth+10,behavior:'smooth'})}
function start(){clearInterval(timer);timer=setInterval(rotate,4500)}
if(rail){['pointerdown','touchstart','mouseenter'].forEach(type=>rail.addEventListener(type,()=>{paused=true;clearInterval(timer)}));['pointerup','touchend','mouseleave'].forEach(type=>rail.addEventListener(type,()=>{paused=false;start()}));let startX=0;rail.addEventListener('pointerdown',e=>{startX=e.clientX});rail.addEventListener('pointerup',e=>{const delta=e.clientX-startX;if(Math.abs(delta)>30)rail.scrollBy({left:delta>0?-260:260,behavior:'smooth'})});new MutationObserver(()=>{start()}).observe(rail,{childList:true});start()}

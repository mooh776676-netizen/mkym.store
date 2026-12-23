const card=document.querySelector('#promoCard');
const next=document.querySelector('#nextPromo');
if(card&&next){
  const style=document.createElement('style');style.textContent='#promoCard{touch-action:pan-y;transition:opacity .24s ease,transform .24s ease}#promoCard.promo-changing{opacity:.72;transform:translateY(2px)}#trendingRail{touch-action:pan-y;overscroll-behavior-inline:contain}';document.head.append(style);
  let timer=null,paused=false,startX=0,dragging=false;
  const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start=()=>{clearInterval(timer);if(!reduced())timer=setInterval(()=>{if(!paused)next.click()},3000)};
  const pause=()=>{paused=true;clearInterval(timer)};
  const resume=()=>{paused=false;start()};
  const change=direction=>{if(!reduced()){card.classList.add('promo-changing');setTimeout(()=>card.classList.remove('promo-changing'),260)};direction<0?document.querySelector('#prevPromo')?.click():next.click()};
  card.addEventListener('pointerdown',event=>{dragging=true;startX=event.clientX;pause();card.setPointerCapture?.(event.pointerId)});
  card.addEventListener('pointerup',event=>{if(!dragging)return;dragging=false;const delta=event.clientX-startX;if(Math.abs(delta)>35)change(delta>0?-1:1);resume()});
  card.addEventListener('pointercancel',resume);card.addEventListener('mouseenter',pause);card.addEventListener('mouseleave',resume);card.addEventListener('focusin',pause);card.addEventListener('focusout',resume);start();
}

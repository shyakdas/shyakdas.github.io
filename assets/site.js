(function(){
  var mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('js');
  var els=document.querySelectorAll('section h2, .feat, .steps>div, .video, .band, .app-row, .facts');
  if('IntersectionObserver' in window && !mq.matches){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
    },{threshold:.12,rootMargin:'0px 0px -40px 0px'});
    els.forEach(function(el,i){el.classList.add('reveal');el.style.transitionDelay=((i%4)*60)+'ms';io.observe(el);});
  }
  // 3D tilt toward the pointer: the hero stage, the app art panels and the app page phones
  var fine=window.matchMedia('(hover: hover) and (pointer: fine)');
  function tilt(area,target,max){
    area.addEventListener('pointermove',function(e){
      if(mq.matches||!fine.matches)return;
      var r=area.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      target.style.setProperty('--ry',(x*max).toFixed(2)+'deg');
      target.style.setProperty('--rx',(-y*max).toFixed(2)+'deg');
    });
    area.addEventListener('pointerleave',function(){target.style.removeProperty('--ry');target.style.removeProperty('--rx');});
  }
  var hero=document.querySelector('.home-hero'),stage=document.querySelector('.stage');
  if(hero&&stage)tilt(hero,stage,22);
  document.querySelectorAll('.app-art, .app-hero .phones').forEach(function(a){tilt(a,a,16);});
  // play promo videos when they scroll into view, unless reduced motion is on
  if('IntersectionObserver' in window){
    var vo=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting&&!mq.matches){v.play().catch(function(){});}else{v.pause();}});},{threshold:.4});
    document.querySelectorAll('video').forEach(function(v){v.muted=true;v.loop=true;v.preload='metadata';vo.observe(v);});
  }
})();

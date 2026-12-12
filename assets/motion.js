(function(){
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');
  var els=document.querySelectorAll('section h2, .feat, .steps>div, .video, .band, .shots img, .apps .card');
  var io='IntersectionObserver' in window && !reduce ? new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
  },{threshold:.12,rootMargin:'0px 0px -40px 0px'}) : null;
  els.forEach(function(el,i){
    if(!io){return;}
    el.classList.add('reveal');
    el.style.transitionDelay=((i%4)*70)+'ms';
    io.observe(el);
  });
  if(reduce) return;
  // tilt cards toward the pointer
  document.querySelectorAll('.card').forEach(function(c){
    c.addEventListener('pointermove',function(e){
      var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      c.style.transform='perspective(900px) rotateY('+(x*8)+'deg) rotateX('+(-y*8)+'deg) translateY(-4px)';
    });
    c.addEventListener('pointerleave',function(){c.style.transform='';});
  });
  // parallax on hero phones
  var phones=document.querySelector('.app-hero .phones');
  if(phones){window.addEventListener('scroll',function(){phones.style.transform='translateY('+(window.scrollY*-0.08)+'px)';},{passive:true});}
  // play promo videos when they scroll into view
  if('IntersectionObserver' in window){
    var vo=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting){v.play().catch(function(){});}else{v.pause();}});},{threshold:.4});
    document.querySelectorAll('video').forEach(function(v){v.muted=true;v.loop=true;v.preload='metadata';vo.observe(v);});
  }
})();

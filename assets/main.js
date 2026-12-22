(function(){
  document.documentElement.classList.add('js');
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches,each=function(q,f,r){[].forEach.call((r||document).querySelectorAll(q),f);};

  // Five doors: one is open, pointing at or choosing another opens it
  var doors=[].slice.call(document.querySelectorAll('.door')),fine=matchMedia('(hover: hover) and (min-width: 901px)'),timer;
  function open(d){doors.forEach(function(x){var on=x===d;x.classList.toggle('open',on);x.querySelector('h2 button').setAttribute('aria-expanded',on);});}
  doors.forEach(function(d){
    d.addEventListener('pointerenter',function(){if(fine.matches){clearTimeout(timer);timer=setTimeout(function(){open(d);},90);}});
    d.addEventListener('pointerleave',function(){clearTimeout(timer);});
    d.querySelector('h2 button').addEventListener('click',function(){open(d);});
  });

  // Power Cut: the inverter runs 6 at once
  var rooms=document.querySelector('.rooms');
  if(rooms){
    var note=document.querySelector('.load p'),bars=document.querySelectorAll('.load i'),MAX=6;
    var used=function(){var n=0;each('[aria-pressed=true]',function(b){n+=+b.dataset.use;},rooms);return n;};
    var paint=function(t){var n=used();[].forEach.call(bars,function(b,i){b.classList.toggle('on',i<n);});note.textContent=t||(n===0?'No power. Tap a room.':n===MAX?'Using 6 of 6. The inverter is full.':'Using '+n+' of 6.');};
    each('button',function(b){b.addEventListener('click',function(){
      var on=b.getAttribute('aria-pressed')==='true';
      if(!on&&used()+ +b.dataset.use>MAX){paint('Too much at once. Switch something off first.');return;}
      b.setAttribute('aria-pressed',!on);paint();
    });},rooms);
    paint();
  }

  // Gully Fielding: put Pinky where the ball will go
  var field=document.querySelector('.field');
  if(field){
    var ball=field.querySelector('.ball'),path=field.querySelector('.path'),who=field.querySelector('.who'),say=field.parentNode.querySelector('.say'),raf;
    var len=path.getTotalLength(),SPOT={left:[74,56],middle:[160,140],right:[258,81]};
    each('.pick button',function(b){b.addEventListener('click',function(){
      var s=b.dataset.spot,hit=s==='right',stop=hit?.88:1,t0;
      each('.pick button',function(x){x.setAttribute('aria-pressed',x===b);},field);
      who.setAttribute('transform','translate('+SPOT[s]+')');who.style.display='';say.textContent='Here it comes.';
      cancelAnimationFrame(raf);
      function done(){say.textContent=hit?'Stopped! Not a single run.':'It went past her. Look where the line goes.';}
      function at(k){var p=path.getPointAtLength(len*k);ball.setAttribute('transform','translate('+p.x+' '+p.y+')');}
      if(still){at(stop);done();return;}
      raf=requestAnimationFrame(function go(now){t0=t0||now;var k=Math.min(stop,(now-t0)/1300);at(k);if(k<stop)raf=requestAnimationFrame(go);else done();});
    });},field);
  }

  // The footprints appear at the pace of each job, once
  var trail=document.querySelector('.trail');
  if(trail){
    var t=0;each('li',function(li){each('.steps-row svg',function(s){s.style.setProperty('--d',t.toFixed(2)+'s');t+=+li.dataset.gap;},li);});
    if('IntersectionObserver' in window&&!still){var o=new IntersectionObserver(function(e){if(e.some(function(x){return x.isIntersecting;})){trail.classList.add('go');o.disconnect();}},{threshold:.25});o.observe(trail);}
    else trail.classList.add('go');
  }

  // Videos play without sound while they are on screen
  if('IntersectionObserver' in window&&!still){
    var v=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting)x.target.play().catch(function(){});else x.target.pause();});},{threshold:.4});
    each('video',function(x){x.muted=true;x.loop=true;v.observe(x);});
  }
})();

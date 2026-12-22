// The funny walk in the Experience section. One stop per job, one joke per stop.
(function(){
  var box=document.querySelector('.show');if(!box)return;
  var NS='http://www.w3.org/2000/svg',G=300,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var svg=box.querySelector('svg'),bubble=box.querySelector('.bubble'),btn=box.querySelector('button');
  var jobs=[].slice.call(document.querySelectorAll('.trail li')),N=jobs.length;
  // seconds to cross one job: he speeds up. swing, knee, lean and arm shape the walk
  var GAIT=[[3.3,.42,.7,.02,.3,0],[2.3,.5,.85,.06,.45,0],[1.7,.6,1.1,.12,.7,1],[1.05,.8,1.6,.24,1,5],[.85,.85,1.7,.3,1.1,6]];
  function el(t,a,p,h){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(h)e.innerHTML=h;if(p)p.appendChild(e);return e;}
  var world=el('g',{},svg),prints=el('g',{fill:'#efbd4e',opacity:.55},world),props=el('g',{},world),W=0,small=false;

  // things waiting at each stop
  var P=[
    el('g',{},props,'<path d="M-4 0V-64" stroke="#3b3a6e" stroke-width="6"/><rect x="-34" y="-104" width="68" height="44" rx="6" fill="#fff"/><path d="M0-97v31M-26-92c9-4 18-3 26 1 8-4 17-5 26-1v24c-9-4-18-3-26 1-8-4-17-5-26-1Z" fill="none" stroke="#17163b" stroke-width="3" stroke-linejoin="round"/>'),
    el('g',{},props,'<path d="M0-52-20 0M0-52 20 0M0-52V-2" stroke="#8d8fc4" stroke-width="5" stroke-linecap="round"/><rect x="-26" y="-90" width="50" height="36" rx="7" fill="#f0795f"/><path d="M-26-80-42-88v32l16-8Z" fill="#c9553d"/><circle cx="4" cy="-72" r="9" fill="#17163b"/><circle class="flash" cx="-40" cy="-72" r="34" fill="#fff" opacity="0"/>'),
    el('g',{},props,'<ellipse cx="-40" cy="2" rx="40" ry="6" fill="#7a4a2a"/><g transform="translate(12 -14) rotate(78)"><path d="M-16-18h32l-4 36h-24Z" fill="#fff"/><path d="M-15-8h30l-2 14h-26Z" fill="#f0795f"/><text x="0" y="3" font-size="11" font-weight="800" text-anchor="middle" fill="#17163b">Java</text></g>'),
    el('g',{},props,'<path d="M-22 0h44M0 0v-20" stroke="#3b3a6e" stroke-width="7" stroke-linecap="round"/><rect x="-52" y="-92" width="104" height="70" rx="9" fill="#0b0a20"/><rect x="-45" y="-85" width="90" height="56" rx="4" fill="#4a56b4"/><path d="M-20-72 2-57l-22 15ZM4-72l22 15L4-42Z" fill="#efbd4e"/>'),
    el('g',{},props)
  ];
  // the scammer: striped shirt, mask, a sack of one-time codes
  var bad=el('g',{},props),bad2=el('g',{},bad),bl=[el('path',{stroke:'#17163b','stroke-width':8,'stroke-linecap':'round',fill:'none'},bad2),el('path',{stroke:'#17163b','stroke-width':8,'stroke-linecap':'round',fill:'none'},bad2)];
  bl.forEach(function(l){l.setAttribute('stroke','#0b0a20');});
  el('g',{},bad2,'<circle cx="-24" cy="-52" r="21" fill="#b9874f"/><text x="-24" y="-47" font-size="14" font-weight="800" text-anchor="middle" fill="#17163b">OTP</text><rect x="-13" y="-62" width="28" height="38" rx="12" fill="#fff"/><path d="M-13-52h28M-13-42h28M-12-32h26" stroke="#17163b" stroke-width="5"/><circle cx="3" cy="-80" r="21" fill="#e2b48c"/><path d="M-18-84a21 21 0 0 1 42 0Z" fill="#0b0a20"/><path d="M-18-84h42v13h-42Z" fill="#17163b"/><circle cx="4" cy="-78" r="4" fill="#fff"/><circle cx="16" cy="-78" r="4" fill="#fff"/><circle cx="3" cy="-78" r="2" fill="#17163b"/><circle cx="15" cy="-78" r="2" fill="#17163b"/><path d="M4-66q6-4 11 0" stroke="#17163b" stroke-width="2.500" fill="none" stroke-linecap="round"/>');
  var eek=el('text',{x:4,y:-112,'font-size':34,'font-weight':800,'text-anchor':'middle',fill:'#efbd4e',opacity:0},bad);eek.textContent='!';

  // our hero: a big head on tiny legs
  var me=el('g',{},world),shade=el('ellipse',{cy:G+3,rx:26,ry:4,fill:'#0b0a20',opacity:.6},me),body=el('g',{},me);
  function limb(p,w,c1,c2,l,end){var a=el('g',{},p);el('path',{d:'M0 0V'+l,stroke:c1,'stroke-width':w,'stroke-linecap':'round'},a);var b=el('g',{},a);el('path',{d:'M0 0V'+l,stroke:c2,'stroke-width':w-1,'stroke-linecap':'round'},b);el('g',{},b,end);
    return function(at,t,k){a.setAttribute('transform','translate('+at+') rotate('+(-t*57.3)+')');b.setAttribute('transform','translate(0 '+l+') rotate('+k*57.3+')');};}
  var shoe=function(c){return '<path d="M-6 11h8c6 0 12 3 12 9H-6Z" fill="'+c+'"/>';},hand='<circle cy="14" r="5.500" fill="#c98b5c"/>';
  var armB=limb(body,8,'#3a31b0','#a8693f',12,hand),legB=limb(body,10,'#66799a','#66799a',15,shoe('#c9ced8')),legF=limb(body,10,'#8ea3c4','#8ea3c4',15,shoe('#fff'));
  var trunk=el('g',{},body);
  el('rect',{x:-24,y:-34,width:14,height:28,rx:6,fill:'#efbd4e'},trunk);el('rect',{x:-13,y:-36,width:27,height:42,rx:12,fill:'#6a60f2'},trunk);
  var shield=el('g',{opacity:0},trunk,'<path d="M30-34 14-28v12c0 11 7 17 16 21 9-4 16-10 16-21v-12Z" fill="#efbd4e"/><path d="m23-15 5 6 10-11" fill="none" stroke="#17163b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>');
  var loot=el('g',{opacity:0},trunk,'<circle cx="22" cy="-14" r="19" fill="#b9874f"/><g transform="translate(22 -9) scale(-1 1)"><text font-size="13" font-weight="800" text-anchor="middle" fill="#17163b">OTP</text></g>');
  var head=el('g',{},trunk),books=el('g',{},head);
  // the head comes from assets/avatar.svg, moved so the chin sits on the shoulders
  el('g',{transform:'translate(-81 -138) scale(.63)'},head,'<ellipse cx="76" cy="124" rx="10" ry="15" fill="#bd7c4d"/><ellipse cx="180" cy="124" rx="10" ry="15" fill="#bd7c4d"/><path d="M128 52C96 52 78 74 78 104v28c0 30 20 54 50 54s50-24 50-54v-28c0-30-18-52-50-52Z" fill="#c98b5c"/><ellipse cx="112" cy="70" rx="18" ry="8" fill="#fff" opacity=".22" transform="rotate(-18 112 70)"/><path d="M81 122c1 38 19 65 47 65s46-27 47-65c-3 24-9 38-21 44-8-8-16-10-26-10s-18 2-26 10c-12-6-18-20-21-44Z" fill="#33241c"/><path d="M106 150c6-6 16-7 22-3 6-4 16-3 22 3-8 0-16 2-22 5-6-3-14-5-22-5Z" fill="#33241c"/><g class="grin"><path d="M108 158c6 16 34 16 40 0Z" fill="#5a2a22"/><path d="M110 158h36c-1 5-5 8-18 8s-17-3-18-8Z" fill="#fff"/></g><circle class="gasp" cx="128" cy="166" r="0" fill="#5a2a22"/><path d="M128 122c-2 10-6 16-8 19 4 3 12 3 16 0" fill="none" stroke="#9e5f37" stroke-width="3" stroke-linecap="round"/><g class="specs"><path d="M94 103c8-5 18-5 26-2M136 101c8-3 18-3 26 2" fill="none" stroke="#2b1f19" stroke-width="4" stroke-linecap="round"/><path d="M78 112l12-1M178 112l-12-1" stroke="#1a1b20" stroke-width="4"/><rect x="88" y="105" width="36" height="25" rx="10" fill="#15161b"/><rect x="132" y="105" width="36" height="25" rx="10" fill="#15161b"/><path d="M124 113c2-3 6-3 8 0" fill="none" stroke="#15161b" stroke-width="3"/><path d="M95 112h9M139 112h9" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></g>');
  var grin=head.querySelector('.grin'),gasp=head.querySelector('.gasp'),specs=head.querySelector('.specs');
  var bk=[['#f0795f',58],['#c6d645',50],['#fff',60],['#5fc48f',46],['#efbd4e',54]].map(function(b,i){return el('rect',{x:-b[1]/2,y:-117-i*12,width:b[1],height:11,rx:2.500,fill:b[0]},books);});
  var armF=limb(body,8,'#6a60f2','#c98b5c',12,hand);
  var wind=el('g',{stroke:'#b7b9dc','stroke-width':4,'stroke-linecap':'round',opacity:0},me,'<path d="M-52 208h-34M-46 232h-52M-54 256h-30M-48 278h-44"/>');

  var x,stop,mode,t,phase,foot,cam=0,run=false,seen=still,raf=0,last=0,over=false,gait;
  function layout(){var w=svg.clientWidth;small=w<760;W=small?w:w/N;for(var i=0;i<N;i++)P[i].setAttribute('transform','translate('+(at(i)+(i===1?74:i===2?46:i===3?82:70))+' '+G+')');}
  function at(i){return W*(i+(small?.3:.3));}
  function talk(i,line){
    jobs.forEach(function(j,n){j.classList.toggle('on',n===i);});
    bubble.textContent=line||jobs[i].dataset.joke;bubble.hidden=false;
    var w=bubble.offsetWidth,left=Math.max(8,Math.min(svg.clientWidth-w-100,at(i)-cam-46));
    bubble.style.left=left+'px';bubble.style.setProperty('--tip',Math.max(18,Math.min(w-30,at(i)-cam-left))+'px');
  }
  function draw(o){
    o=o||{};var g=gait,s=Math.sin(phase),c=Math.cos(phase),sw=g[1],kn=g[2];
    function leg(s,c){var a=sw*s,k=.08+kn*Math.max(0,c);return[a,k,15*Math.cos(a)+15*Math.cos(a-k)+5];}
    var a=leg(s,c),b=leg(-s,-c),hop=g[5]*c*c,lift=o.lift||0;
    legF('3 0',a[0],a[1]);legB('-3 0',b[0],b[1]);
    armF('3 -28',o.armF!=null?o.armF:-g[4]*s,o.elbow!=null?o.elbow:-g[4]*1.1-.2);armB('-2 -28',o.armB!=null?o.armB:g[4]*s,o.elbow!=null?o.elbow:-g[4]*1.1-.2);
    var y=G-Math.max(a[2],b[2])-hop-lift;
    body.setAttribute('transform','translate(0 '+y+') rotate('+(o.spin||0)+' 0 -30)');
    trunk.setAttribute('transform','rotate('+(g[3]*57+(o.tilt||0))+')');
    head.setAttribute('transform','rotate('+((o.nod||0)+Math.sin(phase*2)*g[1]*5-g[3]*26)+' 0 -30)');
    me.setAttribute('transform','translate('+x+' 0) scale('+(mode==='back'?-1:1)+' 1)');
    shade.setAttribute('rx',Math.max(8,26-hop-lift*.25));
    var want=small?Math.max(0,Math.min(W*(N-1),x-W*.3)):0;cam+=(want-cam)*(o.snap?1:.14);
    world.setAttribute('transform','translate('+-cam+' 0)');
  }
  function face(shock){grin.style.display=shock?'none':'';gasp.setAttribute('r',shock?11:0);specs.setAttribute('transform',shock?'translate(0 -16) rotate(-6 128 118)':'');}
  function villain(px,ph,moving){bad.setAttribute('transform','translate('+px+' '+(G-(moving?Math.abs(Math.sin(ph))*8:0))+')');var k=moving?18*Math.sin(ph):5;bl[0].setAttribute('d','M-3-28 '+k+' 0');bl[1].setAttribute('d','M6-28 '+(-k+4)+' 0');bad2.setAttribute('transform',moving?'rotate(10)':'');}
  function reset(){
    layout();x=small?-50:-60;stop=0;mode='go';t=0;phase=0;foot=x;over=false;gait=GAIT[0];cam=0;prints.textContent='';books.style.opacity=0;shield.setAttribute('opacity',0);wind.setAttribute('opacity',0);eek.setAttribute('opacity',0);loot.setAttribute('opacity',0);bubble.hidden=true;face(false);villain(at(4)+92,0,false);
    jobs.forEach(function(j){j.classList.remove('on');});draw({snap:1});
  }
  var STAND=[1,.03,.05,0,.05,0];
  // what happens at each stop: k goes from 0 to 1
  var GAGS=[
    [3.4,function(k){books.style.opacity=1;bk.forEach(function(b,i){var q=Math.min(1,Math.max(0,(k-.06-i*.13)*9));b.setAttribute('transform','translate(0 '+-(1-q)*150+')');b.setAttribute('opacity',q>0?1:0);});var w=Math.sin(k*30)*Math.min(1,k*2)*5;books.setAttribute('transform','rotate('+w+' 0 -110)');face(k>.12&&k<.7&&(k*7.7)%1<.35);return{nod:w*.6,armF:.9,armB:-.9,elbow:-.4};}],
    [3.2,function(k){books.style.opacity=k<.05?1:0;var p=Math.floor(k*4),f=(k*4)%1,fl=P[1].querySelector('.flash');fl.setAttribute('opacity',f<.14&&p>0?.95:0);return[{armF:2.7,armB:-2.7,elbow:0},{armF:1.5,armB:-.6,elbow:-1.9,tilt:-9,nod:14},{armF:2.6,armB:2.3,elbow:-.7,tilt:10,nod:-16},{armF:.8,armB:-.8,elbow:1.5,nod:10}][Math.min(3,p)];}],
    [3,function(k){if(k<.42){var q=k/.42;face(true);return{lift:Math.sin(q*3.14)*62,spin:-360*q,armF:2.4,armB:-2.4,elbow:0};}face(false);return{armF:k<.8?1.500:.2,elbow:k<.8?-1.200:-.2,nod:Math.sin(k*40)*Math.max(0,.6-k)*30};}],
    [3.2,function(k,dt){gait=GAIT[4];phase+=dt*30;wind.setAttribute('opacity',.5+.5*Math.sin(k*90));face(k>.25&&k<.6);return{tilt:6,nod:Math.sin(k*70)*3};}],
    [3.4,function(k){var j=k>.32&&k<.55;shield.setAttribute('opacity',1);eek.setAttribute('opacity',j?1:0);villain(at(4)+92,0,false);if(j)bad.setAttribute('transform','translate('+(at(4)+92)+' '+(G-Math.sin((k-.32)/.23*3.14)*26)+')');return{armF:1.300,elbow:-.2,nod:k<.32?-6:4};}]
  ];
  function tick(now){
    raf=0;if(!run||!seen)return;var dt=Math.min(.04,(now-last)/1000||0);last=now;
    if(mode==='go'){
      gait=GAIT[stop];var v=W/gait[0],dx=v*dt;x+=dx;phase+=6.283*dx/(120*Math.sin(gait[1])*(1+gait[5]*.12));
      books.setAttribute('transform','rotate('+Math.sin(phase)*4+' 0 -110)');
      if(Math.abs(x-foot)>28*(1+gait[5]*.35)&&x>8){foot=x;el('ellipse',{cx:x-6,cy:G+(prints.childNodes.length%2?11:17),rx:6,ry:2.500},prints);}
      if(x>=at(stop)){x=at(stop);mode='gag';t=0;gait=STAND;phase=0;talk(stop);}
      draw();
    }else if(mode==='gag'){
      t+=dt;var g=GAGS[stop],k=Math.min(1,t/g[0]);draw(g[1](k,dt)||{});
      if(k>=1){face(false);wind.setAttribute('opacity',0);P[1].querySelector('.flash').setAttribute('opacity',0);bubble.hidden=true;if(stop<N-1){stop++;mode='go';}else{mode='chase';t=0;}}
    }else if(mode==='back'){ // he got the codes back
      gait=GAIT[1];var e=W/2.1*dt;x-=e;phase+=6.283*e/(120*Math.sin(gait[1]));draw();
      if(x<=at(N-1)+30){gait=STAND;phase=0;draw({armF:1.200,elbow:-.3});talk(N-1,'Got them back. Same time tomorrow?');finish();return;}
    }else{ // after the scammer, off the edge
      t+=dt;gait=GAIT[4];var d=330*dt;x+=d*Math.min(1,t*3);phase+=dt*13;villain(at(4)+92+345*t,t*22,true);draw();
      if(x>W*N+90+(small?W*.2:0)){mode='back';shield.setAttribute('opacity',0);loot.setAttribute('opacity',1);bad.setAttribute('transform','translate(-999 0)');}
    }
    raf=requestAnimationFrame(tick);
  }
  function finish(){run=false;over=true;btn.textContent='Replay';jobs.forEach(function(j,n){j.classList.toggle('on',n===N-1);});}
  function go(){if(run&&seen&&!raf){last=performance.now();raf=requestAnimationFrame(tick);}}
  btn.addEventListener('click',function(){if(over){reset();run=true;}else run=!run;btn.textContent=run?'Pause':'Play';go();});
  var w0=0;addEventListener('resize',function(){if(svg.clientWidth!==w0){w0=svg.clientWidth;reset();go();}});
  box.hidden=false;w0=svg.clientWidth;reset();
  if(still){seen=true;x=at(0);gait=STAND;draw({snap:1});btn.textContent='Play';return;}
  run=true;
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;go();},{threshold:.4}).observe(box);else{seen=true;go();}
})();

// The journey: a walker goes from job to job. The road between two signs is as long as the job was,
// and the pace grows with experience: a slow walk, a fast walk, then a run.
(function(){
  var root=document.querySelector('.journey');
  if(!root)return;
  var NS='http://www.w3.org/2000/svg',YEAR=250,GROUND=238,AHEAD=98;
  var still=window.matchMedia('(prefers-reduced-motion: reduce)');
  var cards=[].slice.call(root.querySelectorAll('.stops li'));
  var row=root.querySelector('.stops'),svg=root.querySelector('.road'),world=root.querySelector('.world');
  var yearEl=root.querySelector('.j-year'),paceEl=root.querySelector('.j-pace'),btn=root.querySelector('.j-play'),skill=root.querySelector('.skill');
  var far=root.querySelector('.hills.far'),near=root.querySelector('.hills.near'),dash=root.querySelector('.dash');
  // swing: leg swing, knee: knee bend, lean: body lean, elbow: arm bend, glide: ground covered in the air
  var PACE={
    stand:{v:0,swing:.02,knee:.05,lean:0,elbow:.15,arm:.03,glide:1,hop:0},
    slow:{v:95,swing:.36,knee:.6,lean:.02,elbow:.25,arm:.3,glide:1,hop:0,text:'Walking slowly'},
    fast:{v:185,swing:.52,knee:.85,lean:.09,elbow:.75,arm:.55,glide:1.15,hop:0,text:'Walking fast'},
    run:{v:345,swing:.8,knee:1.55,lean:.24,elbow:1.55,arm:.85,glide:1.75,hop:7,text:'Running'}
  };
  var stops=cards.map(function(c){return{at:+c.dataset.at,pace:c.dataset.pace,skill:c.dataset.skill,icon:c.querySelector('svg').innerHTML,name:c.querySelector('b').textContent,card:c};});
  var first=stops[0].at,end=(+root.dataset.now-first)*YEAR;
  stops.forEach(function(s){s.x=(s.at-first)*YEAR;});

  function el(tag,attrs,parent){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}

  // signs along the road
  stops.forEach(function(s){
    var g=el('g',{'class':'sign',transform:'translate('+s.x+' 0)'},world),w=0;
    el('rect',{x:-3,y:112,width:6,height:GROUND-112,rx:3,'class':'post'},g);
    var board=el('rect',{y:72,height:46,rx:12,'class':'board'},g);
    var i=el('g',{'class':'sign-icon'},g);i.innerHTML=s.icon;
    var t=el('text',{y:101},g);t.textContent=s.name;
    s.sign=g;
    // size the board to its name, again once the web font is in
    s.fit=function(){w=Math.ceil(t.getComputedTextLength()||s.name.length*10)+62;board.setAttribute('x',-w/2);board.setAttribute('width',w);i.setAttribute('transform','translate('+(-w/2+14)+' 84) scale(.92)');t.setAttribute('x',-w/2+46);};
  });

  // the walker, drawn from the side
  var me=el('g',{'class':'me'},svg);
  var shadow=el('ellipse',{cx:0,cy:GROUND+3,rx:26,ry:4,'class':'shade'},me);
  var body=el('g',{},me);
  function limb(parent,w1,w2,c1,c2,end){
    var a=el('g',{},parent);el('line',{x1:0,y1:0,x2:0,y2:end.l1,'stroke-width':w1,stroke:c1,'stroke-linecap':'round'},a);
    var b=el('g',{},a);el('line',{x1:0,y1:0,x2:0,y2:end.l2,'stroke-width':w2,stroke:c2,'stroke-linecap':'round'},b);
    if(end.shoe)el('path',{d:'M-6 '+(end.l2-4)+'h9c5 0 11 3 11 8v3H-6Z',fill:end.shoe},b);
    if(end.hand)el('circle',{cx:0,cy:end.l2+3,r:5,fill:end.hand},b);
    return{set:function(t,k){a.setAttribute('transform',end.at+' rotate('+(-t*57.3).toFixed(1)+')');b.setAttribute('transform','translate(0 '+end.l1+') rotate('+(k*57.3).toFixed(1)+')');}};
  }
  var L1=30,L2=30,SKIN='#c68a5a',SKIN2='#a9713f',SHIRT='#5b4df0',SHIRT2='#4336c4',JEAN='#8ea3c4',JEAN2='#66799a';
  var torso=el('g',{},body);
  var armB=limb(torso,10,8,SHIRT2,SKIN2,{l1:20,l2:18,at:'translate(1 -44)',hand:SKIN2});
  var legB=limb(body,13,11,JEAN2,JEAN2,{l1:L1,l2:L2,at:'',shoe:'#c9ced8'});
  var legF=limb(body,13,11,JEAN,JEAN,{l1:L1,l2:L2,at:'',shoe:'#ffffff'});
  body.appendChild(torso);
  el('rect',{x:-23,y:-48,width:15,height:32,rx:7,'class':'pack'},torso);
  el('rect',{x:-11,y:-52,width:22,height:56,rx:11,fill:SHIRT},torso);
  var head=el('g',{transform:'translate(2 -70)'},torso);
  head.innerHTML='<rect x="-5" y="9" width="10" height="12" rx="4" fill="'+SKIN2+'"/><circle r="15" fill="'+SKIN+'"/>'+
    '<path d="M-4 4C-3 14 4 17 9 15c5-1 7-5 6-9-4 1-6-1-8-2-3 1-5 1-7 0Z" fill="#2a211c"/><path d="M8 7.500h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'+
    '<path d="M1-5h14v3c0 3-2 5-5 5H7C3 3 1 1 1-2Z" fill="#14161b"/><path d="M1-4-9-2" stroke="#14161b" stroke-width="2"/><ellipse cx="-6" cy="1" rx="3" ry="4" fill="'+SKIN2+'"/>';
  var armF=limb(torso,10,8,SHIRT,SKIN,{l1:20,l2:18,at:'translate(0 -43)',hand:SKIN});

  var x=0,phase=.6,cur={},mode='stand',at=0,wait=2.2,playing=false,seen=false,last=0,raf=0,shown=-1;
  for(var k in PACE.stand)cur[k]=PACE.stand[k];

  function pose(){
    var s=Math.sin(phase),c=Math.cos(phase);
    function leg(s,c){var t=cur.swing*s,k=.06+cur.knee*Math.max(0,c);return{t:t,k:k,y:L1*Math.cos(t)+L2*Math.cos(t-k)+7};}
    var a=leg(s,c),b=leg(-s,-c),low=Math.max(a.y,b.y),hop=cur.hop*Math.pow(Math.abs(c),2);
    legF.set(a.t,a.k);legB.set(b.t,b.k);
    armF.set(-cur.arm*s,-cur.elbow);armB.set(cur.arm*s,-cur.elbow);
    body.setAttribute('transform','translate(0 '+(GROUND-low-hop).toFixed(2)+')');
    torso.setAttribute('transform','rotate('+(cur.lean*57.3).toFixed(1)+')');
    shadow.setAttribute('rx',(26-hop).toFixed(1));
  }
  function anchor(){return Math.round(svg.clientWidth*(svg.clientWidth<600?.3:.34));}
  function draw(){
    var ax=anchor(),p=Math.min(x,end);
    me.setAttribute('transform','translate('+ax+' 0)');
    world.setAttribute('transform','translate('+(ax+AHEAD-x).toFixed(1)+' 0)');
    far.style.transform='translateX('+(-(x*.12%600)).toFixed(1)+'px)';
    near.style.transform='translateX('+(-(x*.3%480)).toFixed(1)+'px)';
    dash.style.transform='translateX('+(-(x%48)).toFixed(1)+'px)';
    yearEl.textContent=Math.floor(first+p/YEAR);
    pose();
  }
  function show(i){
    if(i===shown)return;shown=i;
    stops.forEach(function(s,n){
      s.card.classList.toggle('on',n===i);s.card.classList.toggle('done',n<i);
      s.sign.classList.toggle('on',n===i);
      s.card.querySelector('button').setAttribute('aria-pressed',n===i?'true':'false');
    });
    if(row.scrollWidth>row.clientWidth+4){var c=stops[i].card;row.scrollTo({left:c.offsetLeft-row.offsetLeft-18,behavior:still.matches?'auto':'smooth'});}
  }
  function pop(){skill.textContent='+ '+stops[at].skill;skill.style.left=(anchor()+4)+'px';skill.classList.remove('go');void skill.offsetWidth;skill.classList.add('go');}
  function arrive(i){at=i;mode='stand';wait=i===0?2:2.3;show(i);pop();paceEl.textContent=i===0?'Ready to start':'New job, new things to learn';}
  function goTo(i){x=stops[i].x;for(var k in PACE.stand)cur[k]=PACE.stand[k];phase=.6;arrive(i);draw();}

  function tick(now){
    raf=0;if(!playing||!seen)return;
    var dt=Math.min(.05,(now-last)/1000||0);last=now;
    if(mode==='stand'){wait-=dt;if(wait<=0){mode=stops[at].pace;paceEl.textContent=PACE[mode].text;}}
    var to=PACE[mode],e=1-Math.exp(-dt*(mode==='stand'?9:4));
    for(var k in cur)cur[k]+=(to[k]-cur[k])*e;
    var dx=cur.v*dt,next=stops[at+1];
    if(next&&mode!=='stand'&&x+dx+cur.v*.11>=next.x)arrive(at+1);
    x+=dx;
    if(!next&&x>end&&mode!=='stand')paceEl.textContent='Still running';
    // legs move by the ground covered, so the feet don't slide
    phase+=6.283*dx/(4*(L1+L2)*Math.sin(Math.max(.2,cur.swing))*cur.glide);
    draw();raf=requestAnimationFrame(tick);
  }
  function run(){if(playing&&seen&&!raf){last=performance.now();raf=requestAnimationFrame(tick);}}
  function set(on){playing=on;btn.classList.toggle('playing',on);btn.querySelector('span').textContent=on?'Pause':'Play';run();}
  btn.addEventListener('click',function(){if(!playing&&!stops[at+1]&&x>end)goTo(0);set(!playing);});
  root.querySelector('.j-again').addEventListener('click',function(){goTo(0);set(true);});
  stops.forEach(function(s,i){s.card.querySelector('button').addEventListener('click',function(){goTo(i);if(!still.matches)set(true);});});
  window.addEventListener('resize',draw);
  root.classList.add('ready');
  function fit(){stops.forEach(function(s){s.fit();});}
  fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
  goTo(0);skill.classList.remove('go');
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){seen=es[es.length-1].isIntersecting;run();},{threshold:.35}).observe(root.querySelector('.scene-box'));
  }else seen=true;
  set(!still.matches);
})();

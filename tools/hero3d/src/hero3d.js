// Live 3D hero for the home page: the three apps float as panels in a lit, dark space,
// and the camera swoops in, then flies to each app as you scroll (or on its own on small screens).
// Falls back to the CSS hero when reduced motion is on or WebGL isn't there.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Shape, ExtrudeGeometry, MeshPhysicalMaterial, Mesh,
  PlaneGeometry, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, AmbientLight, DirectionalLight, PointLight,
  TorusGeometry, SphereGeometry, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, AdditiveBlending,
  Sprite, SpriteMaterial, Color, Vector3, ACESFilmicToneMapping,
} from 'three';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero3d');
const fan = hero && hero.querySelector('.fan');

function start() {
  if (!fan || reduce.matches) return;
  try {
    build();
  } catch (e) {
    // anything going wrong leaves the CSS hero in place
    hero.classList.remove('has3d', 'pinned');
    const c = fan.querySelector('.stage3d');
    if (c) c.remove();
  }
}

function build() {
  const imgs = Array.prototype.slice.call(fan.querySelectorAll('.spin img'));
  const chips = Array.prototype.slice.call(hero.querySelectorAll('.tour a'));
  if (imgs.length !== 3) return;

  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return;
  }
  if (!renderer.getContext()) return;

  const small = () => window.innerWidth < 960 || window.innerHeight < 640;
  const pinned = !small();
  const colors = ['#f07e66', '#5cc58b', '#9690ff'];

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pinned ? 2 : 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = 'stage3d';
  canvas.setAttribute('aria-hidden', 'true');
  fan.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 100);

  // --- textures drawn on canvases ---
  function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(255,255,255,.45)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  }
  function screenTexture(img) {
    const c = document.createElement('canvas');
    c.width = 540;
    c.height = 960;
    const g = c.getContext('2d');
    g.beginPath();
    if (g.roundRect) g.roundRect(0, 0, 540, 960, 44); else g.rect(0, 0, 540, 960);
    g.clip();
    g.drawImage(img, 0, 0, 540, 960);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  const glow = glowTexture();

  function roundedRect(w, h, r) {
    const s = new Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // --- the three app panels ---
  const W = 1.12, H = 1.96;
  const bodyGeo = new ExtrudeGeometry(roundedRect(W, H, 0.15), {
    depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 5, curveSegments: 12,
  });
  bodyGeo.center();
  const screenGeo = new PlaneGeometry(1.0, 1.0 * 16 / 9);
  const layout = [
    { p: new Vector3(-1.65, 0.05, -0.55), ry: 0.4 },
    { p: new Vector3(0, 0.12, 0.35), ry: 0 },
    { p: new Vector3(1.65, 0.05, -0.55), ry: -0.4 },
  ];
  const world = new Group();
  scene.add(world);
  const panels = layout.map(function (l, i) {
    const g = new Group();
    const body = new Mesh(bodyGeo, new MeshPhysicalMaterial({
      color: 0x1c1f25, metalness: 0.8, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18,
    }));
    const screen = new Mesh(screenGeo, new MeshBasicMaterial({ map: screenTexture(imgs[i]), toneMapped: false }));
    screen.position.z = 0.052;
    const halo = new Sprite(new SpriteMaterial({
      map: glow, color: new Color(colors[i]), transparent: true, opacity: 0.25, depthWrite: false, blending: AdditiveBlending,
    }));
    halo.scale.set(3.6, 3.6, 1);
    halo.position.z = -0.5;
    g.add(halo, body, screen);
    g.position.copy(l.p);
    g.rotation.y = l.ry;
    world.add(g);
    const rim = new PointLight(new Color(colors[i]), 9, 7, 1.6);
    rim.position.set(l.p.x * 1.15, 1.5, l.p.z - 1.3);
    scene.add(rim);
    return { g: g, halo: halo, rim: rim, base: l, k: 0 };
  });

  // --- light ---
  scene.add(new AmbientLight(0xffffff, 0.35));
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 4, 6);
  scene.add(key);
  const sweep = new PointLight(0xffffff, 10, 9, 1.4);
  scene.add(sweep);

  // --- orbit rings with glowing beads ---
  const rings = new Group();
  rings.rotation.x = 1.22;
  rings.position.y = -0.15;
  scene.add(rings);
  const ringMat = new MeshBasicMaterial({ color: 0x3a3f4b, transparent: true, opacity: 0.75 });
  const ringSet = [2.7, 3.4, 4.2].map(function (r, i) {
    const holder = new Group();
    holder.add(new Mesh(new TorusGeometry(r, 0.006, 6, 200), ringMat));
    const bead = new Mesh(new SphereGeometry(0.055, 16, 16), new MeshBasicMaterial({ color: new Color(colors[i]) }));
    bead.position.x = r;
    const beadGlow = new Sprite(new SpriteMaterial({
      map: glow, color: new Color(colors[i]), transparent: true, opacity: 0.9, depthWrite: false, blending: AdditiveBlending,
    }));
    beadGlow.scale.set(0.6, 0.6, 1);
    bead.add(beadGlow);
    holder.add(bead);
    holder.rotation.z = i * 2.1;
    rings.add(holder);
    return { holder: holder, speed: [0.16, -0.11, 0.08][i] };
  });

  // --- dust ---
  const n = pinned ? 900 : 380;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const tint = [new Color('#ffffff'), new Color(colors[0]), new Color(colors[1]), new Color(colors[2])];
  for (let i = 0; i < n; i++) {
    const r = 4 + Math.random() * 10, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.cos(ph) * 0.6;
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) - 2;
    const c = tint[Math.random() < 0.55 ? 0 : 1 + (i % 3)];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  dustGeo.setAttribute('color', new Float32BufferAttribute(col, 3));
  const dust = new Points(dustGeo, new PointsMaterial({
    size: 0.06, map: glow, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: AdditiveBlending,
  }));
  scene.add(dust);

  // --- camera shots: wide, each app in turn, then a high pull-back ---
  function shot(i, dist, lift, side) {
    const l = layout[i];
    const nrm = new Vector3(Math.sin(l.ry), 0, Math.cos(l.ry));
    return { pos: l.p.clone().addScaledVector(nrm, dist).add(new Vector3(side, lift, 0)), look: l.p.clone() };
  }
  const shots = [
    { pos: new Vector3(0, 0.8, 8.2), look: new Vector3(0, 0, -0.2) },
    shot(0, 3.3, 0.3, 0.35),
    shot(1, 3.5, 0.35, 0.25),
    shot(2, 3.3, 0.3, -0.35),
    { pos: new Vector3(-3.2, 2.4, 9.2), look: new Vector3(0, -0.1, -0.3) },
  ];
  const intro = { pos: new Vector3(6.5, 4.2, 18), look: new Vector3(0, 0, 0) };
  const smooth = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  const camPos = intro.pos.clone(), camLook = intro.look.clone();
  const tPos = new Vector3(), tLook = new Vector3();

  function pick(p) {
    const s = Math.min(Math.max(p, 0), 1) * (shots.length - 1);
    const i = Math.min(Math.floor(s), shots.length - 2), f = smooth(s - i);
    tPos.copy(shots[i].pos).lerp(shots[i + 1].pos, f);
    tLook.copy(shots[i].look).lerp(shots[i + 1].look, f);
    const near = Math.round(s);
    return near >= 1 && near <= 3 ? near - 1 : -1;
  }

  // --- input ---
  let mx = 0, my = 0, smx = 0, smy = 0;
  window.addEventListener('pointermove', function (e) {
    mx = e.clientX / window.innerWidth - 0.5;
    my = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });
  function scrollProgress() {
    const r = hero.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    return span > 0 ? -r.top / span : 0;
  }

  function resize() {
    const w = fan.clientWidth, h = fan.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 44 : 34;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(fan);

  hero.classList.add('has3d');
  if (pinned) hero.classList.add('pinned');
  resize();

  let t0 = performance.now(), last = t0, active = -2;
  function frame(now) {
    const t = (now - t0) / 1000, dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const p = pinned ? scrollProgress() : ((t / 5) % 4) / 4 + 0.001;
    const on = pick(pinned ? p : Math.min(p * 1.0, 0.999));
    // the opening swoop: from far and high into the first shot
    const k = Math.min(t / 2.6, 1), ease = 1 - Math.pow(1 - k, 3);
    if (k < 1) {
      tPos.lerpVectors(intro.pos, tPos, ease);
      tLook.lerpVectors(intro.look, tLook, ease);
    }
    smx += (mx - smx) * Math.min(dt * 4, 1);
    smy += (my - smy) * Math.min(dt * 4, 1);
    tPos.x += Math.sin(t * 0.23) * 0.3 + smx * 0.9;
    tPos.y += Math.sin(t * 0.31) * 0.14 - smy * 0.5;
    const damp = k < 1 ? 1 : 1 - Math.exp(-dt * 3.2);
    camPos.lerp(tPos, damp);
    camLook.lerp(tLook, damp);
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    panels.forEach(function (pn, i) {
      const want = on === i ? 1 : 0;
      pn.k += (want - pn.k) * Math.min(dt * 4, 1);
      const spread = 1 - ease;
      pn.g.position.set(
        pn.base.p.x * (1 + spread * 1.2),
        pn.base.p.y + Math.sin(t * 0.9 + i * 2.1) * 0.07 - spread * 1.5,
        pn.base.p.z - spread * 2,
      );
      pn.g.rotation.y = pn.base.ry + Math.sin(t * 0.5 + i) * 0.06 - spread * (i - 1) * 0.8;
      pn.g.rotation.x = Math.sin(t * 0.4 + i * 1.3) * 0.04;
      const s = 1 + pn.k * 0.07;
      pn.g.scale.set(s, s, s);
      pn.halo.material.opacity = 0.2 + pn.k * 0.45;
      pn.rim.intensity = 7 + pn.k * 14;
    });
    sweep.position.set(Math.cos(t * 0.6) * 3.2, 1.8, Math.sin(t * 0.6) * 3.2 + 1);
    ringSet.forEach(function (r) { r.holder.rotation.z += r.speed * dt * 2; });
    rings.rotation.y = Math.sin(t * 0.15) * 0.12;
    dust.rotation.y = t * 0.02;

    if (on !== active) {
      active = on;
      chips.forEach(function (c, i) { c.classList.toggle('on', i === on); });
    }
    renderer.render(scene, camera);
  }

  let running = false;
  function run(v) {
    if (v === running) return;
    running = v;
    last = performance.now();
    renderer.setAnimationLoop(v ? frame : null);
  }
  new IntersectionObserver(function (es) { run(es[0].isIntersecting && !document.hidden); }).observe(hero);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) run(false);
    else { const r = hero.getBoundingClientRect(); run(r.bottom > 0 && r.top < window.innerHeight); }
  });
  reduce.addEventListener('change', function () {
    if (!reduce.matches) return;
    run(false);
    hero.classList.remove('has3d', 'pinned');
    canvas.remove();
  });
}

function go() {
  const imgs = fan ? fan.querySelectorAll('.spin img') : [];
  let left = imgs.length;
  if (!left) return;
  Array.prototype.forEach.call(imgs, function (im) {
    if (im.complete && im.naturalWidth) { if (--left === 0) start(); return; }
    im.addEventListener('load', function () { if (--left === 0) start(); }, { once: true });
  });
}
go();

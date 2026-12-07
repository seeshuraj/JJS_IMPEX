// Procedural raw cashew nut (in shell) the visitor can spin.
import * as THREE from './vendor/three.module.min.js';

function hash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(ix, iy, iz), hash(ix + 1, iy, iz), u), L(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), u), v),
    L(L(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), u), L(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), u), v), w);
}

export function cashewGeometry(detail = 1) {
  // Swept along a crescent: ends round and full, the inner edge pinched into the kidney notch.
  const U = Math.round(110 * detail), V = Math.round(72 * detail);
  const R = 1, span = 1.32, rmax = 0.66;
  const pos = [], col = [], idx = [];
  const shellA = new THREE.Color('#9A9468'), shellB = new THREE.Color('#5F5B3A'), shellC = new THREE.Color('#A57C52'), c = new THREE.Color();
  for (let i = 0; i <= U; i++) {
    const u = i / U;
    const th = (u - 0.5) * 2 * span;
    const cx = R * Math.sin(th), cy = -R * Math.cos(th);
    const nx = Math.sin(th), ny = -Math.cos(th); // outward from arc centre
    const prof = Math.pow(Math.sin(Math.PI * u), 0.42) * (1 + 0.22 * (u - 0.5)) * (1 - 0.1 * Math.exp(-((u - 0.5) ** 2) / 0.02));
    for (let j = 0; j < V; j++) {
      const v = (j / V) * Math.PI * 2;
      const cv = Math.cos(v), sv = Math.sin(v);
      // inner side (cv < 0) is flatter: the concave belly of the nut
      const inner = cv < 0 ? 0.78 : 1;
      let r = rmax * prof;
      const ridge = Math.exp(-(sv * sv) / 0.012) * 0.03 * prof;
      const n = noise(u * 9, cv * 2 + 3, sv * 2) * 0.05 + noise(u * 26, cv * 6, sv * 6) * 0.014;
      const rr = r * (1 + n) + ridge;
      const x = cx + nx * cv * rr * inner;
      const y = cy + ny * cv * rr * inner;
      const z = sv * rr * 0.74;
      pos.push(x, y + 0.55, z);
      const m = noise(u * 5 + 1, cv * 1.6, sv * 1.6 + 7);
      c.copy(shellA).lerp(shellB, THREE.MathUtils.smoothstep(m, 0.38, 0.82)).lerp(shellC, THREE.MathUtils.smoothstep(noise(u * 3, cv + 9, sv), 0.55, 0.92) * 0.55);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
    const a = i * V + j, b = i * V + ((j + 1) % V), c2 = (i + 1) * V + j, d = (i + 1) * V + ((j + 1) % V);
    idx.push(a, c2, b, b, c2, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.center();
  g.scale(1.45, 1.45, 1.45);
  return g;
}

export function createNutScene(canvas, { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 7);

  scene.add(new THREE.HemisphereLight('#FFF4DD', '#163323', 1.4));
  const key = new THREE.DirectionalLight('#FFE7C2', 2.6); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#7EE0A0', 1.6); rim.position.set(-4, -1, -3); scene.add(rim);

  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.58, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#d8c9a0') });
  const hero = new THREE.Mesh(cashewGeometry(1), mat);
  hero.scale.setScalar(0.78);
  const holder = new THREE.Group();
  holder.add(hero);
  scene.add(holder);

  let rx = 0.12, ry = 0.0, vx = 0, vy = 0.004, dragging = false, lx = 0, ly = 0, hover = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('dragging'); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    hover.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    hover.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!dragging) return;
    vy = (e.clientX - lx) * 0.008; vx = (e.clientY - ly) * 0.008;
    ry += vy; rx += vx; lx = e.clientX; ly = e.clientY;
  });
  const up = () => { dragging = false; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

  let pulse = 0;
  const clock = new THREE.Clock();
  const tick = () => {
    requestAnimationFrame(tick);
    if (!visible) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (!dragging) { vx *= 0.95; vy = vy * 0.95 + (reduced ? 0 : 0.004) * 0.05; rx += vx; ry += vy; }
    hero.rotation.x = rx; hero.rotation.y = ry;
    holder.rotation.x += (hover.y * 0.15 - holder.rotation.x) * 0.05;
    holder.rotation.y += (hover.x * 0.2 - holder.rotation.y) * 0.05;
    holder.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.06;
    pulse = Math.max(0, pulse - dt * 2.2);
    hero.scale.setScalar(0.78 * (1 + Math.sin(pulse * Math.PI) * 0.06));
    renderer.render(scene, camera);
  };
  tick();

  return {
    // called when the visitor switches grade: a quick spin and swell
    bump() { vy += 0.25; pulse = 1; }
  };
}

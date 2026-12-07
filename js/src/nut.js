// Procedural raw cashew nut (in shell) the visitor can spin.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, Float32BufferAttribute, MeshPhysicalMaterial,
  CanvasTexture, Color, HemisphereLight, DirectionalLight, ACESFilmicToneMapping, SRGBColorSpace, RepeatWrapping, Clock, MathUtils
} from 'three';

function hash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(ix, iy, iz), hash(ix + 1, iy, iz), u), L(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), u), v),
    L(L(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), u), L(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;

// Shell textures: mottled grey-green to tan, dark speckles and fine pores; the same field drives the bump map.
function shellTextures(size = 512) {
  const w = size * 2, h = size;
  const col = document.createElement('canvas'), bmp = document.createElement('canvas');
  col.width = bmp.width = w; col.height = bmp.height = h;
  const c = col.getContext('2d'), b = bmp.getContext('2d');
  const ci = c.createImageData(w, h), bi = b.createImageData(w, h);
  const A = [150, 150, 112], Bc = [104, 104, 74], C = [150, 118, 84], D = [70, 64, 46];
  for (let y = 0; y < h; y++) {
    const v = (y / h) * Math.PI * 2;
    const cy = Math.cos(v) * 1.6, sy = Math.sin(v) * 1.6; // wrap seamlessly around the nut
    for (let x = 0; x < w; x++) {
      const u = (x / w) * 6;
      const m = fbm(u, cy + 3, sy);
      const t = fbm(u * 0.6 + 9, cy * 0.7, sy * 0.7 + 4);
      const sp = noise(u * 14, cy * 9, sy * 9);
      const pore = noise(u * 40, cy * 28, sy * 28);
      let r = A[0], g = A[1], bl = A[2];
      const k1 = MathUtils.smoothstep(m, 0.35, 0.72);
      r += (Bc[0] - r) * k1; g += (Bc[1] - g) * k1; bl += (Bc[2] - bl) * k1;
      const k2 = MathUtils.smoothstep(t, 0.6, 0.9) * 0.45;
      r += (C[0] - r) * k2; g += (C[1] - g) * k2; bl += (C[2] - bl) * k2;
      const k3 = sp > 0.86 ? (sp - 0.86) * 6 : 0;
      r += (D[0] - r) * k3; g += (D[1] - g) * k3; bl += (D[2] - bl) * k3;
      const i = (y * w + x) * 4;
      ci.data[i] = r; ci.data[i + 1] = g; ci.data[i + 2] = bl; ci.data[i + 3] = 255;
      const bv = 128 + (m - 0.5) * 90 - (pore > 0.78 ? (pore - 0.78) * 300 : 0) - k3 * 40;
      bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = Math.max(0, Math.min(255, bv)); bi.data[i + 3] = 255;
    }
  }
  c.putImageData(ci, 0, 0); b.putImageData(bi, 0, 0);
  const map = new CanvasTexture(col); map.colorSpace = SRGBColorSpace;
  const bump = new CanvasTexture(bmp);
  [map, bump].forEach((t) => { t.wrapS = RepeatWrapping; t.anisotropy = 4; });
  return { map, bump };
}

export function cashewGeometry(detail = 1) {
  // Swept along a crescent: ends round and full, the inner edge pinched into the kidney notch.
  const U = Math.round(120 * detail), V = Math.round(80 * detail);
  const R = 1, span = 1.32, rmax = 0.66;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= U; i++) {
    const u = i / U;
    const th = (u - 0.5) * 2 * span;
    const cx = R * Math.sin(th), cy = -R * Math.cos(th);
    const nx = Math.sin(th), ny = -Math.cos(th);
    const prof = Math.pow(Math.sin(Math.PI * u), 0.42) * (1 + 0.22 * (u - 0.5)) * (1 - 0.1 * Math.exp(-((u - 0.5) ** 2) / 0.02));
    for (let j = 0; j <= V; j++) {
      const v = (j / V) * Math.PI * 2;
      const cv = Math.cos(v), sv = Math.sin(v);
      const inner = cv < 0 ? 0.78 : 1;
      const ridge = Math.exp(-(sv * sv) / 0.012) * 0.03 * prof;
      const n = noise(u * 9, cv * 2 + 3, sv * 2) * 0.05 + noise(u * 26, cv * 6, sv * 6) * 0.012;
      // stem scar: a small dimple at the large end
      const scar = Math.exp(-((u - 0.97) ** 2) / 0.0008) * 0.08;
      const rr = rmax * prof * (1 + n - scar) + ridge;
      pos.push(cx + nx * cv * rr * inner, cy + ny * cv * rr * inner + 0.55, sv * rr * 0.74);
      uv.push(u, j / V);
    }
  }
  const row = V + 1;
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
    const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.center();
  g.scale(1.45, 1.45, 1.45);
  return g;
}

export function createNutScene(canvas, { reduced = false, lite = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: !lite, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.25 : 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 7);

  scene.add(new HemisphereLight('#FFF4DD', '#163323', 1.3));
  const key = new DirectionalLight('#FFE7C2', 2.8); key.position.set(3, 4, 5); scene.add(key);
  const rim = new DirectionalLight('#7EE0A0', 1.7); rim.position.set(-4, -1, -3); scene.add(rim);

  const { map, bump } = shellTextures(lite ? 160 : 320);
  const mat = new MeshPhysicalMaterial({
    map, bumpMap: bump, bumpScale: 0.7, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.45,
    sheen: 0.35, sheenColor: new Color('#d8c9a0')
  });
  const hero = new Mesh(cashewGeometry(lite ? 0.6 : 1), mat);
  hero.scale.setScalar(0.78);
  const holder = new Group();
  holder.add(hero);
  scene.add(holder);

  let rx = 0.12, ry = 0.0, vx = 0, vy = 0.004, dragging = false, lx = 0, ly = 0;
  const hover = { x: 0, y: 0 };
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
  const clock = new Clock();
  const tick = () => {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) { clock.getDelta(); return; }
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

  return { bump() { vy += 0.25; pulse = 1; } };
}

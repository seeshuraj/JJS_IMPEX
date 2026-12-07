// Hero globe: dotted land, Conakry origin, animated routes to the main cashew processing hubs.
import * as THREE from './vendor/three.module.min.js';

const DEG = Math.PI / 180;
const ORIGIN = { name: 'Conakry, Guinea', lat: 9.51, lon: -13.71 };
// Destination markets. `label` puts a name tag on the globe; dx/dy nudge tags that sit close together.
const HUBS = [
  { name: 'Kollam, India', lat: 8.89, lon: 76.61, label: 'India', dx: -78, dy: -6 },
  { name: 'Thoothukudi, India', lat: 8.76, lon: 78.13 },
  { name: 'Mangaluru, India', lat: 12.91, lon: 74.86 },
  { name: 'Colombo, Sri Lanka', lat: 6.93, lon: 79.85, label: 'Sri Lanka', dx: -70, dy: 26 },
  { name: 'Jebel Ali, Dubai', lat: 25.01, lon: 55.06, label: 'Dubai', dx: -40, dy: -4 },
  { name: 'Port Klang, Malaysia', lat: 3.0, lon: 101.39, label: 'Malaysia', dx: 2, dy: 26 },
  { name: 'Ho Chi Minh City, Vietnam', lat: 10.82, lon: 106.63, label: 'Vietnam', dx: -78, dy: -4 },
  { name: 'Shanghai, China', lat: 31.23, lon: 121.47, label: 'China', dx: 4, dy: -6 }
];

export function toVec(lat, lon, r = 1) {
  const phi = (90 - lat) * DEG, theta = (lon + 180) * DEG;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

function arcPoints(a, b, lift = 0.32, n = 96) {
  const va = toVec(a.lat, a.lon), vb = toVec(b.lat, b.lon);
  const angle = va.angleTo(vb);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const v = new THREE.Vector3().copy(va).lerp(vb, t).normalize(); // slerp approximation, fine under 180°
    // spherical interpolation for even spacing
    const s = Math.sin(angle);
    if (s > 1e-4) v.copy(va).multiplyScalar(Math.sin((1 - t) * angle) / s).add(vb.clone().multiplyScalar(Math.sin(t * angle) / s));
    pts.push(v.multiplyScalar(1 + Math.sin(Math.PI * t) * lift * (angle / Math.PI) * 1.6));
  }
  return pts;
}

export async function createGlobe(canvas, { labels, reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 4.4);

  const world = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.add(world);
  scene.add(tilt);
  tilt.rotation.x = 0.28;

  // Ocean body with a soft fresnel rim
  const ocean = new THREE.Mesh(
    new THREE.SphereGeometry(0.985, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: { cA: { value: new THREE.Color('#0C3422') }, cB: { value: new THREE.Color('#071F14') }, rim: { value: new THREE.Color('#3FBF6B') } },
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 cA; uniform vec3 cB; uniform vec3 rim; varying vec3 vN; varying vec3 vV;
        void main(){ float f = pow(1.-max(dot(vN,vV),0.),2.6); vec3 base = mix(cB,cA, vN.y*.5+.5); gl_FragColor = vec4(base + rim*f*.28, 1.); }`
    })
  );
  world.add(ocean);

  // Atmosphere glow
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(1.16, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      uniforms: { c: { value: new THREE.Color('#2FA35A') } },
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float d = dot(vN, vV); float i = smoothstep(0., -.55, d); gl_FragColor = vec4(c, 1.) * pow(i, 2.4) * .55; }`
    })
  );
  tilt.add(atmo);

  // Land dots
  const raw = await fetch(new URL('./land-dots.json', import.meta.url)).then((r) => r.json());
  const count = raw.length / 2;
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const v = toVec(raw[i * 2 + 1] / 10, raw[i * 2] / 10, 1.002);
    pos.set([v.x, v.y, v.z], i * 3);
    seed[i] = Math.random();
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dotGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const dotMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uSize: { value: 2.6 * renderer.getPixelRatio() }, cA: { value: new THREE.Color('#E8D3A6') }, cB: { value: new THREE.Color('#B8955A') }, uOrigin: { value: toVec(ORIGIN.lat, ORIGIN.lon) } },
    vertexShader: `attribute float seed; uniform float uTime; uniform float uSize; uniform vec3 uOrigin; varying float vSeed; varying float vFace; varying float vNear;
      void main(){ vSeed = seed; vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*position); vFace = dot(n, normalize(-mv.xyz));
        vNear = smoothstep(.22, .0, distance(normalize(position), uOrigin));
        gl_PointSize = uSize * (1. + vNear*.9) * (3.4 / -mv.z); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 cA; uniform vec3 cB; uniform float uTime; varying float vSeed; varying float vFace; varying float vNear;
      void main(){ vec2 p = gl_PointCoord-.5; if(dot(p,p)>.25) discard; float tw = .78 + .22*sin(uTime*1.4 + vSeed*40.);
        vec3 col = mix(cB, cA, vSeed); col = mix(col, vec3(1., .62, .18), vNear*.8);
        gl_FragColor = vec4(col*tw, smoothstep(-.05,.35,vFace)); }`
  });
  world.add(new THREE.Points(dotGeo, dotMat));

  // Routes
  const routes = [];
  const routeMat = (offset) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOff: { value: offset }, uDraw: { value: reduced ? 1 : 0 }, c: { value: new THREE.Color('#FFB347') } },
    vertexShader: `attribute float t; varying float vT; void main(){ vT = t; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; uniform float uOff; uniform float uDraw; uniform vec3 c; varying float vT;
      void main(){ if (vT > uDraw) discard; float head = fract(uTime*.16 + uOff); float d = head - vT; if (d < 0.) d += 1.;
        float trail = smoothstep(.28, 0., d); gl_FragColor = vec4(c, .22 + trail*.95); }`
  });
  HUBS.forEach((hub, i) => {
    const pts = arcPoints(ORIGIN, hub);
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    g.setAttribute('t', new THREE.BufferAttribute(new Float32Array(pts.map((_, k) => k / (pts.length - 1))), 1));
    const m = routeMat(i * 0.137);
    world.add(new THREE.Line(g, m));
    const curve = new THREE.CatmullRomCurve3(pts);
    const ship = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 12), new THREE.MeshBasicMaterial({ color: '#FFE2A8' }));
    world.add(ship);
    routes.push({ m, curve, ship, off: i * 0.137 });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), new THREE.MeshBasicMaterial({ color: '#FCD116' }));
    dot.position.copy(toVec(hub.lat, hub.lon, 1.006));
    world.add(dot);
  });

  // Origin pin + pulse rings
  const originPos = toVec(ORIGIN.lat, ORIGIN.lon, 1.006);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 16), new THREE.MeshBasicMaterial({ color: '#FF8200' }));
  pin.position.copy(originPos);
  world.add(pin);
  const rings = [0, 0.5].map((phase) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.038, 48), new THREE.MeshBasicMaterial({ color: '#FF8200', transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    ring.position.copy(originPos);
    ring.lookAt(originPos.clone().multiplyScalar(2));
    world.add(ring);
    return { ring, phase };
  });

  // Labels (HTML overlays)
  const labelTargets = [];
  if (labels) {
    const mk = (text, lat, lon, cls, dx = 0, dy = 0) => {
      const el = document.createElement('span');
      el.className = 'globe-label ' + (cls || '');
      el.textContent = text;
      labels.appendChild(el);
      labelTargets.push({ el, p: toVec(lat, lon, 1.02), dx, dy });
    };
    mk('Conakry, Guinea', ORIGIN.lat, ORIGIN.lon, 'is-origin');
    HUBS.filter((h) => h.label).forEach((h) => mk(h.label, h.lat, h.lon, '', h.dx, h.dy));
  }

  // Orientation: start facing West Africa, then drift toward the Indian Ocean
  const faceLon = (lon) => -(lon + 90) * DEG;
  const HOME = faceLon(56); // Conakry on the left limb, Shanghai on the right
  world.rotation.y = faceLon(20);
  let targetY = HOME, velY = 0, targetX = 0.28, dragging = false, lastX = 0, lastY = 0, idle = 4;
  let scrollSpin = 0;

  const onDown = (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('dragging'); };
  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    velY = dx * 0.006; targetY += velY;
    targetX = THREE.MathUtils.clamp(targetX + dy * 0.004, -0.4, 0.8);
    idle = 0;
  };
  const onUp = () => { dragging = false; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 620 ? 5.0 : w / h < 0.9 ? 5.2 : 4.6;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let visible = true, intro = reduced ? 1 : 0;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(canvas);

  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3(), camDir = new THREE.Vector3();
  const tick = () => {
    requestAnimationFrame(tick);
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    intro = Math.min(1, intro + dt * 0.45);
    const ease = 1 - Math.pow(1 - intro, 3);

    if (!dragging) {
      idle += dt;
      velY *= 0.94;
      targetY += velY;
      if (idle > 3) { // drift back home, then sway so every route stays in view
        const sway = reduced ? 0 : Math.sin(t * 0.12) * 0.32;
        targetY += (HOME + sway - targetY) * Math.min(1, dt * 0.6);
      }
    }
    world.rotation.y += (targetY + scrollSpin - world.rotation.y) * 0.08;
    tilt.rotation.x += (targetX - tilt.rotation.x) * 0.08;
    const s = 0.82 + ease * 0.18;
    tilt.scale.setScalar(s);
    atmo.material.opacity = ease;

    dotMat.uniforms.uTime.value = t;
    routes.forEach((r) => {
      r.m.uniforms.uTime.value = t;
      r.m.uniforms.uDraw.value = Math.min(1, Math.max(0, (intro - 0.25) * 1.6));
      const head = (t * 0.16 + r.off) % 1;
      r.ship.position.copy(r.curve.getPointAt(head));
      r.ship.visible = intro > 0.85;
    });
    rings.forEach(({ ring, phase }) => {
      const k = (t * 0.6 + phase) % 1;
      ring.scale.setScalar(1 + k * 2.4);
      ring.material.opacity = (1 - k) * 0.85;
    });

    renderer.render(scene, camera);

    if (labelTargets.length) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const labelScale = Math.min(1, w / 620);
      camera.getWorldDirection(camDir);
      for (const L of labelTargets) {
        tmp.copy(L.p).applyMatrix4(world.matrixWorld);
        const facing = tmp.clone().normalize().dot(camDir.clone().negate());
        tmp.project(camera);
        L.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w + L.dx * labelScale}px, ${(-tmp.y * 0.5 + 0.5) * h + L.dy * labelScale}px)`;
        L.el.classList.toggle('hidden', facing < 0.18 || intro < 0.9);
      }
    }
  };
  tick();

  return {
    setScrollSpin(v) { scrollSpin = v; },
    focus(lon) { targetY = faceLon(lon) - scrollSpin; }
  };
}

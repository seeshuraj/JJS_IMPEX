// Hero globe: dotted land, sea lanes from Conakry round the Cape of Good Hope to each market,
// container ships sailing them, and a scroll "story" that zooms into Guinea's two origins.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Points, Line, SphereGeometry, RingGeometry, BoxGeometry,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, ShaderMaterial, MeshBasicMaterial, MeshLambertMaterial,
  Color, Vector3, Matrix4, Quaternion, CatmullRomCurve3, AdditiveBlending, BackSide, DoubleSide, MathUtils, Clock,
  HemisphereLight, DirectionalLight
} from 'three';

const DEG = Math.PI / 180;
const ORIGIN = { lat: 9.51, lon: -13.71 };
const GUINEA = { lat: 10.4, lon: -11.2 };
const ORIGINS = [
  { name: 'Kankan', lat: 10.385, lon: -9.306, dx: 8, dy: -6 },
  { name: 'Boké', lat: 10.94, lon: -14.3, dx: -64, dy: -10 },
  { name: 'Conakry port', lat: 9.51, lon: -13.71, dx: -40, dy: 34, cls: 'is-origin' }
];

// Sea lanes as waypoints [lat, lon]. All Asian routes leave Conakry and round the Cape of Good Hope.
const CAPE = [[9.51, -13.71], [7, -16], [1, -10], [-10, -1], [-22, 7], [-32, 13], [-35.4, 18.6], [-36.3, 24], [-33.5, 33], [-29, 45], [-20, 56], [-9, 63]];
const ARABIAN = [[1, 68]];
const BAY = [[1, 68], [4.2, 76], [5.6, 80.6]];
const MALACCA = [...BAY, [6, 88], [6.2, 95], [4.8, 98.6]];
const SINGAPORE = [...MALACCA, [2.2, 102.6], [1.15, 104.1]];
const HUBS = [
  { name: 'Kollam, India', lat: 8.89, lon: 76.61, label: 'India', dx: -78, dy: -6, via: [...ARABIAN, [7.6, 74.8]] },
  { name: 'Mangaluru, India', lat: 12.91, lon: 74.86, via: [...ARABIAN, [9, 71.5], [12.6, 73.6]] },
  { name: 'Thoothukudi, India', lat: 8.76, lon: 78.13, via: [...BAY.slice(0, 2), [7.4, 78.4]] },
  { name: 'Colombo, Sri Lanka', lat: 6.93, lon: 79.85, label: 'Sri Lanka', dx: -70, dy: 26, via: [...BAY.slice(0, 2), [6.2, 79.4]] },
  { name: 'Jebel Ali, Dubai', lat: 25.01, lon: 55.06, label: 'Dubai', dx: -40, dy: -4, via: [[4, 61], [17, 60.5], [23.4, 59.6], [26.45, 56.5], [25.5, 55.6]] },
  { name: 'Port Klang, Malaysia', lat: 3.0, lon: 101.39, label: 'Malaysia', dx: 2, dy: 26, via: [...MALACCA, [3.4, 100.6]] },
  { name: 'Ho Chi Minh City, Vietnam', lat: 10.82, lon: 106.63, label: 'Vietnam', dx: -78, dy: -4, via: [...SINGAPORE, [4, 106], [8.5, 108.2], [10.3, 107.2]] },
  { name: 'Shanghai, China', lat: 31.23, lon: 121.47, label: 'China', dx: 4, dy: -6, via: [...SINGAPORE, [6, 108.5], [13, 111.5], [20.5, 115.5], [25.5, 120.8], [30.6, 123.2]] }
];

export function toVec(lat, lon, r = 1) {
  const phi = (90 - lat) * DEG, theta = (lon + 180) * DEG;
  return new Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

function laneCurve(hub, r = 1.005) {
  const pts = [...CAPE, ...hub.via, [hub.lat, hub.lon]].map(([la, lo]) => toVec(la, lo, r));
  const rough = new CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  // hug the sphere: resample, push every point back to the surface
  const n = 260;
  const smooth = rough.getSpacedPoints(n).map((p) => p.normalize().multiplyScalar(r));
  return new CatmullRomCurve3(smooth, false, 'centripetal');
}

function shipGroup(scale) {
  const g = new Group();
  const hull = new Mesh(new BoxGeometry(1, 0.22, 0.26), new MeshLambertMaterial({ color: '#8B1E1E' }));
  hull.position.y = 0.11;
  g.add(hull);
  const cols = ['#FF8200', '#0B7A2A', '#E8D3A6', '#1F5A8A', '#FCD116'];
  for (let i = 0; i < 5; i++) {
    const box = new Mesh(new BoxGeometry(0.14, 0.12, 0.2), new MeshLambertMaterial({ color: cols[i] }));
    box.position.set(-0.32 + i * 0.15, 0.28, 0);
    g.add(box);
  }
  const bridge = new Mesh(new BoxGeometry(0.12, 0.22, 0.2), new MeshLambertMaterial({ color: '#F4F1EA' }));
  bridge.position.set(0.4, 0.33, 0);
  g.add(bridge);
  g.scale.setScalar(scale);
  return g;
}

export async function createGlobe(canvas, { labels, reduced = false, lite = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: lite ? 'low-power' : 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.25 : 1.75));
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.05, 50);
  camera.position.set(0, 0, 4.6);
  scene.add(new HemisphereLight('#FFF6E0', '#0B2A1A', 2.2));
  const sun = new DirectionalLight('#FFFFFF', 1.4); sun.position.set(2, 3, 4); scene.add(sun);

  const world = new Group();
  const tilt = new Group();
  tilt.add(world);
  scene.add(tilt);
  tilt.rotation.x = 0.28;

  const ocean = new Mesh(
    new SphereGeometry(0.985, lite ? 64 : 96, lite ? 48 : 64),
    new ShaderMaterial({
      uniforms: { cA: { value: new Color('#0C3422') }, cB: { value: new Color('#071F14') }, rim: { value: new Color('#3FBF6B') } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 cA; uniform vec3 cB; uniform vec3 rim; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.-max(dot(vN,vV),0.),2.6); vec3 base = mix(cB,cA, vN.y*.5+.5); gl_FragColor = vec4(base + rim*f*.28, 1.); }'
    })
  );
  world.add(ocean);

  const atmo = new Mesh(
    new SphereGeometry(1.16, 64, 48),
    new ShaderMaterial({
      side: BackSide, transparent: true, blending: AdditiveBlending, depthWrite: false,
      uniforms: { c: { value: new Color('#2FA35A') }, uFade: { value: 1 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 c; uniform float uFade; varying vec3 vN; varying vec3 vV; void main(){ float d = dot(vN, vV); float i = smoothstep(0., -.55, d); gl_FragColor = vec4(c, 1.) * pow(i, 2.4) * .55 * uFade; }'
    })
  );
  tilt.add(atmo);

  // Land dots
  const raw = await fetch(new URL('../land-dots.json', import.meta.url)).then((r) => r.json());
  const stride = lite ? 2 : 1;
  const count = Math.floor(raw.length / 2 / stride);
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const k = i * stride;
    const v = toVec(raw[k * 2 + 1] / 10, raw[k * 2] / 10, 1.002);
    pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
    seed[i] = Math.random();
  }
  const dotGeo = new BufferGeometry();
  dotGeo.setAttribute('position', new BufferAttribute(pos, 3));
  dotGeo.setAttribute('seed', new BufferAttribute(seed, 1));
  const dotMat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTime: { value: 0 }, uSize: { value: (lite ? 3.4 : 2.6) * renderer.getPixelRatio() }, uStory: { value: 0 },
      cA: { value: new Color('#E8D3A6') }, cB: { value: new Color('#B8955A') },
      uOrigin: { value: toVec(ORIGIN.lat, ORIGIN.lon) }, uFocus: { value: toVec(GUINEA.lat, GUINEA.lon) }
    },
    vertexShader: `attribute float seed; uniform float uSize; uniform vec3 uOrigin; uniform vec3 uFocus; uniform float uStory; varying float vSeed; varying float vFace; varying float vNear;
      void main(){ vSeed = seed; vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*position); vFace = dot(n, normalize(-mv.xyz));
        vec3 p = normalize(position);
        vNear = max(smoothstep(.22, .0, distance(p, uOrigin)) * (1. - uStory), uStory * smoothstep(.115, .07, distance(p, uFocus)));
        gl_PointSize = uSize * (1. + vNear*.6) * (3.4 / -mv.z) * (1. - uStory*.45); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 cA; uniform vec3 cB; uniform float uTime; uniform float uStory; varying float vSeed; varying float vFace; varying float vNear;
      void main(){ vec2 p = gl_PointCoord-.5; if(dot(p,p)>.25) discard; float tw = .78 + .22*sin(uTime*1.4 + vSeed*40.);
        vec3 col = mix(cB, cA, vSeed); col = mix(col, vec3(1., .62, .18), vNear*.85);
        float dim = mix(1., .45 + vNear*.55, uStory);
        gl_FragColor = vec4(col*tw*dim, smoothstep(-.05,.35,vFace)); }`
  });
  world.add(new Points(dotGeo, dotMat));

  // Sea lanes with travelling light, plus a container ship on each
  const routes = [];
  HUBS.forEach((hub, i) => {
    const curve = laneCurve(hub);
    const pts = curve.getSpacedPoints(320);
    const g = new BufferGeometry().setFromPoints(pts);
    g.setAttribute('t', new Float32BufferAttribute(pts.map((_, k) => k / (pts.length - 1)), 1));
    const len = curve.getLength();
    const m = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uOff: { value: i * 0.11 }, uDraw: { value: reduced ? 1 : 0 }, uLen: { value: len }, uFade: { value: 1 }, c: { value: new Color('#FFB347') } },
      vertexShader: 'attribute float t; varying float vT; void main(){ vT = t; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uTime; uniform float uOff; uniform float uDraw; uniform float uLen; uniform float uFade; uniform vec3 c; varying float vT;
        void main(){ if (vT > uDraw) discard; float dash = step(.45, fract(vT * uLen * 38.)); float head = fract(uTime*.05 + uOff); float d = head - vT; if (d < 0.) d += 1.;
          float trail = smoothstep(.12, 0., d); gl_FragColor = vec4(c, (.16 + dash*.12 + trail*.8) * uFade); }`
    });
    world.add(new Line(g, m));
    const ship = shipGroup(lite ? 0.05 : 0.042);
    world.add(ship);
    routes.push({ m, curve, ship, speed: 0.05 * (6 / len), off: (i * 0.137) % 1 });
    const dot = new Mesh(new SphereGeometry(0.014, 12, 12), new MeshBasicMaterial({ color: '#FCD116' }));
    dot.position.copy(toVec(hub.lat, hub.lon, 1.006));
    world.add(dot);
  });

  // Origin pin + pulse rings
  const originPos = toVec(ORIGIN.lat, ORIGIN.lon, 1.006);
  const pin = new Mesh(new SphereGeometry(0.022, 16, 16), new MeshBasicMaterial({ color: '#FF8200' }));
  pin.position.copy(originPos);
  world.add(pin);
  const rings = [0, 0.5].map((phase) => {
    const ring = new Mesh(new RingGeometry(0.03, 0.036, 48), new MeshBasicMaterial({ color: '#FF8200', transparent: true, side: DoubleSide, depthWrite: false }));
    ring.position.copy(originPos);
    ring.lookAt(originPos.clone().multiplyScalar(2));
    world.add(ring);
    return { ring, phase };
  });
  const originMarks = ORIGINS.slice(0, 2).map((o) => {
    const m = new Mesh(new SphereGeometry(0.008, 12, 12), new MeshBasicMaterial({ color: '#FCD116', transparent: true, opacity: 0 }));
    m.position.copy(toVec(o.lat, o.lon, 1.004));
    world.add(m);
    return m;
  });

  // HTML labels
  const labelTargets = [];
  const mk = (text, lat, lon, group, cls = '', dx = 0, dy = 0) => {
    if (!labels) return;
    const el = document.createElement('span');
    el.className = 'globe-label ' + cls;
    el.textContent = text;
    labels.appendChild(el);
    labelTargets.push({ el, p: toVec(lat, lon, 1.02), dx, dy, group });
  };
  mk('Conakry, Guinea', ORIGIN.lat, ORIGIN.lon, 'world', 'is-origin');
  HUBS.filter((h) => h.label).forEach((h) => mk(h.label, h.lat, h.lon, 'world', '', h.dx, h.dy));
  ORIGINS.forEach((o) => mk(o.name, o.lat, o.lon, 'story', 'is-story ' + (o.cls || ''), o.dx, o.dy));

  // Orientation
  const faceLon = (lon) => -(lon + 90) * DEG;
  const HOME = faceLon(56);
  const STORY_Y = faceLon(GUINEA.lon), STORY_X = GUINEA.lat * DEG;
  world.rotation.y = faceLon(20);
  let targetY = HOME, velY = 0, targetX = 0.28, dragging = false, lastX = 0, lastY = 0, idle = 4, story = 0, storyEased = 0;

  const onDown = (e) => { if (story > 0.05) return; dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('dragging'); };
  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    velY = dx * 0.006; targetY += velY;
    targetX = MathUtils.clamp(targetX + dy * 0.004, -0.4, 0.8);
    idle = 0;
  };
  const onUp = () => { dragging = false; canvas.classList.remove('dragging'); };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);

  let baseZ = 4.6;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    baseZ = w < 620 ? 5.0 : w / h < 0.9 ? 5.2 : 4.6;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = true, intro = reduced ? 1 : 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) clock.getDelta(); });

  const clock = new Clock();
  const tmp = new Vector3(), camDir = new Vector3(), basis = new Matrix4(), T = new Vector3(), N = new Vector3(), B = new Vector3(), q = new Quaternion();
  const ease = (x) => x * x * (3 - 2 * x);

  const tick = () => {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    intro = Math.min(1, intro + dt * 0.45);
    const introE = 1 - Math.pow(1 - intro, 3);
    storyEased += (story - storyEased) * Math.min(1, dt * 6);
    const s = ease(MathUtils.clamp(storyEased, 0, 1));

    if (!dragging) {
      idle += dt;
      velY *= 0.94;
      targetY += velY;
      if (idle > 3) {
        const sway = reduced ? 0 : Math.sin(t * 0.12) * 0.32;
        targetY += (HOME + sway - targetY) * Math.min(1, dt * 0.6);
      }
    }
    // shortest path toward the story orientation
    let dy = STORY_Y - targetY; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const wantY = targetY + dy * s;
    const wantX = MathUtils.lerp(targetX, STORY_X, s);
    world.rotation.y += (wantY - world.rotation.y) * 0.08;
    tilt.rotation.x += (wantX - tilt.rotation.x) * 0.08;
    camera.position.z = MathUtils.lerp(baseZ, 1.95, s);
    tilt.scale.setScalar(0.82 + introE * 0.18);

    atmo.material.uniforms.uFade.value = introE * (1 - s);
    dotMat.uniforms.uTime.value = t;
    dotMat.uniforms.uStory.value = s;
    routes.forEach((r) => {
      r.m.uniforms.uTime.value = t;
      r.m.uniforms.uDraw.value = Math.min(1, Math.max(0, (intro - 0.2) * 1.4));
      r.m.uniforms.uFade.value = 1 - s * 0.7;
      const u = (t * r.speed + r.off) % 1;
      r.curve.getPointAt(u, tmp);
      r.curve.getTangentAt(u, T);
      N.copy(tmp).normalize();
      B.crossVectors(T, N).normalize();
      T.crossVectors(N, B).normalize();
      basis.makeBasis(T, N, B);
      q.setFromRotationMatrix(basis);
      r.ship.position.copy(tmp);
      r.ship.quaternion.copy(q);
      r.ship.visible = intro > 0.7 && s < 0.6;
    });
    rings.forEach(({ ring, phase }) => {
      const k = (t * 0.6 + phase) % 1;
      ring.scale.setScalar((1 + k * 2.4) * (1 - s * 0.55));
      ring.material.opacity = (1 - k) * 0.85;
    });
    originMarks.forEach((m) => { m.material.opacity = MathUtils.clamp((s - 0.6) * 3, 0, 1); });

    renderer.render(scene, camera);

    if (labelTargets.length) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const labelScale = Math.min(1, w / 620);
      camera.getWorldDirection(camDir).negate();
      for (const L of labelTargets) {
        tmp.copy(L.p).applyMatrix4(world.matrixWorld);
        const facing = N.copy(tmp).normalize().dot(camDir);
        tmp.project(camera);
        L.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w + L.dx * labelScale}px, ${(-tmp.y * 0.5 + 0.5) * h + L.dy * labelScale}px)`;
        const show = L.group === 'world' ? intro > 0.9 && s < 0.25 : s > 0.8;
        L.el.classList.toggle('hidden', !show || facing < 0.18);
      }
    }
  };
  tick();

  return {
    setStory(p) { story = p; if (p > 0.05) { dragging = false; idle = 4; } },
    ready: true
  };
}

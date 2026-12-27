/* NeuroPrint brain engine
   ------------------------------------------------------------------
   One shared 3D brain used by the viewer, the games and the tours.

   brain_model.glb   the surface (CC BY 4.0, dgallichan)
   brain_regions.txt which region each surface point belongs to.
                     Line 1: one character per vertex = region * 8 + shading (0-7),
                             offset by '#', skipping backslash.
                     Line 2: run lengths of the four separate surfaces:
                             R / L hemisphere, H hindbrain, C corpus callosum.

   Region borders follow the real grooves of this particular brain. The motor and
   somatosensory strips sit either side of its traced central sulcus. They are
   still a teaching approximation, not a clinical atlas.

   Model space: X left (-) to right (+), Y up, Z front (-74) to back (+108).
   ------------------------------------------------------------------ */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

export { THREE };

/* Order matters: the index is what brain_regions.txt stores. */
export const REGIONS = [
  { id: 'deep',          name: 'Deep midline structures', href: null },
  { id: 'prefrontal',    name: 'Prefrontal Cortex',    href: 'prefrontal-cortex.html',    pos: [-42.1, 40, -54.4],  dir: [-0.78, 0.25, -0.62] },
  { id: 'frontal',       name: 'Frontal Lobe',         href: 'frontal-lobe.html',         pos: [-41.5, 64, -14],    dir: [-0.86, 0.45, -0.26] },
  { id: 'motor',         name: 'Motor Cortex',         href: 'motor_cortex.html',         pos: [-47, 72, 14],       dir: [-0.86, 0.5, -0.08] },
  { id: 'somatosensory', name: 'Somatosensory Cortex', href: 'somatosensory_cortex.html', pos: [-52, 64, 22],       dir: [-0.86, 0.48, 0.18] },
  { id: 'parietal',      name: 'Parietal Lobe',        href: 'parietal.html',             pos: [-50, 58, 58],       dir: [-0.82, 0.42, 0.4] },
  { id: 'temporal',      name: 'Temporal Lobe',        href: 'temporal.html',             pos: [-61.7, 2, 8],       dir: [-0.97, -0.02, -0.22] },
  { id: 'occipital',     name: 'Occipital Lobe',       href: 'occipital.html',            pos: [-37, 26, 94],       dir: [-0.66, 0.16, 0.74] },
  { id: 'callosum',      name: 'Corpus Callosum',      href: 'corpus_callosum.html',      pos: [-2, 33, 4],         dir: [-1, 0.06, -0.04], interior: true },
  { id: 'cerebellum',    name: 'Cerebellum',           href: 'cerebellum.html',           pos: [-38, -24, 70],      dir: [-0.72, -0.18, 0.67] },
  { id: 'brainstem',     name: 'Brainstem',            href: 'brainstem.html',            pos: [-8, -30, 24],       dir: [-0.86, -0.38, -0.34] }
];
export const byId = Object.fromEntries(REGIONS.map((r, i) => [r.id, { ...r, index: i }]));

const DRACO = 'https://cdn.jsdelivr.net/npm/three@0.185.1/examples/jsm/libs/draco/gltf/';
const CENTER = new THREE.Vector3(0.4, 23.4, 16.7);
const HOME_DIR = new THREE.Vector3(-0.93, 0.2, -0.31).normalize();
const FIT_RADIUS = 100;
const BASE = new THREE.Color(0xd9beb8);
const DEEP = new THREE.Color(0xb7a9a4);
/* the colours of the printed QR labels and the region card, same as on the homepage and region pages */
const TINT = Object.fromEntries(Object.entries({ prefrontal: 0xa85fd6, frontal: 0xf07f9b, motor: 0xf03a56, somatosensory: 0x3f7df0, parietal: 0x86adfb,
  temporal: 0xe8b02c, occipital: 0x66b045, callosum: 0xdccfae, cerebellum: 0xc95a24, brainstem: 0xb07a26, deep: 0xe8d9c4 }).map(([k, c]) => [k, new THREE.Color(c)]));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function decodeRegions(text, count) {
  const [codes, runs] = text.split('\n');
  if (codes.length !== count) throw new Error(`Region map has ${codes.length} points, model has ${count}`);
  const region = new Uint8Array(count), shade = new Float32Array(count), part = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    let c = codes.charCodeAt(i);
    c -= c > 92 ? 36 : 35;
    region[i] = c >> 3;
    shade[i] = 1 - 0.62 * (c & 7) / 7;
  }
  let at = 0;
  for (const run of runs.trim().split(' ')) {
    const p = 'RLHC'.indexOf(run[0]), n = parseInt(run.slice(1), 16);
    part.fill(p, at, at + n);
    at += n;
  }
  return { region, shade, part };
}

/* The cut face of the hindbrain has no vertices of its own, so decide by position. */
const hindRegionAt = (y, z) => (z < 34 || (z < 38 && y < 4) ? byId.brainstem.index : byId.cerebellum.index);

export async function createBrain(stage, options = {}) {
  const opts = { spin: false, onPick: null, onHover: null, zoom: true, fit: 1, ...options };

  /* ---------- overlay: loading and failure states ---------- */
  stage.classList.add('brain-stage');
  const veil = document.createElement('div');
  veil.className = 'brain-veil';
  veil.innerHTML = '<div>Loading brain model</div><div class="bar"><span></span></div>';
  stage.appendChild(veil);
  const fail = msg => {
    veil.innerHTML = `<div class="brain-fail">${msg}</div>`;
    const err = new Error('brain-unavailable');
    err.handled = true;
    return err;
  };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true });
  } catch (e) {
    throw fail('This browser could not start 3D graphics. You can still use the region buttons below.');
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderer.localClippingEnabled = true;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.insertBefore(renderer.domElement, veil);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, stage.clientWidth / stage.clientHeight, 1, 3000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(CENTER);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.enableZoom = opts.zoom;
  controls.minDistance = 120;
  controls.maxDistance = 900;
  controls.autoRotateSpeed = 0.7;

  /* lights ride with the camera, so whatever you are looking at is always lit */
  scene.add(new THREE.HemisphereLight(0xf3efe8, 0x17130f, 1.1));
  const rig = new THREE.Group();
  const key = new THREE.DirectionalLight(0xffffff, 2.1);  key.position.set(-0.7, 1.0, 1.0);
  const rim = new THREE.DirectionalLight(0xfff4e4, 1.1);  rim.position.set(1.2, 0.2, -0.4);
  rig.add(key, rim, key.target, rim.target);
  camera.add(rig);
  scene.add(camera);

  const fitDistance = () => {
    const v = THREE.MathUtils.degToRad(camera.fov);
    const h = 2 * Math.atan(Math.tan(v / 2) * camera.aspect);
    return opts.fit * FIT_RADIUS / Math.sin(Math.min(v, h) / 2);
  };

  /* ---------- load ---------- */
  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO);
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  const bar = veil.querySelector('.bar span');
  let gltf, text;
  try {
    [gltf, text] = await Promise.all([
      loader.loadAsync('brain_model.glb', x => { if (x.total) bar.style.width = Math.round(100 * x.loaded / x.total) + '%'; }),
      fetch('brain_regions.txt').then(r => { if (!r.ok) throw new Error('brain_regions.txt ' + r.status); return r.text(); })
    ]);
  } catch (e) {
    console.error('Brain model failed to load', e);
    throw fail('The 3D model could not be loaded. Check the connection and reload the page. The region buttons below still work.');
  }
  draco.dispose();

  /* merge the file's arbitrary chunks, in order, so vertex i matches character i */
  gltf.scene.updateMatrixWorld(true);
  const chunks = [];
  gltf.scene.traverse(o => { if (o.isMesh) chunks.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
  const total = chunks.reduce((n, g) => n + g.attributes.position.count, 0);
  const position = new Float32Array(total * 3), normal = new Float32Array(total * 3);
  const faces = [[], [], [], []];
  const { region, shade, part } = decodeRegions(text, total);
  let base = 0;
  for (const g of chunks) {
    position.set(g.attributes.position.array, base * 3);
    normal.set(g.attributes.normal.array, base * 3);
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] + base;
      faces[part[a]].push(a, ix[i + 1] + base, ix[i + 2] + base);
    }
    base += g.attributes.position.count;
    g.dispose();
  }

  const color = new Float32Array(total * 4);
  const aPos = new THREE.BufferAttribute(position, 3);
  const aNor = new THREE.BufferAttribute(normal, 3);
  const aCol = new THREE.BufferAttribute(color, 4);
  aCol.setUsage(THREE.DynamicDrawUsage);

  const midPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1000);  // x > -constant is kept
  const surface = extra => new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.62, metalness: 0, transparent: true, ...extra
  });
  const mats = { cortex: surface({}), left: surface({}), hind: surface({ clippingPlanes: [midPlane] }), callosum: surface({}) };

  const makeGeo = f => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', aPos); g.setAttribute('normal', aNor); g.setAttribute('color', aCol);
    g.setIndex(f);
    g.computeBoundingSphere = () => { g.boundingSphere = new THREE.Sphere(CENTER.clone(), 140); };
    g.computeBoundingSphere();
    return g;
  };
  const brain = new THREE.Group();
  scene.add(brain);
  const partMesh = (f, mat, order) => {
    const m = new THREE.Mesh(makeGeo(f), mat);
    m.frustumCulled = false; m.renderOrder = order;
    brain.add(m);
    return m;
  };
  /* A depth-only copy drawn first keeps the see-through brain from showing its own
     back wall and folds, so it reads as glass instead of a tangle. */
  const depthOnly = (mesh, order) => {
    const m = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }));  // transparent: sorted by renderOrder
    m.frustumCulled = false; m.renderOrder = order; m.visible = false;
    mesh.add(m);
    return m;
  };
  const callosum = partMesh(faces[3], mats.callosum, 6);
  const hind = partMesh(faces[2], mats.hind, 6);
  const right = partMesh(faces[0], mats.cortex, 9);
  const left = partMesh(faces[1], mats.left, 9);
  const shells = [depthOnly(right, 8), depthOnly(left, 8)];

  /* stencil cap: fills the sliced hindbrain so it reads as solid, not hollow */
  for (const [side, op] of [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]]) {
    const m = new THREE.Mesh(hind.geometry, new THREE.MeshBasicMaterial({
      side, clippingPlanes: [midPlane], colorWrite: false, depthWrite: false, depthTest: false,
      stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op
    }));
    m.frustumCulled = false; m.renderOrder = 1;
    brain.add(m);
  }
  const capGeo = new THREE.PlaneGeometry(130, 90, 52, 36).rotateY(-Math.PI / 2).translate(0, -8, 42);
  const capCount = capGeo.attributes.position.count;
  const capRegion = new Uint8Array(capCount), capColor = new Float32Array(capCount * 4);
  for (let i = 0; i < capCount; i++) capRegion[i] = hindRegionAt(capGeo.attributes.position.getY(i), capGeo.attributes.position.getZ(i));
  capGeo.setAttribute('color', new THREE.BufferAttribute(capColor, 4));
  const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, transparent: true,
    stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp
  }));
  cap.renderOrder = 2; cap.visible = false;
  cap.onAfterRender = r => r.clearStencil();
  brain.add(cap);

  /* ---------- colour state ----------
     Every (region, side) pair eases toward a target tint and opacity. */
  const N = REGIONS.length;
  const slot = (r, side) => r * 2 + (side === 'R' ? 1 : 0);
  const cur = [], goal = [];
  for (let r = 0; r < N; r++) for (let s = 0; s < 2; s++) {
    const c = r === 0 ? DEEP : BASE;
    cur.push({ r: c.r, g: c.g, b: c.b, a: 1 });
    goal.push({ r: c.r, g: c.g, b: c.b, a: 1 });
  }
  const vSlot = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const p = part[i];
    vSlot[i] = region[i] * 2 + (p === 0 || (p > 1 && position[i * 3] > 0) ? 1 : 0);
  }
  let settled = false;
  function paint(k) {
    let delta = 0;
    for (let i = 0; i < cur.length; i++) for (const ch of 'rgba') {
      const d = goal[i][ch] - cur[i][ch];
      cur[i][ch] += d * k;
      delta = Math.max(delta, Math.abs(d));
    }
    for (let i = 0, j = 0; i < total; i++, j += 4) {
      const c = cur[vSlot[i]], s = shade[i];
      color[j] = c.r * s; color[j + 1] = c.g * s; color[j + 2] = c.b * s; color[j + 3] = c.a;
    }
    for (let i = 0, j = 0; i < capCount; i++, j += 4) {
      const c = cur[capRegion[i] * 2 + 1];
      capColor[j] = c.r; capColor[j + 1] = c.g; capColor[j + 2] = c.b; capColor[j + 3] = c.a;
    }
    aCol.needsUpdate = true;
    capGeo.attributes.color.needsUpdate = true;
    settled = delta < 0.004;
  }

  /* highlight(['motor', {id:'occipital', side:'L', color:0xd9a441}], {glass:true}) */
  let glassOn = false;
  function highlight(list = [], { glass = false, dim = false } = {}) {
    const items = (Array.isArray(list) ? list : [list]).filter(Boolean).map(x => (typeof x === 'string' ? { id: x } : x));
    glassOn = glass;
    shells.forEach(m => { m.visible = glass; });
    mats.cortex.depthWrite = mats.left.depthWrite = !glass;
    goal.forEach((g, i) => {
      const c = i < 2 ? DEEP : BASE, k = dim && items.length ? 0.62 : 1;
      g.r = c.r * k; g.g = c.g * k; g.b = c.b * k; g.a = glass ? 0.3 : 1;
    });
    for (const it of items) {
      const c = it.color !== undefined ? new THREE.Color(it.color) : TINT[it.id] || TINT.deep;
      for (const s of it.side ? [it.side] : ['L', 'R']) {
        const g = goal[slot(byId[it.id].index, s)];
        g.r = c.r; g.g = c.g; g.b = c.b; g.a = glass ? 0.92 : 1;
      }
    }
    settled = false;
    if (reduceMotion) paint(1);
  }

  /* ---------- opening the model: the left half slides off, like the printed one ---------- */
  let openNow = 0, openGoal = 0;
  function setOpen(v, instant = false) { openGoal = THREE.MathUtils.clamp(v, 0, 1); if (instant || reduceMotion) openNow = openGoal; }
  function applyOpen() {
    const t = openNow;
    left.position.x = -t * 95;
    mats.left.opacity = 1 - THREE.MathUtils.smoothstep(t, 0.55, 0.98);
    left.visible = t < 0.985;
    midPlane.constant = t > 0.02 ? 0.01 : 1000;
    cap.visible = t > 0.02;
  }

  /* ---------- camera moves ---------- */
  let flight = null;
  function flyTo(dir, { zoom = 1, ms = 1100, target = CENTER } = {}) {
    const to = new THREE.Vector3(...(dir.isVector3 ? dir.toArray() : dir)).normalize();
    const from = new THREE.Vector3().subVectors(camera.position, controls.target);
    const d1 = fitDistance() / zoom, t1 = new THREE.Vector3(...(target.isVector3 ? target.toArray() : target));
    if (reduceMotion || ms === 0) {
      controls.target.copy(t1); camera.position.copy(t1).addScaledVector(to, d1); controls.update(); flight = null; return;
    }
    flight = { t: 0, ms, from: new THREE.Spherical().setFromVector3(from), to: new THREE.Spherical().setFromVector3(to), d1, t0: controls.target.clone(), t1 };
    let dt = flight.to.theta - flight.from.theta;
    flight.dTheta = Math.atan2(Math.sin(dt), Math.cos(dt));
  }
  const lookAtRegion = (id, side = 'L', o) => {
    const d = [...byId[id].dir];
    if (side === 'R' && !byId[id].interior) d[0] = -d[0];
    flyTo(d, o);
  };
  controls.addEventListener('start', () => { flight = null; stage.classList.add('grabbing'); api.touched = true; });
  controls.addEventListener('end', () => stage.classList.remove('grabbing'));

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickAt(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const opened = openNow > 0.5;
    const hits = ray.intersectObjects(opened ? [right, hind, callosum] : [left, right, hind, callosum], false);
    for (const h of hits) {
      if (opened && h.object === hind && h.point.x < 0) continue;
      const votes = [region[h.face.a], region[h.face.b], region[h.face.c]];
      const idx = votes[1] === votes[2] ? votes[1] : votes[0];
      const side = h.object === right ? 'R' : h.object === left ? 'L' : h.point.x > 0 ? 'R' : 'L';
      return { ...REGIONS[idx], index: idx, side, point: h.point.clone() };
    }
    return null;
  }
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || !opts.onPick) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), held = performance.now() - down.t;
    down = null;
    if (moved < 7 && held < 700) { const p = pickAt(e.clientX, e.clientY); if (p) opts.onPick(p); }
  });
  let hoverAt = 0;
  if (opts.onHover) {
    renderer.domElement.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || e.buttons) return;
      const now = performance.now();
      if (now - hoverAt < 70) return;
      hoverAt = now;
      opts.onHover(pickAt(e.clientX, e.clientY), e);
    });
    renderer.domElement.addEventListener('pointerleave', () => opts.onHover(null));
  }

  /* ---------- floating labels ---------- */
  const labels = [];
  function addLabel(el, pos, { normal: n = null, interior = false } = {}) {
    el.style.position = 'absolute';
    stage.appendChild(el);
    const l = { el, pos: new THREE.Vector3(...pos), n: n ? new THREE.Vector3(...n).normalize() : null, interior, on: true };
    labels.push(l);
    return l;
  }
  const removeLabel = l => { l.el.remove(); labels.splice(labels.indexOf(l), 1); };
  const _v = new THREE.Vector3();
  function placeLabels() {
    const w = stage.clientWidth, h = stage.clientHeight, vis = [];
    for (const l of labels) {
      let show = l.on && (!l.interior || openNow > 0.6) && !(openNow > 0.3 && !l.interior && l.pos.x < -4);
      if (show && l.n) show = l.n.dot(_v.subVectors(camera.position, l.pos).normalize()) > 0.1;
      if (show) { _v.copy(l.pos).project(camera); show = _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05; }
      l.el.hidden = !show;
      if (show) vis.push({ l, x: (_v.x * 0.5 + 0.5) * w, y: (-_v.y * 0.5 + 0.5) * h, w: l.el.offsetWidth, h: l.el.offsetHeight });
    }
    vis.sort((a, b) => a.y - b.y);
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < vis.length; i++) for (let j = 0; j < i; j++) {
      const a = vis[j], b = vis[i];
      if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 3) b.y = a.y + (a.h + b.h) / 2 + 5;
    }
    for (const v of vis) {
      v.l.el.style.left = Math.min(Math.max(v.x, v.w / 2 + 6), w - v.w / 2 - 6) + 'px';
      v.l.el.style.top = Math.min(Math.max(v.y, v.h / 2 + 6), h - v.h / 2 - 6) + 'px';
    }
  }

  /* ---------- loop ---------- */
  const tickers = new Set();
  let last = performance.now(), running = true, inView = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { inView = e[0].isIntersecting; }).observe(stage);
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(now - last, 60);
    last = now;
    if (!inView || document.hidden) return;
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / flight.ms);
      const k = ease(flight.t), s = new THREE.Spherical(
        THREE.MathUtils.lerp(flight.from.radius, flight.d1, k),
        THREE.MathUtils.lerp(flight.from.phi, flight.to.phi, k),
        flight.from.theta + flight.dTheta * k);
      controls.target.lerpVectors(flight.t0, flight.t1, k);
      camera.position.setFromSpherical(s).add(controls.target);
      if (flight.t === 1) flight = null;
    }
    controls.autoRotate = api.spin && !flight;
    controls.update();
    if (openNow !== openGoal) {
      openNow += (openGoal - openNow) * Math.min(1, dt / 160);
      if (Math.abs(openGoal - openNow) < 0.002) openNow = openGoal;
    }
    applyOpen();
    if (!settled) paint(1 - Math.exp(-dt / 110));
    tickers.forEach(f => f(dt, now));
    placeLabels();
    renderer.render(scene, camera);
  }

  new ResizeObserver(() => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const ratio = camera.position.distanceTo(controls.target) / fitDistance();
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    const d = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(d, fitDistance() * ratio);
  }).observe(stage);

  const api = {
    spin: opts.spin && !reduceMotion, touched: false, reduceMotion,
    scene, camera, controls, stage, tickers, REGIONS, byId,
    highlight, setOpen, flyTo, lookAtRegion, pickAt, addLabel, removeLabel,
    get open() { return openGoal > 0.5; },
    home(o) { flyTo(HOME_DIR, o); },
    dispose() { running = false; renderer.dispose(); }
  };
  camera.position.copy(CENTER).addScaledVector(HOME_DIR, fitDistance());
  controls.update();
  paint(1);
  requestAnimationFrame(frame);
  veil.remove();
  return api;
}

/* The same choice as tapping the brain, for keyboards, screen readers,
   small screens and browsers without 3D. */
export function regionButtons(container, onChoose, { sides = false } = {}) {
  container.classList.add('region-buttons');
  container.setAttribute('role', 'group');
  if (!container.hasAttribute('aria-label')) container.setAttribute('aria-label', 'Choose a region by name');
  container.innerHTML = '';
  for (const r of REGIONS.slice(1)) {
    const paired = sides && !['callosum', 'brainstem'].includes(r.id);
    for (const s of paired ? ['L', 'R'] : [null]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.region = r.id;
      b.textContent = (s === 'L' ? 'Left ' : s === 'R' ? 'Right ' : '') + (s ? r.name.toLowerCase() : r.name);
      b.addEventListener('click', () => onChoose({ ...r, side: s || 'L' }));
      container.appendChild(b);
    }
  }
}

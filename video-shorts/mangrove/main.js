// Kok Bisa? #16 — Pak Latif dan mangrove Delta Mahakam (3D illustrated, vertical 1080×1920)
// Post (tilt-shift DOF + grade) and sky are adapted from the Lemo-Opuscar tilt-shift demo (MIT).
// The world (a generic river delta with shrimp ponds and mangroves), the cutaway, the story and the timeline are this film's own.
// Pak Latif is an illustrative character (tokoh ilustrasi); the facts are sourced (see FACTS.md).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from './post.js';
import { clamp, seg, lerp, ss, eio, hash, mulberry } from '/core/lib.js';
import { GB } from './geo.js';
import { makeSky } from './sky.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
await document.fonts.load('800 80px Overpass'); await document.fonts.load('600 40px Overpass'); await document.fonts.load('600 40px "Overpass Mono"');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = !QS.has('noshadow'); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 20000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: +(QS.get('ssaa') || 2), ao: QS.has('ao'), aoAmt: .6 });
post.bloom.strength = .15; post.bloom.threshold = 1.1; post.bloom.radius = .5;
const sky = makeSky(scene, renderer);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ================================================================ timeline: narration line starts drive everything
const LINES = [
  'Kok bisa pohon menyelamatkan tambak udang?',
  'Ini Pak Latif, petambak di Delta Mahakam, Kalimantan Timur.',
  'Dulu, delta ini hampir seluruhnya hutan mangrove.',
  'Sejak tahun 80-an, mangrove ditebang dan diganti tambak. Menurut pengamatan satelit, sekitar 55% hilang sampai tahun 2020.',
  'Tanpa mangrove, pantai dan tanggul tambak lebih mudah terkikis ombak.',
  'Pak Latif lalu menanam mangrove di pinggir tambaknya. Banyak yang heran: kok malah tanam pohon?',
  'Ternyata, rahasianya ada di akar.',
  'Akar mangrove seperti jaring. Arus jadi lambat, lumpur mengendap, dan ombak teredam.',
  'Di sela akarnya, anak ikan, udang, dan kepiting berlindung.',
  'Bijinya juga unik: sudah mulai tumbuh saat masih menggantung di pohon induknya.',
  'Indonesia punya mangrove terluas di dunia, sekitar 3,4 juta hektare.',
  'Kini, para petambak di Delta Mahakam mulai menanam mangrove lagi.',
  'Jadi, kok bisa pohon menyelamatkan tambak? Karena akarnya bekerja tanpa henti. Pernah lihat hutan mangrove? Tulis di komentar, dan subscribe Kok Bisa Kaltim!',
];
const SPOKEN_WORDS = [6, 9, 7, 25, 10, 15, 5, 12, 9, 12, 12, 10, 23];
let LS = [], LE = [], END = 0;
{ let t = 0; for (const n of SPOKEN_WORDS) { LS.push(+t.toFixed(2)); t += n / 2.45; LE.push(+t.toFixed(2)); t += .45; } END = t + 1.0; }
try { const r = await fetch('voice.json'); if (r.ok) { const v = await r.json(); LS = v.ls; LE = v.le; END = v.end; } } catch (e) { }
const L = i => LS[i], LEND = i => LE[i];
const STEP_HZ = 8;
const stepT = t => Math.floor(t * STEP_HZ + 1e-6) / STEP_HZ;
// story state
const inLapse = t => (t >= L(3) && t < L(4)) || (t >= L(11) && t < L(12));
const conv = t => t < L(2) ? 1 : t < L(3) + .3 ? 0 : t < L(4) ? ss(seg(stepT(t), L(3) + .3, LEND(3) - .6)) : (t >= L(10) && t < L(11)) ? 0 : 1;   // ponds replace the forest
const beltLatif = t => t < L(2) ? 1 : t < L(5) ? 0 : t < L(11) ? .16 : t < L(12) ? lerp(.16, 1, ss(seg(stepT(t), L(11) + .2, LEND(11)))) : 1;
const beltOthers = t => t < L(2) ? 1 : t < L(11) ? 0 : t < L(12) ? ss(seg(stepT(t), L(11) + .4, LEND(11))) : 1;
const erosion = t => t < L(4) ? 0 : t < L(5) ? ss(seg(t, L(4) + 1.0, LEND(4) - .2)) : t < L(11) ? 1 : 0;
const tide = t => (t >= L(4) && t < L(5)) ? lerp(.05, .95, ss(seg(t, L(4), L(4) + 1.2))) : .05;
const plantK = t => seg(t, L(5) + .4, LEND(5) - 1.2);           // how much of the sapling row is in

// ================================================================ the delta: mud land, channels, the sea to the north (−z)
const coastZ = x => -40 + 16 * Math.sin(x / 95 + .3) + 7 * Math.sin(x / 31 + 1);
const CH = [z => 185 + 28 * Math.sin(z / 85), z => -250 + 36 * Math.sin(z / 120 + 2)];   // two channels, x(z)
const inChannel = (x, z, pad = 0) => CH.some(f => Math.abs(x - f(z)) < 13 + pad);
const groundY = (x, z) => {
  const d = z - coastZ(x);
  let y = lerp(-1.6, .5, ss(clamp((d + 14) / 24)));
  for (const f of CH) { const dx = Math.abs(x - f(z)); if (z > coastZ(x) - 20) y = Math.min(y, lerp(-1.4, .5, ss(clamp((dx - 9) / 10)))); }
  return y;
};
{
  const g = new THREE.PlaneGeometry(2600, 2000, 260, 200).rotateX(-Math.PI / 2).translate(0, 0, 500);
  const pa = g.attributes.position, col = [];
  const cM = new THREE.Color('#6d5b42'), cW = new THREE.Color('#4a3f31'), cG = new THREE.Color('#5d6a3c');
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i), y = groundY(x, z); pa.setY(i, y);
    const n = hash(Math.floor(x / 7) * 7.1 + Math.floor(z / 7) * 13.3);
    const c = cM.clone().lerp(cW, clamp((.5 - y) / 1.2)).lerp(cG, y > .45 ? .25 * n : 0);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.receiveShadow = true; scene.add(m);
}
const SEA = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3f7f86', roughness: .14, metalness: .18 }));
SEA.receiveShadow = true; scene.add(SEA);

// grow material: vertices carry bt = (start, duration, baseY); hidden before start, rise from baseY
const GROWU = { value: 0 };
function growMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.r ?? .9, metalness: o.m ?? 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uGrow = GROWU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bt; uniform float uGrow; varying float vK;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat kk = bt.y > 0. ? clamp((uGrow - bt.x) / bt.y, 0., 1.) : 1.; vK = bt.y > 0. ? step(bt.x, uGrow) : 1.; transformed.y = mix(bt.z, transformed.y, kk);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vK < .5) discard;');
  };
  return m;
}

// ================================================================ ponds (tambak) on a grid; about 60 % of the cells are converted, in a random order
const PX = 46, PZ = 36, DYKE = 2.2, DY = 1.6;
const CELLS = [];
{
  const R = mulberry(1989);
  for (let i = -16; i <= 16; i++) for (let j = 0; j <= 22; j++) {
    const cx = i * PX, cz = 8 + j * PZ, x0 = cx - PX / 2, x1 = cx + PX / 2, z0 = cz - PZ / 2, z1 = cz + PZ / 2;
    let ok = true;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [cx, z0]]) if (z < coastZ(x) + 12 || inChannel(x, z, 8)) ok = false;
    if (!ok) continue;
    const latif = i === 0 && j === 0;
    if (!latif && R() > .62) continue;
    CELLS.push({ i, j, cx, cz, x0, x1, z0, z1, latif, t0: latif ? .08 : .04 + R() * .9, belt: !latif && R() < .45 && j < 6 });
  }
}
const LAT = CELLS.find(c => c.latif);
const pondGB = new GB(), waterGB = new GB();
const CHUNKS = [];
for (const c of CELLS) {
  const { x0, x1, z0, z1, t0 } = c, h = DYKE / 2;
  pondGB.BT = waterGB.BT = [t0, .03, .3];
  const dyk = (a0, a1, b0, b1) => pondGB.box(a0, a1, -.3, DY, b0, b1, '#8f7853', '#b39a6e');
  if (c.latif) {   // Pak Latif's seaward dyke is built as loose chunks so the waves can take it apart
    for (let k = 0; k < 10; k++) {
      const a = x0 - h + k * (x1 - x0 + DYKE) / 10, b = a + (x1 - x0 + DYKE) / 10;
      const m = new THREE.Mesh(new THREE.BoxGeometry(b - a - .04, DY + .3, DYKE).translate(0, (DY + .3) / 2 - .3, 0), new THREE.MeshStandardMaterial({ color: '#8a7352', roughness: .95 }));
      m.position.set((a + b) / 2, 0, z0); m.castShadow = m.receiveShadow = true; scene.add(m); CHUNKS.push({ m, k, x: (a + b) / 2 });
    }
  } else dyk(x0 - h, x1 + h, z0 - h, z0 + h);
  dyk(x0 - h, x1 + h, z1 - h, z1 + h); dyk(x0 - h, x0 + h, z0 + h, z1 - h); dyk(x1 - h, x1 + h, z0 + h, z1 - h);
  waterGB.flat(x0 + h, x1 - h, z0 + h, z1 - h, 1.0, '#7f9a62');
  // a little hut and a paddle wheel on some ponds
  if (c.latif || hash(c.i * 3.1 + c.j * 7.7) > .7) {
    const hx = x1 - 5, hz = z1 - 1;
    pondGB.box(hx - 2, hx + 2, DY, DY + 2.2, hz - 1.6, hz + 1.6, '#a77a4b', '#a77a4b');
    pondGB.gable(hx - 2.3, hx + 2.3, hz - 1.9, hz + 1.9, DY + 2.2, 1.3, '#8b4a32', '#a77a4b', true);
  }
}
const PONDS = new THREE.Mesh(pondGB.build(), growMat()); PONDS.castShadow = PONDS.receiveShadow = true; scene.add(PONDS);
const PWATER = new THREE.Mesh(waterGB.build(), growMat({ r: .12, m: .2 })); PWATER.receiveShadow = true; scene.add(PWATER);

// ================================================================ the mangrove tree: prop roots + trunk + rounded crown (instanced)
const MG = (() => {
  const wood = [], R = mulberry(7);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + .3, r = 1.5 + R() * .7, y0 = 1.1 + (k % 3) * .25;
    const c = new THREE.QuadraticBezierCurve3(V(Math.cos(a) * .1, y0, Math.sin(a) * .1), V(Math.cos(a) * r * .75, y0 + .55, Math.sin(a) * r * .75), V(Math.cos(a) * r, -.4, Math.sin(a) * r));
    wood.push(new THREE.TubeGeometry(c, 10, .055, 5).toNonIndexed());
  }
  wood.push(new THREE.CylinderGeometry(.1, .16, 3.4, 7).translate(0, 1.0 + 1.7, 0).toNonIndexed());
  for (const [a, l] of [[.7, 1.4], [2.6, 1.2], [4.4, 1.3]]) { const c = new THREE.QuadraticBezierCurve3(V(0, 3.3, 0), V(Math.cos(a) * l * .5, 3.9, Math.sin(a) * l * .5), V(Math.cos(a) * l, 4.3, Math.sin(a) * l)); wood.push(new THREE.TubeGeometry(c, 5, .06, 4).toNonIndexed()); }
  for (const g of wood) g.deleteAttribute('uv');
  const crown = [[0, 4.9, 0, 1.9], [-1.1, 4.5, .5, 1.35], [1.1, 4.6, -.4, 1.45], [.2, 4.4, 1.1, 1.2], [-.3, 4.5, -1.1, 1.25]].map(([x, y, z, r]) => { const g = new THREE.IcosahedronGeometry(r, 1).scale(1, .72, 1).translate(x, y, z); g.deleteAttribute('uv'); return g.toNonIndexed(); });
  return { wood: mergeGeometries(wood), crown: mergeGeometries(crown) };
})();
const MAXT = 60000;
const woodI = new THREE.InstancedMesh(MG.wood, new THREE.MeshStandardMaterial({ color: '#6e4b38', roughness: .85 }), MAXT);
const crownI = new THREE.InstancedMesh(MG.crown, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), MAXT);
for (const o of [woodI, crownI]) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
const lowI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.3, 0).scale(1, .75, 1).translate(0, 4.7, 0), new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), MAXT); lowI.castShadow = true; lowI.receiveShadow = true; lowI.frustumCulled = false; scene.add(lowI);
const GC = ['#2d6a33', '#3b7c37', '#2a5e2f', '#4a8a3c', '#356f3e', '#2f7346'].map(c => new THREE.Color(c));
// the forest: on all land except the channels; a tree inside (or just seaward of) a converted cell is cut when that cell is dug
const FOREST = [];
{
  const R = mulberry(77);
  for (let x = -1100; x < 1100; x += 6.2) for (let z = -80; z < 1250; z += 6.2) {
    const px = x + (R() - .5) * 4.5, pz = z + (R() - .5) * 4.5, y = groundY(px, pz);
    if (y < -.3 || inChannel(px, pz, -2)) continue;
    let cut = 9;
    for (const c of CELLS) if (px > c.x0 - 3 && px < c.x1 + 3 && pz > c.z0 - (c.j === 0 ? 40 : 3) && pz < c.z1 + 3) { cut = c.t0; break; }
    FOREST.push({ x: px, z: pz, y, s: .8 + R() * .5, r: R() * 6.28, c: R(), cut });
  }
}
// the belts: saplings planted along the seaward side and the flanks of the ponds
const BELT = [];
{
  const R = mulberry(31);
  for (const c of CELLS) {
    if (!c.latif && !c.belt) continue;
    const rows = c.latif ? 4 : 1, sp = c.latif ? 2.6 : 4;
    for (let r = 0; r < rows; r++) for (let x = c.x0 - 2; x <= c.x1 + 2; x += sp) {
      const z = c.z0 - 4.5 - r * 3 - (R() - .5), px = x + (R() - .5) * .8;
      BELT.push({ x: px, z, y: groundY(px, z), s: .8 + R() * .35, r: R() * 6.28, c: R(), latif: c.latif, ord: c.latif ? (r * 100 + (x - c.x0)) : 0 });
    }
    if (c.latif) for (const sx of [c.x0 - 4.5, c.x1 + 4.5]) for (let z = c.z0; z < c.z1; z += 3) BELT.push({ x: sx, z, y: groundY(sx, z), s: .8 + R() * .3, r: R() * 6.28, c: R(), latif: true, ord: 500 + z });
  }
  const lb = BELT.filter(b => b.latif).sort((a, b) => a.ord - b.ord); lb.forEach((b, i) => b.k = i / lb.length);
}
const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = V(1, 1, 1), pv = V(0, 0, 0), YA = V(0, 1, 0);
const EXTRA = [];   // trees placed in the cutaway / seed scenes
function treesUpdate(t, C) {
  let n = 0, nl = 0; const far = C.pos.y > 160; const cv = conv(t), bl = beltLatif(t), bo = beltOthers(t), pk = plantK(t), win = C.win;
  const put = (T, s) => { qq.setFromAxisAngle(YA, T.r); sv.setScalar(s); pv.set(T.x, T.y, T.z); m4.compose(pv, qq, sv); woodI.setMatrixAt(n, m4); crownI.setMatrixAt(n, m4); crownI.setColorAt(n, GC[Math.floor(T.c * GC.length)]); n++; };
  if (C.world === 'delta') {
    for (const T of FOREST) { if (cv > T.cut && T.cut < 9) continue; if (Math.abs(T.x - C.look.x) > win || Math.abs(T.z - C.look.z) > win) continue; if (n >= MAXT - 400) break; if (far) { qq.setFromAxisAngle(YA, T.r); sv.setScalar(T.s); pv.set(T.x, T.y, T.z); m4.compose(pv, qq, sv); lowI.setMatrixAt(nl, m4); lowI.setColorAt(nl, GC[Math.floor(T.c * GC.length)]); nl++; } else put(T, T.s); }
    for (const T of BELT) {
      let g = T.latif ? bl : bo; if (g <= 0) continue;
      if (T.latif && t >= L(5) && t < L(11) && T.k > pk) continue;
      put(T, T.s * g);
    }
  }
  for (const T of EXTRA) if (T.world === C.world) put(T, T.s);
  lowI.count = nl; lowI.instanceMatrix.needsUpdate = true; if (lowI.instanceColor) lowI.instanceColor.needsUpdate = true;
  woodI.count = crownI.count = n; woodI.instanceMatrix.needsUpdate = crownI.instanceMatrix.needsUpdate = true; if (crownI.instanceColor) crownI.instanceColor.needsUpdate = true;
}

// ================================================================ people: Pak Latif (shirt + caping) and neighbours
function person(shirt, hat = true, pants = '#3b3a40') {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .8 });
  const hip = new THREE.Group(); hip.position.y = .9; g.add(hip);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.09, .62, 2, 6).translate(0, -.42, 0), M(pants)); leg.position.x = s * .11; hip.add(leg); }
  const torso = new THREE.Group(); hip.add(torso);
  torso.add(new THREE.Mesh(new THREE.CapsuleGeometry(.2, .42, 3, 8).translate(0, .36, 0), M(shirt)));
  const head = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10).translate(0, .82, 0), M('#9a6a46')); torso.add(head);
  if (hat) torso.add(new THREE.Mesh(new THREE.ConeGeometry(.36, .2, 18).translate(0, 1.0, 0), M('#d8b66e')));
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .25, .58, 0); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.065, .46, 2, 6).translate(0, -.28, 0), M(shirt)); a.add(arm); torso.add(a); arms.push(a); }
  const prop = new THREE.Mesh(new THREE.CylinderGeometry(.018, .028, .5, 6).translate(0, -.6, 0), M('#5f7a3a')); arms[1].add(prop); prop.visible = false;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g);
  return { g, hip, torso, arms, prop };
}
const LATIF = person('#2f6f9a');
const NEIGH = [person('#b2473a', true, '#4a4038'), person('#e2b13c', false, '#2e3a4a')];
const PLANTERS = [person('#3f8f5a'), person('#c9763a'), person('#7a4a8c', false), person('#2f6f9a', false), person('#d0c9b8')];
function poseStand(P, x, y, z, yaw, t, ph = 0) { P.g.visible = true; P.g.position.set(x, y, z); P.g.rotation.y = yaw; P.torso.rotation.x = .03 * Math.sin(t * 1.3 + ph); P.arms[0].rotation.x = P.arms[1].rotation.x = .05 * Math.sin(t * 1.7 + ph); P.hip.position.y = .9; P.prop.visible = false; }
function poseBend(P, x, y, z, yaw, k, carry = true) { P.g.visible = true; P.g.position.set(x, y, z); P.g.rotation.y = yaw; P.torso.rotation.x = .95 * k; P.hip.position.y = .9 - .25 * k; P.arms[0].rotation.x = -.4 * k; P.arms[1].rotation.x = -1.0 * k; P.prop.visible = carry; }

// ================================================================ waves: foam strips running to the shore
const FOAM = (() => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .04, .5), new THREE.MeshStandardMaterial({ color: '#f2f4ef', roughness: .6, transparent: true, opacity: .85 }), 500);
  m.frustumCulled = false; m.count = 0; scene.add(m); return m;
})();
function foamUpdate(t, C) {
  FOAM.count = 0; if (C.world !== 'delta') return;
  const ti = tide(t), shield = beltLatif(t) > .5 ? 1 : 0;
  for (let i = 0; i < 160; i++) {
    const x = C.look.x + (hash(i * 3.7) - .5) * 220, ph = (t * .22 + hash(i * 9.1)) % 1;
    const zc = coastZ(x), zEnd = Math.abs(x - LAT.cx) < 30 ? (shield ? LAT.z0 - 16 : (ti > .3 ? LAT.z0 - 1.5 : zc + 2)) : zc + 1;
    const z = lerp(zEnd - 70, zEnd, ph), a = Math.sin(ph * Math.PI);
    if (a < .05) continue;
    qq.identity(); sv.set(6 + 8 * hash(i), 1, 1); pv.set(x, ti + .02, z); m4.compose(pv, qq, sv); FOAM.setMatrixAt(FOAM.count++, m4);
  }
  if (ti > .3) for (let i = 0; i < 40; i++) {
    const x = LAT.cx + (hash(i * 5.3) - .5) * 60, ph = (t * .35 + hash(i * 2.1)) % 1, z = lerp(LAT.z0 - 45, LAT.z0 - 1.6, ph), a = Math.sin(ph * Math.PI);
    if (a < .05) continue; qq.identity(); sv.set(5 + 6 * hash(i * 7), 1, 1.4); pv.set(x, ti + .02, z); m4.compose(pv, qq, sv); FOAM.setMatrixAt(FOAM.count++, m4);
  }
  FOAM.instanceMatrix.needsUpdate = true;
}

// ================================================================ the cutaway (a slice through the shore at X0): water, mud, roots, current, sediment, young animals
const X0 = 6000, WS = 2.6, CW0 = -14, CW1 = 18;
const CUT = new THREE.Group(); CUT.position.set(X0, 0, 0); scene.add(CUT);
const CUTU = { sed: 0 };
{
  const mud = new THREE.Mesh(new THREE.BoxGeometry(CW1 - CW0, 14, 9).translate((CW0 + CW1) / 2, -7, -4.5), new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: 1 }));
  const band = new THREE.Mesh(new THREE.BoxGeometry(CW1 - CW0, .5, 9.02).translate((CW0 + CW1) / 2, -.9, -4.5), new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 1 }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, WS, -200), new THREE.MeshStandardMaterial({ color: '#3f7f86', roughness: .14, metalness: .18 }));
  const land = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 60).translate(CW1 + 20, WS - .2, -30), new THREE.MeshStandardMaterial({ color: '#5d5a3a', roughness: 1 }));
  for (const m of [mud, band, back, land]) { m.receiveShadow = true; CUT.add(m); }
  CUTU.newMud = new THREE.Mesh(new THREE.BoxGeometry(CW1 - 1, 1, 9).translate((CW1 + 1) / 2, .5, -4.5), new THREE.MeshStandardMaterial({ color: '#8a7253', roughness: 1 }));
  CUT.add(CUTU.newMud);
  CUTU.water = new THREE.Mesh(new THREE.BoxGeometry(CW1 - CW0, 1, 9).translate((CW0 + CW1) / 2, .5, -4.5), new THREE.MeshPhysicalMaterial({ color: '#3f9a98', roughness: .1, transparent: true, opacity: .26, depthWrite: false }));
  CUTU.water.renderOrder = 3; CUT.add(CUTU.water);
  const sg = new THREE.PlaneGeometry(CW1 - CW0, 9, 96, 6).rotateX(-Math.PI / 2).translate((CW0 + CW1) / 2, WS, -4.5);
  CUTU.surf = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#5fb0ae', roughness: .1, metalness: .1, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false })); CUTU.surf.renderOrder = 4; CUT.add(CUTU.surf);
  CUTU.surfBase = sg.attributes.position.array.slice();
}
for (const [x, z, s, r] of [[5, -5, 1.25, .3], [10.5, -3.2, 1.35, 1.9], [15.5, -5.5, 1.2, 4], [7.5, -7.5, 1.1, 2.6], [13, -7.8, 1.15, 5.2]]) EXTRA.push({ world: 'cut', x: X0 + x, y: 0, z, s, r, c: hash(x) });
const grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshStandardMaterial({ color: '#b49468', roughness: 1 }), 400); grains.frustumCulled = false; CUT.add(grains);
const fishI = new THREE.InstancedMesh(mergeGeometries([new THREE.SphereGeometry(.16, 10, 8).scale(1.6, .7, .45).toNonIndexed(), new THREE.ConeGeometry(.12, .2, 4).rotateZ(Math.PI / 2).translate(-.33, 0, 0).toNonIndexed()].map(g => { g.deleteAttribute('uv'); return g; })), new THREE.MeshStandardMaterial({ roughness: .35, metalness: .3 }), 40);
const shrimpI = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.045, .22, 2, 6).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e89a8a', roughness: .5 }), 30);
const crabI = new THREE.InstancedMesh(mergeGeometries([new THREE.SphereGeometry(.16, 10, 6).scale(1.3, .5, 1).toNonIndexed(), ...[-1, 1].flatMap(s => [-.1, .02, .14].map(o => new THREE.BoxGeometry(.03, .03, .22).rotateY(s * .9).translate(s * .2, -.04, o).toNonIndexed())), ...[-1, 1].map(s => new THREE.SphereGeometry(.07, 6, 5).translate(s * .22, .02, .2).toNonIndexed())].map(g => { g.deleteAttribute('uv'); return g; })), new THREE.MeshStandardMaterial({ color: '#d0602c', roughness: .5 }), 20);
for (const m of [fishI, shrimpI, crabI]) { m.frustumCulled = false; m.count = 0; m.castShadow = true; CUT.add(m); }
const FISHC = ['#c9d2d6', '#e3c75a', '#9fb4bf', '#d6dde0'].map(c => new THREE.Color(c));
const mudTop = x => x > 1 ? .7 * CUTU.sed * ss(clamp((x - 1) / 3)) : 0;
function cutUpdate(t, C) {
  CUT.visible = C.world === 'cut'; if (!CUT.visible) return;
  CUTU.sed = ss(seg(t, L(7) + 1.8, LEND(7)));
  CUTU.newMud.scale.y = Math.max(.001, .7 * CUTU.sed); CUTU.newMud.visible = CUTU.sed > .01;
  CUTU.water.scale.y = WS; CUTU.water.position.y = 0;
  // the surface: high waves on the open side, small behind the roots
  const p = CUTU.surf.geometry.attributes.position, B = CUTU.surfBase;
  for (let i = 0; i < p.count; i++) { const x = B[i * 3], amp = lerp(.42, .06, ss(clamp((x - 0) / 8))); p.setY(i, WS + amp * Math.sin(x * .9 - t * 3.2)); }
  p.needsUpdate = true; CUTU.surf.geometry.computeVertexNormals();
  // sediment grains: fast in the open water, slow among the roots, sinking and settling there
  grains.count = 0;
  for (let i = 0; i < 360; i++) {
    const ph = (t * .09 + hash(i * 1.7)) % 1, y0 = .3 + hash(i * 2.9) * (WS - .5), z = -1 - hash(i * 5.3) * 7;
    let x, y; const xs = CW0 + ph * 60;
    if (xs < 1) { x = xs; y = y0 - .04 * (x - CW0); }
    else { const d = (xs - 1) / 7; x = 1 + 6 * (1 - Math.exp(-d)); y = Math.max(mudTop(x) + .05, y0 - .04 * (1 - CW0) - 1.3 * d); }
    if (x > CW1 - .5) continue;
    pv.set(x, Math.max(y, .05), z); qq.identity(); sv.setScalar(1); m4.compose(pv, qq, sv); grains.setMatrixAt(grains.count++, m4);
  }
  grains.instanceMatrix.needsUpdate = true;
  // young animals sheltering in the roots
  const k = seg(t, L(8) - .1, L(8) + .6); fishI.count = shrimpI.count = crabI.count = 0;
  if (k > 0) {
    for (let i = 0; i < 16; i++) { const a = t * (.5 + hash(i) * .4) + hash(i * 3) * 6.28, cx = 9 + hash(i * 7) * 6, x = cx + Math.cos(a) * 2.6, y = .7 + hash(i * 11) * 1.4 + .15 * Math.sin(t * 2 + i), z = -2 - hash(i * 13) * 5;
      qq.setFromAxisAngle(YA, -a - Math.PI / 2 * (Math.sin(a) > 0 ? 1 : -1) * 0 - (Math.sin(a) > 0 ? Math.PI : 0)); sv.setScalar(k * (.8 + hash(i * 5) * .5)); pv.set(x, y, z); m4.compose(pv, qq, sv); fishI.setMatrixAt(fishI.count, m4); fishI.setColorAt(fishI.count++, FISHC[i % 4]); }
    for (let i = 0; i < 12; i++) { const x = 6 + hash(i * 17) * 10, y = mudTop(x) + .25 + hash(i * 19) * .6 + .06 * Math.sin(t * 3 + i), z = -1.5 - hash(i * 23) * 6; qq.setFromAxisAngle(YA, hash(i) * 6); sv.setScalar(k); pv.set(x + .2 * Math.sin(t * .8 + i), y, z); m4.compose(pv, qq, sv); shrimpI.setMatrixAt(shrimpI.count++, m4); }
    for (let i = 0; i < 7; i++) { const x = 5 + hash(i * 29) * 11 + .5 * Math.sin(t * .9 + i * 2), z = -1.2 - hash(i * 31) * 6.5; qq.setFromAxisAngle(YA, hash(i * 3) * .6); sv.setScalar(k); pv.set(x, mudTop(x) + .07, z); m4.compose(pv, qq, sv); crabI.setMatrixAt(crabI.count++, m4); }
    for (const m of [fishI, shrimpI, crabI]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}

// ================================================================ the seed scene (at X1): a branch with hanging propagules; one drops into the mud and sprouts
const X1 = -6000;
const SEED = new THREE.Group(); SEED.position.set(X1, .3, 0); scene.add(SEED);
const PROPS = [];
{
  const mud = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5b4a36', roughness: .9 })); mud.receiveShadow = true; SEED.add(mud);
  const pud = new THREE.Mesh(new THREE.CircleGeometry(3, 32).scale(1.6, 1, 1).rotateX(-Math.PI / 2).translate(2.5, .01, -2), new THREE.MeshStandardMaterial({ color: '#4f7f80', roughness: .08, metalness: .2 })); SEED.add(pud);
  const br = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, 4.2, 8).rotateZ(Math.PI / 2 - .12).translate(0, 3.4, 0), new THREE.MeshStandardMaterial({ color: '#6e4b38', roughness: .85 })); br.castShadow = true; SEED.add(br);
  const leafG = new THREE.SphereGeometry(.16, 8, 6).scale(1, .18, .45);
  const leafM = new THREE.MeshStandardMaterial({ color: '#3d7a3a', roughness: .5 });
  const R = mulberry(5);
  for (let i = 0; i < 26; i++) { const x = -2 + R() * 4, l = new THREE.Mesh(leafG, leafM); l.position.set(x, 3.4 + x * .06 + .1 + R() * .15, (R() - .5) * .5); l.rotation.set(R() * .6, R() * 6.28, R() * .8 - .4); l.castShadow = true; SEED.add(l); }
  for (let i = 0; i < 6; i++) {
    const x = -1.2 + i * .45 + (R() - .5) * .1, len = .5 + R() * .15, g = new THREE.Group();
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(.02, .035, len, 8).translate(0, -len / 2 - .06, 0), new THREE.MeshStandardMaterial({ color: i % 2 ? '#6f8a3c' : '#5e7a36', roughness: .6 }));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.05, .09, 6).rotateX(Math.PI).translate(0, -.02, 0), new THREE.MeshStandardMaterial({ color: '#8a6a3a', roughness: .7 }));
    g.add(pod, cap); g.position.set(x, 3.4 + x * .06 - .06, (R() - .5) * .2); pod.castShadow = true; SEED.add(g); PROPS.push({ g, len, x, y: g.position.y, z: g.position.z });
  }
  const sprout = new THREE.Group(); for (const s of [-1, 1]) { const l = new THREE.Mesh(leafG, leafM); l.position.set(s * .1, .02, 0); l.rotation.z = s * .5; l.scale.setScalar(.6); sprout.add(l); }
  PROPS.sprout = sprout; SEED.add(sprout);
}
EXTRA.push({ world: 'seed', x: X1 + 6, y: .3, z: -9, s: 1.6, r: 1, c: .2 }, { world: 'seed', x: X1 - 7, y: .3, z: -12, s: 1.7, r: 3, c: .6 }, { world: 'seed', x: X1 + 1, y: .3, z: -16, s: 1.8, r: 5, c: .9 });
const DROP = 3;   // the index of the propagule that falls
function seedUpdate(t, C) {
  SEED.visible = C.world === 'seed'; if (!SEED.visible) return;
  const t0 = L(9) + 2.6, k = clamp((t - t0) / .7);
  PROPS.forEach((P, i) => { P.g.rotation.z = .05 * Math.sin(t * 1.4 + i); P.g.rotation.x = .04 * Math.sin(t * 1.1 + i * 2); });
  const P = PROPS[DROP], fall = k * k;
  if (t > t0) { P.g.position.y = lerp(P.y, P.len + .0, fall); P.g.rotation.z = 0; P.g.rotation.x = 0; }
  else P.g.position.y = P.y;
  const sp = seg(t, t0 + 1.0, t0 + 2.2); PROPS.sprout.visible = sp > 0; PROPS.sprout.position.set(P.x, P.len + .02, P.z); PROPS.sprout.scale.setScalar(Math.max(.001, sp));
  // the planted propagule: its tip in the mud (y = 0), standing upright
  if (k >= 1) P.g.position.y = P.len + .02 - .12;
}

function latifPlant(t) {
  const lb = BELT.filter(b => b.latif && b.k <= plantK(t)), last = lb[lb.length - 1] || BELT.find(b => b.latif);
  return last;
}
// ================================================================ cameras
const BAND = (y, w, amp = 26, mix = .55) => ({ y, w, amp, mix, tilt: 0, pow: 1.2 });
const orbit = (look, dist, pitchDeg, yawDeg) => { const p = pitchDeg * Math.PI / 180, y = yawDeg * Math.PI / 180; return look.clone().add(V(Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist)); };
const LATIF_AT = () => V(LAT.cx + 6, DY, LAT.z0);
const OPEN = { look: V(2, .6, -4), dist: 76, pitch: 34, yaw: -12 };
function cam(t) {
  let look, pos, fov = 30, band = BAND(.5, .08), world = 'delta', shot = '', aper = 9, win = 260;
  const u = i => seg(t, L(i), i + 1 < LS.length ? L(i + 1) : END);
  if (t < L(1)) {                                   // S0: the result first — the pond inside its green belt, slow push
    shot = 'S0'; const k = eio(seg(t, 0, L(1) + 1)); look = OPEN.look.clone(); pos = orbit(look, lerp(OPEN.dist, 78, k), OPEN.pitch, lerp(OPEN.yaw, -4, k)); band = BAND(.5, .09, 24, .55);
  } else if (t < L(2)) {                            // S1: close on Pak Latif on his dyke
    shot = 'S1'; const k = eio(seg(t, L(1), L(1) + 1.6)); const la = LATIF_AT().add(V(0, 1.2, 0));
    look = OPEN.look.clone().lerp(la, k); pos = orbit(look, Math.exp(lerp(Math.log(78), Math.log(13), k)), lerp(30, 12, k), lerp(-4, 24, k)); band = BAND(.5, .06, 26, .55); band.follow = la; win = 140;
  } else if (t < L(3)) {                            // S2: "dulu" — the delta covered in mangrove forest, high and wide
    shot = 'S2'; look = V(lerp(-40, 40, u(2)), 0, 150); pos = orbit(look, 900, 46, 8); band = BAND(.5, .1, 24, .55); win = 900;
  } else if (t < L(4)) {                            // S3: time-lapse from above — the ponds eat the forest
    shot = 'S3'; const k = eio(u(3)); look = V(0, 0, 220); pos = orbit(look, lerp(980, 1150, k), lerp(52, 64, k), lerp(8, 2, k)); band = BAND(.5, .14, 20, .5); win = 1000;
  } else if (t < L(5)) {                            // S4: low, from the sea: waves at high tide reach the bare dyke and pull it apart
    shot = 'S4'; look = V(LAT.cx - 4, 1.0, LAT.z0 + 1); pos = orbit(look, lerp(74, 64, u(4)), 30, lerp(212, 200, u(4))); band = BAND(.52, .07, 26, .55); win = 160;
  } else if (t < L(6)) {                            // S5: Pak Latif plants a row of propagules on the mud; the neighbours watch
    shot = 'S5'; const lp = latifPlant(t); look = V(lp.x - 1.5, .9, lp.z + 1.5); pos = orbit(look, lerp(30, 26, u(5)), 24, lerp(36, 26, u(5))); band = BAND(.5, .08, 26, .55); win = 160;
  } else if (t < L(7)) {                            // S6: the dive — from above the water into the cutaway
    shot = 'S6'; world = 'cut'; const k = eio(seg(t, L(6), LEND(6) + .2));
    const lA = V(X0 + 6, 2.6, -4), pA = V(X0 + 4, 15, 36), lB = V(X0 - 3, 1.1, -4), pB = V(X0 - 3, 1.6, 26);
    look = lA.clone().lerp(lB, k); pos = pA.clone().lerp(pB, k); band = BAND(.5, .2, 14, .4); aper = 3;
  } else if (t < L(8)) {                            // S7: pan with the current from open water into the roots
    shot = 'S7'; world = 'cut'; const k = eio(seg(t, L(7), LEND(7) - .3)); look = V(X0 + lerp(-3, 9.5, k), 1.1, -4); pos = V(look.x, 1.6, 26); band = BAND(.5, .22, 12, .35); aper = 3;
  } else if (t < L(9)) {                            // S8: hold among the roots, small push
    shot = 'S8'; world = 'cut'; look = V(X0 + 10, 1.0, -4); pos = V(X0 + 10, 1.5, lerp(24, 19, eio(u(8)))); band = BAND(.5, .22, 12, .35); aper = 3;
  } else if (t < L(10)) {                           // S9: the propagules on the branch, then follow the one that falls
    shot = 'S9'; world = 'seed'; const t0 = L(9) + 2.6, k = eio(seg(t, t0 - .1, t0 + .8)), P = PROPS[DROP];
    const top = V(X1 + P.x * .5, .3 + 3.1, P.z), bot = V(X1 + P.x, .3 + .45, P.z);
    look = top.clone().lerp(bot, k); pos = look.clone().add(V(.9, lerp(.4, 1.1, k), lerp(6.2, 5.0, k))); band = BAND(.5, .08, 26, .55); band.follow = look.clone(); aper = 6;
  } else if (t < L(11)) {                           // S10: wide aerial of a mangrove coast
    shot = 'S10'; look = V(lerp(-200, 120, u(10)), 0, 60); pos = orbit(look, 1300, 38, -20); band = BAND(.5, .1, 24, .55); win = 1000;
  } else if (t < L(12)) {                           // S11: time-lapse — belts grow along the ponds, people planting
    shot = 'S11'; look = V(LAT.cx + 10, 0, 40); pos = orbit(look, lerp(330, 280, u(11)), 40, lerp(-14, -6, u(11))); band = BAND(.5, .09, 24, .55); win = 400;
  } else {                                          // S12: back to the opening frame (the film loops)
    shot = 'S12'; const k = eio(seg(t, L(12), END - .6)); look = V(LAT.cx + 10, 0, 40).lerp(OPEN.look, k);
    pos = orbit(look, Math.exp(lerp(Math.log(280), Math.log(OPEN.dist), k)), lerp(40, OPEN.pitch, k), lerp(-6, OPEN.yaw, k)); band = BAND(.5, lerp(.09, .09, k), 24, .55); win = 400;
  }
  camera.position.copy(pos); camera.fov = fov; camera.near = Math.max(.05, Math.min(Math.abs(pos.y) + 1, pos.distanceTo(look)) * .02); camera.far = 30000;
  camera.updateProjectionMatrix(); camera.lookAt(look); camera.updateMatrixWorld();
  let focus = pos.distanceTo(look);
  if (band.follow) { const p = band.follow.clone().project(camera); band.y = clamp((p.y + 1) / 2, .3, .7); focus = pos.distanceTo(band.follow); }
  const d = post.dof; d.focus = focus; d.aper = focus * aper; d.maxCoc = QS.has('nodof') ? 0 : 24; Object.assign(d.band, band);
  return { pos, look, world, shot, win };
}

// ================================================================ HUD: the question on top, cards with sources, labels in the world, subtitles
const ov = document.getElementById('ov'), g = ov.getContext('2d');
const proj = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function wrapW(text, maxw) { const out = []; let line = ''; for (const w of text.split(' ')) { const tr = line ? line + ' ' + w : w; if (g.measureText(tr).width > maxw && line) { out.push(line); line = w; } else line = tr; } if (line) out.push(line); return out; }
// subtitle chunks: 2–5 words, timed by length across the spoken span of the line
const CHUNKS_T = [];
LINES.forEach((s, i) => {
  const words = s.split(' '), ch = []; let cur = [];
  for (const w of words) { cur.push(w); if (cur.length >= 5 || cur.join(' ').length >= 24 || /[,.!?:]$/.test(w)) { ch.push(cur.join(' ')); cur = []; } }
  if (cur.length) ch.push(cur.join(' '));
  const tot = ch.reduce((a, c) => a + c.length + 2, 0); let acc = 0;
  ch.forEach(c => { const t0 = L(i) + (LEND(i) - L(i)) * acc / tot; acc += c.length + 2; CHUNKS_T.push({ t0: t0 - .05, text: c, line: i }); });
});
CHUNKS_T.forEach((c, k) => c.t1 = k + 1 < CHUNKS_T.length ? Math.min(CHUNKS_T[k + 1].t0, c.line === CHUNKS_T[k + 1].line ? 99 : LEND(c.line) + .5) : END);
const HL = /^(tambak|mangrove|akar|lambat|mengendap|teredam|ikan|udang|kepiting|tumbuh|terluas|55%|3,4|menanam|subscribe|heran|terkikis|Latif|Delta|Mahakam)/i;
function pill(x, y, text, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.font = `800 ${o.fs || 34}px Overpass`;
  const w = g.measureText(text).width + 44 + (o.dot ? 22 : 0), h = (o.fs || 34) + 26;
  const sx = clamp(x - w / 2, 30, W - 190 - w), sy = y - h / 2;
  if (o.leader) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(sx + w / 2, sy + h); g.lineTo(o.leader[0], o.leader[1]); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(o.leader[0], o.leader[1], 6, 0, 7); g.fill(); }
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 3; g.fillStyle = o.bg || '#fffaf0'; rr(sx, sy, w, h, h / 2); g.fill(); g.shadowColor = 'transparent';
  if (o.dot) { g.fillStyle = o.dot; g.beginPath(); g.arc(sx + 24, sy + h / 2, 8, 0, 7); g.fill(); }
  g.fillStyle = o.fg || '#20251f'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, sx + 22 + (o.dot ? 22 : 0), sy + h / 2 + 2);
  if (o.src) { g.font = '600 20px "Overpass Mono"'; g.fillStyle = 'rgba(255,255,255,.95)'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.fillText(o.src, sx + 10, sy + h + 18); }
  g.restore();
}
function card(y, lines, src, a, o = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const fs = o.fs || 50; g.font = `800 ${fs}px Overpass`;
  const w = Math.min(820, Math.max(...lines.map((l, k) => { g.font = `${k ? 700 : 800} ${k ? Math.round(fs * .62) : fs}px Overpass`; return g.measureText(l).width; })) + 70);
  const h = 34 + fs * 1.1 + (lines.length - 1) * fs * .78 + (src ? 34 : 0), x = 56, pop = .92 + .08 * a;
  g.translate(x, y); g.scale(pop, pop);
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 18; g.shadowOffsetY = 4; g.fillStyle = o.bg || '#fffaf0'; rr(0, 0, w, h, 18); g.fill(); g.shadowColor = 'transparent';
  if (o.accent) { g.fillStyle = o.accent; rr(0, 0, 12, h, 6); g.fill(); }
  g.fillStyle = o.fg || '#1f2a22'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  lines.forEach((l, k) => { g.font = `${k ? 700 : 800} ${k ? Math.round(fs * .62) : fs}px Overpass`; g.fillStyle = k ? '#4a5148' : (o.fg || '#1f2a22'); g.fillText(l, 34, 24 + fs * .95 + k * fs * .78 + (k ? 6 : 0)); });
  if (src) { g.font = '600 21px "Overpass Mono"'; g.fillStyle = '#7a7f78'; g.fillText(src, 34, h - 18); }
  g.restore();
}
function arrow(x0, y0, x1, y1, col, wdt, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = wdt; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const an = Math.atan2(y1 - y0, x1 - x0), s = wdt * 2.6;
  g.beginPath(); g.moveTo(x1 + Math.cos(an) * s * .6, y1 + Math.sin(an) * s * .6); g.lineTo(x1 - Math.cos(an - .6) * s, y1 - Math.sin(an - .6) * s); g.lineTo(x1 - Math.cos(an + .6) * s, y1 - Math.sin(an + .6) * s); g.closePath(); g.fill(); g.restore();
}
function hud(t, C) {
  g.clearRect(0, 0, W, H);
  if (QS.has('nohud')) return;
  const sh = C.shot, ain = (a, b) => seg(t, a, a + .25) * (1 - seg(t, b - .25, b));
  // the question, always on top (Sadiman-style persistent hook), below the top 200 px
  { g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 3;
    g.font = '800 66px Overpass'; g.fillStyle = '#fff'; g.fillText('Kok bisa pohon', 56, 268);
    g.fillText('selamatkan ', 56, 340); const w = g.measureText('selamatkan ').width; g.fillStyle = '#ffd23f'; g.fillText('tambak?', 56 + w, 340); g.restore(); }
  // a small "tokoh ilustrasi" note whenever Pak Latif is on screen
  if (sh === 'S1') { const [x, y] = proj(LATIF_AT().add(V(0, 2.3, 0))); pill(x, y - 70, 'Pak Latif', { a: ain(L(1) + 1.2, L(2)), dot: '#2f6f9a', leader: [x, y], src: 'tokoh ilustrasi · fakta nyata', fs: 40 }); }
  if (sh === 'S0' && t > .5) pill(250, 470, 'tokoh ilustrasi · fakta nyata', { a: .0 });
  if (sh === 'S1') card(410, ['Delta Mahakam', 'Kutai Kartanegara, Kalimantan Timur'], null, ain(L(1) + 2.2, L(2)), { accent: '#2f8a5a', fs: 46 });
  if (sh === 'S2') card(410, ['DULU', 'hampir seluruh delta = hutan mangrove'], null, ain(L(2) + .3, L(3)), { accent: '#c98a3a', fs: 54 });
  if (sh === 'S3') {
    const yr = Math.round(lerp(1980, 2020, seg(stepT(t), L(3) + .3, LEND(3) - .6)));
    card(410, [String(yr)], null, ain(L(3), L(4)), { fs: 70, accent: '#c98a3a' });
    card(560, ['± 55% mangrove hilang', 'jadi tambak · 1989–2020'], 'sumber: NASA Earth Observatory, 2022', ain(L(3) + (LEND(3) - L(3)) * .55, L(4)), { accent: '#d0402e', fs: 46 });
  }
  if (sh === 'S4') { const [x, y] = proj(V(LAT.cx - 6, DY + .4, LAT.z0)); pill(x, y - 120, 'tanggul tambak', { a: ain(L(4) + .6, L(5)), dot: '#8a7352', leader: [x, y] }); card(410, ['Pantai & tanggul terkikis'], null, ain(L(4) + 1.6, L(5)), { accent: '#d0402e', fs: 46 }); }
  if (sh === 'S5') {
    const b = BELT.find(b => b.latif && b.k > .05); if (b) { const [x, y] = proj(V(b.x, b.y + .6, b.z)); pill(x + 40, y - 170, 'bibit mangrove', { a: ain(L(5) + 1.4, L(6)), dot: '#5f7a3a', leader: [x, y] }); }
    NEIGH.forEach((P, i) => { const [x, y] = proj(P.g.position.clone().add(V(0, 2.4, 0))); const a = ain(L(5) + (LEND(5) - L(5)) * .55 + i * .2, L(6)); if (a > 0) { g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 30, 34, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 8, y - 2); g.lineTo(x + 4, y + 14); g.lineTo(x + 10, y - 4); g.fill(); g.fillStyle = '#d0402e'; g.font = '800 46px Overpass'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y - 27); g.restore(); } });
  }
  if (sh === 'S6') card(410, ['Rahasianya: AKAR'], null, ain(L(6) + .2, L(7)), { accent: '#2f8a5a', fs: 56 });
  if (sh === 'S7') {
    const P = (x, y, z) => proj(V(X0 + x, y, z));
    const fl = (t * 1.6) % 1;
    for (let r = 0; r < 3; r++) { const y = .7 + r * .65, [ax, ay] = P(-11 + fl * 4, y, -.5), [bx, by] = P(-11 + fl * 4 + 4.2, y, -.5); arrow(ax, ay, bx, by, 'rgba(255,255,255,.95)', 9, seg(t, L(7) + .2, L(7) + .6) * (1 - seg(t, LEND(7), LEND(7) + .3))); }
    for (let r = 0; r < 3; r++) { const y = .7 + r * .65, [ax, ay] = P(3.5 + fl * .6, y, -.5), [bx, by] = P(3.5 + fl * .6 + 1.0, y, -.5); arrow(ax, ay, bx, by, 'rgba(255,240,170,.95)', 7, seg(t, L(7) + 1.0, L(7) + 1.4)); }
    { const [x, y] = P(-7, 2.0, -.5); pill(x, y - 150, 'arus deras', { a: ain(L(7) + .3, L(8)), dot: '#e8463c', leader: [x, y - 60] }); }
    { const [x, y] = P(5, 2.0, -.5); pill(x, y - 210, 'arus lambat', { a: ain(L(7) + 1.1, L(8)), dot: '#ffd23f', leader: [x, y - 60] }); }
    { const [x, y] = P(10, mudTop(10) + .1, -.5); pill(x, y + 120, 'lumpur mengendap', { a: ain(L(7) + 2.0, L(8)), dot: '#b49468', leader: [x, y] }); }
    { const [x, y] = P(11, WS + .2, -4.5); pill(x + 40, y + 250, 'ombak teredam', { a: ain(L(7) + 2.8, L(8)), dot: '#5fb0ae', leader: [x, y] }); }
  }
  if (sh === 'S8') {
    const P = (x, y, z) => proj(V(X0 + x, y, z));
    { const [x, y] = P(9, 1.6, -3); pill(x - 150, y - 260, 'anak ikan', { a: ain(L(8) + .4, L(9)), dot: '#c9d2d6', leader: [x, y] }); }
    { const [x, y] = P(12, .7, -2); pill(x + 80, y + 170, 'udang', { a: ain(L(8) + .9, L(9)), dot: '#e89a8a', leader: [x, y] }); }
    { const [x, y] = P(7, .3, -1.5); pill(x - 90, y + 230, 'kepiting', { a: ain(L(8) + 1.4, L(9)), dot: '#d0602c', leader: [x, y] }); }
  }
  if (sh === 'S9') {
    const t0 = L(9) + 2.6, P = PROPS[DROP], [x, y] = proj(V(X1 + P.x, .3 + P.y - .35, P.z));
    if (t < t0) pill(x - 40, y + 250, 'biji mangrove', { a: ain(L(9) + .5, t0), dot: '#6f8a3c', leader: [x, y], src: 'sudah tumbuh di pohon induk' });
    card(410, ['Biji tumbuh di pohon induk'], 'sumber: Springer, Sex Plant Reprod 2009', ain(L(9) + .6, L(10)), { accent: '#6f8a3c', fs: 44 });
  }
  if (sh === 'S10') card(410, ['Indonesia', 'mangrove terluas di dunia', '± 3,4 juta hektare'], 'sumber: FAO, Global Forest Resources 2025', ain(L(10) + .3, L(11)), { accent: '#2f8a5a', fs: 60 });
  if (sh === 'S11') card(410, ['Petambak menanam lagi'], 'sumber: Mongabay Indonesia, 2022 & 2026', ain(L(11) + .3, L(12)), { accent: '#2f8a5a', fs: 46 });
  if (sh === 'S12') { const a = ain(LEND(12) - 3.4, END + 1); pill(330, 470, 'SUBSCRIBE', { a, bg: '#e8463c', fg: '#fff', fs: 44 }); }
  // subtitles: phrase by phrase in the safe zone, keyword in yellow
  const sb = CHUNKS_T.find(s => t >= s.t0 && t < s.t1);
  if (sb) {
    const a = seg(t, sb.t0, sb.t0 + .08) * (1 - seg(t, sb.t1 - .08, sb.t1)), pop = .9 + .1 * ss(seg(t, sb.t0, sb.t0 + .14));
    g.save(); g.globalAlpha = a; g.font = '800 58px Overpass'; g.textBaseline = 'middle';
    const words = sb.text.split(' '), sp = g.measureText(' ').width, tw = words.reduce((s, w) => s + g.measureText(w).width, 0) + sp * (words.length - 1), cx = 474, cy = 1110;
    const sc = Math.min(1, 800 / tw) * pop; g.translate(cx, cy); g.scale(sc, sc);
    g.fillStyle = 'rgba(14,18,16,.55)'; rr(-tw / 2 - 28, -48, tw + 56, 96, 24); g.fill();
    let x = -tw / 2; g.lineJoin = 'round';
    for (const w of words) { const ww = g.measureText(w).width; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(w, x, 3); g.fillStyle = HL.test(w) ? '#ffd23f' : '#fff'; g.fillText(w, x, 3); x += ww + sp; }
    g.restore();
  }
}

// ================================================================ frame
function render(t) {
  const C = cam(t), dl = C.world === 'delta';
  GROWU.value = conv(t);
  SEA.visible = dl || C.world === 'seed'; SEA.position.y = dl ? tide(t) : 0;
  for (const o of [PONDS, PWATER, FOAM]) o.visible = dl;
  // Pak Latif's seaward dyke: whole, or pulled apart by the waves
  const er = erosion(t);
  for (const c of CHUNKS) { const k = clamp(er * 1.8 - Math.abs(c.k - 4.5) * .14 - .05), f = c.k > 1 && c.k < 8 ? 1 : .35; c.m.visible = dl && GROWU.value >= LAT.t0; c.m.position.y = -1.5 * k * f; c.m.position.z = LAT.z0 - 1.6 * k * f; c.m.rotation.x = -.7 * k * f * (c.k % 2 ? 1 : .6); c.m.rotation.z = .25 * k * f * (c.k % 3 - 1); c.m.material.color.set(k > .05 ? '#7a6243' : '#a48a62'); }
  treesUpdate(t, C); foamUpdate(t, C); cutUpdate(t, C); seedUpdate(t, C);
  // people
  for (const P of [LATIF, ...NEIGH, ...PLANTERS]) P.g.visible = false;
  if (dl) {
    const la = LATIF_AT();
    if (C.shot === 'S0' || C.shot === 'S1' || C.shot === 'S12') poseStand(LATIF, la.x, DY, la.z, Math.PI + .3, t);
    if (C.shot === 'S5') {
      const last = latifPlant(t);
      const k = .5 + .5 * Math.sin(t * 3.2);
      poseBend(LATIF, last.x + .6, last.y, last.z + .5, Math.PI, .4 + .6 * k, k > .5);
      poseStand(NEIGH[0], last.x - 2.6, groundY(last.x - 2.6, last.z + 3.2), last.z + 3.2, -2.3, t, 1); poseStand(NEIGH[1], last.x - 3.9, groundY(last.x - 3.9, last.z + 2.0), last.z + 2.0, -2.0, t, 2);
    }
    if (C.shot === 'S11') PLANTERS.forEach((P, i) => { const c = CELLS.filter(c => c.belt)[i * 3 % Math.max(1, CELLS.filter(c => c.belt).length)]; if (!c) return; const k = .5 + .5 * Math.sin(t * 3 + i); poseBend(P, c.x0 + 6 + i * 5, groundY(c.x0 + 6, c.z0 - 5), c.z0 - 5, Math.PI, .3 + .6 * k); });
  }
  const span = C.world === 'delta' ? clamp(C.pos.y * 1.3, 40, 1400) : 40;
  const S = sky.apply(3150, C.look, span, { az: 120, fog: dl ? .0001 * clamp(600 / Math.max(C.pos.y, 1), .2, 1) : .002 });
  const G = post.grade.uniforms, past = C.shot === 'S2' || C.shot === 'S3';
  G.expo.value = S.expo * 1.08; G.sat.value = past ? 1.05 : 1.35; G.contrast.value = .32; G.warm.value = past ? .7 : .3; G.amt.value = .32;
  post.composer.render();
  hud(t, C);
  window.SHOT = C.shot;
}
// events for the mix
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  LS.forEach((t, i) => add('line', t, { i }));
  for (let t = L(3) + .3; t < LEND(3) - .6; t += 1 / STEP_HZ) add('tick', t);
  for (let t = L(11) + .2; t < LEND(11); t += 1 / STEP_HZ) add('tick', t, { soft: 1 });
  add('waves', L(4)); add('crumble', L(4) + 1.1, { d: LEND(4) - L(4) - 1.2 });
  { const n = 10; for (let k = 0; k < n; k++) add('plant', L(5) + .4 + (LEND(5) - 1.6 - L(5)) * k / n); }
  add('dive', L(6)); add('under', L(6) + .9); add('surface', L(9));
  add('drop', L(9) + 2.6 + .7); add('sprout', L(9) + 3.6);
  for (const [i, d] of [[1, 1.2], [3, (LEND(3) - L(3)) * .55], [4, 1.6], [7, .3], [7, 1.1], [7, 2.0], [7, 2.8], [8, .4], [8, .9], [8, 1.4], [10, .3], [11, .3]]) add('pop', L(i) + d);
  add('tl', 0, { ls: LS, le: LE, end: END });
  return ev.sort((a, b) => a.t - b.t);
}
window.render = render; window.DUR = END; window.EV = events();
render(parseFloat(QS.get('t') ?? '0'));
window.READY = true;

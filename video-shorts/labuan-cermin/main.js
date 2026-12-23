// Kok Bisa? #18 — Danau Labuan Cermin, the two-taste lake (3D illustrated, vertical 1080×1920)
// Post (tilt-shift DOF + grade) and sky are adapted from the Lemo-Opuscar tilt-shift demo (MIT).
// The world (a generic clear lake among limestone hills, with a channel to the sea), the cutaway, the glass experiment,
// the story and the timeline are this film's own. It is a miniature illustration, not a likeness of the real lake.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from './post.js';
import { clamp, seg, lerp, ss, eio, hash, mulberry } from '/core/lib.js';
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
const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = V(1, 1, 1), pv = V(0, 0, 0), YA = V(0, 1, 0);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .85, metalness: o.m ?? 0, ...(o.x || {}) });

// ================================================================ timeline: narration line starts drive everything
const LINES = [
  'Danau ini airnya dua rasa!',
  'Kok bisa? Ini Danau Labuan Cermin, di Biduk-Biduk, Berau.',
  'Airnya bening seperti cermin, sampai perahu terlihat melayang.',
  'Coba berenang. Di permukaan, airnya tawar.',
  'Tapi menyelam sekitar tiga meter, airnya jadi asin!',
  'Air tawarnya datang dari mata air pegunungan kapur di sekitarnya.',
  'Air asinnya masuk dari laut, saat air pasang.',
  'Kok tidak tercampur? Air asin lebih berat, jadi tetap di bawah.',
  'Air tawar yang lebih ringan mengapung di atasnya.',
  'Kamu bisa coba di rumah: tuang air tawar pelan-pelan di atas air garam, lewat sendok.',
  'Lihat, ada garis samar di antara keduanya!',
  'Danau ini dikelola dan dijaga warga setempat.',
  'Jadi, danau dua rasa ini ada karena air asin lebih berat dari air tawar.',
  'Berani coba eksperimennya? Tulis hasilnya di komentar, dan jangan lupa subscribe!',
];
const SPOKEN_WORDS = [5, 9, 8, 6, 8, 9, 7, 11, 8, 15, 7, 7, 14, 11];
let LS = [], LE = [], END = 0;
{ let t = 0; for (const n of SPOKEN_WORDS) { LS.push(+t.toFixed(2)); t += n / 2.45; LE.push(+t.toFixed(2)); t += .4; } END = t + 1.0; }
try { const r = await fetch('voice.json'); if (r.ok) { const v = await r.json(); LS = v.ls; LE = v.le; END = v.end; } } catch (e) { }
const L = i => LS[i], LEND = i => LE[i];
const u = (t, i) => seg(t, L(i), i + 1 < LS.length ? L(i + 1) : END);

// ================================================================ the lake world: a clear lake in a bowl of limestone hills, a channel north (−z) to the sea
const LA = 70, LB = 46, DEP = 7;
const lakeD = (x, z) => { const a = Math.atan2(z, x); const r = 1 + .08 * Math.sin(a * 3 + .7) + .05 * Math.sin(a * 5 + 2); return Math.hypot(x / LA, z / LB) / r; };
const chX = z => 8 * Math.sin(z / 34 + .4);
const SEAZ = x => -300 + 30 * Math.sin(x / 140) + 12 * Math.sin(x / 47 + 1);
const TOWERS = [];
{ const R = mulberry(18); for (let i = 0; i < 70; i++) { const a = R() * 6.283, d = 115 + R() * 520, x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d + 60; if (z < SEAZ(x) + 60 || Math.abs(x - chX(z)) < 40 && z < 0) continue; TOWERS.push({ x, z, h: 22 + R() * 55, r: 26 + R() * 36 }); } }
function groundY(x, z) {
  const d = lakeD(x, z);
  if (d < 1) return -DEP * Math.pow(1 - d * d, 1.5) + .6 * ss(clamp((d - .9) / .1));
  let y = .6 + 2.5 * ss(clamp((d - 1) / 1.2));
  for (const T of TOWERS) { const r = Math.hypot(x - T.x, z - T.z); if (r < T.r) y = Math.max(y, T.h * ss(clamp((T.r - r) / (T.r * .45))) + 2); }
  y += 2.2 * Math.sin(x / 23) * Math.sin(z / 29);
  // the channel to the sea and the sea floor
  if (z < -LB * .8) { const dx = Math.abs(x - chX(z)); const c = lerp(-2.2, y, ss(clamp((dx - 5) / 9))); y = Math.min(y, c); }
  const sz = z - SEAZ(x); if (sz < 40) y = Math.min(y, lerp(-9, .4, ss(clamp((sz + 30) / 70))));
  return y;
}
{
  const g = new THREE.PlaneGeometry(2400, 2400, 300, 300).rotateX(-Math.PI / 2).translate(0, 0, 0);
  const pa = g.attributes.position, col = [];
  const cS = new THREE.Color('#f3ecd2'), cT = new THREE.Color('#8fd6c6'), cD = new THREE.Color('#3aa3aa'), cG = new THREE.Color('#4f7d3a'), cG2 = new THREE.Color('#3d6a32'), cL = new THREE.Color('#c4bfb1'), cL2 = new THREE.Color('#8f8a80'), cSea = new THREE.Color('#1c5a78');
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i), y = groundY(x, z); pa.setY(i, y);
    const sl = Math.hypot(groundY(x + 2, z) - y, groundY(x, z + 2) - y) / 2;
    let c;
    if (y < .2) { const inLake = lakeD(x, z) < 1.05; c = inLake ? cS.clone().lerp(cT, ss(clamp((-y - .5) / 3.5))).lerp(cD, ss(clamp((-y - 3.5) / 3.5))) : cS.clone().lerp(cSea, ss(clamp(-y / 3))); }
    else { const n = hash(Math.floor(x / 6) * 7.1 + Math.floor(z / 6) * 13.3); c = cG.clone().lerp(cG2, n * .6); if (y < 1.1) c.lerp(cS, .55); if (sl > .9) c = cL.clone().lerp(cL2, clamp((sl - .9) * .8) * .6 + n * .2); }
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  var TERRAIN = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); TERRAIN.receiveShadow = true; TERRAIN.castShadow = true; scene.add(TERRAIN);
}
// the water: one clear sheet at y = 0; the lake floor's own colours give the turquoise
const WATER = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#a8ece2', roughness: .32, metalness: 0, transparent: true, opacity: .22, depthWrite: false }));
WATER.renderOrder = 5; WATER.receiveShadow = true; scene.add(WATER);
// rocks and seagrass tufts on the lake floor: their sharp shadows show how clear the water is
const ROCKS = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.6, 0), new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), 700);
ROCKS.castShadow = ROCKS.receiveShadow = true; scene.add(ROCKS);
{ const R = mulberry(9), RC = ['#6f8f6a', '#4f6f58', '#a7a08c', '#5a7f64', '#8a8f78'].map(c => new THREE.Color(c)); let n = 0;
  while (n < 700) { const x = (R() - .5) * 2 * LA, z = (R() - .5) * 2 * LB; const d = lakeD(x, z); if (d > .93) continue; const y = groundY(x, z), grass = R() < .4;
    qq.setFromEuler(new THREE.Euler(R(), R() * 6, R())); sv.set(grass ? .25 : .4 + R() * .9, grass ? .7 + R() * .5 : .25 + R() * .3, grass ? .25 : .4 + R() * .7).multiplyScalar(.7 + R() * .5); pv.set(x, y + .1, z); m4.compose(pv, qq, sv); ROCKS.setMatrixAt(n, m4); ROCKS.setColorAt(n, grass ? new THREE.Color('#4f8a4a') : RC[Math.floor(R() * RC.length)]); n++; } }
// sparkles on the surface
const SPARK = new THREE.InstancedMesh(new THREE.PlaneGeometry(.5, .5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false }), 260);
SPARK.frustumCulled = false; SPARK.renderOrder = 6; scene.add(SPARK);

// trees: trunk + round crown, on land that is not too steep
const TG = mergeGeometries([new THREE.CylinderGeometry(.18, .26, 4, 6).translate(0, 2, 0).toNonIndexed()].map(g => { g.deleteAttribute('uv'); return g; }));
const CG = mergeGeometries([[0, 5.2, 0, 2.2], [-1.2, 4.6, .6, 1.5], [1.2, 4.8, -.5, 1.6], [.2, 4.4, 1.2, 1.4]].map(([x, y, z, r]) => { const g = new THREE.IcosahedronGeometry(r, 1).scale(1, .8, 1).translate(x, y, z); g.deleteAttribute('uv'); return g.toNonIndexed(); }));
const MAXT = 30000;
const trunkI = new THREE.InstancedMesh(TG, M('#6b4b36'), MAXT), crownI = new THREE.InstancedMesh(CG, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), MAXT);
const lowI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.6, 0).scale(1, .8, 1).translate(0, 4.8, 0), new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), MAXT);
for (const o of [trunkI, crownI, lowI]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
const GC = ['#2d6a33', '#3b7c37', '#2a5e2f', '#4a8a3c', '#356f3e', '#5a9440'].map(c => new THREE.Color(c));
const FOREST = [];
{
  const R = mulberry(77);
  for (let x = -700; x < 700; x += 6.5) for (let z = -420; z < 700; z += 6.5) {
    const px = x + (R() - .5) * 5, pz = z + (R() - .5) * 5, y = groundY(px, pz);
    if (y < 1.0 || lakeD(px, pz) < 1.12) continue;
    const sl = Math.hypot(groundY(px + 2, pz) - y, groundY(px, pz + 2) - y) / 2; if (sl > .85 && R() < .8) continue;
    if (Math.abs(px) < 16 && pz > LB - 4 && pz < LB + 30) continue;   // the landing
    FOREST.push({ x: px, z: pz, y: y - .3, s: .75 + R() * .55, r: R() * 6.28, c: R() });
  }
}
function treesUpdate(C) {
  let n = 0, nl = 0; const far = C.pos.y > 150, win = C.win;
  if (C.world === 'lake') for (const T of FOREST) {
    if (Math.abs(T.x - C.look.x) > win || Math.abs(T.z - C.look.z) > win) continue; if (n >= MAXT - 10 || nl >= MAXT - 10) break;
    qq.setFromAxisAngle(YA, T.r); sv.setScalar(T.s); pv.set(T.x, T.y, T.z); m4.compose(pv, qq, sv);
    if (far) { lowI.setMatrixAt(nl, m4); lowI.setColorAt(nl++, GC[Math.floor(T.c * GC.length)]); }
    else { trunkI.setMatrixAt(n, m4); crownI.setMatrixAt(n, m4); crownI.setColorAt(n++, GC[Math.floor(T.c * GC.length)]); }
  }
  lowI.count = nl; trunkI.count = crownI.count = n;
  for (const o of [lowI, trunkI, crownI]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
}

// ================================================================ people
function person(shirt, o = {}) {
  const g = new THREE.Group();
  const hip = new THREE.Group(); hip.position.y = .9; g.add(hip);
  const legs = [];
  for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.x = s * .11; l.add(new THREE.Mesh(new THREE.CapsuleGeometry(.09, .62, 2, 6).translate(0, -.42, 0), M(o.pants || '#3b3a40'))); if (o.fins) l.add(new THREE.Mesh(new THREE.BoxGeometry(.2, .03, .42).translate(0, -.86, .14), M('#1e2a3a'))); hip.add(l); legs.push(l); }
  const torso = new THREE.Group(); hip.add(torso);
  torso.add(new THREE.Mesh(new THREE.CapsuleGeometry(.2, .42, 3, 8).translate(0, .36, 0), M(shirt)));
  torso.add(new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10).translate(0, .82, 0), M(o.skin || '#9a6a46')));
  if (o.hat) torso.add(new THREE.Mesh(new THREE.ConeGeometry(.36, .2, 18).translate(0, 1.0, 0), M('#d8b66e')));
  if (o.cap) torso.add(new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 8, 0, 6.29, 0, 1.6).translate(0, .84, 0), M(o.cap)));
  if (o.mask) torso.add(new THREE.Mesh(new THREE.BoxGeometry(.22, .09, .1).translate(0, .85, .11), M('#20303c', { r: .2, m: .3 })));
  if (o.tank) torso.add(new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .5, 10).translate(0, .4, -.24), M('#d8d8d8', { r: .3, m: .5 })));
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .25, .58, 0); a.add(new THREE.Mesh(new THREE.CapsuleGeometry(.065, .46, 2, 6).translate(0, -.28, 0), M(o.sleeve || shirt))); torso.add(a); arms.push(a); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  scene.add(g); g.visible = false;
  return { g, hip, torso, arms, legs };
}
function poseStand(P, x, y, z, yaw, t, ph = 0) { P.g.visible = true; P.g.position.set(x, y, z); P.g.rotation.set(0, yaw, 0); P.torso.rotation.x = .03 * Math.sin(t * 1.3 + ph); P.arms.forEach(a => { a.rotation.set(.05 * Math.sin(t * 1.7 + ph), 0, 0); }); P.legs.forEach(l => l.rotation.x = 0); P.hip.position.y = .9; }
function poseSit(P, x, y, z, yaw, t, ph = 0) { poseStand(P, x, y, z, yaw, t, ph); P.hip.position.y = .45; P.legs.forEach(l => l.rotation.x = -1.4); }

// ================================================================ the glass-bottom boat
const BOAT = new THREE.Group(); scene.add(BOAT);
{
  const wood = M('#9a6a3e'), dark = M('#6e4a2c');
  const hullG = new THREE.BoxGeometry(2.2, .7, 7, 1, 1, 6), p = hullG.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); const k = Math.pow(Math.abs(z) / 3.5, 3); p.setX(i, p.getX(i) * (1 - .85 * k) * (y < 0 ? .8 : 1)); if (z < 0) p.setY(i, y + .25 * k * (y > 0 ? 1 : 0)); }
  hullG.computeVertexNormals();
  const hull = new THREE.Mesh(hullG, wood); hull.position.y = .15; BOAT.add(hull);
  BOAT.add(new THREE.Mesh(new THREE.BoxGeometry(2.25, .1, 7.05).translate(0, .52, 0), M('#2f7fb0')));   // painted rim
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.2, .04, 3).translate(0, .14, .3), new THREE.MeshPhysicalMaterial({ color: '#bff3ff', roughness: .05, transparent: true, opacity: .5 })); BOAT.add(glass);
  for (const z of [-1.6, 1.9]) BOAT.add(new THREE.Mesh(new THREE.BoxGeometry(1.9, .08, .35).translate(0, .45, z), dark));
  for (const [x, z] of [[-.95, -2.2], [.95, -2.2], [-.95, 2.4], [.95, 2.4]]) BOAT.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.7, 6).translate(x, 1.35, z), dark));
  BOAT.add(new THREE.Mesh(new THREE.BoxGeometry(2.0, .08, 4.8).translate(0, 2.22, .1), M('#f2c14e')));
  BOAT.add(new THREE.Mesh(new THREE.BoxGeometry(2.04, .14, 4.84).translate(0, 2.13, .1), M('#2f7fb0')));
  BOAT.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
}
const BOATMAN = person('#e2b13c', { hat: true }), TOUR = [person('#e8463c', { cap: '#f4f1ea', pants: '#2e3a4a' }), person('#3f8f5a', { pants: '#4a4038' })];
const SWIM = person('#e8463c', { pants: '#e8463c', cap: '#ffd23f', mask: true });
const BOATP = V(-44, 0, 10), BOATYAW = 1.15;
function boatUpdate(t, C) {
  const on = C.world === 'lake'; BOAT.visible = on; for (const P of [BOATMAN, ...TOUR]) P.g.visible = false; if (!on) return;
  const bob = .05 * Math.sin(t * 1.6), roll = .025 * Math.sin(t * 1.1);
  BOAT.position.set(BOATP.x + .15 * Math.sin(t * .3), bob, BOATP.z); BOAT.rotation.set(.01 * Math.sin(t * 1.3), BOATYAW, roll);
  BOAT.updateMatrixWorld();
  const put = (P, lx, lz, fn, ph) => { const w = V(lx, 0, lz).applyMatrix4(BOAT.matrixWorld); fn(P, w.x, bob + .5, w.z, BOATYAW + (lz > 0 ? Math.PI : 0), t, ph); };
  put(BOATMAN, 0, -2.7, poseStand, 0); BOATMAN.g.position.y = bob + .2; BOATMAN.g.rotation.y = BOATYAW + Math.PI;
  put(TOUR[0], -.4, 1.9, poseSit, 1); put(TOUR[1], .45, 1.9, poseSit, 2);
}
// the landing on the south shore: a deck, a hut, two moored boats; warga who look after the lake
const LANDING = new THREE.Group(); scene.add(LANDING);
{
  const wood = M('#9a7650'), dark = M('#6e5034');
  LANDING.add(new THREE.Mesh(new THREE.BoxGeometry(5, .25, 16).translate(0, 1.0, LB - 4), wood));
  LANDING.add(new THREE.Mesh(new THREE.BoxGeometry(14, .25, 4).translate(0, 1.0, LB - 13.5), wood));
  for (let z = LB - 15; z <= LB + 3; z += 3) for (const x of [-2.3, 2.3]) LANDING.add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 4, 6).translate(x, -1, z), dark));
  LANDING.add(new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 3).translate(6, 2.3, LB + 6), M('#c9a06a')));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.6, 4).rotateY(Math.PI / 4).scale(1.2, 1, 1).translate(6, 4.3, LB + 6), M('#8b4a32')); LANDING.add(roof);
  for (const [x, z] of [[-5.5, LB - 16.5], [5.5, LB - 16.5]]) { const b = BOAT.clone(); b.scale.setScalar(.9); b.position.set(x, .05, z); b.rotation.y = 0; LANDING.add(b); }
  LANDING.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
}
const WARGA = [person('#2f6f9a', { hat: true }), person('#b2473a', { pants: '#4a4038' }), person('#7a4a8c', { cap: '#f4f1ea' })];

// ================================================================ the cutaway at X0: the lake sliced in two, fresh layer over salt layer
// Drawn with the depth exaggerated: one metre of water = YS units, so the layers read on a tall screen.
const X0 = 6000, YS = 1.6, HALO = -3 * YS, ZT = 8;
const CUT = new THREE.Group(); CUT.position.set(X0, 0, 0); scene.add(CUT);
const basin = x => -12 + 12.6 * Math.pow(Math.min(Math.abs(x) / 11, 1), 2.2);
const BED = x => x < -11 ? .6 + 10 * ss(clamp((-x - 11) / 3)) : x < 0 ? basin(x) : x < 15 ? Math.min(basin(x), -1.6) : lerp(-1.6, -10, ss(clamp((x - 15) / 3)));
function slab(pts, col, opa, ro = 0) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: ZT, bevelEnabled: false }).translate(0, 0, -ZT);
  const m = opa < 1 ? new THREE.MeshPhysicalMaterial({ color: col, roughness: .1, transparent: true, opacity: opa, depthWrite: false }) : M(col, { r: 1 });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = ro; mesh.receiveShadow = true; CUT.add(mesh); return mesh;
}
{
  const xs = []; for (let x = -40; x <= 44; x += .25) xs.push(+x.toFixed(2));
  slab([[-40, -24], ...xs.map(x => [x, BED(x)]), [44, -24]], '#e6dcbc', 1);
  // the limestone hill on the left, with darker bands
  slab([[-40, -24], [-40, 10.6], [-14, 10.6], [-11.6, .9], [-11, -24]], '#a9a69c', 1);
  for (let k = 0; k < 4; k++) slab([[-40, -2 + k * 3], [-40, -1.4 + k * 3], [-12.4 + k * .5, -1.4 + k * 3], [-12.6 + k * .5, -2 + k * 3]], '#918e85', 1);
  slab([[-40, 10.6], [-14, 10.6], [-14.1, 11.1], [-40, 11.1]], '#4f7d3a', 1);
  const inside = (y0, y1, xa, xb) => { const top = [], bot = []; for (const x of xs) { if (x < xa || x > xb) continue; const b = BED(x); if (b >= y1) continue; top.push([x, y1]); bot.unshift([x, Math.max(b, y0)]); } return [...top, ...bot]; };
  slab(inside(HALO, 0, -11, 12), '#c8f4f2', .2, 3);
  slab(inside(-24, HALO, -11, 12), '#13698c', .55, 2);
  slab(inside(-24, 0, 12, 44), '#13698c', .5, 2);
}
const HALOP = new THREE.Mesh(new THREE.PlaneGeometry(22, ZT, 60, 1).rotateX(-Math.PI / 2).translate(.5, HALO, -ZT / 2), new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide }));
HALOP.renderOrder = 4; CUT.add(HALOP);
const CSURF = new THREE.Mesh(new THREE.PlaneGeometry(56, ZT, 140, 1).rotateX(-Math.PI / 2).translate(16, 0, -ZT / 2), new THREE.MeshPhysicalMaterial({ color: '#9fe3dc', roughness: .1, transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide }));
CSURF.renderOrder = 6; CUT.add(CSURF); const CSB = CSURF.geometry.attributes.position.array.slice();
for (const [x, z, s] of [[-30, -3, .9], [-24, -6, .8], [-35, -6.5, 1], [-19, -4, .7]]) { const tr = new THREE.Group(); tr.add(new THREE.Mesh(TG, M('#6b4b36')), new THREE.Mesh(CG, new THREE.MeshStandardMaterial({ color: '#3b7c37', roughness: .9, flatShading: true }))); tr.scale.setScalar(s); tr.position.set(x, 10.9, z); tr.traverse(m => { if (m.isMesh) m.castShadow = true; }); CUT.add(tr); }
// a spring: light water from the foot of the limestone into the top layer
const SPRING = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-17, 5, -1.5), V(-13.5, 3.2, -1.5), V(-11.8, 1.2, -1.5), V(-10, -.4, -1.5)]), 30, .28, 8), new THREE.MeshStandardMaterial({ color: '#d8fbff', roughness: .1, emissive: '#5fd6e6', emissiveIntensity: .3 }));
CUT.add(SPRING);
const DROPG = new THREE.IcosahedronGeometry(.2, 1);
const freshI = new THREE.InstancedMesh(DROPG, new THREE.MeshStandardMaterial({ color: '#f2feff', roughness: .3, emissive: '#7fe6f0', emissiveIntensity: .35 }), 140);
const saltI = new THREE.InstancedMesh(DROPG, new THREE.MeshStandardMaterial({ color: '#0b3f60', roughness: .4 }), 180);
const seaI = new THREE.InstancedMesh(DROPG, new THREE.MeshStandardMaterial({ color: '#0b3f60', roughness: .4 }), 80);
for (const m of [freshI, saltI, seaI]) { m.frustumCulled = false; m.count = 0; CUT.add(m); }
const DIVER = person('#ffcf3a', { pants: '#1e2a3a', sleeve: '#1e2a3a', mask: true, tank: true, fins: true, cap: '#1e2a3a' });
const diverDepth = t => t < L(4) ? 0 : lerp(.2, 3.8, eio(seg(t, L(4) + .2, LEND(4) - .3)));   // metres
const DIVX = -3;
function cutUpdate(t, C) {
  CUT.visible = C.world === 'cut'; DIVER.g.visible = false; if (!CUT.visible) return;
  const p = CSURF.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = CSB[i * 3]; p.setY(i, .1 * Math.sin(x * .8 - t * 2.4) + .04 * Math.sin(x * 2.1 + t * 3)); } p.needsUpdate = true;
  const hp = HALOP.geometry.attributes.position; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i); hp.setY(i, HALO + .07 * Math.sin(x * .6 + t * .8)); } hp.needsUpdate = true;
  HALOP.material.opacity = C.shot === 'S12' || C.shot === 'S7' ? .3 + .2 * Math.sin(t * 4) : .3;
  const sp = C.shot === 'S5', rise = C.shot === 'S8' || C.shot === 'S12', inflow = C.shot === 'S6', sink = C.shot === 'S7' || C.shot === 'S12';
  freshI.count = 0;
  for (let i = 0; i < 130; i++) {
    let x = -10.5 + hash(i * 1.3) * 22, y = -.35 - hash(i * 2.7) * (-HALO - .7), z = -1 - hash(i * 3.1) * 6;
    x += .35 * Math.sin(t * .6 + i); y += .1 * Math.sin(t * 1.1 + i * 2);
    if (sp && i < 45) { const ph = (t * .4 + hash(i * 7)) % 1; x = lerp(-11, 4, ph); y = -.3 - ph * 2.6 * hash(i * 5); }
    if (rise && i < 30) { const ph = (t * .32 + hash(i * 9)) % 1; x = -7 + hash(i * 4) * 14; y = lerp(-10, -.5, ss(ph)); }
    if (x > 11.5 || BED(x) > y - .25) continue;
    qq.identity(); sv.setScalar(1); pv.set(x, y, z); m4.compose(pv, qq, sv); freshI.setMatrixAt(freshI.count++, m4);
  }
  freshI.instanceMatrix.needsUpdate = true;
  saltI.count = 0;
  for (let i = 0; i < 170; i++) {
    let x = -10 + hash(i * 5.3) * 21, y = HALO - .4 - hash(i * 6.1) * 7.5, z = -1 - hash(i * 7.9) * 6;
    x += .25 * Math.sin(t * .4 + i);
    if (inflow && i < 55) { const ph = (t * .3 + hash(i * 11)) % 1; x = lerp(22, 2 - 9 * hash(i * 3), ss(ph)); y = lerp(-.9, -10 + 3 * hash(i), ss(clamp((ph - .3) / .7))); }
    if (sink && i < 30) { const ph = (t * .32 + hash(i * 13)) % 1; x = -7 + hash(i * 2) * 14; y = lerp(-.6, -10.5, ss(ph)); }
    if (BED(x) > y - .25) continue;
    qq.identity(); sv.setScalar(1); pv.set(x, y, z); m4.compose(pv, qq, sv); saltI.setMatrixAt(saltI.count++, m4);
  }
  saltI.instanceMatrix.needsUpdate = true;
  seaI.count = 0; for (let i = 0; i < 70; i++) { const x = 16 + hash(i * 3.3) * 26, y = -.5 - hash(i * 4.4) * 9, z = -1 - hash(i * 5.5) * 6; if (BED(x) > y - .25) continue; qq.identity(); sv.setScalar(1); pv.set(x + .4 * Math.sin(t * .5 + i), y, z); m4.compose(pv, qq, sv); seaI.setMatrixAt(seaI.count++, m4); } seaI.instanceMatrix.needsUpdate = true;
  if (C.shot === 'S4') {
    const d = diverDepth(t), sw = Math.sin(t * 5);
    DIVER.g.visible = true; DIVER.g.position.set(X0 + DIVX + .8 * seg(t, L(4), LEND(4)), -d * YS - .6, -3); DIVER.g.rotation.set(-.9, -.4, 0, 'YXZ');
    DIVER.legs[0].rotation.x = .35 * sw; DIVER.legs[1].rotation.x = -.35 * sw; DIVER.arms.forEach(a => a.rotation.set(-.3, 0, 0)); DIVER.hip.position.y = .9; DIVER.torso.rotation.x = 0;
  }
}

// ================================================================ the glass at home (at X1): salt water (coloured) with fresh water poured over a spoon
const X1 = -6000, GR = 4, GH = 12, SALTH = 5;
const HOME = new THREE.Group(); HOME.position.set(X1, 0, 0); scene.add(HOME);
const pourK = t => ss(seg(t, L(9) + 1.6, LEND(9) + .3));
{
  const table = new THREE.Mesh(new THREE.BoxGeometry(80, 2, 40).translate(0, -1, -8), M('#b07c4d', { r: .6 })); table.receiveShadow = true; HOME.add(table);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 120).translate(0, 50, -28), M('#f1e6d2', { r: 1 })); wall.receiveShadow = true; HOME.add(wall);
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(200, 14).translate(0, 7, -27.9), M('#9cc7c4', { r: .7 })); HOME.add(tile);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(GR, GR * .92, GH, 48, 1, true).translate(0, GH / 2, 0), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .02, transparent: true, opacity: .07, side: THREE.FrontSide, depthWrite: false }));
  glass.renderOrder = 7; HOME.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(GR * .92, GR * .92, .5, 48).translate(0, .25, 0), new THREE.MeshPhysicalMaterial({ color: '#e8f6f8', roughness: .05, transparent: true, opacity: .5 })); HOME.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(GR, .08, 6, 48).rotateX(Math.PI / 2).translate(0, GH, 0), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .02, transparent: true, opacity: .5 })); HOME.add(rim);
  var SALTC = new THREE.Mesh(new THREE.CylinderGeometry(GR * .975, GR * .93, SALTH - .5, 48).translate(0, (SALTH - .5) / 2 + .5, 0), new THREE.MeshStandardMaterial({ color: '#0a5ad6', roughness: .3, transparent: true, opacity: .96, depthWrite: false })); SALTC.renderOrder = 5; HOME.add(SALTC);
  // a salt jar and a little bottle of food colouring beside the glass
  HOME.add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3.6, 24).translate(-10, 1.8, -4), M('#f3f3ee', { r: .4 })), new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, .6, 24).translate(-10, 3.9, -4), M('#e8463c', { r: .5 })));
  HOME.add(new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 2.4, 16).translate(9, 1.2, -3), M('#2f7fd6', { r: .3 })), new THREE.Mesh(new THREE.ConeGeometry(.5, 1, 12).translate(9, 2.9, -3), M('#f4f1ea')));
  HOME.traverse(m => { if (m.isMesh && m.material.opacity === 1) { m.castShadow = true; m.receiveShadow = true; } });
}
const FRESHC = new THREE.Mesh(new THREE.CylinderGeometry(GR * .98, GR * .975, 1, 48).translate(0, .5, 0), new THREE.MeshPhysicalMaterial({ color: '#dff6fa', roughness: .05, transparent: true, opacity: .3, depthWrite: false })); FRESHC.renderOrder = 6; HOME.add(FRESHC);
const GLINE = new THREE.Mesh(new THREE.CylinderGeometry(GR * .99, GR * .99, .22, 48, 1, true).translate(0, SALTH, 0), new THREE.MeshBasicMaterial({ color: '#f4feff', transparent: true, opacity: .0, depthWrite: false, side: THREE.DoubleSide })); GLINE.renderOrder = 8; HOME.add(GLINE);
const SPOON = new THREE.Group(); HOME.add(SPOON);
{ const sm = M('#c9ced2', { r: .25, m: .9 }); const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, 6.29, Math.PI / 2, Math.PI / 2).scale(1.2, .35, .8), sm); const handle = new THREE.Mesh(new THREE.BoxGeometry(9, .14, .45).translate(5.3, 0, 0), sm); SPOON.add(bowl, handle); SPOON.traverse(m => m.castShadow = true); }
const JUG = new THREE.Group(); HOME.add(JUG);
{ const jm = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .03, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }); const body = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 6, 32, 1, true).translate(0, 3, 0), jm); body.renderOrder = 9; const water = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 3.6, 32).translate(0, 1.8, 0), new THREE.MeshPhysicalMaterial({ color: '#dff6fa', transparent: true, opacity: .35, depthWrite: false })); const spout = new THREE.Mesh(new THREE.ConeGeometry(.6, 1.4, 12, 1, true).rotateZ(-Math.PI / 2).translate(2.6, 5.6, 0), jm); JUG.add(body, water, spout); }
const STREAM = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, 1, 10).translate(0, -.5, 0), new THREE.MeshPhysicalMaterial({ color: '#eafcff', roughness: .02, transparent: true, opacity: .6, depthWrite: false })); STREAM.renderOrder = 9; HOME.add(STREAM);
function homeUpdate(t, C) {
  HOME.visible = C.world === 'home'; if (!HOME.visible) return;
  const k = C.shot === 'S9' ? pourK(t) : 1, fh = Math.max(.01, 4.2 * k);
  FRESHC.scale.y = fh; FRESHC.position.y = SALTH;
  const sy = SALTH + fh + .25;
  SPOON.position.set(-.6, sy, .6); SPOON.rotation.set(0, -.35, .07);
  const pouring = C.shot === 'S9' && k > 0 && k < .995;
  JUG.visible = false; JUG.position.set(-5.5, sy + 5.5, -.5); JUG.rotation.set(0, 0, lerp(-.2, -1.05, ss(seg(t, L(9) + 1.0, L(9) + 1.8))) * (k >= .995 ? 0 : 1));
  STREAM.visible = pouring; if (pouring) { STREAM.position.set(-.6, 40, .6); STREAM.scale.y = 40 - sy; }
  GLINE.material.opacity = (C.shot === 'S10' ? .55 + .3 * Math.sin(t * 5) : .3 * k);
}

// ================================================================ cameras
const BAND = (y, w, amp = 26, mix = .55) => ({ y, w, amp, mix, tilt: 0, pow: 1.2 });
const orbit = (look, dist, pitchDeg, yawDeg) => { const p = pitchDeg * Math.PI / 180, y = yawDeg * Math.PI / 180; return look.clone().add(V(Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist)); };
const OPEN = { look: V(-44, 2.6, 10), dist: 34, pitch: 46, yaw: -150 };
function cam(t) {
  let look, pos, fov = 30, band = BAND(.5, .1), world = 'lake', shot = '', aper = 9, win = 240;
  if (t < L(1)) {                                   // S0: the hook — the boat floating over the clear water, its shadow on the bottom
    shot = 'S0'; const k = eio(seg(t, 0, L(1) + .5)); look = OPEN.look.clone(); pos = orbit(look, lerp(OPEN.dist, 30, k), OPEN.pitch, lerp(OPEN.yaw, -140, k)); band = BAND(.55, .14, 20, .5); aper = 5;
  } else if (t < L(2)) {                            // S1: pull out — the lake in its bowl of limestone hills, the channel to the sea
    shot = 'S1'; const k = eio(seg(t, L(1), LEND(1))); look = V(-44, 0, 10).lerp(V(0, 0, -60), k);
    pos = orbit(look, Math.exp(lerp(Math.log(30), Math.log(520), k)), lerp(46, 40, k), lerp(-140, -180, k)); band = BAND(.5, .12, 22, .5); win = 700;
  } else if (t < L(3)) {                            // S2: low over the water — the boat "melayang", its shadow far below
    shot = 'S2'; const k = eio(u(t, 2)); look = V(BOATP.x - 1, 1.4, BOATP.z - 1); pos = orbit(look, lerp(22, 18, k), lerp(34, 38, k), lerp(-160, -135, k)); band = BAND(.5, .2, 14, .4); win = 160; aper = 3;
  } else if (t < L(4)) {                            // S3: a swimmer at the surface
    shot = 'S3'; const k = eio(u(t, 3)); look = V(-36, 0, 18); pos = orbit(look, lerp(11, 8.5, k), 26, lerp(20, 34, k)); band = BAND(.52, .09, 24, .5); win = 140; aper = 6;
  } else if (t < L(5)) {                            // S4: the dive, in the cutaway: down past the fresh layer into the salt layer
    shot = 'S4'; world = 'cut'; const k = eio(seg(t, L(4), L(4) + .9)), d = diverDepth(t);
    look = V(X0 + DIVX + 2, lerp(0, -d * YS * .6 - 1.5, k), -3); pos = V(look.x, look.y + 1, lerp(30, 36, k)); band = BAND(.5, .3, 10, .3); aper = 2;
  } else if (t < L(6)) {                            // S5: wider — the spring from the limestone hill feeds the top
    shot = 'S5'; world = 'cut'; const k = eio(seg(t, L(5), L(5) + 1.4)); look = V(X0 + lerp(DIVX + 2, -7, k), lerp(-4, -1, k), -3); pos = V(look.x, look.y + 2, lerp(36, 70, k)); band = BAND(.5, .3, 10, .3); aper = 2;
  } else if (t < L(7)) {                            // S6: pan right — the sea comes in at high tide and slides under
    shot = 'S6'; world = 'cut'; const k = eio(seg(t, L(6), L(6) + 1.2)); look = V(X0 + lerp(-7, 11, k), -2, -3); pos = V(look.x, 0, 70); band = BAND(.5, .3, 10, .3); aper = 2;
  } else if (t < L(9)) {                            // S7–S8: the whole slice — heavy salt stays down, light fresh floats
    shot = t < L(8) ? 'S7' : 'S8'; world = 'cut'; const k = eio(seg(t, L(7), L(9))); look = V(X0 + lerp(10, 0, eio(seg(t, L(7), L(7) + 1))), -5, -3); pos = V(look.x, -3, lerp(66, 60, k)); band = BAND(.5, .3, 10, .3); aper = 2;
  } else if (t < L(10)) {                           // S9: the glass at home — fresh water poured over a spoon onto coloured salt water
    shot = 'S9'; world = 'home'; const k = eio(u(t, 9)); look = V(X1, lerp(7.5, 7, k), 0); pos = V(X1 + lerp(4, 2, k), lerp(11, 9.5, k), lerp(50, 44, k)); band = BAND(.55, .16, 16, .5); aper = 5;
  } else if (t < L(11)) {                           // S10: close on the hazy line
    shot = 'S10'; world = 'home'; const k = eio(u(t, 10)); look = V(X1, SALTH + .5, 0); pos = V(X1 + lerp(3, 1.5, k), SALTH + 1.5, lerp(24, 19, k)); band = BAND(.5, .1, 20, .5); aper = 4;
  } else if (t < L(12)) {                           // S11: the landing; warga who look after the lake
    shot = 'S11'; const k = eio(u(t, 11)); look = V(0, 1.5, LB - 9); pos = orbit(look, lerp(34, 28, k), 30, lerp(-40, -20, k)); band = BAND(.5, .1, 22, .5); win = 180;
  } else if (t < L(13)) {                           // S12: back in the slice: the answer
    shot = 'S12'; world = 'cut'; const k = eio(u(t, 12)); look = V(X0, -5, -3); pos = V(X0, -3, lerp(66, 60, k)); band = BAND(.5, .3, 10, .3); aper = 2;
  } else {                                          // S13: back to the opening frame (the film loops)
    shot = 'S13'; const k = eio(seg(t, L(13), L(13) + 2.5)); look = V(-20, 0, 24).lerp(OPEN.look, k);
    pos = orbit(look, lerp(90, OPEN.dist, k), lerp(40, OPEN.pitch, k), lerp(-110, OPEN.yaw, k)); band = BAND(.55, .12, 22, .5); win = 240;
  }
  camera.position.copy(pos); camera.fov = fov; camera.near = Math.max(.05, Math.min(Math.abs(pos.y) + 1, pos.distanceTo(look)) * .02); camera.far = 30000;
  camera.updateProjectionMatrix(); camera.lookAt(look); camera.updateMatrixWorld();
  const focus = pos.distanceTo(look);
  const d = post.dof; d.focus = focus; d.aper = focus * aper; d.maxCoc = QS.has('nodof') ? 0 : 24; Object.assign(d.band, band);
  return { pos, look, world, shot, win };
}

// ================================================================ HUD
const ov = document.getElementById('ov'), g = ov.getContext('2d');
const proj = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; };
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
const CHUNKS_T = [];
LINES.forEach((s, i) => {
  const words = s.split(' '), ch = []; let cur = [];
  for (const w of words) { cur.push(w); if (cur.length >= 5 || cur.join(' ').length >= 24 || /[,.!?:]$/.test(w)) { ch.push(cur.join(' ')); cur = []; } }
  if (cur.length) ch.push(cur.join(' '));
  const tot = ch.reduce((a, c) => a + c.length + 2, 0); let acc = 0;
  ch.forEach(c => { const t0 = L(i) + (LEND(i) - L(i)) * acc / tot; acc += c.length + 2; CHUNKS_T.push({ t0: t0 - .05, text: c, line: i }); });
});
CHUNKS_T.forEach((c, k) => c.t1 = k + 1 < CHUNKS_T.length ? Math.min(CHUNKS_T[k + 1].t0, c.line === CHUNKS_T[k + 1].line ? 99 : LEND(c.line) + .5) : END);
const HL = /^(dua|rasa|tawar|asin|berat|ringan|cermin|melayang|kapur|pasang|sendok|garam|samar|warga|subscribe|tiga|eksperimennya|Labuan|Cermin|laut)/i;
function pill(x, y, text, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.font = `800 ${o.fs || 34}px Overpass`;
  const w = g.measureText(text).width + 44 + (o.dot ? 22 : 0), h = (o.fs || 34) + 26;
  const sx = clamp(x - w / 2, 30, W - 190 - w), sy = y - h / 2;
  if (o.leader) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(sx + w / 2, o.leader[1] > sy ? sy + h : sy); g.lineTo(o.leader[0], o.leader[1]); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(o.leader[0], o.leader[1], 6, 0, 7); g.fill(); }
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 3; g.fillStyle = o.bg || '#fffaf0'; rr(sx, sy, w, h, h / 2); g.fill(); g.shadowColor = 'transparent';
  if (o.dot) { g.fillStyle = o.dot; g.beginPath(); g.arc(sx + 24, sy + h / 2, 8, 0, 7); g.fill(); }
  g.fillStyle = o.fg || '#20251f'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, sx + 22 + (o.dot ? 22 : 0), sy + h / 2 + 2);
  if (o.src) { g.font = '600 20px "Overpass Mono"'; g.fillStyle = 'rgba(255,255,255,.95)'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.fillText(o.src, sx + 10, sy + h + 18); }
  g.restore();
}
function card(y, lines, src, a, o = {}) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  const fs = o.fs || 50;
  const w = Math.min(820, Math.max(...lines.map((l, k) => { g.font = `${k ? 700 : 800} ${k ? Math.round(fs * .62) : fs}px Overpass`; return g.measureText(l).width; })) + 70);
  const h = 34 + fs * 1.1 + (lines.length - 1) * fs * .78 + (src ? 34 : 0), x = 56, pop = .92 + .08 * a;
  g.translate(x, y); g.scale(pop, pop);
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 18; g.shadowOffsetY = 4; g.fillStyle = o.bg || '#fffaf0'; rr(0, 0, w, h, 18); g.fill(); g.shadowColor = 'transparent';
  if (o.accent) { g.fillStyle = o.accent; rr(0, 0, 12, h, 6); g.fill(); }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  lines.forEach((l, k) => { g.font = `${k ? 700 : 800} ${k ? Math.round(fs * .62) : fs}px Overpass`; g.fillStyle = k ? '#4a5148' : (o.fg || '#1f2a22'); g.fillText(l, 34, 24 + fs * .95 + k * fs * .78 + (k ? 6 : 0)); });
  if (src) { g.font = '600 21px "Overpass Mono"'; g.fillStyle = '#7a7f78'; g.fillText(src, 34, h - 18); }
  g.restore();
}
function arrow(x0, y0, x1, y1, col, wdt, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = wdt; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const an = Math.atan2(y1 - y0, x1 - x0), s = wdt * 2.6;
  g.beginPath(); g.moveTo(x1 + Math.cos(an) * s * .6, y1 + Math.sin(an) * s * .6); g.lineTo(x1 - Math.cos(an - .6) * s, y1 - Math.sin(an - .6) * s); g.lineTo(x1 - Math.cos(an + .6) * s, y1 - Math.sin(an + .6) * s); g.closePath(); g.fill(); g.restore();
}
// taste tag: a round badge with a drop, "TAWAR" (light) or "ASIN" (dark)
function taste(x, y, salt, a, label) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; const pop = .85 + .15 * ss(clamp(a)); g.translate(x, y); g.scale(pop, pop);
  g.font = '800 46px Overpass'; const txt = label || (salt ? 'ASIN!' : 'TAWAR'); const w = g.measureText(txt).width + 110, h = 84;
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 14; g.fillStyle = salt ? '#0e4f73' : '#f2fdff'; rr(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = salt ? '#9fe3ff' : '#2f9fd6'; g.beginPath(); g.moveTo(-w / 2 + 46, -24); g.bezierCurveTo(-w / 2 + 30, 0, -w / 2 + 26, 24, -w / 2 + 46, 24); g.bezierCurveTo(-w / 2 + 66, 24, -w / 2 + 62, 0, -w / 2 + 46, -24); g.fill();
  g.fillStyle = salt ? '#fff' : '#0e4f73'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, -w / 2 + 80, 3); g.restore();
}
function hud(t, C) {
  g.clearRect(0, 0, W, H);
  if (QS.has('nohud')) return;
  const sh = C.shot, ain = (a, b) => seg(t, a, a + .25) * (1 - seg(t, b - .25, b));
  // the question, always on top, below the top 200 px; big from frame 0
  { g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 3;
    g.font = '800 72px Overpass'; g.fillStyle = '#fff'; g.fillText('Kok bisa danau ini', 56, 272);
    g.fillText('airnya ', 56, 350); const w = g.measureText('airnya ').width; g.fillStyle = '#ffd23f'; g.fillText('dua rasa?', 56 + w, 350); g.restore(); }
  if (sh === 'S0') { taste(300, 470, false, 1, 'TAWAR di atas'); taste(300, 580, true, seg(t, .4, .8), 'ASIN di bawah'); }
  if (sh === 'S1') card(420, ['Danau Labuan Cermin', 'Biduk-Biduk, Berau, Kalimantan Timur'], null, ain(L(1) + 1.3, L(2)), { accent: '#2f9fa4', fs: 50 });
  if (sh === 'S1') { const [x, y] = proj(V(chX(-150), 0, -150)); pill(x + 60, y - 120, 'laut', { a: ain(LEND(1) - 1.4, L(2)), dot: '#1c5a78', leader: [x, y] }); }
  if (sh === 'S2') { card(420, ['Bening seperti cermin'], null, ain(L(2) + .3, L(3)), { accent: '#2f9fa4', fs: 50 });
    const bp = V(BOATP.x, groundY(BOATP.x, BOATP.z) + .05, BOATP.z), [x, y] = proj(bp); pill(x - 60, y + 150, 'bayangan perahu di dasar', { a: ain(L(2) + 1.6, L(3)), dot: '#20303c', leader: [x, y] }); }
  if (sh === 'S3') { const [x, y] = proj(SWIM.g.position.clone().add(V(0, .6, 0))); taste(x, y - 220, false, ain(L(3) + 1.6, L(4))); }
  if (sh === 'S4') {
    // depth ruler on the left of the slice
    const d = diverDepth(t), a = ain(L(4) + .1, L(5));
    if (a > 0) { g.save(); g.globalAlpha = a; for (let m = 0; m <= 5; m++) { const [x, y] = proj(V(X0 + 1.6, -m * YS, -.2)); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y); g.stroke(); g.font = '800 34px Overpass'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.fillText(m + ' m', x + 44, y); } g.restore(); }
    const [dx, dy] = proj(DIVER.g.position.clone().add(V(0, .6, 0)));
    pill(dx - 150, dy + 40, (d < .3 ? '0,0' : d.toFixed(1).replace('.', ',')) + ' m', { a, fs: 40, dot: d > 3 ? '#0e4f73' : '#7fe6f0' });
    taste(dx - 120, dy - 120, d > 3, ain(L(4) + .2, L(5)) * (d > 3 ? 1 : 1));
    const [hx, hy] = proj(V(X0 - 5, HALO, -.2)); pill(hx + 60, hy + 300, 'batas ±3 m', { a: ain(L(4) + 1.4, L(5)) * .95, fs: 30, src: 'sumber: Mongabay Indonesia, 2016' });
  }
  if (sh === 'S5') {
    const a = ain(L(5) + 1.0, L(6)), fl = (t * 1.2) % 1;
    for (let r = 0; r < 2; r++) { const [ax, ay] = proj(V(X0 - 10 + fl * 3 + r * 5, -1 - r * 1.2, -.2)), [bx, by] = proj(V(X0 - 7.5 + fl * 3 + r * 5, -1.1 - r * 1.2, -.2)); arrow(ax, ay, bx, by, 'rgba(235,252,255,.95)', 9, a); }
    const [x, y] = proj(V(X0 - 15, 4, -1.5)); pill(x + 120, y - 190, 'mata air pegunungan kapur', { a, dot: '#7fe6f0', leader: [x, y] });
    const [fx, fy] = proj(V(X0 - 2, -2.4, -.2)); taste(fx + 120, fy - 10, false, ain(L(5) + 1.8, L(6)), 'tawar');
  }
  if (sh === 'S6') {
    const a = ain(L(6) + 1.0, L(7)), fl = (t * 1.0) % 1;
    for (let r = 0; r < 2; r++) { const [ax, ay] = proj(V(X0 + 22 - fl * 3, -.6 - r * .5, -.2)), [bx, by] = proj(V(X0 + 17 - fl * 3, -.7 - r * .5, -.2)); arrow(ax, ay, bx, by, 'rgba(20,90,140,.95)', 10, a); }
    { const [ax, ay] = proj(V(X0 + 11, -1, -.2)), [bx, by] = proj(V(X0 + 5, -8, -.2)); arrow(ax, ay, bx, by, 'rgba(20,90,140,.95)', 10, a * seg(t, L(6) + 1.6, L(6) + 2)); }
    const [x, y] = proj(V(X0 + 20, 0, -2)); pill(x - 100, y - 220, 'air laut · masuk saat pasang', { a, dot: '#0e4f73', leader: [x, y] });
  }
  if (sh === 'S7' || sh === 'S8' || sh === 'S12') {
    const [tx, ty] = proj(V(X0 - 3, -2.3, -.2)), [bx, by] = proj(V(X0 - 3, -8.5, -.2));
    const aS = sh === 'S7' ? ain(L(7) + 1.4, L(8) + .3) : sh === 'S8' ? 1 : ain(L(12) + .6, END);
    const aF = sh === 'S8' ? ain(L(8) + .3, L(9)) : sh === 'S12' ? ain(L(12) + 1.4, END) : 0;
    taste(bx + 60, Math.max(by, 1250), true, aS, 'ASIN · berat'); taste(tx + 60, Math.min(ty, 990), false, aF, 'TAWAR · ringan');
    if (sh === 'S7') card(420, ['Air asin lebih berat'], 'sumber: Wikipedia, "Halocline"', ain(L(7) + 1.4, L(8)), { accent: '#0e4f73', fs: 50 });
    if (sh === 'S12') card(420, ['Asin = berat → di bawah', 'Tawar = ringan → di atas'], null, ain(L(12) + 2.2, END), { accent: '#2f9fa4', fs: 48 });
  }
  if (sh === 'S9') {
    card(420, ['Coba di rumah!'], null, ain(L(9) + .2, L(10)), { accent: '#e8463c', fs: 54 });
    const [sx, sy] = proj(V(X1 + 2, 2.5, GR)); pill(sx + 120, sy + 170, 'air garam + pewarna', { a: ain(L(9) + 2.6, L(10)), dot: '#2f7fd6', leader: [sx, sy] });
    const [px, py] = proj(SPOON.position.clone().add(HOME.position)); pill(px - 200, py - 170, 'tuang lewat sendok', { a: ain(L(9) + 1.4, L(10)), dot: '#c9ced2', leader: [px, py] });
  }
  if (sh === 'S10') { const [x, y] = proj(V(X1 + GR, SALTH, 0)); pill(x - 120, y + 230, 'garis samar', { a: ain(L(10) + .5, L(11)), dot: '#f4feff', leader: [x - 8, y], src: 'disebut haloklin' }); }
  if (sh === 'S11') card(420, ['Dikelola & dijaga', 'warga setempat'], 'sumber: Mongabay 2016 · GNFI 2025', ain(L(11) + .4, L(12)), { accent: '#3f8f5a', fs: 52 });
  if (sh === 'S13') { pill(320, 470, 'SUBSCRIBE', { a: ain(L(13) + 2.0, END + 1), bg: '#e8463c', fg: '#fff', fs: 44 }); pill(330, 570, 'Coba eksperimennya!', { a: ain(L(13) + .3, END + 1), fs: 36, dot: '#2f7fd6' }); }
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
  const C = cam(t), lake = C.world === 'lake';
  TERRAIN.visible = WATER.visible = LANDING.visible = lake;
  treesUpdate(C); boatUpdate(t, C); cutUpdate(t, C); homeUpdate(t, C);
  // sparkles near the camera's look point
  SPARK.count = 0;
  if (lake) { for (let i = 0; i < 240; i++) { const x = C.look.x + (hash(i * 3.1) - .5) * C.win * .5, z = C.look.z + (hash(i * 7.3) - .5) * C.win * .5; if (lakeD(x, z) > .97) continue; const tw = Math.max(0, Math.sin(t * 3 + i * 1.7)); if (tw < .6 || (C.pos.y > 100 && i % 3)) continue; qq.identity(); sv.setScalar((tw - .6) * 2.5 * (C.pos.y > 100 ? 1.6 : 1)); pv.set(x, .03, z); m4.compose(pv, qq, sv); SPARK.setMatrixAt(SPARK.count++, m4); } SPARK.instanceMatrix.needsUpdate = true; }
  // people in the lake world
  for (const P of [SWIM, ...WARGA]) P.g.visible = false;
  if (C.shot === 'S3') { const sw = t * 3.2; SWIM.g.visible = true; SWIM.g.position.set(-36 + .25 * seg(t, L(3), L(4)), -.05, 18.5); SWIM.g.rotation.set(-1.45, .9, 0, 'YXZ'); SWIM.hip.position.y = .9; SWIM.arms[0].rotation.set(sw % 6.283 - 3.14, 0, 0); SWIM.arms[1].rotation.set((sw + 3.14) % 6.283 - 3.14, 0, 0); SWIM.legs[0].rotation.x = .3 * Math.sin(sw * 2); SWIM.legs[1].rotation.x = -.3 * Math.sin(sw * 2); SWIM.torso.rotation.x = 0; }
  if (C.shot === 'S11') { poseStand(WARGA[0], -1, 1.15, LB - 10, Math.PI, t, 0); poseStand(WARGA[1], 1.2, 1.15, LB - 12, Math.PI + .5, t, 1); poseStand(WARGA[2], 4.5, 1.15, LB - 13.5, Math.PI - .3, t, 2); WARGA[1].arms[1].rotation.x = -1.2 + .2 * Math.sin(t * 2); }
  const span = lake ? clamp(C.pos.y * 1.4, 30, 900) : C.world === 'cut' ? 70 : 40;
  const S = sky.apply(12000, C.look, span, { az: 150, fog: lake ? .00008 * clamp(500 / Math.max(C.pos.y, 1), .2, 1) : .0015 });
  const G = post.grade.uniforms;
  G.expo.value = S.expo * (C.world === 'home' ? 1.0 : 1.06); G.sat.value = 1.3; G.contrast.value = .3; G.warm.value = C.world === 'home' ? .12 : .2; G.amt.value = .3;
  post.composer.render();
  hud(t, C);
  window.SHOT = C.shot;
}
// events for the mix
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  LS.forEach((t, i) => add('line', t, { i }));
  add('splash', L(3) + .1); add('dive', L(4)); add('under', L(4) + .7); add('surface', L(9)); add('dive', L(12) - .1, { soft: 1 }); add('surface', L(13));
  for (let m = 1; m <= 4; m++) { const k = (m - .3) / 3.7; add('tick', L(4) + .2 + (LEND(4) - .4 - L(4)) * Math.acos(1 - 2 * k) / Math.PI); }
  add('ding', L(4) + (LEND(4) - L(4)) * .62);
  add('pour', L(9) + 1.6, { d: LEND(9) + .3 - L(9) - 1.6 }); add('shimmer', L(10) + .5);
  for (const [i, d] of [[0, .4], [1, 1.3], [2, .3], [2, 1.6], [3, 1.6], [5, 1.0], [5, 1.8], [6, 1.0], [7, 1.4], [8, .3], [9, .2], [9, 1.4], [9, 2.6], [11, .4], [12, .6], [12, 1.4], [12, 2.2], [13, .3], [13, 2.0]]) add('pop', L(i) + d);
  add('tl', 0, { ls: LS, le: LE, end: END });
  return ev.sort((a, b) => a.t - b.t);
}
window.render = render; window.DUR = END; window.EV = events();
render(parseFloat(QS.get('t') ?? '0'));
window.READY = true;

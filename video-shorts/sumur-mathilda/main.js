// Kok Bisa? #17 — Sumur Mathilda: kota yang lahir dari satu sumur (3D illustrated, vertical 1080×1920)
// Post (tilt-shift DOF + grade), sky and the facade shader are adapted from the Lemo-Opuscar tilt-shift demo (MIT).
// The world (a generic bay town on hills, a fishing village, a wooden derrick, a refinery), the earth cutaway, the story and the timeline are this film's own.
// Buildings and people are generic miniatures, not likenesses of real buildings or of J.H. Menten. Facts: see FACTS.md.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from './post.js';
import { clamp, seg, lerp, ss, eio, hash, mulberry } from '/core/lib.js';
import { GB } from './geo.js';
import { makeSky } from './sky.js';
import { growMaterial, U } from './town.js';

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
post.bloom.strength = .2; post.bloom.threshold = 1.05; post.bloom.radius = .5;
const sky = makeSky(scene, renderer);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const n2 = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash(a * 127.1 + b * 311.7); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); };

// ================================================================ timeline: narration line starts drive everything
const LINES = [
  'Ulang tahun kota ini, hari mengebor minyak!',
  'Kok bisa? Ini Balikpapan, Kalimantan Timur.',
  'Dulu, Balikpapan hanyalah kampung nelayan kecil di tepi teluk.',
  'Lalu datang J.H. Menten, insinyur tambang Belanda, mencari minyak di Kalimantan.',
  'Tanggal 10 Februari 1897, sumur pertama mulai dibor. Namanya: Mathilda.',
  'Menurut cerita, Mathilda adalah nama anak Menten.',
  'Tapi, kok bisa ada minyak di dalam tanah?',
  'Jutaan tahun lalu, sisa tumbuhan dan makhluk kecil terkubur lumpur, lalu perlahan berubah jadi minyak.',
  'Minyak itu terperangkap di pori-pori batuan, tertutup lapisan yang rapat. Bor menembusnya, dan minyak pun naik.',
  'Kabar minyak menarik banyak orang. Tahun 1907, perusahaan minyak BPM berkantor di sini. Jalan, dermaga, kantor, dan rumah pegawai dibangun.',
  'Pendatang dari Banjar, Bugis, dan Jawa ikut bekerja, dan kampung kecil itu tumbuh jadi kota.',
  'Saat Perang Dunia Kedua, kilangnya hancur, lalu dibangun kembali. Tahun 1965, Pertamina mengambil alih.',
  'Karena itulah, tanggal pengeboran sumur Mathilda ditetapkan sebagai hari jadi Kota Balikpapan.',
  'Tapi minyak juga membawa risiko. Tahun 2018, tumpahan minyak merusak terumbu karang Teluk Balikpapan.',
  'Jadi, kota ini lahir dari satu sumur. Menurut kamu, Balikpapan tanpa minyak bakal seperti apa? Jangan lupa subscribe!',
];
const SPOKEN_WORDS = [7, 6, 9, 12, 15, 7, 8, 15, 16, 24, 16, 18, 12, 16, 18];
let LS = [], LE = [], END = 0;
{ let t = 0; for (const n of SPOKEN_WORDS) { LS.push(+t.toFixed(2)); t += n / 2.45; LE.push(+t.toFixed(2)); t += .45; } END = t + 1.0; }
try { const r = await fetch('voice.json'); if (r.ok) { const v = await r.json(); LS = v.ls; LE = v.le; END = v.end; } } catch (e) { }
const L = i => LS[i], LEND = i => LE[i];
const STEP_HZ = 8;
const stepT = t => Math.floor(t * STEP_HZ + 1e-6) / STEP_HZ;
// story state
const WAR1 = () => L(11) + (L(12) - L(11)) * .45;   // end of the ruin phase
const TG = t => {                                      // how far the town has grown (0 = fishing village, 1 = today)
  if (t < L(2)) return 1;
  if (t < L(9)) return 0;
  if (t < L(10)) return lerp(0, .38, ss(seg(stepT(t), L(9) + .3, LEND(9) - .2)));
  if (t < L(11)) return lerp(.38, .62, ss(seg(stepT(t), L(10) + .2, LEND(10))));
  if (t < WAR1()) return .62;
  if (t < L(12)) return lerp(.62, 1, ss(seg(stepT(t), WAR1() + .2, LEND(11))));
  return 1;
};
const ruin = t => t >= L(11) && t < WAR1();
const derrickK = t => (t >= L(4) && t < L(11)) ? ss(seg(t, L(4) + .2, L(4) + 1.5)) : 0;

// ================================================================ the bay: water to the north (−z), hills to the south
const shoreZ = x => 10 * Math.sin(x / 120) + 5 * Math.sin(x / 37 + 1);
const DER = { x: 20, z: 118 };                          // the derrick on its hill
const REF = { x0: 150, x1: 340, z0: 22, z1: 150 };      // the refinery flat
const inRef = (x, z, p = 0) => x > REF.x0 - p && x < REF.x1 + p && z > REF.z0 - p && z < REF.z1 + p;
const groundY = (x, z) => {
  const d = z - shoreZ(x);
  let y = lerp(-3, 1.0, ss(clamp((d + 6) / 12)));
  if (d > 0) y += (n2(x / 95, z / 95) * 34 + n2(x / 31, z / 31) * 6) * ss(clamp((d - 25) / 140));
  const dd = Math.hypot(x - DER.x, z - DER.z); y += 14 * ss(clamp(1 - dd / 60));
  if (inRef(x, z, 30)) { const k = ss(clamp(1 - Math.max(REF.x0 - x, x - REF.x1, REF.z0 - z, z - REF.z1, 0) / 30)); if (d > 4) y = lerp(y, 1.2, k); }
  return y;
};
const DY0 = (() => { let s = 0; for (let k = 0; k < 9; k++) s += groundY(DER.x + (k % 3 - 1) * 3, DER.z + (Math.floor(k / 3) - 1) * 3); return s / 9; })();
const flatDer = (x, z, y) => { const dd = Math.hypot(x - DER.x, z - DER.z); return lerp(y, DY0, ss(clamp(1 - (dd - 6) / 6))); };
const gY = (x, z) => flatDer(x, z, groundY(x, z));
{
  const g = new THREE.PlaneGeometry(2400, 1500, 300, 190).rotateX(-Math.PI / 2).translate(0, 0, 600);
  const pa = g.attributes.position, col = [];
  const cS = new THREE.Color('#c7b48a'), cG = new THREE.Color('#5f7a3d'), cD = new THREE.Color('#47602f'), cR = new THREE.Color('#9a7a55');
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i), y = gY(x, z); pa.setY(i, y);
    const d = z - shoreZ(x), n = n2(x / 9, z / 9);
    const c = cS.clone().lerp(cG, ss(clamp((d - 3) / 8))).lerp(cD, .5 * n * ss(clamp((d - 20) / 40))).lerp(cR, inRef(x, z) ? .6 : 0);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.receiveShadow = true; m.userData.bay = 1; scene.add(m);
}
const SEA = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f7489', roughness: .12, metalness: .2 }));
SEA.receiveShadow = true; scene.add(SEA);

// ================================================================ town: roads, colonial offices and bungalows, kampung houses, modern towers, a wharf
const TOWN = new GB(), LOTS = [], ROADS = [];
const CORE = { x: -40, z: 60 };
const road = (pts, w, g0) => ROADS.push({ pts, w, g0 });
{
  const sh = []; for (let x = -330; x <= 360; x += 6) sh.push([x, shoreZ(x) + 9]); road(sh, 7, .06);
  for (const [x, g0] of [[-200, .2], [-120, .14], [-40, .08], [60, .16], [130, .22]]) { const p = []; for (let z = shoreZ(x) + 9; z < 330; z += 5) if (Math.hypot(x - DER.x, z - DER.z) > 18) p.push([x + 6 * Math.sin(z / 40), z]); road(p, 6, g0); }
  for (const [z, g0] of [[120, .26], [200, .4], [280, .5]]) { const p = []; for (let x = -300; x < 140; x += 5) if (Math.hypot(x - DER.x, z - DER.z) > 18) p.push([x, z + 8 * Math.sin(x / 50)]); road(p, 5, g0); }
}
const nearRoad = (x, z, pad) => ROADS.some(r => r.pts.some(([a, b]) => Math.abs(a - x) < r.w / 2 + pad && Math.abs(b - z) < r.w / 2 + pad));
{
  for (const r of ROADS) {
    TOWN.BT = [r.g0, .04, -2];
    for (let k = 0; k + 1 < r.pts.length; k++) {
      const [x0, z0] = r.pts[k], [x1, z1] = r.pts[k + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = -dz / l * r.w / 2, nz = dx / l * r.w / 2;
      if (inRef(x0, z0) || inRef(x1, z1)) continue;
      const y0 = gY(x0, z0) + .14, y1 = gY(x1, z1) + .14;
      TOWN.quad([x0 - nx, y0, z0 - nz], [x1 - nx, y1, z1 - nz], [x1 + nx, y1, z1 + nz], [x0 + nx, y0, z0 + nz], [0, 1, 0], '#6b655c');
    }
  }
  const R = mulberry(1897);
  for (let x = -330; x < 150; x += 13) for (let z = 10; z < 340; z += 13) {
    const px = x + (R() - .5) * 4, pz = z + (R() - .5) * 4, d = pz - shoreZ(px);
    if (d < 16 || Math.hypot(px - DER.x, pz - DER.z) < 24 || nearRoad(px, pz, 4) || inRef(px, pz, 8)) continue;
    const sl = Math.abs(gY(px + 4, pz) - gY(px - 4, pz)) + Math.abs(gY(px, pz + 4) - gY(px, pz - 4)); if (sl > 6) continue;
    const r = Math.hypot(px - CORE.x, pz - CORE.z), h1 = R(), h2 = R();
    let type = null, g0 = 9;
    if (r < 120 && h1 < .5) { type = r < 55 && h2 < .5 ? 'office' : 'bungalow'; g0 = .04 + r / 120 * .3 + R() * .03; }
    else if (r < 300 && h1 < .78) { type = 'kampung'; g0 = .36 + r / 300 * .22 + R() * .03; }
    else if (r < 230 && h1 < .95) { type = 'tower'; g0 = .66 + r / 230 * .3; }
    if (!type) continue;
    LOTS.push({ x: px, z: pz, y: gY(px, pz), type, g0, r, s: R(), rot: R() < .5 });
  }
  for (const o of LOTS) {
    const { x, z, y, s } = o; TOWN.BT = [o.g0, .03, y - 2];
    if (o.type === 'bungalow') {
      const a = 4, b = 3; TOWN.box(x - a, x + a, y - 2, y + 1.1, z - b, z + b, '#5a4634');
      TOWN.box(x - a, x + a, y + 1.1, y + 4.1, z - b, z + b, s < .5 ? '#efe9dc' : '#e4dcc6', '#e4dcc6', { facade: true, wp: [2.6, 3, 3000 + s * 900] });
      TOWN.gable(x - a - .7, x + a + .7, z - b - .9, z + b + .9, y + 4.1, 2.2, s < .4 ? '#8e3b2c' : '#6b4b3a', '#efe9dc', true);
    } else if (o.type === 'office') {
      const a = 7, b = 4.5; TOWN.box(x - a, x + a, y - 2, y + 7.2, z - b, z + b, '#f2efe6', '#f2efe6', { facade: true, wp: [3, 3.6, 3000 + s * 900] });
      TOWN.gable(x - a - .5, x + a + .5, z - b - .6, z + b + .6, y + 7.2, 2.6, '#9a3f2e', '#f2efe6', true);
    } else if (o.type === 'kampung') {
      const a = 3 + s, b = 2.5; TOWN.box(x - a, x + a, y - 2, y + 3.2, z - b, z + b, ['#d9c7a0', '#c8a77a', '#e0d6c0', '#b9c7c2'][Math.floor(s * 4)], '#d9c7a0', { facade: true, wp: [2.4, 3, 3000 + s * 900] });
      TOWN.gable(x - a - .5, x + a + .5, z - b - .6, z + b + .6, y + 3.2, 1.6, ['#8a8f92', '#a0522d', '#7b5a44', '#9aa2a6'][Math.floor(s * 4)], '#d9c7a0', !o.rot);
    } else {
      const a = 6 + s * 4, b = 5 + (1 - s) * 3, hgt = 12 + (1 - o.r / 230) * 46 * (.4 + .6 * s);
      TOWN.box(x - a, x + a, y - 2, y + hgt, z - b, z + b, ['#e8e6e0', '#d4dbe0', '#ece4d6', '#c9d2d8'][Math.floor(s * 4)], '#bfc3c4', { facade: true, wp: [3.2, 3.6, (s < .5 ? 2000 : 0) + s * 900] });
      TOWN.box(x - a + 1, x - a + 4, y + hgt, y + hgt + 2, z - b + 1, z - b + 3, '#a9adb0');
    }
  }
  // the colonial wharf (a long pier into the bay) and, later, a concrete port
  TOWN.BT = [.78, .04, -3];
  { const x0 = 40, z0 = shoreZ(x0) + 4; TOWN.box(x0 - 60, x0 + 60, -3, 1.6, z0 - 40, z0, '#b9b6ae'); for (let k = 0; k < 4; k++) TOWN.box(x0 - 50 + k * 30, x0 - 46 + k * 30, 1.6, 16, z0 - 36, z0 - 33, '#d9862e'); }
}
const TOWNM = new THREE.Mesh(TOWN.build(), growMaterial()); TOWNM.castShadow = TOWNM.receiveShadow = true; TOWNM.userData.bay = 1; scene.add(TOWNM);

// ================================================================ the refinery: tanks, columns, a flare stack; its ruins during the war
const REFB = new GB(), RUINB = new GB();
{
  const R = mulberry(1922);
  let k = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const x = REF.x0 + 22 + i * 34, z = REF.z0 + 26 + j * 32, r = 8 + R() * 3, h = 8 + R() * 3, g0 = .22 + k * .012 + (i > 2 ? .45 : 0); k++;
    REFB.BT = [g0, .03, .5]; REFB.cyl(x, z, r, 1.2, 1.2 + h, i % 2 ? '#ecebe6' : '#e2e0d8', 20); REFB.cyl(x, z, r * .3, 1.2 + h, 1.4 + h, '#c9c7c0', 12);
    RUINB.BT = [0, 0, 0]; RUINB.cyl(x, z, r, 1.2, 1.2 + 1.5 + R() * 2.5, '#2b2724', 20, false); RUINB.disc(x, z, r * .95, r * .95, 1.6, '#151311', 20);
  }
  REFB.BT = [.3, .04, .5];
  for (const [x, z, r, h] of [[REF.x1 - 20, REF.z0 + 30, 2.2, 34], [REF.x1 - 30, REF.z0 + 36, 1.6, 28], [REF.x1 - 22, REF.z0 + 48, 1.8, 30]]) {
    REFB.cyl(x, z, r, 1.2, 1.2 + h, '#cfd3d4', 14);
    for (let y = 6; y < h; y += 6) REFB.cyl(x, z, r + .3, 1.2 + y, 1.6 + y, '#8a8e90', 14);
    RUINB.cyl(x, z, r, 1.2, 1.2 + h * .25, '#2b2724', 12, false);
  }
  REFB.cyl(REF.x1 - 8, REF.z1 - 20, 1.3, 1.2, 46, '#e9e9e9', 12); for (let y = 10; y < 46; y += 9) REFB.cyl(REF.x1 - 8, REF.z1 - 20, 1.35, y, y + 4.5, '#c8402e', 12);
  for (let z = REF.z0 + 12; z < REF.z1 - 8; z += 30) REFB.box(REF.x0 + 10, REF.x1 - 30, 4, 5.2, z, z + 2, '#9aa0a2');
  REFB.BT = [.24, .04, -2]; REFB.box(REF.x0 + 30, REF.x0 + 60, -2, 1.4, shoreZ(REF.x0 + 45) - 55, shoreZ(REF.x0 + 45) + 2, '#9c9890');
  for (let i = 0; i < 60; i++) { const x = REF.x0 + 10 + R() * (REF.x1 - REF.x0 - 20), z = REF.z0 + 10 + R() * (REF.z1 - REF.z0 - 20), s = 1 + R() * 2.5; RUINB.box(x - s, x + s, 1.2, 1.2 + R() * 1.5, z - s, z + s, R() < .5 ? '#3a342e' : '#4a4038'); }
}
const REFM = new THREE.Mesh(REFB.build(), growMaterial()); REFM.castShadow = REFM.receiveShadow = true; scene.add(REFM);
const RUINM = new THREE.Mesh(RUINB.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); RUINM.castShadow = RUINM.receiveShadow = true; scene.add(RUINM);
const FLARE = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5, 10).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.6, .4), toneMapped: false })); FLARE.position.set(REF.x1 - 8, 46, REF.z1 - 20); scene.add(FLARE);

// ================================================================ the fishing village on stilts, with canoes (always there)
const VIL = new GB(), VX = [];
{
  const R = mulberry(19);
  for (let x = -230; x < -10; x += 15 + R() * 6) {
    const z = shoreZ(x) - 3 - R() * 6, a = 2.6 + R(), b = 2.2 + R() * .6, f = 1.8;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) VIL.box(x + sx * (a - .3) - .15, x + sx * (a - .3) + .15, -3, f, z + sz * (b - .3) - .15, z + sz * (b - .3) + .15, '#5a4634');
    VIL.box(x - a, x + a, f, f + .3, z - b, z + b, '#8a6a48');
    VIL.box(x - a + .3, x + a - .3, f + .3, f + 2.6, z - b + .3, z + b - .3, R() < .5 ? '#a88a60' : '#9a7a52');
    VIL.gable(x - a - .4, x + a + .4, z - b - .5, z + b + .5, f + 2.6, 1.7, '#6e5638', '#9a7a52', true);
    VIL.box(x - .7, x + .7, f, f + .2, z + b, shoreZ(x) + 6, '#8a6a48');
    VX.push({ x, z });
  }
  { const x0 = -70, z0 = shoreZ(x0) + 4; VIL.box(x0 - 3, x0 + 3, .9, 1.4, z0 - 70, z0, '#8a6a48'); for (let z = z0 - 70; z < z0; z += 6) for (const s of [-1, 1]) VIL.box(x0 + s * 2.6 - .3, x0 + s * 2.6 + .3, -3, .9, z - .3, z + .3, '#5a4634'); VIL.box(x0 - 14, x0 + 14, .9, 1.4, z0 - 82, z0 - 70, '#8a6a48'); }
}
const VILM = new THREE.Mesh(VIL.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 })); VILM.castShadow = VILM.receiveShadow = true; scene.add(VILM);
const canoeG = mergeGeometries([new THREE.CylinderGeometry(.55, .2, 6, 8, 1).rotateZ(Math.PI / 2).scale(1, .45, 1).toNonIndexed(), new THREE.BoxGeometry(5.2, .08, .7).translate(0, .22, 0).toNonIndexed()].map(g => { g.deleteAttribute('uv'); return g; }));
const CANOES = new THREE.InstancedMesh(canoeG, new THREE.MeshStandardMaterial({ color: '#6b4a32', roughness: .8 }), 16); CANOES.castShadow = true; CANOES.frustumCulled = false; scene.add(CANOES);
const CAN = Array.from({ length: 12 }, (_, i) => ({ x: -240 + i * 19 + hash(i) * 8, z: shoreZ(-240 + i * 19) - 14 - hash(i * 3) * 30, r: hash(i * 7) * 3 }));

// steamboat (arrives in the 1890s) and modern tankers
function boat(hull, cab, funnel, len) {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 });
  const h = new THREE.Mesh(new THREE.BoxGeometry(len, 2, len * .22).translate(0, .4, 0), M(hull)); g.add(h);
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(len * .11, len * .11, 2, 3, 1).rotateY(Math.PI / 6).translate(len / 2, .4, 0).scale(1, 1, 1), M(hull)); g.add(bow);
  const c = new THREE.Mesh(new THREE.BoxGeometry(len * .3, 1.8, len * .16).translate(-len * .1, 2.3, 0), M(cab)); g.add(c);
  const f = new THREE.Mesh(new THREE.CylinderGeometry(len * .03, len * .03, 3, 10).translate(-len * .05, 4.4, 0), M(funnel)); g.add(f);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(g); return g;
}
const STEAM = boat('#3a3430', '#e9e2d0', '#b0352a', 16);
const TANKERS = [boat('#8a2f2a', '#f0f0ea', '#2f3a48', 80), boat('#2f4f6a', '#f0f0ea', '#c8402e', 70)];

// ================================================================ the wooden derrick (Mathilda), a cable-tool rig
function derrickGeo() {
  const parts = [], beam = (a, b, r) => { const d = b.clone().sub(a), l = d.length(); const g = new THREE.CylinderGeometry(r, r, l, 5).translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); g.deleteAttribute('uv'); parts.push(g.toNonIndexed()); };
  const Hh = 15, b0 = 2.4, b1 = .55, P = (sx, sz, y) => { const k = y / Hh, w = lerp(b0, b1, k); return V(sx * w, y, sz * w); };
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(P(sx, sz, 0), P(sx, sz, Hh), .13);
  for (let y = 2.2; y < Hh; y += 2.6) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { beam(P(a[0], a[1], y), P(b[0], b[1], y), .07); beam(P(a[0], a[1], y), P(b[0], b[1], y + 2.6 > Hh ? Hh : y + 2.6), .05); }
  const plat = new THREE.BoxGeometry(7, .35, 7).translate(0, .18, 0); plat.deleteAttribute('uv'); parts.push(plat.toNonIndexed());
  const top = new THREE.BoxGeometry(1.6, .4, 1.6).translate(0, Hh + .2, 0); top.deleteAttribute('uv'); parts.push(top.toNonIndexed());
  const shed = new THREE.BoxGeometry(3.4, 2.4, 2.6).translate(4.6, 1.2, 1.5); shed.deleteAttribute('uv'); parts.push(shed.toNonIndexed());
  const roof = new THREE.BoxGeometry(3.9, .2, 3.1).translate(4.6, 2.5, 1.5); roof.deleteAttribute('uv'); parts.push(roof.toNonIndexed());
  return mergeGeometries(parts);
}
const DGEO = derrickGeo(), WOOD = new THREE.MeshStandardMaterial({ color: '#7a5636', roughness: .85 });
const DERRICK = new THREE.Group(); DERRICK.position.set(DER.x, DY0, DER.z); DERRICK.rotation.y = .5; scene.add(DERRICK);
{ const m = new THREE.Mesh(DGEO, WOOD); m.castShadow = m.receiveShadow = true; DERRICK.add(m); }
const BIT = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 2.2, 8).translate(0, 1.1, 0), new THREE.MeshStandardMaterial({ color: '#4a4a4e', roughness: .4, metalness: .6 })); DERRICK.add(BIT);
const CABLE = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1, 4).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: '#2a2a2a' })); DERRICK.add(CABLE);
const SIGN = new THREE.Group(); scene.add(SIGN); SIGN.position.set(DER.x - 5, 0, DER.z - 9); SIGN.position.y = gY(SIGN.position.x, SIGN.position.z); SIGN.rotation.y = Math.PI + .25;
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#e9dcb8'; x.fillRect(0, 0, 512, 160); x.strokeStyle = '#5a4634'; x.lineWidth = 12; x.strokeRect(6, 6, 500, 148);
  x.fillStyle = '#3a2a1c'; x.font = '800 86px Overpass'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MATHILDA', 256, 84);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, .12), [WOOD, WOOD, WOOD, WOOD, new THREE.MeshStandardMaterial({ map: tex, roughness: .8 }), WOOD]); board.position.y = 1.9; board.castShadow = true; SIGN.add(board);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.14, 1.9, .14).translate(s * 1.3, .95, -.05), WOOD); p.castShadow = true; SIGN.add(p); }
}

// ================================================================ trees on the hills (cut where the town grows)
const TREE = (() => {
  const t = new THREE.CylinderGeometry(.18, .3, 4, 6).translate(0, 2, 0); t.deleteAttribute('uv');
  const cr = [[0, 5.4, 0, 2.4], [-1.2, 4.6, .6, 1.6], [1.1, 4.8, -.5, 1.7]].map(([x, y, z, r]) => { const g = new THREE.IcosahedronGeometry(r, 1).scale(1, .8, 1).translate(x, y, z); g.deleteAttribute('uv'); return g.toNonIndexed(); });
  return { trunk: t.toNonIndexed(), crown: mergeGeometries(cr) };
})();
const MAXT = 40000;
const trunkI = new THREE.InstancedMesh(TREE.trunk, new THREE.MeshStandardMaterial({ color: '#6b4a34', roughness: .9 }), MAXT);
const crownI = new THREE.InstancedMesh(TREE.crown, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), MAXT);
const lowI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.8, 0).scale(1, .8, 1).translate(0, 5, 0), new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), MAXT);
for (const o of [trunkI, crownI, lowI]) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
const GC = ['#2d6a33', '#3b7c37', '#2a5e2f', '#4a8a3c', '#356f3e', '#567f35'].map(c => new THREE.Color(c));
const FOREST = [];
{
  const R = mulberry(77);
  for (let x = -1100; x < 1100; x += 7.5) for (let z = -40; z < 1300; z += 7.5) {
    const px = x + (R() - .5) * 5, pz = z + (R() - .5) * 5, d = pz - shoreZ(px); if (d < 6) continue;
    if (Math.hypot(px - DER.x, pz - DER.z) < 30) continue;
    let cut = 9;
    if (inRef(px, pz, 4)) cut = .2;
    else if (Math.abs(px) < 420 && pz < 380) {
      for (const o of LOTS) { const lim = o.type === 'tower' ? 14 : 9; if (Math.abs(o.x - px) < lim && Math.abs(o.z - pz) < lim) { cut = Math.min(cut, o.g0 - .01); } }
      for (const r of ROADS) for (const [a, b] of r.pts) if (Math.abs(a - px) < r.w / 2 + 3 && Math.abs(b - pz) < r.w / 2 + 3) cut = Math.min(cut, r.g0 - .01);
      if (cut === 9 && Math.hypot(px - CORE.x, pz - CORE.z) < 300 && R() < .55) cut = .4 + R() * .55;   // thinning as the town fills in
    }
    FOREST.push({ x: px, z: pz, y: gY(px, pz), s: .8 + R() * .6, r: R() * 6.28, c: R(), cut });
  }
}
const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = V(1, 1, 1), pv = V(0, 0, 0), YA = V(0, 1, 0);
function treesUpdate(t, C) {
  let n = 0, nl = 0; const far = C.pos.y > 230, tg = TG(t), win = C.win;
  if (C.world === 'bay') for (const T of FOREST) {
    if (tg > T.cut) continue; if (Math.abs(T.x - C.look.x) > win || Math.abs(T.z - C.look.z) > win * 1.3) continue; if (n >= MAXT - 10 || nl >= MAXT - 10) break;
    qq.setFromAxisAngle(YA, T.r); sv.setScalar(T.s); pv.set(T.x, T.y, T.z); m4.compose(pv, qq, sv);
    const col = GC[Math.floor(T.c * GC.length)];
    if (far) { lowI.setMatrixAt(nl, m4); lowI.setColorAt(nl++, col); } else { trunkI.setMatrixAt(n, m4); crownI.setMatrixAt(n, m4); crownI.setColorAt(n++, col); }
  }
  lowI.count = nl; trunkI.count = crownI.count = n;
  for (const o of [lowI, trunkI, crownI]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
}

// ================================================================ people
function person(shirt, hat = 'caping', pants = '#3b3a40') {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .8 });
  const hip = new THREE.Group(); hip.position.y = .9; g.add(hip);
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.09, .62, 2, 6).translate(0, -.42, 0), M(pants)); leg.position.x = s * .11; hip.add(leg); }
  const torso = new THREE.Group(); hip.add(torso);
  torso.add(new THREE.Mesh(new THREE.CapsuleGeometry(.2, .42, 3, 8).translate(0, .36, 0), M(shirt)));
  torso.add(new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10).translate(0, .82, 0), M(hat === 'helmet' ? '#e2b59a' : '#9a6a46')));
  if (hat === 'caping') torso.add(new THREE.Mesh(new THREE.ConeGeometry(.36, .2, 18).translate(0, 1.0, 0), M('#d8b66e')));
  if (hat === 'helmet') { torso.add(new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, .88, 0), M('#f2ede0'))); torso.add(new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .025, 18).translate(0, .89, 0), M('#f2ede0'))); }
  if (hat === 'peci') torso.add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .13, .1, 14).translate(0, .95, 0), M('#222')));
  const arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .25, .58, 0); a.add(new THREE.Mesh(new THREE.CapsuleGeometry(.065, .46, 2, 6).translate(0, -.28, 0), M(shirt))); torso.add(a); arms.push(a); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g);
  return { g, hip, torso, arms };
}
const MENTEN = person('#efe9da', 'helmet', '#e3dccb');
const CREW = [person('#7a5a3a', 'caping', '#3b3a40'), person('#3f5f7a', 'peci', '#4a4038'), person('#a0522d', 'caping', '#2e3a4a'), person('#d9c7a0', 'peci', '#3b3a40')];
function pose(P, x, y, z, yaw, t, o = {}) {
  P.g.visible = true; P.g.position.set(x, y, z); P.g.rotation.y = yaw;
  P.torso.rotation.x = (o.bend ?? 0) + .03 * Math.sin(t * 1.3 + (o.ph ?? 0)); P.hip.position.y = .9 - .25 * (o.bend ?? 0);
  P.arms[0].rotation.x = (o.a0 ?? 0) + .05 * Math.sin(t * 1.7 + (o.ph ?? 0)); P.arms[1].rotation.x = (o.a1 ?? 0); P.arms[1].rotation.z = o.a1z ?? 0;
}

// ================================================================ effects: smoke, fireworks, an oil gush, the 2018 slick
const SMOKE = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#3d3935', roughness: 1, transparent: true, opacity: .82, depthWrite: false }), 260); SMOKE.frustumCulled = false; scene.add(SMOKE);
const FIRE = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.8, .4), toneMapped: false }), 60); FIRE.frustumCulled = false; scene.add(FIRE);
const SPARK = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), 900); SPARK.frustumCulled = false; scene.add(SPARK);
const FWC = [new THREE.Color(6, 4.2, 1.2), new THREE.Color(5.5, 1.4, 1.2), new THREE.Color(1.4, 3.6, 6), new THREE.Color(4.2, 5.5, 2), new THREE.Color(5.5, 5.5, 5)];
const SLICK = (() => {
  const g = new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 1; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = 1 + .25 * Math.sin(a * 3 + 1) + .15 * Math.sin(a * 7 + 2) + .08 * Math.sin(a * 13); p.setX(i, x * r * 1.6); p.setZ(i, z * r); }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#0a0a0c', roughness: .05, metalness: .5, transparent: true, opacity: .92 })); m.renderOrder = 2; scene.add(m); return m;
})();
const fxM = (i, x, y, z, s) => { qq.identity(); sv.setScalar(s); pv.set(x, y, z); m4.compose(pv, qq, sv); return m4; };
function fireworks(t, on, cx, cz, span) {
  SPARK.count = 0; if (!on) return;
  for (let b = 0; b < 7; b++) {
    const per = 2.3, ph = ((t + b * .71) % per) / per, cyc = Math.floor((t + b * .71) / per), sd = b * 17 + cyc * 3.1;
    if (ph > .62) continue;
    const ox = cx + (hash(sd) - .5) * span, oz = cz + (hash(sd + 1) - .5) * span * .5, oy = span * (.2 + hash(sd + 2) * .1), col = FWC[Math.floor(hash(sd + 3) * FWC.length)];
    const k = ss(clamp(ph / .5)), fade = 1 - seg(ph, .35, .62);
    for (let i = 0; i < 70; i++) {
      const u = hash(sd * 7 + i) * 2 - 1, a = hash(sd * 11 + i) * 6.283, s = Math.sqrt(1 - u * u), r = span * .07 * k;
      SPARK.setMatrixAt(SPARK.count, fxM(0, ox + Math.cos(a) * s * r, oy + u * r - span * .02 * ph * ph, oz + Math.sin(a) * s * r, span * .0055 * fade + .01)); SPARK.setColorAt(SPARK.count++, col);
    }
  }
  SPARK.instanceMatrix.needsUpdate = true; SPARK.instanceColor.needsUpdate = true;
}

// ================================================================ the cutaway (a slice through the earth at X0): deposits, folding, porous sandstone, cap rock, oil, the drill
const X0 = 6000;
const CUT = new THREE.Group(); CUT.position.set(X0, 0, 0); scene.add(CUT);
const LAYERS = [
  { y0: -70, y1: -19, c: '#5a4a3e', name: 'dasar' },
  { y0: -19, y1: -16, c: '#4a4a30', dark: '#1d1b17', name: 'sumber' },
  { y0: -16, y1: -11.5, c: '#d1aa6c', name: 'pasir' },
  { y0: -11.5, y1: -8.5, c: '#7c8086', name: 'penutup' },
  { y0: -8.5, y1: -2.5, c: '#a07e55', name: 'atas' },
  { y0: -2.5, y1: 0, c: '#7a6040', name: 'tanah' },
];
const XW = 40, ZD = 60, NXS = 160;
const bump = x => Math.exp(-((x / 9.5) ** 2));
for (const Ly of LAYERS) {
  const g = new THREE.BoxGeometry(XW * 2, 1, ZD, NXS, 1, 1).translate(0, .5, -ZD / 2);
  Ly.base = g.attributes.position.array.slice(); Ly.mat = new THREE.MeshStandardMaterial({ color: Ly.c, roughness: .95 });
  Ly.m = new THREE.Mesh(g, Ly.mat); Ly.m.receiveShadow = true; Ly.m.castShadow = true; CUT.add(Ly.m);
}
const GRASS = new THREE.Mesh(new THREE.BoxGeometry(XW * 2, .3, ZD, NXS, 1, 1).translate(0, .15, -ZD / 2), new THREE.MeshStandardMaterial({ color: '#5f7a3a', roughness: 1 })); GRASS.userData.base = GRASS.geometry.attributes.position.array.slice(); CUT.add(GRASS);
const PWATER = new THREE.Mesh(new THREE.BoxGeometry(XW * 2, 1, ZD).translate(0, .5, -ZD / 2), new THREE.MeshPhysicalMaterial({ color: '#2f7a9a', roughness: .1, transparent: true, opacity: .55, depthWrite: false })); PWATER.renderOrder = 3; CUT.add(PWATER);
const CDER = new THREE.Group(); CUT.add(CDER); { const m = new THREE.Mesh(DGEO, WOOD); m.castShadow = true; CDER.add(m); CDER.scale.setScalar(.55); CDER.rotation.y = .35; }
const PIPE = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 1, 12).translate(0, -.5, 0), new THREE.MeshStandardMaterial({ color: '#c9cdd1', roughness: .3, metalness: .5 })); CUT.add(PIPE);
const bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.42, 0), new THREE.MeshStandardMaterial({ roughness: .8 }), 240); bits.frustumCulled = false; CUT.add(bits);
const OILC = new THREE.Color('#0d0b09'), BITC = [new THREE.Color('#6f8f3a'), new THREE.Color('#8a7a40'), new THREE.Color('#4f7a5a')];
const oilI = new THREE.InstancedMesh(new THREE.SphereGeometry(.32, 10, 8), new THREE.MeshStandardMaterial({ color: '#0d0b09', roughness: .08, metalness: .3 }), 400); oilI.frustumCulled = false; CUT.add(oilI);
const pores = new THREE.InstancedMesh(new THREE.CircleGeometry(.14, 8), new THREE.MeshBasicMaterial({ color: '#8a6a3c' }), 500); pores.frustumCulled = false; CUT.add(pores);
const CUTU = { fold: 0, depo: 1, burn: 1 };
const layerTopY = (i, x) => LAYERS[i].y1 + CUTU.fold * 7 * bump(x);
const layerBotY = (i, x) => LAYERS[i].y0 + CUTU.fold * 7 * bump(x);
function cutUpdate(t, C) {
  CUT.visible = C.world === 'cut'; if (!CUT.visible) return;
  const s7 = C.shot === 'S7', s8 = C.shot === 'S8';
  CUTU.fold = s7 ? 0 : s8 ? ss(seg(t, L(8) - .1, L(8) + 1.4)) : 1;
  // deposition: S7 builds the pile from the "dasar" upward; the organic layer darkens as it is buried
  const dk = s7 ? seg(t, L(7) + .3, LEND(7) - .8) : 1;
  const fill = [1, ss(seg(dk, .05, .3)), ss(seg(dk, .3, .5)), ss(seg(dk, .45, .65)), ss(seg(dk, .6, .82)), ss(seg(dk, .78, .95))];
  let topNow = LAYERS[0].y1;
  LAYERS.forEach((Ly, i) => {
    const p = Ly.m.geometry.attributes.position, B = Ly.base, h = (Ly.y1 - Ly.y0) * fill[i];
    Ly.m.visible = fill[i] > .002;
    for (let k = 0; k < p.count; k++) { const x = B[k * 3], yy = B[k * 3 + 1]; p.setY(k, Ly.y0 + yy * h + CUTU.fold * 7 * bump(x)); }
    p.needsUpdate = true; Ly.m.geometry.computeVertexNormals();
    if (fill[i] > .002) topNow = Ly.y0 + h;
  });
  LAYERS[1].mat.color.set(LAYERS[1].c).lerp(new THREE.Color(LAYERS[1].dark), s7 ? ss(seg(dk, .5, 1)) : 1);
  { const p = GRASS.geometry.attributes.position, B = GRASS.userData.base; for (let k = 0; k < p.count; k++) p.setY(k, B[k * 3 + 1] + CUTU.fold * 7 * bump(B[k * 3])); p.needsUpdate = true; GRASS.visible = fill[5] > .98; }
  // the water of the ancient sea above the pile while it is being laid down
  PWATER.visible = s7 && topNow < -.2; PWATER.position.y = topNow; PWATER.scale.y = Math.max(.01, -topNow);
  // the derrick on the surface and the drill string
  const top = 7 * CUTU.fold; CDER.visible = !s7; CDER.position.set(0, top, -2.5);
  const drill = s8 ? ss(seg(t, L(8) + (LEND(8) - L(8)) * .5, L(8) + (LEND(8) - L(8)) * .72)) : (C.shot === 'S6' ? 0 : 1);
  const bottom = lerp(top, layerTopY(3, 0) - 1.2, drill); PIPE.visible = !s7 && drill > .01; PIPE.position.set(0, top + .2, -1); PIPE.scale.y = Math.max(.01, top + .2 - bottom);
  // falling plant and animal remains (S7 start), then they are the dark layer
  bits.count = 0;
  if (s7) {
    const fk = seg(t, L(7) - .2, L(7) + 2.2);
    for (let i = 0; i < 200; i++) {
      const x = (hash(i * 1.3) - .5) * 26, z = -1 - hash(i * 2.7) * 4, land = LAYERS[0].y1 + .2 + hash(i * 5.1) * .5, d0 = hash(i * 7.9);
      const k = clamp((fk - d0 * .6) / .4); if (k <= 0) continue;
      const y = lerp(-2, land, ss(k)) + .1 * Math.sin(t * 3 + i) * (1 - k);
      if (fill[1] > .5 && k >= 1) continue;   // now buried inside the source layer
      bits.setMatrixAt(bits.count, fxM(0, x, y, z, 1 + hash(i) * .6)); bits.setColorAt(bits.count++, BITC[i % 3]);
    }
    bits.instanceMatrix.needsUpdate = true; if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
  }
  // pores in the sandstone (front face)
  pores.count = 0;
  if (fill[2] > .98) for (let i = 0; i < 420; i++) { const x = (hash(i * 3.3) - .5) * 30, fy = hash(i * 4.4); const y = lerp(layerBotY(2, x) + .2, layerTopY(2, x) - .2, fy); qq.identity(); sv.setScalar(.7 + hash(i) * .6); pv.set(x, y, .02); m4.compose(pv, qq, sv); pores.setMatrixAt(pores.count++, m4); }
  pores.instanceMatrix.needsUpdate = true;
  // oil: forms in the source layer (end of S7), migrates up into the crest of the sandstone under the cap (S8), rises up the pipe once drilled
  oilI.count = 0;
  const born = s7 ? ss(seg(dk, .82, 1)) : 1;
  const mig = s7 ? 0 : s8 ? ss(seg(t, L(8) + .6, L(8) + (LEND(8) - L(8)) * .45)) : 1;
  const rise = s8 ? seg(t, L(8) + (LEND(8) - L(8)) * .72, LEND(8) + .3) : 0;
  if (born > 0) for (let i = 0; i < 150; i++) {
    const x0 = (hash(i * 9.1) - .5) * 30, y0 = lerp(LAYERS[1].y0 + .5, LAYERS[1].y1 - .5, hash(i * 8.2));
    const x1 = (hash(i * 6.7) - .5) * 11 * (.4 + .6 * hash(i * 2.2)), y1f = hash(i * 5.5);
    const ya = layerTopY(2, x1) - .45 - y1f * 2.6 * bump(x1), yb = layerBotY(2, x1) + .4;
    const y1 = Math.max(ya, yb);
    const x = lerp(x0, x1, mig), y = lerp(y0 + CUTU.fold * 7 * bump(x0), y1, mig);
    oilI.setMatrixAt(oilI.count++, fxM(0, x, y, -.2 - hash(i) * .3, born * (.7 + hash(i * 3) * .6)));
  }
  if (rise > 0) for (let i = 0; i < 120; i++) {
    const ph = (rise * 3 + hash(i * 1.9)) % 1, yb = layerTopY(3, 0) - 1.2, y = lerp(yb, top + 18, ph);
    if (y > top + .4 && rise < .35) continue;
    const spread = y > top + 1 ? (y - top) * .25 : 0, a = hash(i * 4.1) * 6.28;
    oilI.setMatrixAt(oilI.count++, fxM(0, Math.cos(a) * spread * hash(i), y, -1 + Math.sin(a) * spread * hash(i * 2) * .3, .55));
  }
  oilI.instanceMatrix.needsUpdate = true;
}

// ================================================================ cameras
const BAND = (y, w, amp = 26, mix = .55) => ({ y, w, amp, mix, tilt: 0, pow: 1.2 });
const orbit = (look, dist, pitchDeg, yawDeg) => { const p = pitchDeg * Math.PI / 180, y = yawDeg * Math.PI / 180; return look.clone().add(V(Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist)); };
const OPEN = { look: V(0, 16, 150), dist: 760, pitch: 21, yaw: 196 };
const VIL0 = V(-120, 2, shoreZ(-120) - 2);
const JETTY = V(-70, 1.4, shoreZ(-70) - 74);
const DERP = () => V(DER.x, DY0, DER.z);
function cam(t) {
  let look, pos, fov = 30, band = BAND(.5, .08), world = 'bay', shot = '', aper = 9, win = 300;
  const u = i => seg(t, L(i), i + 1 < LS.length ? L(i + 1) : END);
  if (t < L(1)) {                                   // S0: today's city on the bay at golden hour, fireworks for the birthday
    shot = 'S0'; const k = eio(seg(t, 0, L(1) + 1)); look = OPEN.look.clone(); pos = orbit(look, lerp(OPEN.dist, OPEN.dist - 40, k), OPEN.pitch, lerp(OPEN.yaw, 192, k)); band = BAND(.52, .1, 22, .5); win = 900;
  } else if (t < L(2)) {                            // S1: push in over the town
    shot = 'S1'; const k = eio(u(1)); look = V(lerp(0, -30, k), lerp(12, 8, k), lerp(110, 90, k)); pos = orbit(look, lerp(520, 330, k), lerp(24, 20, k), lerp(192, 200, k)); band = BAND(.5, .09, 22, .5); win = 700;
  } else if (t < L(3)) {                            // S2: "dulu" — the fishing village on stilts, hills of forest behind
    shot = 'S2'; const k = eio(u(2)); look = VIL0.clone().add(V(lerp(-14, 6, k), 3, 6)); pos = orbit(look, lerp(86, 72, k), 15, lerp(186, 198, k)); band = BAND(.5, .08, 24, .55); win = 420;
  } else if (t < L(4)) {                            // S3: a steamboat at the pier; Menten steps onto the jetty
    shot = 'S3'; const k = eio(u(3)); look = JETTY.clone().add(V(1, 1.2, 2)); pos = orbit(look, lerp(36, 28, k), lerp(16, 12, k), lerp(118, 132, k)); band = BAND(.5, .06, 26, .55); band.follow = MENTEN.g.position.clone().add(V(0, 1.2, 0)); win = 260;
  } else if (t < L(5)) {                            // S4: the derrick rises on the hill
    shot = 'S4'; const k = eio(u(4)); look = DERP().add(V(0, lerp(6, 8, k), 0)); pos = orbit(look, lerp(64, 50, k), lerp(20, 15, k), lerp(195, 214, k)); band = BAND(.5, .1, 24, .55); win = 260;
  } else if (t < L(6)) {                            // S5: the sign MATHILDA
    shot = 'S5'; const k = eio(u(5)); const sp = SIGN.getWorldPosition(V(0, 0, 0)).add(V(0, 1.8, 0)); look = sp; pos = orbit(sp, lerp(16, 12, k), 9, lerp(200, 186, k)); band = BAND(.5, .06, 26, .55); band.follow = sp; aper = 7; win = 200;
  } else if (t < L(7)) {                            // S6: the dive into the earth
    shot = 'S6'; world = 'cut'; const k = eio(seg(t, L(6), LEND(6) + .2));
    const lA = V(X0, 6, -3), pA = V(X0 + 6, 34, 30), lB = V(X0, 1, 0), pB = V(X0, 1, 100);
    look = lA.clone().lerp(lB, k); pos = pA.clone().lerp(pB, k); band = BAND(.5, .3, 10, .3); aper = 2;
  } else if (t < L(8)) {                            // S7: millions of years — layers laid down
    shot = 'S7'; world = 'cut'; look = V(X0, -7, 0); pos = V(X0, -6, lerp(94, 90, eio(u(7)))); band = BAND(.5, .35, 8, .3); aper = 2;
  } else if (t < L(9)) {                            // S8: folding, trapping, drilling, oil rising
    shot = 'S8'; world = 'cut'; const k = eio(seg(t, L(8) + (LEND(8) - L(8)) * .65, LEND(8))); look = V(X0, lerp(1, 3, k), 0); pos = V(X0, lerp(1.5, 3.5, k), 100); band = BAND(.5, .35, 8, .3); aper = 2;
  } else if (t < L(10)) {                           // S9: time-lapse from above — roads, pier, offices, bungalows
    shot = 'S9'; const k = eio(u(9)); look = V(-30, 0, 110); pos = orbit(look, lerp(620, 680, k), lerp(46, 52, k), lerp(188, 196, k)); band = BAND(.5, .14, 20, .5); win = 900;
  } else if (t < L(11)) {                           // S10: lower, over the growing kampung quarters
    shot = 'S10'; const k = eio(u(10)); look = V(lerp(-150, -40, k), 6, 150); pos = orbit(look, 300, 32, lerp(200, 190, k)); band = BAND(.5, .1, 22, .5); win = 600;
  } else if (t < L(12)) {                           // S11: the refinery — ruins and smoke, then rebuilt and grown
    shot = 'S11'; const k = eio(u(11)); look = V(lerp(250, 200, k), 8, 90); pos = orbit(look, lerp(300, 380, k), lerp(28, 26, k), lerp(206, 190, k)); band = BAND(.5, .1, 22, .5); win = 700;
  } else if (t < L(13)) {                           // S12: the birthday — today's city with fireworks
    shot = 'S12'; const k = eio(u(12)); look = V(0, 14, 110); pos = orbit(look, lerp(480, 600, k), lerp(18, 22, k), lerp(180, 192, k)); band = BAND(.52, .1, 22, .5); win = 900;
  } else if (t < L(14)) {                           // S13: the 2018 spill on the bay
    shot = 'S13'; const k = eio(u(13)); look = V(170, 0, shoreZ(170) - 40); pos = orbit(look, lerp(440, 400, k), lerp(40, 44, k), lerp(218, 206, k)); band = BAND(.5, .1, 22, .5); win = 600;
  } else {                                          // S14: back to the opening frame (the film loops)
    shot = 'S14'; const k = eio(seg(t, L(14), END - .6)); const a = V(170, 0, shoreZ(170) - 40);
    look = a.lerp(OPEN.look, k); pos = orbit(look, Math.exp(lerp(Math.log(400), Math.log(OPEN.dist), k)), lerp(44, OPEN.pitch, k), lerp(206, OPEN.yaw, k)); band = BAND(.52, .1, 22, .5); win = 900;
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
const CHUNKS_T = [];
LINES.forEach((s, i) => {
  const words = s.split(' '), ch = []; let cur = [];
  for (const w of words) { cur.push(w); if (cur.length >= 5 || cur.join(' ').length >= 24 || /[,.!?:]$/.test(w)) { ch.push(cur.join(' ')); cur = []; } }
  if (cur.length) ch.push(cur.join(' '));
  const tot = ch.reduce((a, c) => a + c.length + 2, 0); let acc = 0;
  ch.forEach(c => { const t0 = L(i) + (LEND(i) - L(i)) * acc / tot; acc += c.length + 2; CHUNKS_T.push({ t0: t0 - .05, text: c, line: i }); });
});
CHUNKS_T.forEach((c, k) => c.t1 = k + 1 < CHUNKS_T.length ? Math.min(CHUNKS_T[k + 1].t0, c.line === CHUNKS_T[k + 1].line ? 99 : LEND(c.line) + .5) : END);
const HL = /^(minyak|Mathilda|1897|1907|1965|2018|sumur|ulang|hari|jadi|kampung|nelayan|Menten|terperangkap|pori|rapat|naik|kota|hancur|Pertamina|BPM|risiko|terumbu|subscribe|lumpur|Banjar|Bugis|Jawa|Balikpapan)/i;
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
  const fs = o.fs || 50;
  const w = Math.min(820, Math.max(...lines.map((l, k) => { g.font = `${k ? 700 : 800} ${k ? Math.round(fs * .62) : fs}px Overpass`; return g.measureText(l).width; }), src ? (g.font = '600 21px "Overpass Mono"', g.measureText(src).width) : 0) + 70);
  const h = 34 + fs * 1.1 + (lines.length - 1) * fs * .78 + (src ? 34 : 0), x = 56, pop = .92 + .08 * a;
  g.translate(x, y); g.scale(pop, pop);
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 18; g.shadowOffsetY = 4; g.fillStyle = o.bg || '#fffaf0'; rr(0, 0, w, h, 18); g.fill(); g.shadowColor = 'transparent';
  if (o.accent) { g.fillStyle = o.accent; rr(0, 0, 12, h, 6); g.fill(); }
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  lines.forEach((l, k) => { g.font = `${k ? 700 : 800} ${k ? Math.round(fs * .62) : fs}px Overpass`; g.fillStyle = k ? '#4a5148' : (o.fg || '#1f2a22'); g.fillText(l, 34, 24 + fs * .95 + k * fs * .78 + (k ? 6 : 0)); });
  if (src) { g.font = '600 21px "Overpass Mono"'; g.fillStyle = '#7a7f78'; g.fillText(src, 34, h - 18); }
  g.restore();
}
// a tear-off calendar page
function calendar(x, y, day, month, year, a) {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); const s = .9 + .1 * a; g.scale(s, s);
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 5; g.fillStyle = '#fffaf0'; rr(-130, 0, 260, 250, 18); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = '#d0402e'; rr(-130, 0, 260, 64, [18, 18, 0, 0]); g.fill();
  g.fillStyle = '#fff'; g.font = '800 36px Overpass'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(month, 0, 34);
  g.fillStyle = '#1f2a22'; g.font = '800 120px Overpass'; g.fillText(day, 0, 150);
  if (year) { g.font = `700 ${year.length > 6 ? 28 : 40}px Overpass`; g.fillStyle = '#4a5148'; g.fillText(year, 0, 222); }
  g.restore();
}
function hud(t, C) {
  g.clearRect(0, 0, W, H);
  if (QS.has('nohud')) return;
  const sh = C.shot, ain = (a, b) => seg(t, a, a + .25) * (1 - seg(t, b - .25, b));
  // the question, always on top (below the top 200 px)
  { g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 3;
    g.font = '800 60px Overpass'; g.fillStyle = '#fff'; g.fillText('Kok bisa ulang tahun kota', 56, 266);
    g.fillText('= hari mengebor ', 56, 334); const w = g.measureText('= hari mengebor ').width; g.fillStyle = '#ffd23f'; g.fillText('minyak?', 56 + w, 334); g.restore(); }
  if (sh === 'S0') calendar(190, 420, '10', 'FEBRUARI', 'HARI JADI KOTA', 1 - seg(t, L(1) - .25, L(1)));
  if (sh === 'S1') card(410, ['Balikpapan', 'Kalimantan Timur'], null, ain(L(1) + .3, L(2)), { accent: '#2f8a5a', fs: 56 });
  if (sh === 'S2') { card(410, ['DULU', 'kampung nelayan di tepi teluk'], null, ain(L(2) + .3, L(3)), { accent: '#c98a3a', fs: 56 }); const [x, y] = proj(VIL0.clone().add(V(0, 5, 0))); pill(x, y - 170, 'rumah panggung nelayan', { a: ain(L(2) + 1.2, L(3)), dot: '#9a7a52', leader: [x, y + 20] }); }
  if (sh === 'S3') { const [x, y] = proj(MENTEN.g.position.clone().add(V(0, 2.1, 0))); pill(x, y - 120, 'J.H. Menten', { a: ain(L(3) + .8, L(4)), dot: '#efe9da', leader: [x, y], src: 'insinyur tambang Belanda · ilustrasi', fs: 40 }); }
  if (sh === 'S4') { calendar(190, 420, '10', 'FEBRUARI', '1897', ain(L(4) + .3, L(5))); const [x, y] = proj(DERP().add(V(0, 15.5 * derrickK(t), 0))); pill(x + 150, y + 200, 'menara bor kayu', { a: ain(L(4) + 1.8, L(5)), dot: '#7a5636', leader: [x, y] }); }
  if (sh === 'S5') card(410, ['Mathilda', 'menurut cerita: nama anak Menten'], 'sumber: Antara Kaltim, 2011', ain(L(5) + .3, L(6)), { accent: '#c98a3a', fs: 58 });
  if (sh === 'S6') card(410, ['Di dalam tanah…'], null, ain(L(6) + .4, L(7)), { accent: '#2f8a5a', fs: 56 });
  if (sh === 'S7') {
    const dk = seg(t, L(7) + .3, LEND(7) - .8);
    card(410, ['JUTAAN TAHUN LALU'], null, ain(L(7), L(8)), { accent: '#c98a3a', fs: 54 });
    const P = (x, y) => proj(V(X0 + x, y, 0));
    { const [x, y] = P(-3, -18.6); pill(x + 60, y + 200, 'sisa tumbuhan & makhluk kecil', { a: ain(L(7) + .6, L(7) + (LEND(7) - L(7)) * .55), dot: '#6f8f3a', leader: [x, y] }); }
    { const [x, y] = P(4, -10); pill(x - 40, y - 170, 'tertimbun lumpur', { a: ain(L(7) + (LEND(7) - L(7)) * .45, L(7) + (LEND(7) - L(7)) * .8), dot: '#a07e55', leader: [x, y] }); }
    { const [x, y] = P(-4, -17.5); pill(x, y + 200, 'jadi minyak', { a: ain(L(7) + (LEND(7) - L(7)) * .8, L(8)), dot: '#0d0b09', leader: [x, y], bg: '#ffd23f' }); }
  }
  if (sh === 'S8') {
    const P = (x, y) => proj(V(X0 + x, y, 0)), d = LEND(8) - L(8);
    { const [x, y] = P(7, lerp(layerBotY(2, 7), layerTopY(2, 7), .5)); pill(x - 60, y + 210, 'batuan berpori', { a: ain(L(8) + .9, L(8) + d * .62), dot: '#d1aa6c', leader: [x, y] }); }
    { const [x, y] = P(-6.5, lerp(layerBotY(3, -6.5), layerTopY(3, -6.5), .5)); pill(x, y - 200, 'lapisan penutup', { a: ain(L(8) + d * .25, L(8) + d * .62), dot: '#7c8086', leader: [x, y] }); }
    { const [x, y] = P(1.5, layerTopY(2, 1.5) - 1.3); pill(x + 60, y + 260, 'minyak terperangkap', { a: ain(L(8) + d * .35, L(8) + d * .62), dot: '#0d0b09', leader: [x, y] }); }
    { const [x, y] = P(0, 3); pill(x + 120, y - 120, 'minyak naik!', { a: ain(L(8) + d * .78, L(9)), bg: '#ffd23f', dot: '#0d0b09', leader: [x, y] }); }
  }
  if (sh === 'S9') { const yr = Math.round(lerp(1897, 1907, seg(stepT(t), L(9) + .3, LEND(9) - .2))); card(410, [String(yr)], null, ain(L(9), L(10)), { fs: 70, accent: '#c98a3a' }); card(560, ['1907 · BPM berkantor', 'jalan, dermaga, kantor, rumah pegawai'], 'sumber: Wikipedia "Balikpapan"', ain(L(9) + (LEND(9) - L(9)) * .35, L(10)), { accent: '#2f8a5a', fs: 46 }); }
  if (sh === 'S10') {
    const yr = Math.round(lerp(1907, 1930, seg(stepT(t), L(10) + .2, LEND(10)))); card(410, [String(yr)], null, ain(L(10), L(11)), { fs: 70, accent: '#c98a3a' });
    const tg = TG(t), cand = LOTS.filter(o => o.type === 'kampung' && o.g0 < tg).map(o => { const [x, y, z] = proj(V(o.x, o.y + 4, o.z)); return { x, y, z }; }).filter(p => p.z < 1 && p.x > 60 && p.x < W - 200 && p.y > 480 && p.y < 1400);
    [['Banjar', 260, 640, '#c98a3a'], ['Bugis', 700, 780, '#2f8a5a'], ['Jawa', 330, 950, '#3f6fae']].forEach(([n, sx, sy, c], i) => { let b = null, bd = 1e9; for (const p of cand) { const d = Math.hypot(p.x - sx, p.y - sy); if (d < bd) { bd = d; b = p; } } if (b) pill(b.x, b.y - 100, n, { a: ain(L(10) + .6 + i * .45, L(11)), dot: c, leader: [b.x, b.y], fs: 40 }); });
  }
  if (sh === 'S11') {
    const r = ruin(t), yr = r ? Math.round(lerp(1942, 1945, seg(t, L(11) + .2, WAR1() - .3))) : Math.round(lerp(1950, 1965, seg(stepT(t), WAR1() + .2, LEND(11))));
    card(410, [String(yr)], null, ain(L(11), L(12)), { fs: 70, accent: r ? '#d0402e' : '#2f8a5a' });
    card(560, ['Perang Dunia II', 'kilang hancur'], 'sumber: Wikipedia "Balikpapan"', ain(L(11) + .3, WAR1()), { accent: '#d0402e', fs: 50 });
    card(560, ['1965 · Pertamina', 'mengambil alih'], 'sumber: Wikipedia "Balikpapan"', ain(L(11) + (L(12) - L(11)) * .68, L(12)), { accent: '#2f8a5a', fs: 50 });
  }
  if (sh === 'S12') { calendar(190, 420, '10', 'FEBRUARI', '1897', ain(L(12) + .2, L(13))); card(700, ['= Hari Jadi Kota Balikpapan'], 'ditetapkan 1984 · sumber: Wikipedia', ain(L(12) + 1.2, L(13)), { accent: '#d0402e', fs: 44 }); }
  if (sh === 'S13') { const [x, y] = proj(SLICK.position); pill(x - 80, y - 330, 'tumpahan minyak', { a: ain(L(13) + 1.4, L(14)), dot: '#0a0a0c', leader: [x, y] }); }
  if (sh === 'S13') card(410, ['2018 · tumpahan minyak', '± 10,4 ha terumbu karang rusak'], 'sumber: Wikipedia "Kota Balikpapan"', ain(L(13) + .6, L(14)), { accent: '#d0402e', fs: 50 });
  if (sh === 'S14') { const a = ain(LEND(14) - 3.4, END + 1); pill(330, 470, 'SUBSCRIBE', { a, bg: '#e8463c', fg: '#fff', fs: 44 }); }
  // subtitles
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
  const C = cam(t), bay = C.world === 'bay', tg = TG(t);
  U.grow.value = tg;
  for (const o of scene.children) if (o.userData.bay) o.visible = bay;
  SEA.visible = bay; VILM.visible = bay; CANOES.visible = bay;
  const rn = ruin(t);
  REFM.visible = bay && !rn; RUINM.visible = bay && rn && tg >= .2; FLARE.visible = bay && tg > .9 && !rn; FLARE.scale.set(1, .8 + .3 * Math.sin(t * 13) + .1 * Math.sin(t * 31), 1);
  // canoes bob
  CANOES.count = 0; if (bay) CAN.forEach((c, i) => { qq.setFromAxisAngle(YA, c.r); sv.setScalar(1); pv.set(c.x + 1.5 * Math.sin(t * .2 + i), .15 + .08 * Math.sin(t * 1.4 + i), c.z); m4.compose(pv, qq, sv); CANOES.setMatrixAt(CANOES.count++, m4); }); CANOES.instanceMatrix.needsUpdate = true;
  // steamboat: arrives during S3, stays moored through the early town; tankers today
  const sk = C.shot === 'S3' ? eio(seg(t, L(3) - .2, L(3) + 2.2)) : 1;
  STEAM.visible = bay && t >= L(3) && t < L(11); STEAM.position.set(JETTY.x - 20, .1 + .1 * Math.sin(t * 1.2), lerp(JETTY.z - 140, JETTY.z + 1, sk)); STEAM.rotation.y = Math.PI / 2;
  TANKERS.forEach((b, i) => { b.visible = bay && tg > .85; b.position.set(i ? -260 : 190, .2, shoreZ(190) - (i ? 210 : 120)); b.rotation.y = i ? .3 : -.1; });
  // derrick
  const dk = derrickK(t); DERRICK.visible = bay && dk > 0; DERRICK.scale.set(1, Math.max(.001, dk), 1);
  const hammer = C.shot === 'S4' || C.shot === 'S5' ? Math.abs(Math.sin(t * 3.2)) : 0; BIT.position.y = 1.2 + 4 * hammer; CABLE.position.y = BIT.position.y + 2.2; CABLE.scale.y = Math.max(.01, 15 - CABLE.position.y);
  treesUpdate(t, C); cutUpdate(t, C);
  // people
  for (const P of [MENTEN, ...CREW]) P.g.visible = false;
  if (C.shot === 'S3') {
    const k = seg(t, L(3) + .6, L(3) + 2.4), mx = JETTY.x - 3 + 4 * k;
    pose(MENTEN, mx, 1.4, JETTY.z + 2 + 3 * k, -.4, t, { a0: .2 * Math.sin(t * 5) * (k > 0 && k < 1 ? 1 : 0) });
    CREW.forEach((P, i) => pose(P, JETTY.x + 2 + i * 1.6, 1.4, JETTY.z - 3 + (i % 2) * 1.4, i % 2 ? .8 : -2.2, t, { bend: i % 2 ? .5 + .3 * Math.sin(t * 3 + i) : 0, a1: -.8, ph: i }));
  }
  if (C.shot === 'S4' || C.shot === 'S5') {
    const d = DERP();
    pose(MENTEN, d.x + 5, gY(d.x + 5, d.z - 7), d.z - 7, Math.PI * .85, t, { a1: C.shot === 'S4' ? -1.6 : 0, a1z: 0 });
    CREW.forEach((P, i) => { const a = i * 1.6 + .5, x = d.x + Math.cos(a) * 4.2, z = d.z + Math.sin(a) * 4.2; pose(P, x, DY0 + .35, z, a + Math.PI / 2, t, { bend: .35 + .35 * Math.abs(Math.sin(t * 3.2 + i)), a0: -.9, a1: -.9, ph: i }); });
  }
  // war: smoke columns and fire over the refinery ruins
  SMOKE.count = 0; FIRE.count = 0;
  if (bay && rn) {
    for (let i = 0; i < 240; i++) {
      const c = i % 8, cx = REF.x0 + 20 + hash(c * 3.1) * (REF.x1 - REF.x0 - 40), cz = REF.z0 + 20 + hash(c * 7.3) * (REF.z1 - REF.z0 - 40), ph = (t * .12 + hash(i * 1.7)) % 1;
      const y = 4 + ph * 120, r = 4 + ph * 16, drift = ph * 60;
      SMOKE.setMatrixAt(SMOKE.count++, fxM(0, cx + drift + (hash(i * 2.3) - .5) * r, y, cz - drift * .3 + (hash(i * 5.9) - .5) * r, r * (.7 + .3 * Math.sin(ph * 3.14))));
    }
    for (let i = 0; i < 48; i++) { const c = i % 8, cx = REF.x0 + 20 + hash(c * 3.1) * (REF.x1 - REF.x0 - 40), cz = REF.z0 + 20 + hash(c * 7.3) * (REF.z1 - REF.z0 - 40); FIRE.setMatrixAt(FIRE.count++, fxM(0, cx + (hash(i * 3) - .5) * 10, 2.5 + hash(i * 5) * 4 + Math.abs(Math.sin(t * 9 + i)) * 2, cz + (hash(i * 7) - .5) * 10, 1.5 + hash(i) * 2)); }
  }
  SMOKE.instanceMatrix.needsUpdate = true; FIRE.instanceMatrix.needsUpdate = true;
  fireworks(t, bay && (C.shot === 'S0' || C.shot === 'S12' || (C.shot === 'S14' && t > LEND(14) - 4)), 150, 70, 300);
  // the 2018 slick
  SLICK.visible = bay && C.shot === 'S13'; { const k = ss(seg(t, L(13) + .3, LEND(13))); SLICK.scale.setScalar(Math.max(.01, 8 + 42 * k)); SLICK.position.set(160, .06, shoreZ(160) - 90); }
  const span = bay ? clamp(C.pos.y * 1.4, 50, 1400) : 50;
  const S = sky.apply(4200, C.look, span, { az: 40, fog: bay ? .00008 * clamp(700 / Math.max(C.pos.y, 1), .3, 1.4) : .001 });
  const G = post.grade.uniforms, past = ['S2', 'S3', 'S4', 'S5', 'S9', 'S10'].includes(C.shot), war = C.shot === 'S11' && rn, spill = C.shot === 'S13';
  G.expo.value = S.expo * (war ? .82 : spill ? .92 : 1.06); G.sat.value = war ? .55 : past ? .95 : spill ? .8 : 1.3; G.contrast.value = war ? .4 : .32; G.warm.value = past ? .75 : war ? .5 : .3; G.amt.value = .32;
  post.composer.render();
  hud(t, C);
  window.SHOT = C.shot;
}
// events for the mix
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  LS.forEach((t, i) => add('line', t, { i }));
  for (let t = L(9) + .3; t < LEND(9) - .2; t += 1 / STEP_HZ) add('tick', t);
  for (let t = L(10) + .2; t < LEND(10); t += 1 / STEP_HZ) add('tick', t, { soft: 1 });
  for (let t = WAR1() + .2; t < LEND(11); t += 1 / STEP_HZ) add('tick', t, { soft: 1 });
  add('horn', L(3) + .3);
  for (let t = L(4) + .4; t < L(6); t += Math.PI / 3.2) add('thump', t);
  add('rise', L(4) + .2);
  add('dive', L(6));
  add('settle', L(7) + .4, { d: LEND(7) - L(7) });
  add('drill', L(8) + (LEND(8) - L(8)) * .5, { d: (LEND(8) - L(8)) * .22 }); add('gush', L(8) + (LEND(8) - L(8)) * .72);
  add('surface', L(9));
  for (let k = 0; k < 6; k++) add('boom', L(11) + .15 + k * (WAR1() - L(11) - .3) / 6);
  const fw = (a, b) => { for (let b0 = 0; b0 < 7; b0++) { const per = 2.3; for (let c = -1; c < 40; c++) { const t0 = c * per - b0 * .71; if (t0 >= a && t0 < b) add('firework', t0 + .05); } } };
  fw(0, L(1)); fw(L(12), L(13)); fw(LEND(14) - 4, END - .5);
  add('slick', L(13) + .3);
  for (const [i, d] of [[1, .3], [2, .3], [3, .8], [4, .3], [4, 1.8], [5, .3], [7, .6], [8, .9], [9, (LEND(9) - L(9)) * .35], [10, .6], [10, 1.05], [10, 1.5], [12, .2], [12, 1.2], [13, .6]]) add('pop', L(i) + d);
  add('tl', 0, { ls: LS, le: LE, end: END, war1: WAR1() });
  return ev.sort((a, b) => a.t - b.t);
}
window.render = render; window.DUR = END; window.EV = events();
render(parseFloat(QS.get('t') ?? '0'));
window.READY = true;

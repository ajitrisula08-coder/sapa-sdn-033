// Kok Bisa? #14 — IKN: ibu kota baru di tengah hutan (Tilt-Shift Miniature, vertical 1080×1920)
// Post (tilt-shift DOF + grade), sky and the facade shader are adapted from the Lemo-Opuscar tilt-shift demo (MIT).
// The world (forest hills, a generic dense coastal city, a planned city growing in a time-lapse), story, shots and timeline are this film's own.
// No real landmark, logo or state emblem is modelled: every building is generic.
import * as THREE from 'three';
import { makePost } from './post.js';
import { clamp, seg, lerp, ss, eio, hash, mulberry } from '/core/lib.js';
import { GB } from './geo.js';
import { growMaterial, U, CURB } from './town.js';
import { makeSky } from './sky.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
await document.fonts.load('800 80px Overpass'); await document.fonts.load('600 40px Overpass'); await document.fonts.load('600 40px "Overpass Mono"');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = !QS.has('noshadow'); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, 1, 20000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: +(QS.get('ssaa') || 2), ao: QS.has('ao'), aoAmt: .7 });
post.bloom.strength = .18; post.bloom.threshold = 1.1; post.bloom.radius = .5;
const sky = makeSky(scene, renderer);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MAT = growMaterial();

// ================================================================ timeline (seconds): narration line starts drive everything
const LINES = [
  'Kok bisa, ibu kota baru dibangun di tengah hutan?',
  'Ini Ibu Kota Nusantara, atau IKN, di Kalimantan Timur.',
  'Ceritanya dimulai dari Jakarta. Kotanya makin padat, sering banjir, dan sebagian tanahnya terus turun.',
  'Pemerintah lalu mencari lokasi baru di luar Pulau Jawa.',
  'Pilihannya jatuh ke Kalimantan Timur: letaknya di tengah Indonesia, dan menurut kajian pemerintah, relatif aman dari gempa, tsunami, dan gunung berapi.',
  'Lokasinya di Penajam Paser Utara dan Kutai Kartanegara, dekat Balikpapan.',
  'Kawasannya luas, sekitar 2.560 km², hampir empat kali luas Jakarta.',
  'Kotanya dirancang sebagai kota di dalam hutan.',
  'Targetnya, 80% perjalanan memakai transportasi umum, sepeda, atau jalan kaki.',
  'Pembangunannya bertahap, dalam lima tahap sampai tahun 2045.',
  '17 Agustus 2024, upacara kemerdekaan pertama kali digelar di sini.',
  'Tapi proyek ini juga menuai kritik, misalnya soal biaya, dan dampaknya pada hutan dan satwa.',
  'Menurut kamu, IKN bakal ramai? Tulis di komentar, dan subscribe Kok Bisa Kaltim!',
];
const SPOKEN_WORDS = [7, 9, 16, 9, 21, 9, 15, 7, 12, 11, 11, 15, 12];
let LS = [], LE = [], END = 0;
{ let t = 0; for (const n of SPOKEN_WORDS) { LS.push(+t.toFixed(2)); t += n / 2.45; LE.push(+t.toFixed(2)); t += .4; } END = t + 1.2; }
try { const r = await fetch('voice.json'); if (r.ok) { const v = await r.json(); LS = v.ls; LE = v.le; END = v.end; } } catch (e) { }
const L = i => LS[i], LEND = i => LE[i];
// time-lapse progress of the new city (0 forest → 1 finished), stepped at 8 Hz while it runs
const GROW = [[L(7) - .3, 0], [L(8), .45], [L(9), .8], [L(10) - .2, 1]];
function growAt(t) {
  if (t <= GROW[0][0]) return 0;
  for (let i = 1; i < GROW.length; i++) if (t <= GROW[i][0]) { const [a, pa] = GROW[i - 1], [b, pb] = GROW[i]; return lerp(pa, pb, (t - a) / (b - a)); }
  return 1;
}
const STEP_HZ = 8;
const stepT = t => QS.has('nostep') ? t : Math.floor(t * STEP_HZ + 1e-6) / STEP_HZ;
const realTime = t => t >= L(10) - .1 && t < L(11) - .2;      // the drop to ×1: the ceremony
const lapse = t => realTime(t) ? 1 : (t >= L(7) - .3 && t < L(10)) ? 200 : 24;

// ================================================================ the forest hills (IKN site, around the origin)
const HILL = (x, z) => {
  let h = 0, a = 1, f = .0016;
  for (let i = 0; i < 4; i++) { h += a * (Math.sin(x * f + i * 1.7) * Math.cos(z * f * 1.13 + i * .9) + .5 * Math.sin((x + z) * f * .7 + i)); a *= .5; f *= 2.1; }
  const r = Math.hypot(x, z), plat = ss(clamp((r - 330) / 260));
  return lerp(24, 24 + 34 * h, plat) - 6 * ss(clamp((Math.abs(riverZ(x) - z) - 18) / -18));   // a plateau for the city; the river cuts a shallow valley
};
const riverZ = x => 470 + 60 * Math.sin(x / 260) + 25 * Math.sin(x / 90);
{
  const g = new THREE.PlaneGeometry(5200, 5200, 260, 260).rotateX(-Math.PI / 2);
  const pa = g.attributes.position, col = [];
  const cF = new THREE.Color('#2f6b34'), cF2 = new THREE.Color('#3f8a3e'), cG = new THREE.Color('#7da84c');
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i), y = HILL(x, z); pa.setY(i, y);
    const n = hash(Math.floor(x / 9) * 7.1 + Math.floor(z / 9) * 13.3);
    const c = cF.clone().lerp(cF2, n * .6); if (Math.hypot(x, z) < 330) c.lerp(cG, .25);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.receiveShadow = true; scene.add(m);
  // the river
  const rb = new GB();
  for (let x = -2600; x < 2600; x += 20) { const z0 = riverZ(x), z1 = riverZ(x + 20), y = 18.6; rb.quad([x, y, z0 + 11], [x + 20, y, z1 + 11], [x + 20, y, z1 - 11], [x, y, z0 - 11], [0, 1, 0], '#3f7f8c'); }
  const rv = new THREE.Mesh(rb.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .15, metalness: .2 })); rv.receiveShadow = true; scene.add(rv);
}

// ================================================================ the planned city (grows with U.grow)
// blocks on a 64 m grid inside r < 330; every third block stays forest (the green corridors); the centre block is the ceremony field
const CITY = { blocks: [], field: { x0: -34, x1: 34, z0: -26, z1: 26 } };
const ROAD = 12, PITCH = 64, CY = 24;
const ring = (x, z) => { const r = Math.hypot(x, z); return r < 110 ? 0 : r < 170 ? 1 : r < 230 ? 2 : r < 285 ? 3 : 4; };   // the five building phases
const ringStart = k => [.04, .18, .33, .48, .62][k];
{
  const R = mulberry(2045);
  const plain = new GB(), bld = new GB(), green = new GB();
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const cx = i * PITCH, cz = j * PITCH; if (Math.hypot(cx, cz) > 330) continue;
    const x0 = cx - PITCH / 2 + ROAD / 2, x1 = cx + PITCH / 2 - ROAD / 2, z0 = cz - PITCH / 2 + ROAD / 2, z1 = cz + PITCH / 2 - ROAD / 2;
    const k = ring(cx, cz), t0 = ringStart(k) + R() * .1;
    const corridor = (Math.abs(i) % 3 === 2 || Math.abs(j) % 3 === 2) && !(i === 0 && j === 0) && Math.abs(i) + Math.abs(j) > 1;
    const b = { i, j, cx, cz, x0, x1, z0, z1, k, t0, corridor, field: i === 0 && j === 0,
      special: i === 0 && j === 1 ? 'plaza' : i === 0 && j === -1 ? 'palace' : i === 1 && j === -1 ? 'istana' : (Math.abs(i) === 1 && (j === 0 || j === 1)) ? 'tower' : null };
    CITY.blocks.push(b);
    if (corridor) continue;
    plain.BT = [t0, .04, CY];
    plain.box(x0, x1, CY, CY + CURB, z0, z1, '#cfcac0', '#d3cec4');
    if (b.field) { // the ceremony field: grass with a running border
      plain.BT = [t0, .04, CY]; plain.box(x0 + 3, x1 - 3, CY + CURB, CY + CURB + .05, z0 + 3, z1 - 3, '#5f9a3e', '#6aa646', { noSides: true });
      continue;
    }
    // 1–4 buildings per block: low to mid-rise civic blocks in pale stone, white and soft colours
    const FAC = ['#efe9df', '#e6dccb', '#d9d2c4', '#f2efe8', '#cfd8d6', '#e4d3b8', '#c9d6df'];
    if (b.special === 'palace' || b.special === 'istana' || b.special === 'plaza') continue;   // built below as their own shapes
    if (b.special === 'tower') {   // ministry towers: tall, identical, white with vertical fins, flanking the field
      for (const [qa, qb] of [[0, .45], [.55, 1]]) {
        const bx0 = x0 + 4 + (x1 - x0 - 8) * qa, bx1 = x0 + 4 + (x1 - x0 - 8) * qb, h = CY + CURB + 14 * 3.6, tb = t0 + .06;
        bld.BT = [tb, .12, CY + CURB];
        bld.box(bx0, bx1, CY + CURB, h, z0 + 6, z1 - 6, '#eef0ee', '#b9bcb8', { facade: true, wp: [1.4, 3.6, 1000 + R() * 97] });
        plain.BT = [tb + .12, .02, h]; plain.box(bx0 + 1, bx1 - 1, h, h + 2.2, z0 + 8, z1 - 8, '#d9dcd8', '#c9ccc8');
      }
      continue;
    }
    const n = 1 + Math.floor(R() * 3), w = x1 - x0 - 6, d = z1 - z0 - 6;
    for (let q = 0; q < n; q++) {
      const split = n === 1 ? [0, 1] : [q / n, (q + 1) / n];
      const bx0 = x0 + 3 + w * split[0] + 1.5, bx1 = x0 + 3 + w * split[1] - 1.5, bz0 = z0 + 3 + R() * 4, bz1 = z1 - 3 - R() * 4;
      const fl = 3 + Math.floor(R() * (k < 2 ? 9 : 6)), fh = 3.4, h = CY + CURB + fl * fh, tb = t0 + .05 + R() * .08;
      bld.BT = [tb, .1, CY + CURB];
      bld.box(bx0, bx1, CY + CURB, h, bz0, bz1, FAC[Math.floor(R() * FAC.length)], '#9a978f', { facade: true, wp: [2.2 + R() * .8, fh, (R() < .5 ? 2 : 3) * 1000 + R() * 97] });
      if (R() < .5) { green.BT = [tb + .1, .02, h]; green.box(bx0 + 1, bx1 - 1, h, h + .25, bz0 + 1, bz1 - 1, '#6f9a4a', '#77a352', { noSides: true }); }   // green roofs
    }
  }
  // roads: a grid inside the city, drawn in as each ring starts; a ring road (bus loop) at r = 200
  for (let i = -5; i <= 5; i++) for (let s = -5; s <= 5; s++) {
    for (const ax of ['x', 'z']) {
      const a = i * PITCH + PITCH / 2, b0 = s * PITCH - PITCH / 2, b1 = b0 + PITCH, mx = ax === 'x' ? (b0 + b1) / 2 : a, mz = ax === 'x' ? a : (b0 + b1) / 2;
      if (Math.hypot(mx, mz) > 320) continue;
      plain.BT = [ringStart(ring(mx, mz)) - .01, .02, CY];
      if (ax === 'x') plain.box(b0, b1, CY - .05, CY + .02, a - ROAD / 2, a + ROAD / 2, '#4b4e53', '#4b4e53', { noSides: true });
      else plain.box(a - ROAD / 2, a + ROAD / 2, CY - .05, CY + .02, b0, b1, '#4b4e53', '#4b4e53', { noSides: true });
    }
  }
  plain.BT = [.3, .02, CY];
  for (let k = 0; k < 96; k++) { const a0 = k / 96 * Math.PI * 2, a1 = (k + 1) / 96 * Math.PI * 2, r0 = 194, r1 = 206; plain.quad([Math.cos(a1) * r1, CY + .04, Math.sin(a1) * r1], [Math.cos(a0) * r1, CY + .04, Math.sin(a0) * r1], [Math.cos(a0) * r0, CY + .04, Math.sin(a0) * r0], [Math.cos(a1) * r0, CY + .04, Math.sin(a1) * r0], [0, 1, 0], '#3f6fa8'); }   // the bus loop, painted blue
  for (const g of [plain, bld, green]) { const m = new THREE.Mesh(g.build(), MAT); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
}
// the winged palace (a simplified impression, not a replica): a fan of tilted metal blades spread like wings on a podium,
// north of the field; and a long white palace with a colonnade beside it. Both rise with their ring (scale.y follows U.grow).
const LANDMARK = [];
{
  const metal = new THREE.MeshStandardMaterial({ color: '#6f7c6c', roughness: .42, metalness: .55 });
  const stone = new THREE.MeshStandardMaterial({ color: '#d8d4ca', roughness: .8 });
  const white = new THREE.MeshStandardMaterial({ color: '#f2f1ec', roughness: .7 });
  const pal = new THREE.Group(); pal.position.set(0, CY + CURB, -66);
  const pod = new THREE.Mesh(new THREE.BoxGeometry(64, 5, 30).translate(0, 2.5, 0), stone); pal.add(pod);
  for (const sx of [-1, 1]) for (let i = 0; i < 15; i++) {
    const h = 46 - i * 2.2, tilt = sx * (.06 + i * .055);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.1, h, 7).translate(0, h / 2, 0), metal);
    blade.position.set(sx * (2.2 + i * 2.15), 5, -2 - i * .35); blade.rotation.z = -tilt; blade.rotation.y = sx * .12;
    pal.add(blade);
  }
  const core = new THREE.Mesh(new THREE.BoxGeometry(5, 52, 6).translate(0, 26 + 5, -2), metal); pal.add(core);
  const ist = new THREE.Group(); ist.position.set(64, CY + CURB, -64);
  ist.add(new THREE.Mesh(new THREE.BoxGeometry(46, 3, 30).translate(0, 1.5, 0), stone));
  ist.add(new THREE.Mesh(new THREE.BoxGeometry(40, 9, 22).translate(0, 3 + 4.5, -2), white));
  ist.add(new THREE.Mesh(new THREE.BoxGeometry(44, 1.2, 26).translate(0, 12.6, -1), white));
  for (let c = 0; c < 11; c++) ist.add(new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, 9, 8).translate(-20 + c * 4, 3 + 4.5, 11), white));
  for (const g of [pal, ist]) { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(g); }
  LANDMARK.push({ g: pal, t0: ringStart(0) + .05, d: .16 }, { g: ist, t0: ringStart(0) + .08, d: .1 });
}

// the flag: a pole on the field's north edge and a red–white flag that rises during the ceremony
const FLAG = { x: 0, z: -18, h: 26 };
{
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.3, .38, FLAG.h, 8).translate(FLAG.x, CY + FLAG.h / 2, FLAG.z), new THREE.MeshStandardMaterial({ color: '#e8e8e8', roughness: .4, metalness: .6 }));
  p.castShadow = true; scene.add(p);
  const c = document.createElement('canvas'); c.width = 64; c.height = 42; const x = c.getContext('2d'); x.fillStyle = '#d7262e'; x.fillRect(0, 0, 64, 21); x.fillStyle = '#f6f6f2'; x.fillRect(0, 21, 64, 21);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  FLAG.mesh = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 5, 8, 1).translate(3.75, 0, 0), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .7 }));
  FLAG.mesh.castShadow = true; scene.add(FLAG.mesh);
}

// ================================================================ the forest: instanced trees; trees on a building plot are cleared when its ring starts
const TREES = [];
{
  const R = mulberry(77);
  for (let x = -1500; x < 1500; x += 10.5) for (let z = -1500; z < 1500; z += 10.5) {
    const px = x + (R() - .5) * 8, pz = z + (R() - .5) * 8;
    if (Math.abs(pz - riverZ(px)) < 16) continue;
    const r = Math.hypot(px, pz);
    if (r > 1500) continue;
    let cut = 9;                                                       // > 1: never cut
    if (r < 330) {
      const b = CITY.blocks.find(b => px > b.x0 - ROAD / 2 && px < b.x1 + ROAD / 2 && pz > b.z0 - ROAD / 2 && pz < b.z1 + ROAD / 2);
      if (b) cut = b.corridor ? 9 : b.t0 - .02;
      else cut = ringStart(ring(px, pz)) - .02;
    }
    if (r > 330 && r < 360) cut = .68 + R() * .1;                      // the edge clearing (shows the bare land in the last shot)
    if (r > 700 && r < 1100 && hash(Math.floor(px / 120) * 3.3 + Math.floor(pz / 120) * 7.7) > .9) cut = .7 + R() * .2;   // a few bare patches far out
    TREES.push({ x: px, z: pz, y: HILL(px, pz), s: .8 + R() * .7, c: R(), cut });
  }
}
const treeMesh = (() => {
  const geo = new THREE.IcosahedronGeometry(1, 1).scale(3.2, 3.6, 3.2).translate(0, 6.5, 0);
  const trunk = new THREE.CylinderGeometry(.35, .5, 4, 5).translate(0, 2, 0);
  const crown = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), TREES.length);
  const stem = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: .9 }), TREES.length);
  const G = ['#2e6b2f', '#3d7f34', '#4f9440', '#2a5d33', '#5e9a3a', '#3a7a46'].map(c => new THREE.Color(c));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = V(1, 1, 1), p = V(0, 0, 0);
  TREES.forEach((T, i) => { crown.setColorAt(i, G[Math.floor(T.c * G.length)]); });
  for (const o of [crown, stem]) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
  return {
    update(grow, cam) {
      let n = 0;
      for (let i = 0; i < TREES.length; i++) {
        const T = TREES[i];
        if (grow >= T.cut) continue;
        if (Math.abs(T.x - cam.x) > cam.r || Math.abs(T.z - cam.z) > cam.r) continue;
        p.set(T.x, T.y - .5, T.z); s.setScalar(T.s); m4.compose(p, q, s);
        crown.setMatrixAt(n, m4); stem.setMatrixAt(n, m4); crown.setColorAt(n, G[Math.floor(T.c * G.length)]); n++;
      }
      crown.count = stem.count = n; crown.instanceMatrix.needsUpdate = stem.instanceMatrix.needsUpdate = true; crown.instanceColor.needsUpdate = true;
    },
  };
})();

// ================================================================ the dense coastal city (generic, far away at JX), its traffic jam and the rising water
const JX = 8000;
const JK = { water: null, carBody: null, cars: [] };
{
  const R = mulberry(1527);
  const plain = new GB(), bld = new GB();
  const FAC = ['#efe6d6', '#e9d9bd', '#d9c3a0', '#c9784f', '#b85c45', '#e8c872', '#f0d9a8', '#d8e2dc', '#a9c5c2', '#c8d0d8', '#9fb3c8', '#e3a58c'];
  plain.box(JX - 700, JX + 700, -1, 0, -260, 700, '#b9b4aa');
  for (let i = -9; i <= 9; i++) for (let j = -4; j <= 10; j++) {
    const cx = JX + i * 56, cz = j * 56;
    const x0 = cx - 22, x1 = cx + 22, z0 = cz - 22, z1 = cz + 22;
    plain.box(x0, x1, 0, CURB, z0, z1, '#c7c3ba', '#c9c5bc');
    const nb = 2 + Math.floor(R() * 3);
    for (let q = 0; q < nb; q++) {
      const bx0 = x0 + 1 + q * (42 / nb), bx1 = bx0 + 42 / nb - 2, bz0 = z0 + 1 + R() * 6, bz1 = z1 - 1 - R() * 6;
      const fl = 3 + Math.floor(R() * R() * 16), fh = 3.1;
      bld.box(bx0, bx1, CURB, CURB + fl * fh, bz0, bz1, FAC[Math.floor(R() * FAC.length)], '#8b8a86', { facade: true, wp: [1.9 + R() * .8, fh, Math.floor(R() * 4) * 1000 + R() * 97] });
    }
  }
  for (let i = -9; i <= 9; i++) plain.box(JX + i * 56 + 22, JX + i * 56 + 34, .02, .05, -260, 600, '#4b4e53', '#4b4e53', { noSides: true });
  for (let j = -4; j <= 10; j++) plain.box(JX - 520, JX + 520, .02, .05, j * 56 + 22, j * 56 + 34, '#4b4e53', '#4b4e53', { noSides: true });
  for (const g of [plain, bld]) { const m = new THREE.Mesh(g.build(), MAT); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  // the sea to the north and the coastal flood that creeps in
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 3000).rotateX(-Math.PI / 2).translate(JX, -.6, -1760), new THREE.MeshStandardMaterial({ color: '#3d7fa0', roughness: .12, metalness: .3 }));
  sea.receiveShadow = true; scene.add(sea);
  JK.water = new THREE.Mesh(new THREE.PlaneGeometry(1500, 240).rotateX(-Math.PI / 2).translate(JX, 0, -140), new THREE.MeshStandardMaterial({ color: '#5a8ea6', roughness: .1, metalness: .25, transparent: true, opacity: .85 }));
  scene.add(JK.water);
  // cars packed nose to tail on every street (a jam that only shuffles)
  for (let i = -9; i <= 9; i++) for (let z = -240; z < 580; z += 7 + R() * 2) if (R() < .8) JK.cars.push({ x: JX + i * 56 + 28 + (R() < .5 ? -2.6 : 2.6), z, yaw: Math.PI / 2, c: R() });
  for (let j = -4; j <= 10; j++) for (let x = JX - 520; x < JX + 520; x += 7 + R() * 2) if (R() < .8) JK.cars.push({ x, z: j * 56 + 28 + (R() < .5 ? -2.6 : 2.6), yaw: 0, c: R() });
}

// ================================================================ vehicles and people (instanced)
const CARC = ['#f4f4f0', '#2a2d33', '#c9ccd0', '#1f4e9c', '#b8272c', '#8a8f96', '#f2c230'].map(c => new THREE.Color(c));
const PC = ['#e8463c', '#2f5fb3', '#f2c230', '#f4f4f0', '#2a2d33', '#3f8f5a', '#e07bb0', '#f08a2c', '#6fb7e0', '#7a4a8c'].map(c => new THREE.Color(c));
function inst(geo, mat, max) { const m = new THREE.InstancedMesh(geo, mat, max); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; }
const cars = inst(new THREE.BoxGeometry(4.3, 1.4, 1.8).translate(0, .75, 0), new THREE.MeshPhysicalMaterial({ roughness: .35, clearcoat: .6 }), 6000);
const busTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#1c232c'; for (let i = 0; i < 8; i++) x.fillRect(8 + i * 31, 10, 26, 26); x.fillStyle = '#2f8a5a'; x.fillRect(0, 46, 256, 18); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const busMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .4 }), busSide = new THREE.MeshStandardMaterial({ map: busTex, roughness: .4 });
const buses = inst(new THREE.BoxGeometry(12, 3, 2.6).translate(0, 1.7, 0), [busMat, busMat, busMat, busMat, busSide, busSide], 40);
const bikes = inst(new THREE.CapsuleGeometry(.28, 1.0, 2, 6).translate(0, 1.0, 0), new THREE.MeshStandardMaterial({ roughness: .8 }), 400);
const people = inst(new THREE.CapsuleGeometry(.3, 1.0, 2, 6).translate(0, .8, 0), new THREE.MeshStandardMaterial({ roughness: .8 }), 3000);
const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = V(1, 1, 1), pv = V(0, 0, 0), YA = V(0, 1, 0);
const put = (mesh, x, y, z, yaw, col, s = 1) => { const n = mesh.count++; qq.setFromAxisAngle(YA, yaw); sv.setScalar(s); pv.set(x, y, z); m4.compose(pv, qq, sv); mesh.setMatrixAt(n, m4); if (col) mesh.setColorAt(n, col); };
function vehicles(t, tq, grow) {
  for (const m of [cars, buses, bikes, people]) m.count = 0;
  // the jam in the coastal city: cars shuffle a little in each time-lapse step
  JK.cars.forEach((c, i) => { const j = (hash(i * 3.1 + Math.floor(tq * 8)) - .5) * .8; put(cars, c.x + (c.yaw ? 0 : j), CURB * 0 + .05, c.z + (c.yaw ? j : 0), c.yaw, CARC[Math.floor(c.c * CARC.length)]); });
  if (grow > .45) {
    const k = seg(grow, .45, .6);
    const nb = Math.round(10 * k);
    for (let b = 0; b < nb; b++) { const a = b / 10 * Math.PI * 2 + tq * .09; put(buses, Math.cos(a) * 200, CY + .05, Math.sin(a) * 200, -a - Math.PI / 2, null); }   // the electric bus loop
    const nk = Math.round(120 * k);
    for (let b = 0; b < nk; b++) { const a = hash(b * 7.7) * 6.283 + tq * (.18 + .06 * hash(b)), r = 150 + 6 * (b % 2); put(bikes, Math.cos(a) * r, CY + .05, Math.sin(a) * r, -a, PC[b % PC.length]); }
    const nw = Math.round(420 * k);
    for (let b = 0; b < nw; b++) { // walkers along the green corridors
      const blk = CITY.blocks[Math.floor(hash(b * 1.3) * CITY.blocks.length)]; if (!blk.corridor) continue;
      const u = (hash(b * 5.1) + tq * .02 * (hash(b * 2.2) < .5 ? 1 : -1)) % 1, side = hash(b * 9.9) < .5;
      const x = side ? lerp(blk.x0, blk.x1, (u + 1) % 1) : blk.x0 - 3, z = side ? blk.z0 - 3 : lerp(blk.z0, blk.z1, (u + 1) % 1);
      put(people, x, CY + .1, z, 0, PC[b % PC.length]);
    }
  }
}
// the ceremony: rows on the field, smooth real-time motion; the flag climbs the pole
function ceremony(t) {
  const on = t >= L(10) - 1.5 && t < L(12); if (!on) { FLAG.mesh.visible = false; return; }
  FLAG.mesh.visible = true;
  const k = ss(seg(t, L(10) + .3, LEND(10) + .2));
  FLAG.mesh.position.set(FLAG.x + .25, CY + 3 + (FLAG.h - 5.5) * k, FLAG.z);
  const pa = FLAG.mesh.geometry.attributes.position; FLAG.mesh.geometry.userData.base ??= pa.array.slice();
  const B = FLAG.mesh.geometry.userData.base;
  for (let i = 0; i < pa.count; i++) { const x = B[i * 3]; pa.setZ(i, Math.sin(x * .8 - t * 6) * .45 * x / 7.5); }
  pa.needsUpdate = true;
  const UNI = [new THREE.Color('#f4f4f0'), new THREE.Color('#2a2d33'), new THREE.Color('#d7262e'), new THREE.Color('#c9c2b4')];
  for (let r = 0; r < 10; r++) for (let c = 0; c < 22; c++) {
    const x = -26 + c * 2.5, z = -4 + r * 2.6, sway = Math.sin(t * 1.3 + r + c * .3) * .03;
    put(people, x + sway, CY + .2, z, Math.PI, UNI[(r < 2 ? 2 : r < 4 ? 1 : 0)]);
  }
  for (let c = 0; c < 26; c++) put(people, -30 + c * 2.4, CY + .2, 24, Math.PI, UNI[3]);
}

// ================================================================ overlays in the world: the area outline and the phase rings (drawn ribbons)
const OUT = (() => {
  const geoLine = (pts, w, col, y) => { const b = new GB(); for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = -dz / l * w / 2, nz = dx / l * w / 2; b.BT = [i / (pts.length - 1), .01, y]; b.quad([x0 - nx, y, z0 - nz], [x1 - nx, y, z1 - nz], [x1 + nx, y, z1 + nz], [x0 + nx, y, z0 + nz], [0, 1, 0], col); } return b.build(); };
  const mk = (g, col) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .95, depthTest: false, side: THREE.DoubleSide })); m.renderOrder = 5; const K = m.userData.k = { value: 0 }; m.material.onBeforeCompile = sh => { sh.uniforms.uK = K; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bt; varying float vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = bt.x;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK; varying float vB;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (vB > uK) discard; if (mod(vB * 160., 1.) > .62) discard;'); }; scene.add(m); return m; };
  // the National Strategic Area (≈ 2,560 km²) shown as a loop, and a square with a quarter of its area labelled as the comparison
  const area = [], A = 560, N = 120;   // schematic: the loop and the square keep the true ratio of areas (≈ 3.9 : 1), not the true size
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = A * (1 + .12 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 7)); area.push([Math.cos(a) * r, Math.sin(a) * r * .9]); }
  let ar = 0; for (let i = 0; i < N; i++) ar += area[i][0] * area[i + 1][1] - area[i + 1][0] * area[i][1]; ar = Math.abs(ar / 2);
  const side = Math.sqrt(ar / 3.86) / 2, sq = [[-side, -side], [side, -side], [side, side], [-side, side], [-side, -side]].map(([x, z]) => [x - 170, z + 150]);
  const sqPts = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 30; k++) sqPts.push([lerp(sq[i][0], sq[i + 1][0], k / 30), lerp(sq[i][1], sq[i + 1][1], k / 30)]); sqPts.push(sq[4]);
  return { area: mk(geoLine(area, 18, '#ffd23f', 90), '#ffd23f'), jak: mk(geoLine(sqPts, 14, '#ffffff', 90), '#ffffff'), sqC: [-170, 150], side };
})();
const PHASE = (() => {
  const ms = [];
  const R0 = [0, 110, 170, 230, 285], R1 = [110, 170, 230, 285, 335], COL = ['#ffd23f', '#f08a2c', '#e8463c', '#6fb7e0', '#7ee08a'];
  for (let k = 0; k < 5; k++) {
    const g = new THREE.RingGeometry(R0[k] + 2, R1[k] - 2, 96).rotateX(-Math.PI / 2).translate(0, CY + 30, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COL[k], transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 4; scene.add(m); ms.push(m);
  }
  return ms;
})();

// ================================================================ cameras (vertical frame: a high oblique, the sharp band carries the subject)
const BAND = (y, w, amp = 30, mix = .6) => ({ y, w, amp, mix, tilt: 0, pow: 1.2 });
const orbit = (look, dist, pitchDeg, yawDeg) => { const p = pitchDeg * Math.PI / 180, y = yawDeg * Math.PI / 180; return look.clone().add(V(Math.sin(y) * Math.cos(p) * dist, Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist)); };
function cam(t) {
  let look, pos, fov = 30, band = BAND(.5, .06), az = 150, elev = 32, up = V(0, 1, 0), shot = '';
  const u = (i, j = i + 1) => seg(t, L(i), j < LS.length ? L(j) : END);
  if (t < L(2)) {                                   // S1–S2: the forest plateau, slow slide then a push
    shot = t < L(1) ? 'S1' : 'S2';
    look = V(lerp(-60, 20, eio(seg(t, 0, L(2)))), CY, lerp(40, 0, seg(t, 0, L(2))));
    pos = orbit(look, lerp(900, 640, eio(seg(t, L(1), L(2)))), 50, 18); band = BAND(.52, .07, 30, .6);
  } else if (t < L(3)) {                            // S3: the dense coastal city, slide along the shore
    shot = 'S3';
    look = V(JX + lerp(-150, 120, u(2)), 0, -150); pos = orbit(look, 420, 48, 205); band = BAND(.5, .055, 30, .6); az = 30;
  } else if (t < L(4)) {                            // S4: rise straight up out of the city (log height)
    shot = 'S4';
    const k = eio(u(3)); look = V(JX + 120, 0, -150); const h = Math.exp(lerp(Math.log(420), Math.log(5200), k));
    pos = orbit(look, h, lerp(48, 80, k), 205); band = BAND(.5, lerp(.055, .12, k), 30, .7); az = 30;
  } else if (t < L(5)) {                            // S5: fall back down onto the forest hills, far from anywhere
    shot = 'S5';
    const k = eio(seg(t, L(4), L(4) + 2.6)); look = V(0, CY, 0); const h = Math.exp(lerp(Math.log(5200), Math.log(1100), k));
    pos = orbit(look, h, lerp(80, 52, k), 18); band = BAND(.5, lerp(.12, .07, k), 30, .65);
  } else if (t < L(6)) {                            // S6: a wide oblique with the road signs
    shot = 'S6'; look = V(lerp(40, -40, u(5)), CY, 60); pos = orbit(look, 1250, 46, 26); band = BAND(.5, .08, 28, .6);
  } else if (t < L(7)) {                            // S7: straight top-down, the outline drawn round the area
    shot = 'S7'; look = V(40, 0, 330); pos = look.clone().add(V(0, lerp(3900, 4200, u(6)), .01)); up = V(Math.sin(.15), 0, -Math.cos(.15)); fov = 34; band = BAND(.5, .2, 18, .5);
  } else if (t < L(8)) {                            // S8: locked oblique — the city grows (time is the actor)
    shot = 'S8'; look = V(0, CY, 10); pos = orbit(look, 860, 50, 12); band = BAND(.5, .075, 30, .6);
  } else if (t < L(9)) {                            // S9: the band follows a bus on the loop
    shot = 'S9'; const a = 0 / 10 * Math.PI * 2 + stepT(t) * .09; look = V(Math.cos(a) * 200, CY, Math.sin(a) * 200).lerp(V(0, CY, 0), .3);
    pos = orbit(look, 520, 50, 12); band = BAND(.5, .06, 30, .6); band.follow = V(Math.cos(a) * 200, CY, Math.sin(a) * 200);
  } else if (t < L(10) - .6) {                      // S10: high oblique over the phase rings
    shot = 'S10'; look = V(0, CY, 0); pos = orbit(look, lerp(1100, 1250, u(9)), 64, 12); band = BAND(.5, .12, 26, .6);
  } else if (t < L(11) - .2) {                      // S11: the speed drop — dive to the field, the band narrows on the flag
    shot = 'S11'; const k = eio(seg(t, L(10) - .6, L(10) + .9));
    look = V(0, CY - 6, -10); const h = Math.exp(lerp(Math.log(1250), Math.log(330), k)); pos = orbit(look, h, lerp(64, 30, k), 6);
    band = BAND(.5, lerp(.12, .045, k), 30, lerp(.6, .45, k)); band.follow = V(FLAG.x, CY + 8, FLAG.z);
  } else if (t < L(12)) {                           // S12: rise until the city is a small clearing in the forest
    shot = 'S12'; const k = eio(u(11)); look = V(0, CY, 0); const h = Math.exp(lerp(Math.log(330), Math.log(2300), k));
    pos = orbit(look, h, lerp(30, 62, k), 6 + 26 * k); band = BAND(.5, lerp(.045, .1, k), 30, .65);
  } else {                                          // S13: hold, slow slide
    shot = 'S13'; look = V(0, CY, 0); pos = orbit(look, 2300, 62, lerp(32, 38, u(12))); band = BAND(.5, .1, 28, .65);
  }
  camera.position.copy(pos); camera.up.copy(up); camera.fov = fov; camera.near = Math.max(1, Math.min(pos.y, pos.distanceTo(look)) * .05); camera.far = 30000;
  camera.updateProjectionMatrix(); camera.lookAt(look); camera.updateMatrixWorld();
  let focus = pos.distanceTo(look);
  if (band.follow) { const p = band.follow.clone().project(camera); band.y = clamp((p.y + 1) / 2, .3, .7); focus = pos.distanceTo(band.follow); }
  const d = post.dof; d.focus = focus; d.aper = focus * 9; d.maxCoc = QS.has('nodof') ? 0 : 26; Object.assign(d.band, band);
  return { pos, look, az, elev, shot };
}

// ================================================================ HUD: time-lapse clock, road-sign subtitles, info signs
const ov = document.getElementById('ov'), g = ov.getContext('2d');
const GREEN = '#0f5e3c', BLUE = '#1d4f91';
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function signPanel(x, y, w, h, col = GREEN) {
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; g.shadowOffsetY = 4; g.fillStyle = col; rr(x, y, w, h, 14); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 3; rr(x + 7, y + 7, w - 14, h - 14, 9); g.stroke();
}
function wrap(text, maxw) { const out = []; let line = ''; for (const w of text.split(' ')) { const tr = line ? line + ' ' + w : w; if (g.measureText(tr).width > maxw && line) { out.push(line); line = w; } else line = tr; } if (line) out.push(line); return out; }
const SUBS = LINES.map((s, i) => ({ t0: L(i) - .05, t1: i + 1 < LS.length ? L(i + 1) - .1 : END, text: s }));
// info signs: [line, lines of text, colour, y]
const INFO = [
  [0, ['IBU KOTA', 'DI TENGAH HUTAN?'], GREEN, 300, 76],
  [1, ['IBU KOTA NUSANTARA', 'KALIMANTAN TIMUR'], GREEN, 300, 54],
  [2, ['JAKARTA', 'PADAT · BANJIR · TANAH TURUN'], BLUE, 300, 48],
  [3, ['CARI LOKASI BARU →', 'DI LUAR PULAU JAWA'], GREEN, 300, 52],
  [4, ['DI TENGAH INDONESIA', 'RELATIF AMAN: GEMPA · TSUNAMI', 'GUNUNG BERAPI'], GREEN, 300, 44],
  [5, ['PENAJAM PASER UTARA', 'KUTAI KARTANEGARA', '← BALIKPAPAN'], GREEN, 300, 48],
  [6, ['± 2.560 km²', '≈ 4× LUAS JAKARTA'], GREEN, 300, 60],
  [7, ['KOTA DI DALAM HUTAN'], GREEN, 300, 56],
  [8, ['TARGET 80%', 'BUS · SEPEDA · JALAN KAKI'], BLUE, 300, 50],
  [9, ['5 TAHAP', 'SAMPAI 2045'], GREEN, 300, 60],
  [10, ['17 AGUSTUS 2024', 'UPACARA PERTAMA DI IKN'], '#9b1c22', 260, 40],
  [11, ['KRITIK', 'BIAYA · HUTAN · SATWA'], '#6b4a1e', 300, 54],
  [12, ['IKN BAKAL RAMAI?', 'SUBSCRIBE KOK BISA? KALTIM'], GREEN, 300, 48],
];
function hud(t, tq, shot) {
  g.clearRect(0, 0, W, H);
  if (QS.has('nohud')) return;
  // time-lapse clock (below the top 200 px)
  { const r = lapse(t), a = clamp(1 - seg(t, END - .8, END)); g.save(); g.globalAlpha = a;
    g.fillStyle = 'rgba(12,16,20,.55)'; rr(56, 214, 300, 64, 12); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; rr(61, 219, 290, 54, 9); g.stroke();
    g.font = '700 26px "Overpass Mono"'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = r > 1.5 ? '#ffc233' : '#3dff8a'; g.fillText(r > 1.5 ? `×${r} TIME-LAPSE` : '×1 WAKTU NYATA', 80, 248); g.restore(); }
  // info sign for the current line (the first one is already up at frame 0: it is the cover)
  const cur = INFO.filter(I => t >= (I[0] === 0 ? -1 : L(I[0]) + .2)).pop();
  if (cur) {
    const [i, lines, col, y, fs] = cur, t0 = i === 0 ? -1 : L(i) + .2, t1 = i + 1 < LS.length ? L(i + 1) : END + 1;
    const a = seg(t, t0, t0 + .2) * (1 - seg(t, t1 - .2, t1)), pop = .9 + .1 * ss(seg(t, t0, t0 + .25));
    g.save(); g.globalAlpha = a; g.font = `800 ${fs}px Overpass`;
    const w = Math.min(900, Math.max(...lines.map(l => g.measureText(l).width)) + 90), h = lines.length * fs * 1.22 + 52, x = (W - 180 - w) / 2 + 40;
    g.translate(x + w / 2, y + h / 2); g.scale(pop, pop); g.translate(-w / 2, -h / 2);
    signPanel(0, 0, w, h, col);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, k) => { g.font = `${k === 0 ? 800 : 700} ${k === 0 ? fs : Math.round(fs * .82)}px Overpass`; g.fillText(l, w / 2, 26 + fs * .62 + k * fs * 1.22); });
    g.restore();
  }
  // the phase numbers over the rings
  if (t >= L(9) && t < L(10) - .3) for (let k = 0; k < 5; k++) {
    const a = seg(t, L(9) + .4 + k * .45, L(9) + .6 + k * .45) * (1 - seg(t, L(10) - .6, L(10) - .3)); if (a <= 0) continue;
    const r = [55, 140, 200, 257, 310][k], p = V(-r * .56, CY + 30, -r * .34).project(camera), sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * H;
    g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.arc(sx, sy, 30, 0, 7); g.fill(); g.fillStyle = '#1b1f24'; g.font = '800 36px Overpass'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(k + 1), sx, sy + 2); g.restore();
  }
  // the Jakarta comparison label on the outline shot
  if (shot === 'S7' && t > L(6) + 1.6) {
    const p = V(OUT.sqC[0], 90, OUT.sqC[1] - OUT.side - 120).project(camera), sx = (p.x + 1) / 2 * W, sy = (1 - p.y) / 2 * H, a = seg(t, L(6) + 1.6, L(6) + 1.9);
    g.save(); g.globalAlpha = a; g.font = '800 34px Overpass'; const w = g.measureText('LUAS JAKARTA').width + 40; g.fillStyle = 'rgba(255,255,255,.95)'; rr(sx - w / 2, sy - 26, w, 52, 10); g.fill(); g.fillStyle = '#1b1f24'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LUAS JAKARTA', sx, sy + 2); g.restore();
  }
  // road-sign subtitle in the Shorts safe zone
  const sb = SUBS.find(s => t >= s.t0 && t < s.t1);
  if (sb) {
    const a = seg(t, sb.t0, sb.t0 + .15) * (1 - seg(t, sb.t1 - .15, sb.t1));
    g.save(); g.globalAlpha = a; g.font = '600 40px Overpass';
    const lines = wrap(sb.text, 740), w = Math.min(860, Math.max(...lines.map(l => g.measureText(l).width)) + 110), h = 36 + lines.length * 50, x = 56, y = 1060;
    signPanel(x, y, w, h, GREEN);
    g.fillStyle = '#1b1f24'; rr(x + 22, y + 18, 18, 46, 6); g.fill(); ['#ff4a3d', '#ffc233', '#3dff8a'].forEach((c, i) => { g.fillStyle = i === 2 ? c : 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(x + 31, y + 27 + i * 14, 4.6, 0, 7); g.fill(); });
    g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; lines.forEach((l, k) => g.fillText(l, x + 60, y + 54 + k * 50));
    g.restore();
  }
}

// ================================================================ frame
function render(t) {
  const tq = lapse(t) > 1.5 ? stepT(t) : t;
  const grow = QS.has('grow') ? +QS.get('grow') : growAt(t < L(10) ? tq : t);
  U.grow.value = grow;
  for (const Lm of LANDMARK) { const k = clamp((grow - Lm.t0) / Lm.d); Lm.g.visible = k > 0; Lm.g.scale.y = Math.max(k, .001); }
  const C = cam(t);
  // the coastal flood rises through the Jakarta shot
  JK.water.position.y = lerp(-.7, 1.3, ss(seg(tq, L(2) + .6, L(3))));
  // outline + comparison square drawn in S7
  OUT.area.visible = OUT.jak.visible = C.shot === 'S7';
  const ka = ss(seg(t, L(6) + .1, L(6) + 1.4)), kj = ss(seg(t, L(6) + 1.0, L(6) + 1.7));
  if (OUT.area.userData.k) OUT.area.userData.k.value = ka; if (OUT.jak.userData.k) OUT.jak.userData.k.value = kj;
  PHASE.forEach((m, k) => { m.material.opacity = C.shot === 'S10' ? .2 * seg(t, L(9) + .4 + k * .45, L(9) + .6 + k * .45) * (1 - seg(t, L(10) - .9, L(10) - .6)) : 0; m.visible = m.material.opacity > .01; });
  treeMesh.update(grow, { x: C.look.x, z: C.look.z, r: C.pos.y > 3000 ? 1600 : clamp(C.pos.y * 2.2, 300, 1600) });
  vehicles(t, tq, grow);
  ceremony(t);
  for (const m of [cars, buses, bikes, people]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  const span = clamp(C.pos.y * 1.1, 200, 2600);
  const S = sky.apply(6 * 3600 + 3600 * (C.shot === 'S13' || C.shot === 'S12' ? 2.2 : 3.4), C.look, span, { az: C.az, fog: .00012 * clamp(900 / C.pos.y, .15, 1) });
  const G = post.grade.uniforms; G.expo.value = S.expo * 1.06; G.sat.value = 1.5; G.contrast.value = .4; G.warm.value = .32;
  post.composer.render();
  hud(t, tq, C.shot);
  window.SHOT = C.shot;
}
// events for the mix
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  LS.forEach((t, i) => add('line', t, { i }));
  add('lapse', 0, { r: 24 }); add('lapse', L(7) - .3, { r: 200 }); add('drop', L(10) - .6); add('real', L(10) - .1); add('release', L(11) - .2);
  add('rise', L(3)); add('fall', L(4)); add('outline', L(6) + .1); add('square', L(6) + 1.0);
  for (let k = 0; k < 5; k++) add('phase', L(9) + .4 + k * .45, { k });
  for (let t = L(7) - .3; t < L(10); t += 1 / STEP_HZ) add('tick', t);
  add('flag', L(10) + .3, { d: LEND(10) - L(10) });
  add('tl', 0, { ls: LS, le: LE, end: END });
  return ev.sort((a, b) => a.t - b.t);
}
window.render = render; window.DUR = END; window.EV = events();
render(parseFloat(QS.get('t') ?? '0'));
window.READY = true;

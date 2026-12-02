// ================================================================ Kok Bisa? #13 — Tarsius: the world, the timeline and the cameras
// ids: 0 sky · 1 moon · 2 far trees · 3 near foliage · 4 trunk · 5 branch + twig · 6 ground · 7 tarsier body · 8 tarsier head
//      9 eyes · 10 pupils, nose · 11 ears · 12 grasshopper · 13 plate paper · 14 plate fur · 15 skull · 16 brain · 17 plate eyes · 18 plate pupils
const scene = new THREE.Scene();
const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; scene.add(o); return o; };
const Q0 = new THREE.Quaternion();
const M = (p, s = V(1, 1, 1), q = Q0) => new THREE.Matrix4().compose(p, q, s);
function blob(b, p, s, col, seg = 28, q = Q0) { append(b, new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), M(p, s, q), () => col); }
const SPH = (b, p, r, col, seg) => blob(b, p, V(r, r, r), col, seg);

// ---------------------------------------------------------------- timeline: narration starts (LS) drive everything
// LS = start of each spoken line; END = end of the film. Replaced by the measured voice once the MP3 exists (voice.json).
let LS = [0.0, 3.2, 8.4, 14.6, 19.0, 22.6], END = 26.4;
const TL = {};
function setTimeline(ls, end) {
  LS = ls; END = end;
  Object.assign(TL, {
    s2: LS[1], bg: LS[1] + 0.15,
    circle: LS[2] - 0.55, pop: LS[2] - 0.05, popEnd: LS[2] + 0.75,
    eye: LS[2] + 0.85, ruler: LS[2] + 0.35 * (LS[3] - LS[2]) + 0.9, brain: LS[2] + 0.55 * (LS[3] - LS[2]),
    out: [LS[3] - 0.45, LS[3] + 0.35],
    turn: [LS[3] + 0.75, LS[4] - 0.35],
    bug: LS[4] + 0.05, lunge: LS[4] + 0.58 * (LS[5] - LS[4]),
    s6: LS[5], title: LS[5] + 0.35, sub: LS[5] + 0.9, ring: END - 1.55, open: END - 0.9,
  });
}
setTimeline(LS, END);

// ---------------------------------------------------------------- the night wood (static, world coordinates)
const TRUNK_X = 0.0;
{ // trunk of the tarsier's tree, and two far-off trunks
  const b = new Builder();
  const pts = [], rad = [];
  for (let i = 0; i <= 24; i++) { const y = -4.2 + i * 0.6; pts.push(V(TRUNK_X + 0.05 * Math.sin(y * 0.7), y, 0)); rad.push(0.27 - 0.006 * i); }
  tube(b, pts, rad, 22, () => [0.50, 0.38, 0.27], (i, a) => 1 + 0.06 * Math.sin(a * 5 + i));
  add(b.geo(), mat({ id: 4, kind: 2, dir: 1, angle: 1.5, outline: 1.0, dens: 1.0 }));
}
{ // branch to the right with a twig for the grasshopper
  const b = new Builder();
  const br = [V(0.15, 1.05, 0.05), V(0.9, 1.3, 0.12), V(1.7, 1.42, 0.2), V(2.5, 1.36, 0.25)];
  tube(b, br, [0.09, 0.07, 0.05, 0.03], 12, () => [0.48, 0.36, 0.25]);
  const tw = [V(0.2, 0.42, 0.14), V(0.6, 0.5, 0.26), V(1.0, 0.6, 0.34), V(1.3, 0.72, 0.36)];
  tube(b, tw, [0.035, 0.03, 0.022, 0.014], 10, () => [0.52, 0.40, 0.27]);
  add(b.geo(), mat({ id: 5, kind: 2, dir: 1, angle: 1.0, outline: 1.0, dens: 1.0 }));
  const f = new Builder(), R = mulberry(5);
  for (let i = 0; i < 26; i++) {      // leaf clumps along the branch and at the top of the frame
    const k = R(), x = lerp(0.9, 2.8, k), y = 1.45 + 0.25 * R() + (i > 18 ? 1.2 + R() * 1.6 : 0), z = 0.1 + R() * 0.3;
    blob(f, V(i > 18 ? -1.6 + R() * 3.4 : x, y, z), V(0.22 + R() * 0.16, 0.13 + R() * 0.08, 0.16), [0.33 + R() * 0.08, 0.52 + R() * 0.1, 0.26], 16);
  }
  for (const [x, y] of [[1.05, 0.62], [1.28, 0.74]]) blob(f, V(x, y + 0.05, 0.36), V(0.12, 0.05, 0.08), [0.40, 0.58, 0.28], 14, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.5)));
  add(f.geo(), mat({ id: 3, kind: 3, dir: 2, angle: 0.5, outline: 0.9, dens: 0.95 }));
}
{ // far trees, ground and ferns: drawn in as S2 begins (a sweep left → right)
  const b = new Builder(), R = mulberry(17);
  const sweep = x => TL.bg + 1.6 * clamp((x + 5) / 10, 0, 1);
  for (let i = 0; i < 9; i++) {
    const x = -5 + i * 1.25 + (R() - 0.5) * 0.6, z = -5 - R() * 7;
    b.rv = sweep(x);
    const pts = [], rad = [];
    for (let j = 0; j <= 8; j++) { pts.push(V(x + 0.1 * Math.sin(j + i), -4 + j * 1.6, z)); rad.push(0.2 + 0.1 * R()); }
    tube(b, pts, rad, 10, () => [0.36, 0.33, 0.36]);
    for (let j = 0; j < 4; j++) blob(b, V(x + (R() - 0.5) * 2, 4.5 + R() * 4, z + 0.3), V(1.1 + R() * 0.6, 0.8 + R() * 0.4, 0.8), [0.26, 0.38, 0.40], 18);
  }
  add(b.geo(), mat({ id: 2, kind: 3, dir: 2, angle: 0.4, outline: 0.6, dens: 0.8, disc: 1 }));
  const g = new Builder();
  g.rv = TL.bg + 0.4;
  append(g, new THREE.PlaneGeometry(30, 20, 60, 40).rotateX(-Math.PI / 2).translate(0, -4.0, -6), M(V(0, 0, 0)), p => [0.24, 0.30, 0.24]);
  add(g.geo(), mat({ id: 6, kind: 4, dir: 0, angle: 0.2, outline: 0.6, dens: 0.9, disc: 1 }));
  const m = new Builder(); m.rv = TL.bg + 1.2;
  append(m, new THREE.CircleGeometry(1.25, 48), M(V(-3.2, 9.5, -24)), () => [0.98, 0.96, 0.88]);
  add(m.geo(), mat({ id: 1, kind: 7, dir: 0, angle: 0.3, outline: 0.8, dens: 0.25, disc: 1 }));
}

// ---------------------------------------------------------------- the tarsier (its own local frame, posed every frame)
// local origin = middle of the body; the trunk is to its right (+x). The head turns about the neck pivot.
const TARS_O = V(-0.36, 0.05, 0.22), NECK = V(0.02, 0.36, 0.04);
const FUR = [0.64, 0.51, 0.38], FUR_L = [0.80, 0.69, 0.53], SKIN = [0.82, 0.62, 0.55], AMBER = [0.90, 0.60, 0.18], DARKP = [0.10, 0.07, 0.05];
const TARS = { body: [], head: [] };
{
  const b = new Builder();
  blob(b, V(0, 0, 0), V(0.23, 0.33, 0.21), FUR, 32);
  blob(b, V(-0.01, -0.03, 0.12), V(0.16, 0.25, 0.1), FUR_L, 24);
  // arms: shoulder → elbow → hand on the trunk, long fingers with round pads
  for (const [sy, hy, hz] of [[0.2, 0.2, 0.16], [0.17, 0.06, -0.02]]) {
    const P = [V(0.12, sy, 0.06), V(0.24, sy - 0.12, 0.18), V(0.33, hy, hz)];
    tube(b, P, [0.05, 0.04, 0.032], 10, () => FUR);
    for (let k = 0; k < 3; k++) { const d = V(0.12, 0.05 * (k - 1), -0.02); const s = P[2].clone().add(d); tube(b, [P[2], s], [0.012, 0.01], 6, () => SKIN); SPH(b, s, 0.022, SKIN, 10); }
  }
  // legs: long and folded, the feet long (the "tarsus") and gripping the trunk lower down
  for (const [z, fy] of [[0.13, -0.42], [-0.06, -0.5]]) {
    const P = [V(-0.02, -0.22, z), V(-0.16, -0.06, z + 0.06), V(0.02, -0.38, z + 0.02), V(0.3, fy, z * 0.6)];
    tube(b, P, [0.07, 0.055, 0.035, 0.03], 12, () => FUR);
    for (let k = 0; k < 3; k++) { const s = P[3].clone().add(V(0.1, 0.05 * (k - 1), -0.03)); tube(b, [P[3], s], [0.014, 0.011], 6, () => SKIN); SPH(b, s, 0.024, SKIN, 10); }
  }
  // tail: long and thin, a tuft at the end
  const tp = [], tr = [];
  for (let i = 0; i <= 16; i++) { const k = i / 16; tp.push(V(-0.02 + 0.06 * Math.sin(k * 2.2), -0.3 - k * 1.45, -0.04 + 0.05 * k)); tr.push(0.03 - 0.014 * k); }
  tube(b, tp, tr, 8, () => [0.60, 0.50, 0.40]);
  blob(b, tp[16].clone().add(V(0, -0.1, 0)), V(0.05, 0.16, 0.05), FUR, 14);
  const body = add(b.geo(), mat({ id: 7, kind: 8, dir: 2, angle: 0.9, outline: 1.0, dens: 1.0 }));
  TARS.body.push(body);
}
{ // head (local to the neck pivot): skull, muzzle, two huge eyes, pupils, nose, ears
  const h = new Builder(), e = new Builder(), p = new Builder(), ea = new Builder();
  blob(h, V(0, 0.2, 0), V(0.27, 0.25, 0.25), FUR, 36);
  blob(h, V(0, 0.08, 0.2), V(0.09, 0.07, 0.08), FUR_L, 18);
  for (const sx of [-1, 1]) {
    blob(e, V(sx * 0.125, 0.23, 0.16), V(0.135, 0.135, 0.11), AMBER, 32);
    blob(p, V(sx * 0.125, 0.23, 0.265), V(0.06, 0.066, 0.012), DARKP, 20);
    SPH(p, V(sx * 0.105, 0.255, 0.279), 0.016, [0.98, 0.96, 0.9], 10);       // catch-light, left as paper
    blob(ea, V(sx * 0.21, 0.44, -0.04), V(0.09, 0.13, 0.025), SKIN, 22, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sx * 0.5, sx * -0.35)));
  }
  SPH(p, V(0, 0.11, 0.285), 0.02, DARKP, 10);
  TARS.head.push(add(h.geo(), mat({ id: 8, kind: 8, dir: 2, angle: 0.7, outline: 1.0, dens: 1.0 })));
  TARS.head.push(add(e.geo(), mat({ id: 9, kind: 10, dir: 2, angle: 0.4, outline: 1.0, dens: 1.0 })));
  TARS.head.push(add(p.geo(), mat({ id: 10, kind: 0, dir: 0, angle: 0.3, outline: 0.8, dens: 1.0 })));
  TARS.head.push(add(ea.geo(), mat({ id: 11, kind: 0, dir: 2, angle: 1.2, outline: 1.0, dens: 0.9 })));
}
for (const o of [...TARS.body, ...TARS.head]) o.matrixAutoUpdate = false;

// ---------------------------------------------------------------- the grasshopper on the twig (drawn in as S5 begins)
const BUG_P = V(1.0, 0.68, 0.38);
const BUG = [];
{
  const b = new Builder();
  b.rv = 0;   // set per frame through the material's reveal (uRevMode)
  const G = [0.52, 0.66, 0.26], GD = [0.38, 0.50, 0.20];
  blob(b, V(0, 0, 0), V(0.13, 0.035, 0.035), G, 18);
  blob(b, V(0.12, 0.012, 0), V(0.035, 0.04, 0.035), G, 14);
  SPH(b, V(0.145, 0.03, 0.03), 0.012, DARKP, 8);
  for (const sz of [-1, 1]) {
    tube(b, [V(-0.02, 0.01, sz * 0.03), V(-0.1, 0.09, sz * 0.05), V(-0.16, -0.02, sz * 0.05)], [0.012, 0.009, 0.006], 6, () => GD);
    tube(b, [V(0.06, 0, sz * 0.03), V(0.07, -0.04, sz * 0.05)], [0.006, 0.005], 5, () => GD);
    tube(b, [V(0.15, 0.04, sz * 0.015), V(0.25, 0.12, sz * 0.05)], [0.004, 0.003], 5, () => GD);
  }
  blob(b, V(-0.03, 0.03, 0), V(0.11, 0.02, 0.04), [0.62, 0.72, 0.36], 14);
  const m = add(b.geo(), mat({ id: 12, kind: 0, dir: 1, angle: 0.2, outline: 1.0, dens: 1.0, disc: 1, rev: [0, 0.01] }));
  m.matrixAutoUpdate = false; BUG.push(m);
}

// ---------------------------------------------------------------- the cut-away plate (far off at PLATE_X, seen only through the magnifier)
// the head cut level through the eyes, seen from above: the two eyes in front (bottom), the brain behind them (top).
const PLATE_X = 40, PEYE_R = 0.5, PBRAIN = V(0.52, 0.4, 0.22);
const PL = { eyeL: V(PLATE_X - 0.52, -0.38, 0.14), eyeR: V(PLATE_X + 0.52, -0.38, 0.14), brain: V(PLATE_X, 0.62, 0.14) };
{
  const pp = new Builder();
  append(pp, new THREE.PlaneGeometry(9, 14), M(V(PLATE_X, 0, -0.3)), () => [0.97, 0.95, 0.9]);
  add(pp.geo(), mat({ id: 13, kind: 7, dir: 0, angle: 0.3, outline: 0.0, dens: 0.0 }));
  const f = new Builder();
  blob(f, V(PLATE_X, 0, 0), V(1.32, 1.5, 0.12), FUR, 48);
  blob(f, V(PLATE_X, -1.42, 0.02), V(0.28, 0.22, 0.1), FUR_L, 24);
  add(f.geo(), mat({ id: 14, kind: 8, dir: 2, angle: 0.8, outline: 1.0, dens: 1.0 }));
  const s = new Builder();
  blob(s, V(PLATE_X, 0.02, 0.06), V(1.16, 1.34, 0.1), [0.90, 0.84, 0.70], 48);
  add(s.geo(), mat({ id: 15, kind: 5, dir: 2, angle: 0.5, outline: 1.0, dens: 0.9 }));
  const br = new Builder();
  blob(br, PL.brain, PBRAIN, [0.90, 0.60, 0.58], 40);
  add(br.geo(), mat({ id: 16, kind: 9, dir: 2, angle: 0.6, outline: 1.0, dens: 1.0, disc: 1, rev: [0, 0.01] }));
  const e = new Builder(), pu = new Builder();
  for (const c of [PL.eyeL, PL.eyeR]) {
    blob(e, c, V(PEYE_R, PEYE_R, 0.2), AMBER, 44);
    blob(pu, c.clone().add(V(0, -0.36, 0.1)), V(0.2, 0.06, 0.05), DARKP, 20);   // the lens side faces forward (down the page)
  }
  add(e.geo(), mat({ id: 17, kind: 10, dir: 2, angle: 0.4, outline: 1.0, dens: 1.0, disc: 1, rev: [0, 0.01] }));
  add(pu.geo(), mat({ id: 18, kind: 0, dir: 0, angle: 0.3, outline: 0.9, dens: 1.0, disc: 1, rev: [0, 0.01] }));
}
const byId = id => scene.children.filter(o => o.material.uniforms.uId.value === id);
function setRev(id, t0, d = 0.01) { for (const o of byId(id)) { o.material.uniforms.uRevT.value = t0; o.material.uniforms.uRevD.value = d; } }

// ---------------------------------------------------------------- per-frame pose: head turn, lunge, the grasshopper
const headAngle = t => {   // 0 → turn round over the shoulder (π) → hold → back to the front
  const [a, b] = TL.turn, d = b - a, k1 = ease5(clamp((t - a) / (d * 0.38), 0, 1)), k2 = ease5(clamp((t - a - d * 0.62) / (d * 0.38), 0, 1));
  const ant = -0.12 * Math.sin(Math.PI * clamp((t - a + 0.18) / 0.18, 0, 1)) * (t < a ? 1 : 0);   // anticipation: a small turn the other way first
  return ant + Math.PI * (k1 - k2);
};
function lungeOff(t) {
  const k = clamp((t - TL.lunge) / 0.42, 0, 1), back = ease5(clamp((t - TL.lunge - 0.55) / 0.5, 0, 1));
  const out = Math.sin(Math.PI * Math.min(1, k * 1.15)) * (1 - back) + (k > 0.6 ? 1 - back : 0) * 0;
  const pre = -0.05 * Math.sin(Math.PI * clamp((t - TL.lunge + 0.2) / 0.2, 0, 1)) * (t < TL.lunge ? 1 : 0);
  return V(0.5 * out + pre, 0.28 * out, 0.12 * out);
}
function pose(t) {
  const off = lungeOff(t);
  const base = M(TARS_O.clone().add(off));
  for (const o of TARS.body) { o.matrix.copy(base); o.material.uniforms.uAnchorM.value.copy(M(TARS_O)); }
  const lookBug = t > TL.bug && t < TL.lunge ? 0.35 * ease5(clamp((t - TL.bug - 0.4) / 0.5, 0, 1)) : 0;
  const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, headAngle(t) - lookBug, 0));
  const hm = base.clone().multiply(M(NECK, V(1, 1, 1), hq));
  for (const o of TARS.head) { o.matrix.copy(hm); o.material.uniforms.uAnchorM.value.copy(M(TARS_O.clone().add(NECK))); }
  const caught = t > TL.lunge + 0.22;
  for (const o of BUG) {
    o.userData.hidden = caught;
    const hop = Math.max(0, Math.sin((t - TL.bug) * 9)) * 0.02 * (t < TL.lunge ? 1 : 0);
    o.matrix.copy(M(BUG_P.clone().add(V(0, hop, 0))));
    o.material.uniforms.uAnchorM.value.copy(M(BUG_P));
  }
  setRev(12, TL.bug, 0.01);
}
setRev(16, 1e9); setRev(17, 1e9); setRev(18, 1e9);
function plateReveal() { setRev(17, TL.eye); setRev(18, TL.eye + 0.35); setRev(16, TL.brain); }

// ---------------------------------------------------------------- cameras: fixed orientation, translate only
const IW = W * SS, IH = H * SS;
const mkRT = (type, filter) => new THREE.WebGLRenderTarget(IW, IH, { type, minFilter: filter, magFilter: filter, depthBuffer: true, generateMipmaps: false });
const rtA = mkRT(THREE.HalfFloatType, THREE.NearestFilter), rtL = mkRT(THREE.HalfFloatType, THREE.NearestFilter), rtD = mkRT(THREE.HalfFloatType, THREE.NearestFilter);
const rtR = mkRT(THREE.FloatType, THREE.NearestFilter);
const rtP1 = mkRT(THREE.UnsignedByteType, THREE.LinearFilter), rtP2 = mkRT(THREE.UnsignedByteType, THREE.LinearFilter), rtC = mkRT(THREE.UnsignedByteType, THREE.LinearFilter);
const FOV = 46;
const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.02, 400);
const refCam = new THREE.PerspectiveCamera(FOV, W / H, 0.02, 400);
const PITCH = -0.05;
const CQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(PITCH, 0, 0, 'YXZ'));
const TANP = Math.tan(-PITCH);
const ease5 = k => k * k * k * (k * (k * 6 - 15) + 10);
const camAt = (cx, cy, d, pz = 0) => V(cx, cy + d * TANP, pz + d);           // centres world point (cx, cy, pz) at distance d
const headW = () => TARS_O.clone().add(NECK).add(V(0, 0.22, 0.2));            // between the eyes, rest pose
const HEAD = headW();
const VIEW = {
  close: t => ({ pos: camAt(HEAD.x, HEAD.y - 0.02, lerp(1.95, 1.75, ease5(clamp(t / 3.4, 0, 1))), HEAD.z), ref: camAt(HEAD.x, HEAD.y, 1.85, HEAD.z) }),
  wide: t => ({ pos: camAt(0.05, 0.15, lerp(6.2, 5.6, ease5(clamp((t - TL.s2) / (TL.circle - TL.s2), 0, 1)))), ref: camAt(0.05, 0.15, 5.9) }),
  plate: t => ({ pos: camAt(PLATE_X, -1.45 - 0.05 * clamp((t - TL.popEnd) / 5, 0, 1), 8.4), ref: camAt(PLATE_X, -1.45, 8.4) }),
  medium: t => ({ pos: camAt(HEAD.x + 0.25, HEAD.y - 0.25, lerp(3.4, 3.0, ease5(clamp((t - TL.out[1]) / 3, 0, 1)))), ref: camAt(HEAD.x + 0.25, HEAD.y - 0.25, 3.2) }),
  hunt: t => { const k = ease5(clamp((t - TL.bug) / (TL.lunge - TL.bug + 0.4), 0, 1)); return { pos: camAt(lerp(0.12, 0.34, k), 0.05, 4.4), ref: camAt(0.24, 0.05, 4.4) }; },
  plateW: t => ({ pos: camAt(0.1, 0.35, lerp(5.2, 6.4, ease5(clamp((t - TL.s6) / 1.6, 0, 1)))), ref: camAt(0.1, 0.35, 6.0) }),
};
function setCamera(v) {
  camera.position.copy(v.pos); camera.quaternion.copy(CQ); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  refCam.position.copy(v.ref); refCam.quaternion.copy(CQ); refCam.updateMatrixWorld(); refCam.updateProjectionMatrix();
  SHARED.uRefVP.value.multiplyMatrices(refCam.projectionMatrix, refCam.matrixWorldInverse);
}
const proj = (v, cam = camera) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * W, (0.5 - p.y * 0.5) * H]; };
const projIn = (view, p) => { setCamera(view); return proj(p); };
const SHOTS = [];
function views(t) {
  const W1 = { ...VIEW.wide(t) };
  // S1 → S2: we start inside the magnifier on the eyes; the circle shrinks onto the head in the wide view
  if (t < TL.s2 - 0.55) return { main: VIEW.close(t), shot: 'S1' };
  if (t < TL.s2 + 0.45) {
    const k = ease5(clamp((t - (TL.s2 - 0.55)) / 1.0, 0, 1)), c = projIn(W1, HEAD);
    const r = lerp(1500, 70, Math.sqrt(k)), inner = k < 0.97;
    return { main: W1, inset: inner ? VIEW.close(t) : null, iris: { cx: lerp(W / 2, c[0], k), cy: lerp(H / 2, c[1], k), r, inner, ring: 1, ringA: inner ? ss((k - 0.2) / 0.4) : 1 - clamp((t - TL.s2 - 0.3) / 0.3, 0, 1) }, shot: 'S2' };
  }
  if (t < TL.circle) return { main: W1, shot: 'S2' };
  // S3: a pencil circle round the head; it opens onto the cut-away plate
  if (t < TL.pop) { const c = projIn(W1, HEAD); return { main: W1, iris: { cx: c[0], cy: c[1], r: 120, inner: false, ring: ease5(clamp((t - TL.circle) / 0.45, 0, 1)), ringA: 1 }, shot: 'S3' }; }
  if (t < TL.popEnd) {
    const c = projIn(W1, HEAD), k = ease5(clamp((t - TL.pop) / (TL.popEnd - TL.pop), 0, 1));
    const P = VIEW.plate(t);
    return { main: W1, inset: { ...P, redraw: { t: TL.pop - 0.05, cx: W / 2, cy: H / 2, k: 0.0012 } }, iris: { cx: lerp(c[0], W / 2, k), cy: lerp(c[1], H / 2, k), r: lerp(120, 1500, k * k), inner: true, ring: 1, ringA: 1 - ss((k - 0.45) / 0.4) }, shot: 'S3' };
  }
  if (t < TL.out[0]) return { main: { ...VIEW.plate(t), redraw: { t: TL.pop - 0.05, cx: W / 2, cy: H / 2, k: 0.0012 } }, shot: 'S3' };
  // S4: the circle closes back onto the head; the head turns round
  const Md = VIEW.medium(t);
  if (t < TL.out[1] + 0.4) {
    const k = ease5(clamp((t - TL.out[0]) / (TL.out[1] - TL.out[0]), 0, 1)), c = projIn(Md, HEAD), inner = t < TL.out[1];
    return { main: Md, inset: inner ? { ...VIEW.plate(t), redraw: { t: TL.pop - 0.05, cx: W / 2, cy: H / 2, k: 0.0012 } } : null, iris: { cx: lerp(W / 2, c[0], k), cy: lerp(H / 2, c[1], k), r: lerp(1500, 60, Math.sqrt(k)), inner, ring: 1, ringA: inner ? ss((k - 0.2) / 0.4) : 1 - clamp((t - TL.out[1]) / 0.4, 0, 1) }, shot: 'S4' };
  }
  if (t < TL.bug) return { main: Md, shot: 'S4' };
  if (t < TL.s6) return { main: VIEW.hunt(t), shot: 'S5' };
  // S6: the plate of the whole tree, the title in the sky; at the end a circle on the eyes opens back to the first frame
  const Pw = VIEW.plateW(t);
  if (t < TL.ring) return { main: Pw, shot: 'S6' };
  const c = projIn(Pw, HEAD);
  if (t < TL.open) return { main: Pw, iris: { cx: c[0], cy: c[1], r: 70, inner: false, ring: ease5(clamp((t - TL.ring) / 0.4, 0, 1)), ringA: 1 }, shot: 'S6' };
  const k = ease5(clamp((t - TL.open) / (END - TL.open), 0, 1));
  return { main: Pw, inset: VIEW.close(0), iris: { cx: lerp(c[0], W / 2, k), cy: lerp(c[1], H / 2, k), r: lerp(70, 1500, k * k), inner: true, ring: 1, ringA: 1 - ss((k - 0.5) / 0.4) }, shot: 'S6' };
}

// Kok Bisa? #13 — Tarsius: "Matanya lebih besar dari otaknya!" (Colored-Pencil Science Illustration, vertical 1080×1920)
// The pencil engine (G-buffer passes, layered hatching, anchored strokes, glyph-skeleton writing, the magnifier) is adapted
// from the Lemo-Opuscar colored-pencil demo (code: MIT, see CREDITS). The world, story, shots and timeline are this film's own.
import * as THREE from 'three';

const W = 1080, H = 1920, SS = 2, FPS = 24;
const QS = new URLSearchParams(location.search);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.autoClear = false;

// ---------------------------------------------------------------- random & noise (JS)
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vn2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm1 = (x, s = 0) => { let r = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { r += a * (vn2(x * f, s + i * 7.3) - 0.5); f *= 2.1; a *= 0.5; } return r; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- geometry builder
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.ao = []; this.r = []; this.i = []; this.rv = -100; }
  get vc() { return this.p.length / 3; }
  v(p, n, c, t, ao = 1, rv = this.rv) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); this.t.push(t.x, t.y, t.z); this.ao.push(ao); this.r.push(rv); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('acol', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('atan', new THREE.Float32BufferAttribute(this.t, 3));
    g.setAttribute('aao', new THREE.Float32BufferAttribute(this.ao, 1));
    g.setAttribute('arev', new THREE.Float32BufferAttribute(this.r, 1));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// tube with per-point radius; rfn(i, angle) optional radius multiplier; cfn(i, k) colour
function tube(b, pts, rad, sides, cfn, rfn, aofn, rvfn) {
  const n = pts.length; if (n < 2) return;
  const base = b.vc;
  let T = pts[1].clone().sub(pts[0]).normalize();
  let N = Math.abs(T.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)];
    T = c.clone().sub(a).normalize();
    N.sub(T.clone().multiplyScalar(N.dot(T))).normalize();
    const B = T.clone().cross(N);
    for (let k = 0; k < sides; k++) {
      const ang = k / sides * Math.PI * 2;
      const d = N.clone().multiplyScalar(Math.cos(ang)).add(B.clone().multiplyScalar(Math.sin(ang)));
      const r = rad[i] * (rfn ? rfn(i, ang, d) : 1);
      b.v(pts[i].clone().add(d.clone().multiplyScalar(r)), d, cfn(i, k, d), T, aofn ? aofn(i, d) : 1, rvfn ? rvfn(i) : b.rv);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const k2 = (k + 1) % sides, a = base + i * sides + k, b1 = base + i * sides + k2, c = a + sides, d = b1 + sides;
    b.i.push(a, b1, c, b1, d, c);
  }
}
// append a three geometry with matrix + colour (fn of world pos & normal)
function append(b, geo, m, cfn, tan = UP, aofn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pa = g.attributes.position, na = g.attributes.normal;
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const base = b.vc;
  for (let i = 0; i < pa.count; i++) {
    const p = V(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(m);
    const n = V(na.getX(i), na.getY(i), na.getZ(i)).applyMatrix3(nm).normalize();
    b.v(p, n, cfn(p, n), tan, aofn ? aofn(p, n) : 1);
    b.i.push(base + i);
  }
}
function chaikin(pts, rad, it = 1) {
  for (let r = 0; r < it; r++) {
    const P = [pts[0]], R = [rad[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      P.push(pts[i].clone().lerp(pts[i + 1], 0.25), pts[i].clone().lerp(pts[i + 1], 0.75));
      R.push(lerp(rad[i], rad[i + 1], 0.25), lerp(rad[i], rad[i + 1], 0.75));
    }
    P.push(pts[pts.length - 1]); R.push(rad[rad.length - 1]);
    pts = P; rad = R;
  }
  return [pts, rad];
}

// ---------------------------------------------------------------- materials
const SHARED = { uPass: { value: 0 }, uTime: { value: 0 }, uWindT: { value: 0 }, uRefVP: { value: new THREE.Matrix4() }, uOut: { value: new THREE.Vector2(W, H) } };
const VS = /* glsl */`
attribute vec3 acol; attribute vec3 atan; attribute float aao; attribute float arev;
uniform float uWind, uWindT; uniform mat4 uAnchorM;
varying vec3 vN, vW, vC, vT, vA; varying float vZ, vAO, vRev;
void main(){
  vec4 wp = modelMatrix*vec4(position,1.0);
  if(uWind > 0.5 && wp.z > -9.0 && wp.y > 0.0){   // grass and flowers lean in the wind (time stepped at 12 drawings a second)
    float g = 0.7*sin(uWindT*1.7 + wp.x*0.9 + wp.z*0.6) + 0.3*sin(uWindT*2.9 + wp.x*2.3 - wp.z*1.1);
    wp.x += 0.10*wp.y*wp.y*(0.35 + g);
  }
  vA = (uAnchorM*vec4(position,1.0)).xyz;
  vW = wp.xyz; vN = normalize(mat3(modelMatrix)*normal); vC = acol; vT = normalize(mat3(modelMatrix)*atan); vAO = aao; vRev = arev;
  vec4 mv = viewMatrix*wp; vZ = -mv.z;
  gl_Position = projectionMatrix*mv;
}`;
const FS = /* glsl */`
uniform mat4 projectionMatrix;
uniform float uTip, uPass, uId, uKind, uDirMode, uAngle, uOutline, uDens, uAspect, uTime, uDisc, uRevMode, uRevT, uRevD;
uniform vec3 uColor; uniform mat4 uRefVP; uniform vec2 uOut;
varying vec3 vN, vW, vC, vT, vA; varying float vZ, vAO, vRev;
float h31(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x), mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x), mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fbm3(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*vn3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
vec2 vor3(vec3 p){ vec3 i=floor(p), f=fract(p); float d1=9.0, d2=9.0; float id=0.0;
  for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec3 g=vec3(x,y,z); vec3 o=vec3(h31(i+g), h31(i+g+11.3), h31(i+g+27.1));
    float d=length(g+o-f); if(d<d1){ d2=d1; d1=d; id=h31(i+g+5.7);} else if(d<d2) d2=d; }
  return vec2(d2-d1, id); }
vec3 albedo(){
  vec3 c = uColor*vC;
  if(uKind==1.0){            // soil: clods, grit, faint banding
    float n = fbm3(vW*vec3(2.2,3.5,2.2));
    c *= 0.78+0.44*n;
    // round grains (sand, dark crumbs, grey grit) on the cut face
    for(int k=0;k<2;k++){
      float sc = k==0 ? 26.0 : 11.0;
      vec2 q = vW.xy*sc + vec2(vW.z*7.0, float(k)*17.0);
      vec2 ci = floor(q), cf = fract(q);
      float hh = h31(vec3(ci, float(k)*3.1));
      vec2 o = 0.32 + 0.36*vec2(h31(vec3(ci,5.0+float(k))), h31(vec3(ci,9.0+float(k))));
      float rr = (0.10 + 0.17*h31(vec3(ci,13.0)))*(k==0?1.0:0.8);
      vec2 dd = (cf - o)*vec2(1.0, 1.25);
      float m = 1.0 - smoothstep(rr*0.75, rr, length(dd));
      if(k==0){ if(hh>0.90) c = mix(c, vec3(0.86,0.72,0.50), 0.75*m); else if(hh<0.08) c = mix(c, c*0.5, m); }
      else if(hh>0.93) c = mix(c, vec3(0.64,0.62,0.60), 0.8*m);
    }
    c *= 0.92+0.08*sin(vW.y*26.0+n*7.0);
  } else if(uKind==2.0){     // bark ridges + moss
    float s = fbm3(vec3(vW.x*7.0, vW.y*0.9, vW.z*7.0));
    c *= 0.72+0.56*s;
    float m = fbm3(vW*2.6+4.0);
    if(m>0.56 && vW.y<1.4) c = mix(c, vec3(0.46,0.56,0.22), smoothstep(0.56,0.64,m)*0.8);
  } else if(uKind==3.0){     // foliage: leaf cells
    vec2 v = vor3(vW*6.5);
    c *= 0.78+0.42*v.y;
    c = mix(c, c*vec3(1.15,1.12,0.7), step(0.82, v.y)*0.6);
    c *= mix(0.62, 1.0, smoothstep(0.02, 0.14, v.x));
  } else if(uKind==4.0){     // ground surface
    c *= 0.82+0.36*fbm3(vW*vec3(1.4,1.0,2.5));
  } else if(uKind==5.0){     // stone: mottling + speckle
    c *= 0.85+0.3*fbm3(vW*9.0);
    if(h31(floor(vW*60.0))>0.94) c*=0.75;
  }
  else if(uKind==8.0){     // fur: soft streaks along the body
    c *= 0.84+0.3*fbm3(vec3(vA.x*14.0, vA.y*3.0, vA.z*14.0));
  } else if(uKind==9.0){     // brain: folds
    float f = fbm3(vA*vec3(9.0,9.0,9.0));
    c *= mix(0.72, 1.06, smoothstep(0.38, 0.62, f)) * (0.9+0.15*sin((vA.x+vA.y*0.6)*26.0 + f*9.0));
  } else if(uKind==10.0){    // eye: amber with fine radial fibres and a darker rim
    vec3 q = vA; float r = length(q.xy - floor(q.xy+0.5)*0.0);
    c *= 0.86+0.22*fbm3(vec3(atan(vA.y, vA.x)*6.0, r*30.0, 0.0));
  }
  return clamp(c, 0.0, 1.0);
}
float revealTime(){
  if(uRevMode < 0.5) return vRev;
  // a sweep across the cut face, left to right, with a ragged front
  float x = clamp((vW.x + 6.0)/14.0, 0.0, 1.0);
  return uRevT + uRevD*x + 0.10*(fbm3(vec3(vW.x*1.3, vW.y*2.0, 0.0)) - 0.5);
}
void main(){
  vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
  vec3 vn = normalize((viewMatrix*vec4(N,0.0)).xyz);
  float rt = revealTime() + uTip*length(vn.xy);    // uTip: the middle of a root leads its edges → a rounded growing tip
  if(uDisc > 0.5 && uTime < rt) discard;          // not drawn yet: leave what is behind
  if(uPass > 2.5){                                 // pass 3: anchor (reference-camera pixel) + reveal time
    vec4 c = uRefVP*vec4(vA,1.0);
    vec2 px = (c.xy/c.w*0.5 + 0.5)*uOut;
    gl_FragColor = vec4(px, rt, 1.0); return;
  }
  if(uPass < 0.5){ gl_FragColor = vec4(albedo(), uId/255.0); return; }
  if(uPass < 1.5){
    vec3 L = normalize(vec3(-0.5,0.78,0.45));
    float d = dot(N,L);
    float l = 0.30 + 0.12*N.y + 0.66*smoothstep(-0.15, 0.85, d);
    if(uKind==3.0) l *= mix(0.62, 1.0, smoothstep(1.3, 3.4, vW.y));
    if(uKind==6.0) l = 1.0;           // mycelium: never shaded
    l *= vAO;
    gl_FragColor = vec4(clamp(l,0.0,1.0), vZ, vn.xy*0.5+0.5); return;
  }
  // pass 2: hatch direction (doubled angle), outline weight, density
  vec2 fx = vec2(cos(2.0*uAngle), sin(2.0*uAngle));
  vec2 dv = fx;
  if(uDirMode > 0.5 && uDirMode < 1.5){
    vec4 a = projectionMatrix*viewMatrix*vec4(vW,1.0);
    vec4 b = projectionMatrix*viewMatrix*vec4(vW+vT*0.05,1.0);
    vec2 s = (b.xy/b.w - a.xy/a.w)*vec2(uAspect,1.0);
    if(length(s) > 1e-6){ float an = atan(s.y, s.x); dv = vec2(cos(2.0*an), sin(2.0*an)); }
  } else if(uDirMode > 1.5){
    float k = clamp(length(vn.xy)*1.3, 0.0, 1.0);
    float an = atan(vn.y, vn.x) + 1.5708;
    dv = normalize(mix(fx, vec2(cos(2.0*an), sin(2.0*an)), k*0.75) + 1e-4);
  }
  gl_FragColor = vec4(dv*0.5+0.5, uOutline, uDens);
}`;
function mat({ id, kind = 0, color = [1, 1, 1], dir = 0, angle = 0.8, outline = 1, dens = 1, side = THREE.FrontSide, disc = 0, wind = 0, rev = null, tip = 0 }) {
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, side,
    uniforms: {
      uPass: SHARED.uPass, uTime: SHARED.uTime, uWindT: SHARED.uWindT, uRefVP: SHARED.uRefVP, uOut: SHARED.uOut,
      uDisc: { value: disc }, uWind: { value: wind }, uTip: { value: tip }, uAnchorM: { value: new THREE.Matrix4() },
      uRevMode: { value: rev ? 1 : 0 }, uRevT: { value: rev ? rev[0] : 0 }, uRevD: { value: rev ? rev[1] : 0 },
      uId: { value: id }, uKind: { value: kind }, uDirMode: { value: dir },
      uAngle: { value: angle }, uOutline: { value: outline }, uDens: { value: dens },
      uAspect: { value: W / H }, uColor: { value: new THREE.Color(...color) },
    },
  });
}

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
    s6: LS[5], title: LS[5] + 0.35, sub: LS[5] + 1.6, ring: END - 1.55, open: END - 0.9,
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

// ---------------------------------------------------------------- overlay (adapted)
// ---------------------------------------------------------------- overlay canvases: paper (tags, slips), graphite, coloured pencil
const tagC = document.createElement('canvas'), inkC = document.createElement('canvas'), colC = document.createElement('canvas'), OC = document.createElement('canvas');
for (const c of [tagC, inkC, colC, OC]) { c.width = W; c.height = H; }
const tg = tagC.getContext('2d'), ik = inkC.getContext('2d'), cl = colC.getContext('2d'), octx = OC.getContext('2d');
const tagT = new THREE.CanvasTexture(tagC), inkT = new THREE.CanvasTexture(inkC), colT = new THREE.CanvasTexture(colC);
const FONT = 'WK';
let GLY = null, BOIL = 0;
const hsh = (a, b = 0, c = 0) => h2(a * 1.731 + c * 0.377, b * 2.113 + c * 1.913);
const plen = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
function textLayout(s, size, seed, o = {}) {
  const { jit = 1 } = o;
  ik.save(); ik.font = `${size}px ${FONT}`;
  const ch = [...s], ws = ch.map(c => ik.measureText(c).width); ik.restore();
  const R = mulberry(seed), rr = () => R() * 2 - 1;
  let cx = 0, L = 0; const chars = [], G = GLY.WK;
  ch.forEach((c, i) => {
    const dy = rr() * jit * size * 0.025, r = rr() * jit * 0.035;
    const sk = (G.g[c] || []).map(a => { const P = []; for (let j = 0; j < a.length; j += 2) P.push([a[j] * size, a[j + 1] * size]); return P; });
    const len = sk.map(plen).reduce((a, b) => a + b, 0) + sk.length * size * 0.12;
    chars.push({ c, ox: cx, dy, r, sk, len, L0: L }); L += len; cx += ws[i];
  });
  return { s, size, chars, L, hw: G.hw * size, tot: cx };
}
function textDraw(T, x, y, prog, alpha = 1) {   // write T at (x, y) (left, baseline) along its glyph skeletons up to prog
  const target = prog * T.L; if (target <= 0) return;
  ik.save(); ik.translate(x, y); ik.globalAlpha = alpha;
  ik.font = `${T.size}px ${FONT}`; ik.fillStyle = '#000'; ik.textBaseline = 'alphabetic';
  for (const C of T.chars) {
    if (C.L0 >= target) break;
    const part = target - C.L0;
    ik.save(); ik.translate(C.ox, C.dy); ik.rotate(C.r);
    if (part >= C.len || !C.sk.length) { ik.fillText(C.c, 0, 0); ik.restore(); continue; }
    const m = ik.getTransform();
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, W, H);
    octx.setTransform(m); octx.font = ik.font; octx.fillStyle = '#000'; octx.textBaseline = 'alphabetic';
    octx.fillText(C.c, 0, 0);
    octx.globalCompositeOperation = 'destination-in'; octx.lineCap = 'round'; octx.lineJoin = 'round'; octx.lineWidth = T.hw * 2.9 + 1.5; octx.strokeStyle = '#000';
    let left = part; octx.beginPath();
    for (let k = 0; k < C.sk.length && left > 0; k++) {
      const P = C.sk[k]; octx.moveTo(P[0][0], P[0][1]); if (P.length === 1) octx.lineTo(P[0][0] + 0.1, P[0][1]);
      for (let j = 1; j < P.length && left > 0; j++) {
        const d = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]);
        if (d <= left) { octx.lineTo(P[j][0], P[j][1]); left -= d; }
        else { const u = left / d; octx.lineTo(P[j - 1][0] + (P[j][0] - P[j - 1][0]) * u, P[j - 1][1] + (P[j][1] - P[j - 1][1]) * u); left = 0; }
      }
      left -= T.size * 0.12;
    }
    octx.stroke(); octx.globalCompositeOperation = 'source-over';
    ik.restore(); ik.save(); ik.setTransform(1, 0, 0, 1, 0, 0); ik.globalAlpha = alpha; ik.drawImage(OC, 0, 0); ik.restore();
  }
  ik.restore();
}
// a pencil line: fixed jitter per point (seeded) + a small boil (3 drawings); drawn up to prog of its length
function pline(c, pts, prog, w, seed, alpha = 1, col = '#000', dash = null) {
  if (prog <= 0 || pts.length < 2) return;
  const L = plen(pts);
  for (let pass = 0; pass < 2; pass++) {
    c.save(); c.globalAlpha = alpha * (pass ? 0.8 : 1); c.strokeStyle = col; c.lineWidth = w * (pass ? 0.65 : 1); c.lineCap = 'round'; c.lineJoin = 'round';
    if (dash) c.setLineDash(dash);
    c.beginPath(); let rem = prog * L;
    for (let i = 0; i < pts.length; i++) {
      const jx = (hsh(seed, i, pass) - 0.5) * 1.3 + (hsh(seed + 7, i, BOIL + 3 * pass) - 0.5) * 0.7;
      const jy = (hsh(seed + 3, i, pass) - 0.5) * 1.3 + (hsh(seed + 11, i, BOIL + 3 * pass) - 0.5) * 0.7;
      let [x, y] = pts[i];
      if (i) {
        const d = Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
        if (d > rem) { const u = rem / d; x = pts[i - 1][0] + (x - pts[i - 1][0]) * u; y = pts[i - 1][1] + (y - pts[i - 1][1]) * u; c.lineTo(x + jx, y + jy); break; }
        rem -= d; c.lineTo(x + jx, y + jy);
      } else c.moveTo(x + jx, y + jy);
    }
    c.stroke(); c.restore();
  }
}
const curve = (x0, y0, x1, y1, bend, n = 24) => {
  const pts = [], mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend;
  for (let i = 0; i <= n; i++) { const s = i / n, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s; pts.push([a * x0 + b * mx + c * x1, a * y0 + b * my + c * y1]); }
  return pts;
};
const seg = (t, a, d) => clamp((t - a) / d, 0, 1);

const LAB = [], EVX = [], TXT = [];
function addTag({ id, en, zh, at, t0, t1, size = 30, align = 'left', seed }) {
  const TE = textLayout(en, size, seed), TZ = zh ? textLayout(zh, Math.round(size * 1.05), seed + 1) : null;
  const gap = 14, pad = 18, w = TE.tot + (TZ ? gap + TZ.tot : 0) + pad * 2, h = size + 24;
  const tLine = t0 + 0.06, dLine = 0.28, tEn = t0 + 0.2, dEn = 0.18 + en.length * 0.045, tZh = tEn + dEn + 0.04, dZh = zh ? 0.12 + [...zh].length * 0.13 : 0;
  const rot = (hsh(seed, 1) - 0.5) * 0.04;
  LAB.push({
    id, t0, t1, draw(t) {
      if (t < t0 || t > t1) return null;
      const [ax, ay] = at(t); const x = align === 'right' ? ax - w : ax, y = ay;
      const pop = seg(t, t0, 0.14) * (1 - seg(t, t1 - 0.25, 0.25)), sc = 0.9 + 0.1 * ease5(seg(t, t0, 0.14));
      for (const c of [tg, ik]) { c.save(); c.translate(x + w / 2, y); c.rotate(rot); c.scale(sc, sc); c.translate(-w / 2, 0); }
      tg.globalAlpha = pop; tg.fillStyle = '#fff'; tg.beginPath(); tg.roundRect(0, -h / 2, w, h, 6); tg.fill(); tg.globalAlpha = 1;
      pline(ik, [[0, -h / 2], [w, -h / 2 + 1], [w + 1, h / 2], [0, h / 2 - 1], [0, -h / 2]], seg(t, tLine, dLine), 1.5, seed + 5, 0.7 * pop);
      ik.restore(); tg.restore();
      ik.save(); ik.translate(x + w / 2, y); ik.rotate(rot); ik.translate(-w / 2, 0);
      textDraw(TE, pad, size * 0.36, seg(t, tEn, dEn), pop);
      if (TZ) textDraw(TZ, pad + TE.tot + gap, size * 0.38, seg(t, tZh, dZh), 0.85 * pop);
      ik.restore();
      return { x0: x, y0: y - h / 2, x1: x + w, y1: y + h / 2, text: en + (zh ? ' ' + zh : '') };
    },
  });
  EVX.push({ t: t0, type: 'tag', d: 0.05, at }, { t: tEn, type: 'write', d: dEn, at }, ...(TZ ? [{ t: tZh, type: 'write', d: dZh, at }] : []), { t: tLine, type: 'line', d: dLine, at });
}
function addLeader({ from, to, t0, t1, d = 0.3, bend = 0.25, seed, head = true }) {
  LAB.push({
    t0, t1, draw(t) {
      if (t < t0 || t > t1) return null;
      const a = 1 - seg(t, t1 - 0.25, 0.25);
      const [x0, y0] = from(t), [x1, y1] = to(t);
      const pts = curve(x0, y0, x1, y1, bend), k = seg(t, t0, d);
      tg.save(); tg.globalAlpha = 0.55 * a; pline(tg, pts, k, 9, seed + 1); tg.restore();
      pline(ik, pts, k, 2.8, seed, 0.9 * a);
      if (head && k >= 1) {
        const [ax, ay] = pts[pts.length - 4], an = Math.atan2(y1 - ay, x1 - ax), hl = seg(t, t0 + d, 0.08);
        pline(ik, [[x1 - Math.cos(an - 0.5) * 16, y1 - Math.sin(an - 0.5) * 16], [x1, y1], [x1 - Math.cos(an + 0.5) * 16, y1 - Math.sin(an + 0.5) * 16]], hl, 2.6, seed + 9, 0.9 * a);
      }
      return null;
    },
  });
  EVX.push({ t: t0, type: 'line', d: d + 0.08, at: to });
}
// ================================================================ Kok Bisa? #13 — labels, subtitles, events, start-up
const LINES = [
  'Matanya lebih besar dari otaknya!',
  'Kok bisa? Ini tarsius, primata mungil dari hutan Kalimantan Timur.',
  'Satu bola matanya selebar enam belas milimeter, sebesar otaknya, bahkan bisa lebih besar!',
  'Kepalanya juga bisa menoleh seratus delapan puluh derajat ke tiap sisi!',
  'Mata raksasa ini membantunya berburu serangga di malam hari.',
  'Subscribe Kok Bisa Kaltim, dan lihat lagi matanya!',
];
const SUBTXT = LINES.map(s => s.replace('enam belas milimeter', '16 mm').replace('seratus delapan puluh derajat', '180°'));
let SUBS = [];
const SUB_X = 60, SUB_W = 830, SUB_Y = 1055, SUB_FS = 44;
function wrap(c, s, maxw) {
  const out = []; let line = '';
  for (const w of s.split(' ')) { const tr = line ? line + ' ' + w : w; if (c.measureText(tr).width > maxw && line) { out.push(line); line = w; } else line = tr; }
  if (line) out.push(line); return out;
}
function drawSubs(t) {   // a cream paper slip in the Shorts safe zone; wiped on quickly (read, not drawn)
  for (const s of SUBS) {
    if (t < s.t0 || t > s.t1 + 0.2) continue;
    const a = seg(t, s.t0, 0.16) * (1 - seg(t, s.t1, 0.2)), wipe = ease5(seg(t, s.t0 + 0.05, 0.28));
    ik.save(); ik.font = `${SUB_FS}px ${FONT}`; const L = wrap(ik, s.text, SUB_W - 56); const wmax = Math.max(...L.map(l => ik.measureText(l).width)); ik.restore();
    const w = Math.min(SUB_W, wmax + 56), h = 34 + L.length * 58, x = SUB_X, y = SUB_Y;
    tg.save(); tg.globalAlpha = 0.93 * a; tg.fillStyle = '#fff';
    tg.beginPath(); tg.moveTo(x, y + 4); tg.lineTo(x + w, y); tg.lineTo(x + w - 3, y + h); tg.lineTo(x + 3, y + h - 3); tg.closePath(); tg.fill(); tg.restore();
    pline(ik, [[x + 3, y + h - 3], [x + w - 3, y + h]], 1, 1.4, 900 + Math.round(s.t0 * 10), 0.5 * a);
    ik.save(); ik.beginPath(); ik.rect(x, y - 20, 26 + (w + 10) * wipe, h + 40); ik.clip();
    ik.globalAlpha = a; ik.fillStyle = '#000'; ik.textBaseline = 'alphabetic'; ik.font = `${SUB_FS}px ${FONT}`;
    L.forEach((l, i) => ik.fillText(l, x + 28, y + 62 + i * 58));
    ik.restore();
  }
}

function buildLabels() {
  // S1 hook: already written at the first frame (it is the cover too)
  addTag({ id: 'hook', en: 'MATANYA > OTAKNYA?', at: () => [70, 330], t0: -2.2, t1: TL.s2 - 0.35, size: 60, seed: 11 });
  // S2: TARSIUS · KALTIM, beside the head
  const Pw = (p, t) => projIn(VIEW.wide(t), p);
  addTag({ id: 'name', en: 'TARSIUS · KALTIM', at: t => { const p = Pw(HEAD, t); return [p[0] + 70, p[1] - 330]; }, t0: TL.s2 + 0.6, t1: TL.circle - 0.05, size: 46, seed: 21 });
  addLeader({ from: t => { const p = Pw(HEAD, t); return [p[0] + 150, p[1] - 300]; }, to: t => { const p = Pw(HEAD, t); return [p[0] + 40, p[1] - 70]; }, t0: TL.s2 + 1.3, t1: TL.circle - 0.05, bend: 0.2, seed: 31 });
  // S3: the plate — MATA, the ruler (±16 mm), then OTAK
  const Pp = (p, t) => projIn(VIEW.plate(t), p);
  addTag({ id: 'mata', en: 'MATA', at: t => { const p = Pp(PL.eyeR, t); return [p[0] - 40, p[1] + 230]; }, t0: TL.eye + 0.5, t1: TL.out[0] + 0.1, size: 46, seed: 41 });
  addTag({ id: 'otak', en: 'OTAK', at: t => { const p = Pp(PL.brain, t); return [p[0] + 160, p[1] - 30]; }, t0: TL.brain + 0.55, t1: TL.out[0] + 0.1, size: 46, seed: 51 });
  const RUL = textLayout('±16 mm', 40, 61, { jit: 0.4 });
  LAB.push({
    id: 'ruler', t0: TL.ruler, t1: TL.out[0] + 0.1, draw(t) {
      if (t < TL.ruler || t > TL.out[0] + 0.1) return null;
      const a = 1 - seg(t, TL.out[0] - 0.15, 0.25);
      const l = Pp(PL.eyeL.clone().add(V(-PEYE_R, -PEYE_R - 0.16, 0)), t), r = Pp(PL.eyeL.clone().add(V(PEYE_R, -PEYE_R - 0.16, 0)), t);
      const k = ease5(seg(t, TL.ruler, 0.45));
      pline(ik, [[l[0], l[1]], [r[0], r[1]]], k, 3.0, 71, 0.95 * a);
      for (const [x, y] of [l, r]) pline(ik, [[x, y - 18], [x, y + 18]], seg(t, TL.ruler + 0.4, 0.12), 2.6, 73 + x, 0.9 * a);
      textDraw(RUL, (l[0] + r[0]) / 2 - RUL.tot / 2, l[1] + 62, seg(t, TL.ruler + 0.5, 0.5), a);
      return { x0: (l[0] + r[0]) / 2 - RUL.tot / 2, y0: l[1] + 20, x1: (l[0] + r[0]) / 2 + RUL.tot / 2, y1: l[1] + 70, text: '±16 mm' };
    },
  });
  EVX.push({ t: TL.ruler, type: 'line', d: 0.45, at: () => [400, 0] }, { t: TL.ruler + 0.5, type: 'write', d: 0.5, at: () => [400, 0] });
  // S4: an arc over the head, 180°
  const T180 = textLayout('180°', 64, 81, { jit: 0.4 });
  LAB.push({
    id: 'turn', t0: TL.turn[0] - 0.1, t1: TL.bug - 0.1, draw(t) {
      if (t < TL.turn[0] - 0.1 || t > TL.bug - 0.1) return null;
      const a = 1 - seg(t, TL.bug - 0.45, 0.35);
      const c = projIn(VIEW.medium(t), HEAD), R = 300, pts = [];
      for (let i = 0; i <= 40; i++) { const an = Math.PI * (1.05 + 0.9 * i / 40); pts.push([c[0] + Math.cos(an) * R, c[1] + Math.sin(an) * R * 0.55 - 40]); }
      const k = ease5(seg(t, TL.turn[0], (TL.turn[1] - TL.turn[0]) * 0.38));
      pline(ik, pts, k, 3.2, 83, 0.95 * a);
      if (k >= 1) { const [x1, y1] = pts[40], [x0, y0] = pts[37], an = Math.atan2(y1 - y0, x1 - x0); pline(ik, [[x1 - Math.cos(an - 0.5) * 22, y1 - Math.sin(an - 0.5) * 22], [x1, y1], [x1 - Math.cos(an + 0.5) * 22, y1 - Math.sin(an + 0.5) * 22]], 1, 3, 85, 0.95 * a); }
      textDraw(T180, c[0] - T180.tot / 2, c[1] - R * 0.55 - 70, seg(t, TL.turn[0] + 0.5, 0.45), a);
      return { x0: c[0] - T180.tot / 2, y0: c[1] - R * 0.55 - 130, x1: c[0] + T180.tot / 2, y1: c[1] - R * 0.55 - 60, text: '180°' };
    },
  });
  EVX.push({ t: TL.turn[0], type: 'line', d: 0.6, at: () => [540, 0] }, { t: TL.turn[0] + 0.5, type: 'write', d: 0.45, at: () => [540, 0] });
  // S6: the title pencilled in the sky, then SUBSCRIBE
  const TT = textLayout('KOK BISA? KALTIM', 76, 91, { jit: 0.6 });
  LAB.push({
    id: 'title', t0: TL.title, t1: END + 1, draw(t) {
      if (t < TL.title) return null;
      const x = (W - TT.tot) / 2 - 60, y = 330;
      textDraw(TT, x, y, seg(t, TL.title, 1.0));
      ik.save(); ik.globalAlpha = 0.7; pline(ik, curve(x + 2, y + 26, x + TT.tot * 0.98, y + 22, -0.02), seg(t, TL.title + 1.0, 0.3), 2.4, 97); ik.restore();
      return { x0: x, y0: y - 70, x1: x + TT.tot, y1: y + 30, text: 'KOK BISA? KALTIM' };
    },
  });
  EVX.push({ t: TL.title, type: 'write', d: 1.0, at: () => [400, 0] }, { t: TL.title + 1.0, type: 'line', d: 0.3, at: () => [500, 0] });
  addTag({ id: 'sub', en: 'SUBSCRIBE', at: () => [300, 450], t0: TL.sub, t1: TL.ring + 0.2, size: 48, seed: 101 });
}

function drawRing(ir) {
  if (!ir || ir.ringA <= 0.01) return;
  const n = 140, pts = [], pts2 = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI * 0.6 + i / n * Math.PI * 2; pts.push([ir.cx + Math.cos(a) * ir.r, ir.cy + Math.sin(a) * ir.r]); pts2.push([ir.cx + Math.cos(a + 0.05) * (ir.r + 7), ir.cy + Math.sin(a + 0.05) * (ir.r + 7)]); }
  tg.save(); tg.globalAlpha = 0.5 * ir.ringA; pline(tg, pts, ir.ring, 12, 301); tg.restore();
  pline(ik, pts, ir.ring, 3.2, 311, 0.95 * ir.ringA);
  pline(ik, pts2, ir.ring, 1.6, 321, 0.55 * ir.ringA);
}
function drawOverlay(t, ir) {
  for (const c of [tg, ik, cl]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); }
  TXT.length = 0;
  for (const el of LAB) { const r = el.draw(t); if (r && r.x1 > 0 && r.x0 < W && r.y1 > 0 && r.y0 < H) TXT.push({ id: el.id || 'q', ...r }); }
  drawRing(ir);
  drawSubs(t);
  tagT.needsUpdate = true; inkT.needsUpdate = true; colT.needsUpdate = true;
}

const POST_FS = /* glsl */`
uniform sampler2D tA, tL, tD, tR, tFoc; uniform vec2 uRes, uRdC; uniform float uSS, uTime, uBoil, uRdT, uRdK;
varying vec2 vUv;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p+n*17.31+3.7)); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=0.5; } return s; }
// paper tooth: fine grain + laid fibres + soft cockling
float tooth(vec2 p){
  float a = vn(p*0.68);
  vec2 q = mat2(0.94,-0.34,0.34,0.94)*p;
  float b = vn(q*vec2(0.11,0.85));
  float c = vn(p*0.23+3.1);
  return clamp(0.48*a + 0.3*b + 0.22*c, 0.0, 1.0);
}
float cov(float pr, float t){ return smoothstep(t-0.17, t+0.17, pr); }
float ramp(float e, float a, float b){ return clamp((e-a)/(b-a), 0.0, 1.0); }
// one pencil layer: patches of short parallel strokes, each patch slightly re-angled.
// amt (0..1) = how much of the layer has been drawn so far: each stroke has its own turn.
float hatch(vec2 p, float ang, float sp, float cs, float seed, float jit, float amt){
  if(amt <= 0.0) return 0.0;
  vec2 g = floor(p/cs); float acc = 0.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 c = g + vec2(float(i), float(j)); vec2 h = h22(c + seed*7.13);
    vec2 ctr = (c + 0.15 + 0.7*h)*cs;
    float a0 = ang + (h.x-0.5)*jit;
    vec2 d = vec2(cos(a0), sin(a0)), n = vec2(-d.y, d.x);
    vec2 q = p - ctr; float u = dot(q,d), v = dot(q,n);
    v += u*u*(h.y-0.5)*0.006;
    float w = 1.0 - smoothstep(cs*0.45, cs*0.92, length(q));
    float k = floor(v/sp), f = fract(v/sp);
    float r = h21(vec2(k, dot(c, vec2(7.0,13.0)) + seed));
    float r2 = h21(vec2(k*1.7 + seed, c.x - c.y*3.0));
    if(amt < 1.0){ float turn = h21(vec2(k*0.61 + seed*3.3, dot(c, vec2(3.1, 5.7)))); w *= step(turn, amt); }
    float L = cs*(0.75 + 0.7*r);
    float uu = u - (r2-0.5)*cs*0.7;
    float taper = smoothstep(-L*0.5, -L*0.5 + L*0.2, uu) * (1.0 - smoothstep(L*0.5 - L*0.3, L*0.5, uu));
    float hw = sp*(0.26 + 0.2*r2);
    float dd = abs(f-0.5)*sp;
    float prof = 1.0 - smoothstep(hw-0.55, hw+0.55, dd);
    float press = (0.72 + 0.28*r) * (0.85 + 0.15*sin(uu*0.08 + r*6.0));
    acc = max(acc, w*prof*taper*press);
  }
  return acc;
}
vec4 gA(vec2 uv){ return texture2D(tA, uv); }
void main(){
  vec2 p = gl_FragCoord.xy / uSS;              // output-pixel coordinates (y up), fixed to the screen
  vec4 A = gA(vUv), Lb = texture2D(tL, vUv), Db = texture2D(tD, vUv), Rb = texture2D(tR, vUv);
  float id = floor(A.a*255.0 + 0.5);
  vec3 alb = A.rgb; float light = Lb.r, vz = Lb.g;
  float ang = atan(Db.g*2.0-1.0, Db.r*2.0-1.0)*0.5;
  float ow = Db.b, dens = Db.a;
  float yN = vUv.y;
  vec2 pa = p; float ev = 100.0;                // anchor coords (strokes stick to surfaces) and time since this surface was drawn
  if(id > 0.5){ pa = Rb.rg; ev = uTime - Rb.b; }
  if(uRdT > -50.0) ev = min(ev, uTime - (uRdT + uRdK*length(p - uRdC)));   // a fresh drawing (the magnifier) spreads out from its centre
  float fo = texture2D(tFoc, vec2((id + 0.5)/32.0, 0.5)).r;            // focus: 1 = fully drawn, lower = a light wash behind
  // things that grow in (roots, worms, stones, hyphae, leaves) arrive already half coloured and finish fast,
  // so the growing tip never reads as a blank white stick on the soil
  if(id == 12.0) ev = ev*2.2 + 0.32;
  if(id < 0.5){                                 // sky: loose blue wash, clouds left as paper
    float cl = smoothstep(0.52, 0.72, fbm(p*vec2(0.0032, 0.008) + vec2(2.0, 5.0)));
    alb = mix(vec3(0.40,0.45,0.66), vec3(0.24,0.27,0.50), smoothstep(0.45, 1.0, yN));
    alb = mix(alb, vec3(0.88,0.88,0.92), cl*0.55);
    light = 0.93; ang = 0.32; ow = 0.0; dens = 0.85*(1.0 - cl*0.75); vz = 0.0;
  }
  float t = tooth(pa);
  alb = mix(mix(vec3(dot(alb, vec3(0.333))), alb, 0.6)*0.35 + vec3(0.62), alb, mix(0.25, 1.0, fo));
  dens *= mix(0.55, 1.0, fo);
  float lum = dot(alb, vec3(0.299, 0.587, 0.114));
  float dark = clamp(1.0 - light, 0.0, 1.0);
  float fog = smoothstep(22.0, 150.0, vz)*0.6;
  vec3 paper = vec3(0.972, 0.955, 0.918) * (0.965 + 0.035*fbm(p*0.006));
  alb = mix(alb, vec3(0.74, 0.82, 0.84), fog*0.35);
  dark *= 1.0 - fog*0.6;
  vec3 pig = clamp(sqrt(alb/paper), 0.0, 1.0);
  vec3 col = paper;
  float hi = smoothstep(0.78, 0.98, light);
  // how far each of the four layers has been drawn on this surface
  float r0 = ramp(ev, 0.0, 0.42), r1 = ramp(ev, 0.10, 0.62)*mix(0.6, 1.0, fo), r2 = ramp(ev, 0.30, 0.90)*fo, r3 = ramp(ev, 0.50, 1.15)*fo*fo;
  vec2 bq = mat2(0.8,-0.6,0.6,0.8)*pa;
  float g0 = smoothstep(0.0, 0.14, r0*1.2 - vn(bq*vec2(0.03, 0.11)));
  // L0 underlayer: soft side-of-the-lead fill
  float c0 = cov((0.52 + 0.28*(1.0-lum) - 0.22*hi) * dens * (1.0 - 0.25*fog), t) * g0;
  col *= mix(vec3(1.0), pig, c0);
  // L1 local colour, strokes along the hatch direction
  float h1 = hatch(pa, ang, 4.4, 40.0, 1.0, 0.55, r1);
  float c1 = cov(h1 * (0.82 + 0.4*(1.0-lum) - 0.25*hi) * dens * (1.0 - 0.35*fog), t*0.92);
  col *= mix(vec3(1.0), pig, c1);
  // L2 shading: cross strokes in a darker, cooler version of the colour
  vec3 sh = clamp(alb*alb*vec3(0.95, 0.92, 1.08) + vec3(0.0, 0.0, 0.03), 0.0, 1.0);
  float h2 = hatch(pa, ang + 1.0, 3.8, 34.0, 2.0, 0.6, r2);
  float c2 = cov(h2 * smoothstep(0.1, 0.6, dark) * 1.3 * dens, t);
  col *= mix(vec3(1.0), sqrt(sh), c2);
  // L3 deepest accents: sepia/indigo, a third angle
  float h3 = hatch(pa, ang - 0.55, 3.2, 26.0, 3.0, 0.4, r3);
  float c3 = cov(h3 * smoothstep(0.42, 0.85, dark) * 1.15 * dens, t*1.05);
  col *= mix(vec3(1.0), mix(vec3(0.46, 0.36, 0.34), vec3(0.36, 0.38, 0.5), 0.35), c3);

  // contour lines: id / depth / normal breaks, sampled through a wobble anchored to the surface,
  // plus a small boil (a new drawing every 2 frames, 3 drawings cycled)
  vec2 px = 1.0/uRes;
  vec2 bo = vec2(uBoil*3.7, uBoil*1.9);
  vec2 wob = (vec2(vn(pa*0.045), vn(pa*0.045 + 9.3)) - 0.5) * 2.0 + (vec2(vn(pa*0.07 + bo), vn(pa*0.07 + 5.1 + bo)) - 0.5) * 1.5;
  vec2 uv0 = vUv + wob*uSS*px;
  vec4 A0 = gA(uv0), L0 = texture2D(tL, uv0); float ow0 = texture2D(tD, uv0).b;
  float id0 = floor(A0.a*255.0 + 0.5);
  float e = 0.0;
  for(int k=0;k<4;k++){
    vec2 o = k==0 ? vec2(1,0) : k==1 ? vec2(-1,0) : k==2 ? vec2(0,1) : vec2(0,-1);
    vec2 uv1 = uv0 + o*1.25*uSS*px;
    vec4 A1 = gA(uv1), L1 = texture2D(tL, uv1); float ow1 = texture2D(tD, uv1).b;
    float id1 = floor(A1.a*255.0 + 0.5);
    float de = step(0.5, abs(id1 - id0));
    float z0 = max(L0.g, 1e-3), z1 = max(L1.g, 1e-3);
    if(id0 < 0.5) z0 = 400.0; if(id1 < 0.5) z1 = 400.0;
    de = max(de, smoothstep(0.012, 0.035, abs(z1 - z0)/min(z0, z1)));
    de = max(de, 0.6*smoothstep(0.35, 0.75, length(L1.ba - L0.ba)*2.0));
    float wgt = (z1 < z0) ? ow1 : ow0;     // the nearer surface owns the line
    e = max(e, de * wgt);
  }
  // lines appear with their surface; soil horizons are pencilled in faintly from the start
  float ev0 = id0 > 0.5 ? uTime - texture2D(tR, uv0).b : 100.0;
  if(uRdT > -50.0) ev0 = min(ev0, uTime - (uRdT + uRdK*length(p - uRdC)) + 0.1);
  float fo0 = texture2D(tFoc, vec2((id0 + 0.5)/32.0, 0.5)).r;
  float lg = smoothstep(0.0, 0.12, ramp(ev0, -0.05, 0.3)*1.15 - vn(pa*0.035 + 2.0));

  e *= lg * (1.0 - fog*0.55) * mix(0.3, 1.0, fo0);
  vec3 lineCol = mix(alb*0.32, vec3(0.20, 0.14, 0.11), 0.55);
  float lc = cov(e * (0.62 + 0.38*vn(pa*0.11 + 4.0)), t*0.72);
  col *= mix(vec3(1.0), lineCol, lc*0.82);

  float lu = dot(col, vec3(0.299, 0.587, 0.114));
  col = clamp(mix(vec3(lu), col, 1.12), 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}`;
const COMP_FS = /* glsl */`
uniform sampler2D tV1, tV2, tTag, tInk, tCol; uniform vec4 uIris; uniform vec2 uLabOff; uniform float uSS, uLabS;
varying vec2 vUv;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float tooth(vec2 p){
  float a = vn(p*0.68); vec2 q = mat2(0.94,-0.34,0.34,0.94)*p; float b = vn(q*vec2(0.11,0.85)); float c = vn(p*0.23+3.1);
  return clamp(0.48*a + 0.3*b + 0.22*c, 0.0, 1.0);
}
float cov(float pr, float t){ return smoothstep(t-0.17, t+0.17, pr); }
void main(){
  vec2 p = gl_FragCoord.xy / uSS;                         // output pixels, y up
  vec3 col = texture2D(tV1, vUv).rgb;
  if(uIris.w > 0.5){                                      // the magnifier: inside the ring, the other view
    vec2 c = vec2(uIris.x, ${H}.0 - uIris.y);
    float d = length(p - c);
    col = mix(texture2D(tV2, vUv).rgb, col, smoothstep(uIris.z - 0.8, uIris.z + 0.8, d));
  }
  vec2 pl = p*uLabS + uLabOff; float tl = tooth(pl);
  // coloured pencil (amber path), paper (tags, slips, halos), graphite (writing, lines)
  vec4 cc = texture2D(tCol, vUv);
  if(cc.a > 0.0) col *= mix(vec3(1.0), cc.rgb/max(cc.a, 1e-3), cc.a*(0.75 + 0.25*cov(0.85, tl)));
  float tag = texture2D(tTag, vUv).a, ink = texture2D(tInk, vUv).a;
  if(tag + ink > 0.0){
    vec3 tp = vec3(0.975, 0.95, 0.88) * (0.955 + 0.045*tl);
    col = mix(col, tp, tag);
    col *= mix(vec3(1.0), vec3(0.22, 0.17, 0.14), ink * (0.82 + 0.18*cov(0.8, tl*0.6)));
  }
  gl_FragColor = vec4(col, 1.0);
}`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
const qScene = new THREE.Scene(); qScene.add(quad);
const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const QVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const focData = new Float32Array(32 * 4), focTex = new THREE.DataTexture(focData, 32, 1, THREE.RGBAFormat, THREE.FloatType);
focTex.minFilter = focTex.magFilter = THREE.NearestFilter;
const postMat = new THREE.ShaderMaterial({
  vertexShader: QVS, fragmentShader: POST_FS,
  uniforms: { tA: { value: rtA.texture }, tL: { value: rtL.texture }, tD: { value: rtD.texture }, tR: { value: rtR.texture }, tFoc: { value: focTex },
    uRes: { value: new THREE.Vector2(IW, IH) }, uSS: { value: SS }, uTime: SHARED.uTime, uBoil: { value: 0 },
    uRdT: { value: -100 }, uRdC: { value: new THREE.Vector2() }, uRdK: { value: 0 } },
});
const compMat = new THREE.ShaderMaterial({
  vertexShader: QVS, fragmentShader: COMP_FS,
  uniforms: { tV1: { value: rtP1.texture }, tV2: { value: rtP2.texture }, tTag: { value: tagT }, tInk: { value: inkT }, tCol: { value: colT },
    uIris: { value: new THREE.Vector4() }, uLabOff: { value: new THREE.Vector2() }, uLabS: { value: 1 }, uSS: { value: SS } },
});
const downMat = new THREE.ShaderMaterial({
  vertexShader: QVS, uniforms: { tP: { value: rtC.texture }, uPx: { value: new THREE.Vector2(1 / IW, 1 / IH) } },
  fragmentShader: `uniform sampler2D tP; uniform vec2 uPx; varying vec2 vUv;
  void main(){ vec3 c = texture2D(tP, vUv).rgb*0.5 + 0.125*(texture2D(tP, vUv+vec2(uPx.x*1.5,0.)).rgb + texture2D(tP, vUv-vec2(uPx.x*1.5,0.)).rgb + texture2D(tP, vUv+vec2(0.,uPx.y*1.5)).rgb + texture2D(tP, vUv-vec2(0.,uPx.y*1.5)).rgb);
  gl_FragColor = vec4(c, 1.0); }`,
});

// ---------------------------------------------------------------- render
function pass(n, rt, clear) {
  SHARED.uPass.value = n;
  renderer.setRenderTarget(rt);
  renderer.setClearColor(new THREE.Color(clear[0], clear[1], clear[2]), clear[3]);
  renderer.clear(true, true, true);
  renderer.render(scene, camera);
}
function renderView(v, out) {
  setCamera(v);
  const hide = v.hide || [];
  for (const o of scene.children) o.visible = !hide.includes(o.material.uniforms.uId.value) && !o.userData.hidden;
  focData.fill(1); for (const [k, f] of Object.entries(v.focus || {})) focData[+k * 4] = f;
  focTex.needsUpdate = true;
  const rd = v.redraw; postMat.uniforms.uRdT.value = rd ? rd.t : -100;
  if (rd) { postMat.uniforms.uRdC.value.set(rd.cx, H - rd.cy); postMat.uniforms.uRdK.value = rd.k; }
  pass(0, rtA, [0, 0, 0, 0]);
  pass(1, rtL, [1, 400, 0.5, 0.5]);
  pass(2, rtD, [Math.cos(0.64) * 0.5 + 0.5, Math.sin(0.64) * 0.5 + 0.5, 0, 0.6]);
  pass(3, rtR, [0, 0, -100, 0]);
  const dbg = QS.get('dbg');
  if (dbg) { quad.material = downMat; downMat.uniforms.tP.value = [rtA, rtL, rtD, rtR][+dbg].texture; renderer.setRenderTarget(out); renderer.render(qScene, qCam); downMat.uniforms.tP.value = rtC.texture; return; }
  quad.material = postMat; renderer.setRenderTarget(out); renderer.render(qScene, qCam);
}
function labelTooth(v) {                      // paper tooth for overlay marks: the page plane seen by the reference vs the current camera
  setCamera(v);
  const P0 = V(camera.position.x, camera.position.y, 0.3), P1 = P0.clone().add(V(1, 1, 0));
  const a0 = P0.clone().project(refCam), b0 = P0.clone().project(camera), a1 = P1.clone().project(refCam), b1 = P1.clone().project(camera);
  const sc = (a1.x - a0.x) / (b1.x - b0.x);
  compMat.uniforms.uLabS.value = sc;
  compMat.uniforms.uLabOff.value.set((a0.x * 0.5 + 0.5) * W - sc * (b0.x * 0.5 + 0.5) * W, (a0.y * 0.5 + 0.5) * H - sc * (b0.y * 0.5 + 0.5) * H);
}
function renderFilm(t) {
  const f = Math.round(t * FPS); BOIL = Math.floor(f / 2) % 3;
  postMat.uniforms.uBoil.value = BOIL;
  const only = QS.get('only'); if (only) scene.children.forEach(o => o.visible = only.split(',').includes(String(o.material.uniforms.uId.value)));
  const tt = QS.get('all') ? 100 : t;
  SHARED.uTime.value = tt;
  SHARED.uWindT.value = Math.floor(t * 12) / 12;
  pose(t);
  const vs = views(t);
  renderView(vs.main, rtP1);
  if (vs.inset) renderView(vs.inset, rtP2);
  const ir = vs.iris;
  compMat.uniforms.uIris.value.set(ir ? ir.cx : 0, ir ? ir.cy : 0, ir ? ir.r : 0, ir && ir.inner && vs.inset ? 1 : 0);
  drawOverlay(tt, ir);
  labelTooth(ir && ir.inner && ir.r > 900 ? vs.inset : vs.main);
  quad.material = compMat; renderer.setRenderTarget(rtC); renderer.render(qScene, qCam);
  quad.material = downMat; downMat.uniforms.tP.value = rtC.texture; renderer.setRenderTarget(null); renderer.render(qScene, qCam);
  setCamera(vs.main);
  window.SHOT = vs.shot;
}
window.render = (t) => renderFilm(t);
window.TEXTS = (t) => { renderFilm(t); return TXT.map(x => ({ id: x.id, text: x.text, x0: x.x0, y0: x.y0, x1: x.x1, y1: x.y1 })); };
(async () => {
  try { await document.fonts.load(`40px ${FONT}`, 'KOK BISA? KALTIM ±16 mm 180°'); } catch (e) { }
  GLY = await (await fetch('glyphs.json')).json();
  // the measured narration (voice.json: starts of each line, their lengths, the film's end), when it exists
  let VO = null; try { const r = await fetch('voice.json'); if (r.ok) VO = await r.json(); } catch (e) { }
  if (VO) setTimeline(VO.ls, VO.end);
  plateReveal();
  const DURS = VO ? VO.durs : LINES.map(l => l.split(' ').length / 2.6);
  SUBS = LINES.map((l, i) => ({ id: 'v' + (i + 1), t0: LS[i], t1: i + 1 < LS.length ? LS[i + 1] - 0.08 : END - 0.2, text: SUBTXT[i], d: DURS[i] }));
  buildLabels();
  window.DUR = END;
  const EV = [];
  const panAt = (t, at) => { const x = at(t)[0]; return clamp(x / W * 2 - 1, -1, 1); };
  for (const e of EVX) EV.push({ t: +e.t.toFixed(3), type: e.type, d: e.d, pan: +panAt(e.t + e.d / 2, e.at).toFixed(3) });
  for (let i = 0; i < 4; i++) EV.push({ t: +(TL.bg + 0.4 * i).toFixed(3), type: 'color', d: 0.8, pan: -0.6 + 0.4 * i });
  EV.push({ t: TL.circle, type: 'line', d: 0.45, pan: 0 }, { t: TL.pop, type: 'pop', d: 0.1, pan: 0 }, { t: TL.pop, type: 'color', d: 1.2, pan: 0 });
  EV.push({ t: TL.eye, type: 'color', d: 1.1, pan: 0.2 }, { t: TL.brain, type: 'color', d: 1.1, pan: -0.1 });
  EV.push({ t: TL.s2 - 0.55, type: 'line', d: 0.5, pan: 0 }, { t: TL.s2 + 0.4, type: 'pop', d: 0.1, pan: -0.2 });
  EV.push({ t: TL.out[0], type: 'line', d: 0.5, pan: 0 }, { t: TL.out[1], type: 'pop', d: 0.1, pan: -0.2 });
  EV.push({ t: TL.turn[0], type: 'turn', d: 0.6, pan: -0.3 }, { t: TL.turn[0] + (TL.turn[1] - TL.turn[0]) * 0.62, type: 'turn', d: 0.6, pan: 0.3 });
  EV.push({ t: TL.bug, type: 'color', d: 0.6, pan: 0.5 }, { t: TL.lunge, type: 'leap', d: 0.4, pan: 0.3 }, { t: TL.lunge + 0.22, type: 'snap', d: 0.1, pan: 0.4 });
  EV.push({ t: TL.ring, type: 'line', d: 0.4, pan: 0 }, { t: TL.open, type: 'pop', d: 0.1, pan: 0 });
  for (const s of SUBS) EV.push({ t: s.t0, type: 'vo', id: s.id, d: s.d }, { t: s.t0, type: 'sub', t1: s.t1, text: s.text });
  let last = '';
  for (let t = 0; t <= END; t += 0.1) { const v = views(t); if (v.shot !== last) { EV.push({ t: +t.toFixed(2), type: 'shot', id: v.shot }); last = v.shot; } EV.push({ t: +t.toFixed(2), type: 'cam', close: v.shot === 'S3' || v.shot === 'S1' ? 1 : 0 }); }
  EV.push({ t: 0, type: 'tl', ls: LS, end: END, ...TL });
  EV.sort((a, b) => a.t - b.t);
  window.EV = EV;
  renderFilm(0);
  window.READY = true;
})();

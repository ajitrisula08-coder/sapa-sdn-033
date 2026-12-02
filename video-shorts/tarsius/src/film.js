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

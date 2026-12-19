// HOSTILE TERMS Season 2, Episode 1 "Out of Bounds". Four scenes: Knack's roof, in front of Bolt's bunker, in front of Knack's bunker, the standoff at the big rock.
// Directed per the Season 2 camera notes: wides for places, mediums for 2-3, a few close-ups on the lines that matter, cut on dialogue,
// reactions on the listener, slow pushes on building lines, every camera in a scene on one side of the line, the speaker always visible.
const PI = Math.PI, ROOF = 3.52;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
// the set's own ground height (sand drifts near the bunkers and the wreck lift people up to half a metre), read straight from the page
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const hd = (p, dy = 0) => [p[0], (p[1] ?? terrain(p[0], p[2])) + 1.62 + dy, p[2]];
// a single on `p` looking toward `q`: the camera sits `dist` out along that eyeline, swung `ang` degrees toward the scene's camera side S
function sgl(p, q, S, {dist = 3.0, ang = 28, fov = 38, h = -0.08, drop = 0.38, push = 0.1} = {}) {
  const A = hd(p); let dx = q[0] - p[0], dz = q[2] - p[2]; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
  let px = -dz, pz = dx; if ((S[0] - p[0]) * px + (S[2] - p[2]) * pz < 0) { px = -px; pz = -pz; }
  const r = ang * PI / 180, cx = dx * Math.cos(r) + px * Math.sin(r), cz = dz * Math.cos(r) + pz * Math.sin(r);
  return {pos: [A[0] + cx * dist, A[1] + h, A[2] + cz * dist], pos2: [A[0] + cx * dist * (1 - push), A[1] + h, A[2] + cz * dist * (1 - push)], look: [A[0], A[1] - drop, A[2]], fov, push: 0, focus: dist};
}
const cu = (p, q, S, o = {}) => sgl(p, q, S, {dist: 2.0, ang: 24, fov: 30, drop: 0.14, h: -0.04, push: 0.08, ...o}); // head and chest: kept for the lines that matter
// walking along a polyline at a steady pace, starting `t0` seconds into the beat (or at an absolute time when given a function)
function fillet(pts, r = 0.9) { // round each corner of a walk with an arc, so he turns over a few steps instead of pivoting on one foot (Dec 19)
  if (pts.length < 3) return pts; const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const P = pts[i], A = pts[i - 1], C = pts[i + 1];
    const ax = P[0] - A[0], az = P[2] - A[2], la = Math.hypot(ax, az), bx = C[0] - P[0], bz = C[2] - P[2], lb = Math.hypot(bx, bz);
    const th = Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb)))); if (th < 0.05) { out.push(P); continue; }
    const t = Math.min(r * Math.tan(th / 2), 0.45 * la, 0.45 * lb), s0 = [P[0] - ax / la * t, P[2] - az / la * t], s1 = [P[0] + bx / lb * t, P[2] + bz / lb * t];
    for (let k = 0; k <= 8; k++) { const u = k / 8, x = (1 - u) ** 2 * s0[0] + 2 * u * (1 - u) * P[0] + u * u * s1[0], z = (1 - u) ** 2 * s0[1] + 2 * u * (1 - u) * P[2] + u * u * s1[1]; out.push([x, null, z]); } }
  out.push(pts[pts.length - 1]); return out; }
function walker(pts, speed = 1.35) {
  { const len = q => q.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - q[i][0], p[2] - q[i][2]), 0), L0 = len(pts); pts = fillet(pts, 1.8); speed *= len(pts) / L0; } // the rounded path is a touch shorter: same arrival time
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])), total = seg.reduce((a, b) => a + b, 0);
  const at = d => { d = Math.max(0, Math.min(total, d)); for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] ?? null, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * k]; } d -= seg[i]; } };
  // same arrival time; he speeds up and slows down instead of popping in and out of his stride, and eases off through a corner so he never turns faster than 0.55 rad/s (a faster turn swings the planted boot across the sand)
  const T = total / speed, DS = 0.05, NS = Math.max(2, Math.ceil(total / DS)), hd = [];
  for (let i = 0; i <= NS; i++) { const s0 = Math.min(total - 0.01, i * total / NS), p0 = at(s0), p1 = at(s0 + 0.01); hd.push(Math.atan2(p1[0] - p0[0], p1[2] - p0[2])); }
  const kap = hd.map((h, i) => { let m = 0; const w = Math.round(0.6 / (total / NS)); for (let j = Math.max(1, i - w); j <= Math.min(NS, i + w); j++) { let d = hd[j] - hd[j - 1]; d = Math.atan2(Math.sin(d), Math.cos(d)); m = Math.max(m, Math.abs(d) / (total / NS)); } return m; });
  const tab = V => { const t = [0]; for (let i = 1; i <= NS; i++) { const sm = (i - 0.5) * total / NS, acc = Math.sqrt(2 * 1.6 * Math.min(sm, total - sm)) + 0.05; t.push(t[i - 1] + (total / NS) / Math.min(V, acc, kap[i] > 1e-3 ? 0.55 / kap[i] : 1e9)); } return t; };
  let lo = 0.3, hi = 2.2; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (tab(m)[NS] > T) lo = m; else hi = m; }
  const TB = tab(hi), Tend = TB[NS];
  const dist = t => { if (t <= 0) return 0; if (t >= Tend) return total; let a = 0, b = NS; while (b - a > 1) { const m = (a + b) >> 1; if (TB[m] <= t) a = m; else b = m; } return (a + (t - TB[a]) / (TB[b] - TB[a])) * total / NS; };
  return {pos: t => at(dist(t)), walk: t => (t <= 0 ? 0 : t < Tend ? Math.min(1, t / 0.15) : t < Tend + 0.3 ? 1 - (t - Tend) / 0.3 : 0), clock: t => dist(t) / 1.702 /* the stock stride covers 1.702 m a second: the stride clock runs on distance so planted feet never slide (Dec 19) */, dur: total / speed};
}
const sceneT = tag => (ep.beats.find(x => x.tag === tag) || {start: 0}).start; // when a scene starts, once render_ep has laid out the clock

// ---------- scene 1: Knack's roof ----------
const R1 = [-21.0, ROOF, 0.1], F1 = [-23.1, ROOF, 1.0], P1 = [-23.0, ROOF, -0.9], S1 = [-15, 0, 12]; // camera side: south-east of the roof
const roof = {Ryze: {pos: R1, yaw: yawTo(R1, [-23, 0, 0]), idleLook: 'speaker'}, Fitz: {pos: F1, yaw: yawTo(F1, R1) - 0.15, idleLook: 'speaker'}, Pip: {pos: P1, yaw: yawTo(P1, R1) + 0.15, idleLook: 'speaker'}};
const R1b = [-20.9, ROOF, 0.5], P1b = [-20.9, ROOF, -0.9]; // after Fitz goes: the two of them at the front edge, watching him walk off
const fitzOut = walker([[-16.3, null, 3.6], [-9, null, 7.6], [2, null, 11.5]], 1.35);
const roofEdge = {Ryze: {pos: R1b, yaw: PI / 2, look: 'Fitz'}, Pip: {pos: P1b, yaw: PI / 2, look: 'Fitz'},
  Fitz: {pos: (lt, b) => fitzOut.pos(b.start + lt - sceneT('s1x')), walk: (lt, b) => fitzOut.walk(b.start + lt - sceneT('s1x')), walkClock: (lt, b) => fitzOut.clock(b.start + lt - sceneT('s1x')), look: [10, 1.5, 14]}};

// ---------- scene 2: in front of Bolt's bunker, watching Fitz walk past toward the ridge ----------
const J2 = [12.9, null, -0.5], Z2 = [13.2, null, 0.9], B2 = [13.6, null, 2.3], NE = 0.62, S2 = [20, 0, 9]; // camera side: north-east, in front of them
const fitzPast = walker([[11, null, 14.6], [36, null, 22.5], [70, null, 34]], 1.35);
const bolt = {Jett: {pos: J2, yaw: NE, look: 'Fitz'}, Zane: {pos: Z2, yaw: NE, look: 'Fitz'}, Brick: {pos: B2, yaw: NE, look: 'Fitz'},
  Fitz: {pos: (lt, b) => fitzPast.pos(b.start + lt - sceneT('s2')), walk: (lt, b) => fitzPast.walk(b.start + lt - sceneT('s2')), walkClock: (lt, b) => fitzPast.clock(b.start + lt - sceneT('s2')), look: [80, 2, 38]}};
const boltGone = {Jett: {pos: J2, yaw: NE, look: [70, 1.5, 34]}, Zane: {pos: Z2, yaw: NE, look: [70, 1.5, 34]}, Brick: {pos: B2, yaw: NE, look: [70, 1.5, 34]}};

// ---------- scene 3: in front of Knack's bunker; Fitz walks in from behind it ----------
const R3 = [-16.9, null, 0.5], P3 = [-16.7, null, 1.9], F3 = [-17.9, null, 3.7], S3 = [-6, 0, 3]; // camera side: east, in front of them
const fitzIn = walker([[-22.6, null, 8.8], [-20.3, null, 8.7], [-15.9, null, 6.6], [-16.0, null, 4.6], F3], 1.5); // round the east end of the sandbag wall;
const front = {Ryze: {pos: R3, yaw: PI / 2, look: [10, 1.6, 6]}, Pip: {pos: P3, yaw: PI / 2, look: [10, 1.6, 8]}, Fitz: {pos: (lt, b) => fitzIn.pos(b.start + lt - sceneT('s3')), walk: (lt, b) => fitzIn.walk(b.start + lt - sceneT('s3')), walkClock: (lt, b) => fitzIn.clock(b.start + lt - sceneT('s3')), look: [-12, 1.6, 0]}};
const front2 = {Ryze: {pos: R3, yaw: yawTo(R3, F3), idleLook: 'speaker'}, Pip: {pos: P3, yaw: yawTo(P3, F3), idleLook: 'speaker'}, Fitz: {pos: F3, yaw: yawTo(F3, R3) + 0.2, idleLook: 'speaker'}};

// ---------- scene 4: the standoff at the big rock ----------
const K = -2.2, B = 2.2, S4 = [0, 0, 24]; // teams face each other along x; every camera south of the line (Knack screen-left, Bolt screen-right)
const sp = {Pip: [K, null, 8.2], Ryze: [K, null, 9.4], Fitz: [K, null, 10.6], Brick: [B, null, 8.2], Zane: [B, null, 9.4], Jett: [B, null, 10.6]};
const rock = Object.fromEntries(Object.entries(sp).map(([n, p]) => [n, {pos: p, yaw: p[0] < 0 ? PI / 2 + (n === 'Pip' ? -0.15 : n === 'Fitz' ? 0.15 : 0) : -PI / 2 + (n === 'Brick' ? 0.15 : n === 'Jett' ? -0.15 : 0), idleLook: 'speaker'}]));
const lookPip = Object.fromEntries(['Ryze', 'Fitz', 'Zane', 'Brick', 'Jett'].map(n => [n, {look: 'Pip', slowLook: true}]));
const lookAt = (who, at) => ({[who]: {look: at}});

const ep = module.exports = {
  id: 's2e1', file: 'Hostile Terms - S2 Ep 1 - Out of Bounds', out: 's2e1', keepOpen: true, voiceDir: 'voices_s2e1/lines',
  speakers: {r1: 'Ryze', f1: 'Fitz', r2: 'Ryze', p1: 'Pip', f2: 'Fitz', r3: 'Ryze', f3: 'Fitz', r4: 'Ryze', f4: 'Fitz', r5: 'Ryze', p2: 'Pip', j1: 'Jett', z1: 'Zane', j2: 'Jett', b1: 'Brick', z2: 'Zane', b2: 'Brick', j3: 'Jett', z3: 'Zane', j4: 'Jett', z4: 'Zane', j5: 'Jett', f5: 'Fitz', r6: 'Ryze', f6: 'Fitz', p3: 'Pip', f7: 'Fitz', r7: 'Ryze', f8: 'Fitz', r8: 'Ryze', f9: 'Fitz', r9: 'Ryze', p4: 'Pip', f10: 'Fitz', p5: 'Pip', z5: 'Zane', r10: 'Ryze', b3: 'Brick', z6: 'Zane', r11: 'Ryze', z7: 'Zane', j6: 'Jett', z8: 'Zane', r12: 'Ryze', z9: 'Zane', f11: 'Fitz', z10: 'Zane', b4: 'Brick', f12: 'Fitz', b5: 'Brick', j7: 'Jett', z11: 'Zane', r13: 'Ryze', p6: 'Pip'},
  title: {sub: 'Season 2'},
  stages: {roof, roofEdge, bolt, boltGone, front, front2, rock},
  cams: {
    // scene 1
    roof_est: {pos: [-9.5, 2.1, 11.5], pos2: [-10.6, 2.6, 10.4], look: [-22, 4.4, 0], look2: [-22, 4.6, 0], fov: 46, push: 0},
    ryze_r: sgl(R1, F1, S1), ryze_rcu: cu(R1, [-23, 0, 0], S1),
    fp_r: {pos: [-22.2, ROOF + 1.55, 4.8], pos2: [-22.3, ROOF + 1.52, 4.4], look: [-23.15, ROOF + 1.2, -0.3], fov: 46, push: 0, focus: 3.9},
    pip_r: sgl(P1, R1, S1, {dist: 2.9}), fitz_r: sgl(F1, R1, S1, {dist: 2.9}),
    exit_w: {pos: [-8.5, 2.2, 9.5], pos2: [-8.0, 2.3, 9.1], look: [-17, 2.6, 3.4], fov: 52, push: 0, focus: 11},
    // scene 2
    bolt_est: {pos: [4.5, 1.9, -8.5], pos2: [5.3, 1.9, -8.0], look: [17, 1.6, 7], fov: 50, push: 0},
    bolt_grp: {pos: [17.6, 1.65, 6.6], pos2: [17.2, 1.62, 6.2], look: [13.3, 1.0, 0.9], fov: 44, push: 0, focus: 7.4},
    jett_b: sgl(J2, [30, 0, 18], S2), zane_b: sgl(Z2, [30, 0, 18], S2), brick_b: sgl(B2, [30, 0, 18], S2), brick_bcu: cu(B2, [30, 0, 18], S2),
    pov: {pos: [15.4, 2.1, 2.6], look: [40, 2.0, 21], fov: 30, push: 0, focus: 25, follow: 'Fitz'}, // what they see: him, small, walking off (empty once he's gone),
    // scene 3
    front_w: {pos: [-4.6, 1.8, 3.2], pos2: [-5.4, 1.8, 3.1], look: [-17.2, 1.3, 2.6], fov: 48, push: 0, focus: 12},
    front_3: {pos: [-14.2, 1.65, 4.4], pos2: [-14.4, 1.65, 4.1], look: [-16.85, 1.15, 1.0], fov: 46, push: 0, focus: 3.6},
    ryze_f: sgl(R3, F3, S3), pip_f: sgl(P3, F3, S3), fitz_f: sgl(F3, R3, S3), ryze_fcu: cu(R3, F3, S3), pip_fcu: cu(P3, F3, S3),
    // scene 4
    rock_w: {pos: [-1.2, 3.6, 22.5], pos2: [0.4, 3.3, 21.8], look: [0, 1.4, 7.5], fov: 48, push: 0},
    bolt_g: {pos: [-1.0, 1.6, 13.5], pos2: [-0.8, 1.6, 13.2], look: [3.43, 0.77, 7.82], fov: 50, push: 0, focus: 5.3}, // the Bolt row from the gap, on the audience side: all three faces, nobody sliced,
    knack_g: {pos: [1.0, 1.6, 13.5], pos2: [0.8, 1.6, 13.2], look: [-3.43, 0.77, 7.82], fov: 50, push: 0, focus: 5.3},
    zane_k: sgl(sp.Zane, sp.Ryze, S4), ryze_k: sgl(sp.Ryze, sp.Zane, S4), brick_k: sgl(sp.Brick, sp.Ryze, S4), jett_k: sgl(sp.Jett, sp.Fitz, S4), fitz_k: sgl(sp.Fitz, sp.Zane, S4),
    ryze_kcu: cu(sp.Ryze, sp.Zane, S4), zane_kcu: cu(sp.Zane, sp.Ryze, S4, {drop: -0.05, dist: 2.2}), pip_kcu: cu(sp.Pip, sp.Brick, S4, {push: 0.14}),
    rock_m: {pos: [0, 1.75, 20.2], pos2: [0, 1.72, 19.4], look: [0, 1.0, 9.4], fov: 54, push: 0, focus: 10.5},
    end_hold: {pos: [0, 2.4, 17.5], pos2: [0, 7.5, 27], look: [0, 1.2, 9.2], look2: [0, 2.2, 4], fov: 50, push: 0},
  },
  beats: [
    // scene 1: the roof
    {tag: 's1', shot: 'roof_est', stage: 'roof', dur: 2.6},
    {shot: 'ryze_r', stage: 'roof', line: 'r1', pre: 0.3, post: 0.3},
    {shot: 'fp_r', stage: 'roof', line: 'f1', pre: 0.25, post: 0.2},
    {shot: 'ryze_r', stage: 'roof', line: 'r2', pre: 0.2, post: 0.35},
    {shot: 'pip_r', stage: 'roof', line: 'p1', pre: 0.3, post: 0.45},
    {shot: 'fitz_r', stage: 'roof', line: 'f2', pre: 0.5, post: 0.15},
    {shot: 'ryze_r', stage: 'roof', line: 'r3', pre: 0.2, post: 0.25},
    {shot: 'fitz_r', stage: 'roof', line: 'f3', pre: 0.25, post: 0.2},
    {shot: 'ryze_r', stage: 'roof', line: 'r4', pre: 0.2, post: 0.25},
    {shot: 'fitz_r', stage: 'roof', line: 'f4', pre: 0.25, post: 0.2},
    {shot: 'ryze_rcu', stage: 'roof', line: 'r5', pre: 0.45, post: 0.9},
    {tag: 's1x', shot: 'exit_w', stage: 'roofEdge', dur: 1.6},
    {shot: 'exit_w', stage: 'roofEdge', line: 'p2', pre: 0.1, post: 1.2},
    // scene 2: Bolt watch him go past
    {tag: 's2', shot: 'bolt_est', stage: 'bolt', dur: 2.2},
    {shot: 'bolt_grp', stage: 'bolt', line: 'j1', pre: 0.2, post: 0.2},
    {shot: 'zane_b', stage: 'bolt', line: 'z1', pre: 0.15, post: 0.2},
    {shot: 'jett_b', stage: 'bolt', line: 'j2', pre: 0.2, post: 0.3},
    {shot: 'brick_b', stage: 'bolt', line: 'b1', pre: 0.3, post: 0.2},
    {shot: 'zane_b', stage: 'bolt', line: 'z2', pre: 0.2, post: 0.2},
    {shot: 'brick_bcu', stage: 'bolt', line: 'b2', pre: 0.4, post: 0.9},
    {shot: 'pov', stage: 'bolt', dur: 2.4},
    {shot: 'bolt_grp', stage: 'bolt', line: 'j3', pre: 0.3, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z3', pre: 0.2, post: 0.6},
    {shot: 'pov', stage: 'boltGone', dur: 1.6},
    {shot: 'bolt_grp', stage: 'boltGone', line: 'j4', pre: 0.2, post: 0.4},
    {shot: 'zane_b', stage: 'boltGone', line: 'z4', pre: 0.2, post: 0.2, acts: lookAt('Zane', 'Jett')},
    {shot: 'jett_b', stage: 'boltGone', line: 'j5', pre: 0.25, post: 0.9, acts: lookAt('Jett', 'Zane')},
    // scene 3: Fitz walks in from behind Knack's bunker
    {tag: 's3', shot: 'front_w', stage: 'front', dur: fitzIn.dur + 0.4},
    {shot: 'front_w', stage: 'front2', line: 'f5', pre: 0.2, post: 0.4},
    {shot: 'ryze_f', stage: 'front2', line: 'r6', pre: 0.3, post: 0.25},
    {shot: 'fitz_f', stage: 'front2', line: 'f6', pre: 0.25, post: 0.3},
    {shot: 'pip_f', stage: 'front2', line: 'p3', pre: 0.3, post: 0.15},
    {shot: 'fitz_f', stage: 'front2', line: 'f7', pre: 0.15, post: 0.3},
    {shot: 'ryze_f', stage: 'front2', line: 'r7', pre: 0.3, post: 0.15},
    {shot: 'fitz_f', stage: 'front2', line: 'f8', pre: 0.15, post: 0.35},
    {shot: 'ryze_f', stage: 'front2', line: 'r8', pre: 0.25, post: 0.25},
    {shot: 'fitz_f', stage: 'front2', line: 'f9', pre: 0.2, post: 0.25},
    {shot: 'ryze_fcu', stage: 'front2', line: 'r9', pre: 0.35, post: 0.6},
    {shot: 'front_3', stage: 'front2', line: 'p4', pre: 0.4, post: 0.2},
    {shot: 'fitz_f', stage: 'front2', line: 'f10', pre: 0.25, post: 0.4},
    {shot: 'pip_fcu', stage: 'front2', line: 'p5', pre: 0.35, post: 1.0},
    // scene 4: the standoff
    {tag: 's4', shot: 'rock_w', stage: 'rock', dur: 2.2},
    {shot: 'bolt_g', stage: 'rock', line: 'z5', pre: 0.2, post: 0.2},
    {shot: 'ryze_k', stage: 'rock', line: 'r10', pre: 0.25, post: 0.2},
    {shot: 'brick_k', stage: 'rock', line: 'b3', pre: 0.3, post: 0.15},
    {shot: 'zane_k', stage: 'rock', line: 'z6', pre: 0.15, post: 0.3},
    {shot: 'ryze_kcu', stage: 'rock', line: 'r11', pre: 0.3, post: 0.4},
    {shot: 'zane_k', stage: 'rock', line: 'z7', pre: 0.2, post: 0.15},
    {shot: 'jett_k', stage: 'rock', line: 'j6', pre: 0.2, post: 0.35},
    {shot: 'bolt_g', stage: 'rock', line: 'z8', pre: 0.25, post: 0.2},
    {shot: 'ryze_k', stage: 'rock', line: 'r12', pre: 0.2, post: 0.2},
    {shot: 'zane_k', stage: 'rock', line: 'z9', pre: 0.15, post: 0.4},
    {shot: 'fitz_k', stage: 'rock', line: 'f11', pre: 0.4, post: 0.2},
    {shot: 'bolt_g', stage: 'rock', line: 'z10', pre: 0.2, post: 0.35},
    {shot: 'bolt_g', stage: 'rock', line: 'b4', pre: 0.3, post: 0.3},
    {shot: 'fitz_k', stage: 'rock', line: 'f12', pre: 0.3, post: 0.3},
    {shot: 'brick_k', stage: 'rock', line: 'b5', pre: 0.3, post: 0.3},
    {shot: 'jett_k', stage: 'rock', line: 'j7', pre: 0.25, post: 0.35},
    {shot: 'zane_kcu', stage: 'rock', line: 'z11', pre: 0.3, post: 0.6},
    {shot: 'knack_g', stage: 'rock', line: 'r13', pre: 0.4, post: 0.2},
    {shot: 'rock_m', stage: 'rock', dur: 2.0, acts: lookPip},
    {shot: 'pip_kcu', stage: 'rock', line: 'p6', pre: 0.3, post: 1.3, acts: lookPip},
    {shot: 'end_hold', stage: 'rock', dur: 4.2, titleCard: true, acts: lookPip},
  ],
};
ep.vcams = ep.cams;
// the 16:9 YouTube cut turns these shots sideways (fraction of the half-frame) so nobody is cut by the wider frame's edge
ep.lpan = {"pip_r": 0.02, "fitz_r": -0.16, "ryze_k": -0.06, "brick_k": 0.02, "zane_k": 0.06, "ryze_kcu": 0.3, "jett_k": -0.08, "fitz_k": -0.08, "zane_kcu": -0.26};

// HOSTILE TERMS Season 2, Episode 2 "The Rock" (was "Neutral") (Dec 16, written from Lucas's call: enemies, the neutral rock, Pip's friend "Neutral",
// Zane's staring-contest grudge, Fitz's ladder). Four scenes: Knack's roof, in front of Bolt's bunker, Pip and Brick at the big rock,
// the standoff and the staring-contest rematch at the rock.
// Camera rules (STYLE.md, Camera and Animation): every shot is set by hand and locked; singles on a long lens from about 5 m
// (no close, wide, low cameras: that is what made the soldiers look stretched), proper over-the-shoulders and two-shots,
// reaction shots on the jokes, and every scene keeps its 180-degree line (all cameras on the open side S of the scene).
const PI = Math.PI, ROOF = 3.52;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const gy = p => p[1] ?? terrain(p[0], p[2]);
const hd = (p, dy = 0) => [p[0], gy(p) + 1.62 + dy, p[2]];
const hf = fov => Math.atan(Math.tan(fov * PI / 360) * 9 / 16); // half the frame's width, as an angle, in the tall 9:16 frame

// a camera dist away from p, swung ang degrees off the line p->q toward the open side S
function sgl(p, q, S, {dist, ang, fov, h, drop}) {
  const A = hd(p); let dx = q[0] - p[0], dz = q[2] - p[2]; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
  let px = -dz, pz = dx; if ((S[0] - p[0]) * px + (S[2] - p[2]) * pz < 0) { px = -px; pz = -pz; }
  const r = ang * PI / 180, cx = dx * Math.cos(r) + px * Math.sin(r), cz = dz * Math.cos(r) + pz * Math.sin(r);
  return {pos: [A[0] + cx * dist, A[1] + h, A[2] + cz * dist], look: [A[0], A[1] - drop, A[2]], fov, push: 0, focus: dist};
}
// a single: the first angle on the open side (never across the scene's line) where nobody stands in front of him,
// nobody is cut in half by the frame edge, and the camera sees his visor (within lim degrees of the way he faces F)
function single(name, cast, q, S, o, F = q, lim = 62) {
  const p = cast[name], fl = Math.hypot(F[0] - p[0], F[2] - p[2]), fx = (F[0] - p[0]) / fl, fz = (F[2] - p[2]) / fl, others = Object.entries(cast).filter(([k]) => k !== name).map(([, v]) => v);
  for (const ang of [o.ang, o.ang + 10, o.ang - 10, o.ang + 20, o.ang - 20, o.ang + 30, o.ang + 40, o.ang + 50, o.ang + 60, o.ang + 70].filter(a => a >= 0)) {
    const c = sgl(p, q, S, {...o, ang}), cp = c.pos;
    { const ex = cp[0] - p[0], ez = cp[2] - p[2], el = Math.hypot(ex, ez); if ((ex * fx + ez * fz) / el < Math.cos(lim * PI / 180)) continue; }
    const L = Math.hypot(p[0] - cp[0], p[2] - cp[2]), vx = (p[0] - cp[0]) / L, vz = (p[2] - cp[2]) / L;
    const bad = others.some(r => { const rx = r[0] - cp[0], rz = r[2] - cp[2], t = rx * vx + rz * vz, d = Math.abs(rx * vz - rz * vx);
      if (Math.hypot(rx, rz) < 1.2) return true;
      if (t > 0 && t < L - 0.3 && d < 0.7) return true;            // in front of him
      if (t > L - 0.3 && t < L + 2.5 && d < 0.5 * (t / L) * 0.75) return true; // right behind him, sharing his outline
      return false; });
    const h0 = hf(o.fov), lx = c.look[0] - cp[0], lz = c.look[2] - cp[2];
    const sliced = others.some(r => { const ax = r[0] - cp[0], az = r[2] - cp[2], d = Math.hypot(ax, az); if (ax * lx + az * lz < 0) return false;
      const a = Math.abs(Math.atan2(ax * lz - az * lx, ax * lx + az * lz)), w = Math.atan(0.6 / Math.max(d, 0.1));
      if (d < L - 1.0) return a < h0 + w; return !(a < h0 - w || a > h0 + w); });
    if (!bad && !sliced) return {...c, locked: true};
  }
  if (lim < 72) return single(name, cast, q, S, o, F, lim + 5);
  throw new Error('no clear single for ' + name);
}
const MS = {dist: 5.2, ang: 26, fov: 16, drop: 0.3, h: -0.12};  // mid-thigh up, long lens, camera at chest height
const CU = {dist: 4.6, ang: 22, fov: 10, drop: 0.1, h: -0.06};  // chest up, for the lines that matter
// over the shoulder: the camera behind the listener's shoulder on the open side, his helmet and shoulder soft in the near edge,
// the speaker on the far third of the frame, facing us
function ots(spk, lis, cast, S, {back = 1.5, side = 0.6, fov = 22, drop = 0.26, third = 0.33} = {}) {
  const A = hd(cast[spk]), B = hd(cast[lis]); let dx = B[0] - A[0], dz = B[2] - A[2]; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
  let px = -dz, pz = dx; if ((S[0] - B[0]) * px + (S[2] - B[2]) * pz < 0) { px = -px; pz = -pz; }
  const pos = [B[0] + dx * back + px * side, B[1] - 0.1, B[2] + dz * back + pz * side], D = Math.hypot(A[0] - pos[0], A[2] - pos[2]), k = third * Math.tan(hf(fov)) * D;
  return {pos, look: [A[0] - px * k, A[1] - drop, A[2] - pz * k], fov, push: 0, focus: D, locked: true, fg: lis};
}
// two-shot: both in frame from the open side, swung ang degrees, lens chosen so they fill the width with pad metres to spare
function two(a, b, cast, S, {ang = 25, fov = 26, drop = 0.4, h = -0.15, pad = 0.6} = {}) {
  const A = hd(cast[a]), B = hd(cast[b]), M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
  let ux = B[0] - A[0], uz = B[2] - A[2]; const sep = Math.hypot(ux, uz); ux /= sep; uz /= sep;
  let px = -uz, pz = ux; if ((S[0] - M[0]) * px + (S[2] - M[2]) * pz < 0) { px = -px; pz = -pz; }
  const r = ang * PI / 180, cx = px * Math.cos(r) + ux * Math.sin(r), cz = pz * Math.cos(r) + uz * Math.sin(r);
  const dist = (sep * Math.cos(r) / 2 + pad) / Math.tan(hf(fov));
  return {pos: [M[0] + cx * dist, M[1] + h, M[2] + cz * dist], look: [M[0], M[1] - drop, M[2]], fov, push: 0, focus: dist, locked: true};
}
const lock = c => ({...c, push: 0, locked: true});
function fillet(pts, r = 0.9) { // round each corner of a walk with an arc, so he turns over a few steps instead of pivoting on one foot (Dec 19)
  if (pts.length < 3) return pts; const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const P = pts[i], A = pts[i - 1], C = pts[i + 1];
    const ax = P[0] - A[0], az = P[2] - A[2], la = Math.hypot(ax, az), bx = C[0] - P[0], bz = C[2] - P[2], lb = Math.hypot(bx, bz);
    const th = Math.acos(Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb)))); if (th < 0.05) { out.push(P); continue; }
    const t = Math.min(r * Math.tan(th / 2), 0.45 * la, 0.45 * lb), s0 = [P[0] - ax / la * t, P[2] - az / la * t], s1 = [P[0] + bx / lb * t, P[2] + bz / lb * t];
    for (let k = 0; k <= 8; k++) { const u = k / 8, x = (1 - u) ** 2 * s0[0] + 2 * u * (1 - u) * P[0] + u * u * s1[0], z = (1 - u) ** 2 * s0[1] + 2 * u * (1 - u) * P[2] + u * u * s1[1]; out.push([x, null, z]); } }
  out.push(pts[pts.length - 1]); return out; }
function walker(pts, speed = 1.35) {
  { const len = q => q.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - q[i][0], p[2] - q[i][2]), 0), L0 = len(pts); pts = fillet(pts); speed *= len(pts) / L0; } // the rounded path is a touch shorter: same arrival time
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])), total = seg.reduce((a, b) => a + b, 0);
  const at = d => { d = Math.max(0, Math.min(total, d)); for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, null, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * k]; } d -= seg[i]; } };
  const T = total / speed, E = Math.min(0.3, T / 3), v = total / (T - E); // same arrival time; he speeds up over E and slows over E instead of popping in and out of his stride
  const dist = t => t <= 0 ? 0 : t >= T ? total : t < E ? v * t * t / (2 * E) : t > T - E ? total - v * (T - t) ** 2 / (2 * E) : v * (t - E / 2);
  return {pos: t => at(dist(t)), walk: t => (t <= 0 ? 0 : t < T ? Math.min(1, t / 0.15) : t < T + 0.3 ? 1 - (t - T) / 0.3 : 0), clock: t => dist(t) / 1.702 /* the stock stride covers 1.702 m a second: the stride clock runs on distance so planted feet never slide (Dec 19) */, dur: total / speed, end: pts[pts.length - 1]};
}
const sceneT = tag => (ep.beats.find(x => x.tag === tag) || {start: 0}).start;
const walking = (w, tag, extra = {}) => ({pos: (lt, b) => w.pos(b.start + lt - sceneT(tag)), walk: (lt, b) => w.walk(b.start + lt - sceneT(tag)), walkClock: (lt, b) => w.clock(b.start + lt - sceneT(tag)), ...extra});

// ---------- scene 1: Knack's roof ----------
const R1 = [-21.0, ROOF, 0.1], F1 = [-23.1, ROOF, 1.0], P1 = [-23.0, ROOF, -0.9], S1 = [-15, 0, 12];
const roof = {Ryze: {pos: R1, yaw: yawTo(R1, [-23, 0, 0]), idleLook: 'speaker'}, Fitz: {pos: F1, yaw: yawTo(F1, R1) - 0.15, idleLook: 'speaker'}, Pip: {pos: P1, yaw: yawTo(P1, R1) + 0.15, idleLook: 'speaker'}};
const LADDER = [-23.5, ROOF - 1.2, 3.2]; // Fitz glances down over the edge, toward where the ladder comes up
const C1 = {Ryze: R1, Fitz: F1, Pip: P1};

// ---------- scene 2: in front of Bolt's bunker, a huddle opened toward the camera ----------
const J2 = [12.9, null, -0.5], Z2 = [13.2, null, 0.9], B2 = [13.6, null, 2.3], S2 = [20, 0, 9], FT2 = [14.83, null, 2.82];
const bolt = {Jett: {pos: J2, yaw: yawTo(J2, FT2) - 0.25, idleLook: 'speaker'}, Zane: {pos: Z2, yaw: yawTo(Z2, FT2) - 0.1, idleLook: 'speaker'}, Brick: {pos: B2, yaw: yawTo(B2, FT2) + 0.35, idleLook: 'speaker'}};
const C2 = {Jett: J2, Zane: Z2, Brick: B2};
const RIDGE = [-6, 1.6, 8]; // where Jett has been watching from: toward the rock and Knack

// ---------- scene 3: Pip and Brick at the big rock (rock at the origin; Knack on the left, Bolt on the right, cameras on +z) ----------
const P3 = [-1.15, null, 7.3], B3 = [1.05, null, 7.7], S3 = [0, 0, 24], PEB = [-0.45, null, 6.35], FACE = [-0.4, 2.0, 4.0];
const pebble = {pebble: {pos: PEB, rot: 0.7}};
const brickIn = walker([[7.2, null, 12.4], [3.4, null, 9.4], B3], 1.3);
const pipRock = {Pip: {pos: P3, yaw: yawTo(P3, FACE), look: FACE}, props: pebble};
const pipIn = {Pip: {pos: P3, yaw: yawTo(P3, FACE), look: [[0, FACE], [1.2, 'Brick']]}, Brick: walking(brickIn, 's3', {look: 'Pip'}), props: pebble};
const rock3 = {Pip: {pos: P3, yaw: yawTo(P3, B3) - 0.2, idleLook: 'speaker'}, Brick: {pos: B3, yaw: yawTo(B3, P3) + 0.2, idleLook: 'speaker'}, props: pebble};
const rock3face = {Pip: {...rock3.Pip, look: FACE, slowLook: true}, Brick: {...rock3.Brick, look: FACE, slowLook: true}, props: pebble};
const C3 = {Pip: P3, Brick: B3};

// ---------- scene 4: the standoff at the rock, then the staring contest ----------
const S4 = [0, 0, 24];
const sp = {Pip: P3, Ryze: [-3.2, null, 9.4], Fitz: [-3.2, null, 11.1], Brick: B3, Zane: [3.2, null, 9.4], Jett: [3.2, null, 11.1]}; // rows spaced wide enough that a long-lens single never half-catches a neighbour
const face4 = n => sp[n][0] < 0 ? PI / 2 + (n === 'Pip' ? -0.15 : n === 'Fitz' ? 0.15 : 0) : -PI / 2 + (n === 'Brick' ? 0.15 : n === 'Jett' ? -0.15 : 0);
const rock = Object.fromEntries(Object.entries(sp).map(([n, p]) => [n, {pos: p, yaw: face4(n), idleLook: 'speaker'}]));
// Pip and Brick stay exactly where scene 3 left them when the others arrive (Lucas, Dec 18: they used to jump outward)
rock.Pip = {...rock.Pip, yaw: rock3.Pip.yaw}; rock.Brick = {...rock.Brick, yaw: rock3.Brick.yaw};
const arrive = {Ryze: walker([[-7.6, null, 10.6], sp.Ryze]), Fitz: walker([[-8.0, null, 12.4], sp.Fitz]), Zane: walker([[7.6, null, 10.4], sp.Zane]), Jett: walker([[8.0, null, 12.2], sp.Jett])};
const rock_in = {Pip: rock.Pip, Brick: rock.Brick, ...Object.fromEntries(Object.entries(arrive).map(([n, w]) => [n, walking(w, 's4', {look: n === 'Ryze' ? 'Pip' : n === 'Zane' ? 'Brick' : 'speaker'})]))};
const RC = [-0.37, null, 9.4], ZC = [0.37, null, 9.4];
const stepR = walker([sp.Ryze, RC], 1.2), stepZ = walker([sp.Zane, ZC], 1.2);
const MID = [0, null, 9.4]; // the middle of the staring contest
const toward = (p, deg) => [p[0] + Math.cos(deg * PI / 180), null, p[2] + Math.sin(deg * PI / 180)]; // a point off p at that compass-free angle (0 = +x, 90 = +z, toward the cameras)
// the contest: Pip and Brick turn where they stand to watch it (they don't step anywhere)
const contest = {...rock, Pip: {...rock.Pip, yaw: yawTo(P3, MID)}, Brick: {...rock.Brick, yaw: yawTo(B3, MID)}, Ryze: {pos: RC, yaw: PI / 2, look: hd(ZC)}, Zane: {pos: ZC, yaw: -PI / 2, look: hd(RC)}};
// Fitz's last line: he has turned round toward Knack's base, so the camera in front of him sees his visor, not the back of his helmet
const contestEnd = {...contest, Fitz: {pos: sp.Fitz, yaw: yawTo(sp.Fitz, [-24, 0, 0]), look: [-24, 2.6, 0]}};
const stepUp = {...rock, Ryze: walking(stepR, 's4c', {look: hd(ZC)}), Zane: walking(stepZ, 's4c', {look: hd(RC)})};
const C4 = sp, C4c = {...sp, Ryze: RC, Zane: ZC};
const KNACK = [-24, 2.6, 0];
// the Bolt huddle and the contest stand much closer together than scenes 1 and 3, so the camera sits further back and wider
// of the listener, or his shoulder fills the frame
const OT2 = {back: 2.0, side: 1.35}, OTC = {back: 1.6, side: 1.5, fov: 20};

const ep = module.exports = {
  id: 's2e2', file: 'Hostile Terms - S2 Ep 2 - The Rock', out: 's2e2', keepOpen: true, voiceDir: 'voices_s2e2v/lines', lockCams: true, checkCams: true,
  speakers: {},
  title: {sub: 'Season 2'},
  stages: {roof, bolt, pipRock, pipIn, rock3, rock3face, rock_in, rock, stepUp, contest, contestEnd},
  cams: {
    // scene 1: the roof. Ryze on the right, Fitz and Pip on the left; every camera on the south side
    roof_est: lock({pos: [-9.5, 2.1, 11.5], look: [-22, 4.4, 0], fov: 40}),
    roof_3: two('Ryze', 'Fitz', C1, S1, {ang: 30, fov: 24, pad: 1.1}),
    fitz_1: single('Fitz', C1, R1, S1, MS), fitz_1c: single('Fitz', C1, R1, S1, CU),
    fitz_1l: single('Fitz', C1, R1, S1, MS, LADDER),
    fitz_1p: single('Fitz', C1, P1, S1, MS, P1),
    ryze_1: single('Ryze', C1, [-23.05, ROOF, 0.05], S1, MS), ryze_1c: single('Ryze', C1, [-23.05, ROOF, 0.05], S1, CU),
    ryze_o: ots('Ryze', 'Pip', C1, S1), pip_o: ots('Pip', 'Ryze', C1, S1),
    pip_1: single('Pip', C1, R1, S1, MS), pip_1c: single('Pip', C1, R1, S1, CU), pip_1f: single('Pip', C1, F1, S1, MS, F1),
    // scene 2: Bolt
    bolt_est: lock({pos: [4.5, 1.9, -8.5], look: [17, 1.6, 7], fov: 44}),
    bolt_grp: two('Jett', 'Brick', C2, S2, {ang: 50, fov: 42, pad: 0.7}), // swung round toward the open side, 7.5 m back: straight-on it needed 12+ m and sat inside Bolt's bunker
    jett_2: single('Jett', C2, Z2, S2, MS), jett_2c: single('Jett', C2, Z2, S2, CU),
    // zane_2c is checked against the way his body faces (FT2): his head can't turn far enough to show the visor to a camera behind his shoulder
    zane_2: single('Zane', C2, J2, S2, MS), zane_2c: single('Zane', C2, J2, S2, CU, FT2), zane_2b: single('Zane', C2, B2, S2, MS, B2),
    zane_o: ots('Zane', 'Jett', C2, S2, OT2), jett_o: ots('Jett', 'Zane', C2, S2, OT2),
    brick_2: single('Brick', C2, Z2, S2, MS), brick_2c: single('Brick', C2, Z2, S2, CU),
    // scene 3: Pip and Brick at the rock
    rock_pov: lock({pos: [-0.75, gy([-0.75, null, 5.15]) + 1.42, 5.15], look: [P3[0], gy(P3) + 1.35, P3[2]], fov: 24, focus: 2.2}), // the rock's point of view
    rock3_w: two('Pip', 'Brick', C3, S3, {ang: 8, fov: 30, pad: 2.2, drop: 0.2}),
    rock3_two: two('Pip', 'Brick', C3, S3, {ang: 15, fov: 20, pad: 0.7}),
    pip_3: single('Pip', C3, B3, S3, MS), pip_3c: single('Pip', C3, B3, S3, CU),
    brick_3: single('Brick', C3, P3, S3, MS), brick_3c: single('Brick', C3, P3, S3, CU),
    pip_o3: ots('Pip', 'Brick', C3, S3), brick_o3: ots('Brick', 'Pip', C3, S3),
    // scene 4: the standoff and the contest
    rock_w: lock({pos: [-1.2, 3.8, 27.5], look: [0, 1.4, 9.0], fov: 40}),
    knack_g: lock({pos: [3.4, 1.6, 18.4], look: [-3.2, 1.05, 9.4], fov: 24, focus: 11}),
    bolt_g: lock({pos: [-3.4, 1.6, 18.4], look: [3.2, 1.05, 9.4], fov: 24, focus: 11}),
    ryze_4: single('Ryze', C4, sp.Zane, S4, MS), ryze_4p: single('Ryze', C4, sp.Pip, S4, MS, sp.Zane),
    pip_4: single('Pip', C4, sp.Brick, S4, MS, sp.Brick), pip_4c: single('Pip', C4c, toward(P3, 95), S4, {...MS, ang: 0}, MID),
    zane_4: single('Zane', C4, sp.Ryze, S4, MS), zane_4b: single('Zane', C4, sp.Brick, S4, MS, sp.Ryze),
    brick_4: single('Brick', C4, sp.Zane, S4, MS, sp.Pip), brick_4c: single('Brick', C4c, toward(B3, 85), S4, {...MS, ang: 0}, MID),
    fitz_4: single('Fitz', C4, sp.Ryze, S4, MS, sp.Jett), fitz_4c: single('Fitz', C4c, RC, S4, CU, sp.Jett),
    jett_4: single('Jett', C4, sp.Fitz, S4, MS), jett_4c: single('Jett', C4c, ZC, S4, MS, sp.Fitz),
    rz_two: two('Ryze', 'Zane', C4c, S4, {ang: 0, fov: 15, pad: 0.55, drop: 0.3}),
    rz_wide: two('Ryze', 'Zane', C4c, S4, {ang: 0, fov: 22, pad: 2.9, drop: 0.45}),
    zane_oc: ots('Zane', 'Ryze', C4c, S4, OTC), ryze_oc: ots('Ryze', 'Zane', C4c, S4, OTC),
    fitz_end: single('Fitz', C4c, KNACK, S4, CU, KNACK, 70),
    end_hold: {pos: [-0.6, 2.6, 25], pos2: [-0.6, 8, 33], look: [-0.6, 1.2, 8.8], look2: [-0.6, 2.2, 4], fov: 46, push: 0, locked: true},
  },
  beats: [],
};
// a line beat: tight gaps, so lines come right on top of each other (STYLE.md, Pace)
const Ln = (line, shot, stage, x = {}) => ({shot, stage, line, pre: 0.08, post: 0.14, ...x});
const hold = (shot, stage, dur, x = {}) => ({shot, stage, dur, ...x}); // a reaction shot: a beat on whoever just heard it
ep.beats = [
  // scene 1: the roof
  {tag: 's1', shot: 'roof_est', stage: 'roof', dur: 1.6, acts: {Fitz: {look: LADDER}}},
  Ln('f1', 'fitz_1l', 'roof', {acts: {Fitz: {look: LADDER}}}),
  Ln('r1', 'ryze_1', 'roof', {acts: {Ryze: {look: 'Fitz'}}}),
  Ln('f2', 'fitz_1', 'roof'),
  Ln('r2', 'ryze_1c', 'roof', {acts: {Ryze: {look: 'Fitz'}}}),
  Ln('f3', 'fitz_1c', 'roof', {pre: 0.35, post: 0.3}),               // "...Okay." He lets it go. For now.
  Ln('r3', 'roof_3', 'roof'),
  Ln('f4', 'fitz_1', 'roof'),
  Ln('r4', 'ryze_1c', 'roof'),
  Ln('p1', 'pip_1', 'roof'),
  hold('fitz_1p', 'roof', 0.5, {acts: {Fitz: {look: 'Pip'}}}),
  Ln('f5', 'fitz_1p', 'roof', {pre: 0, acts: {Fitz: {look: 'Pip'}}}),
  Ln('p2', 'pip_1f', 'roof', {acts: {Pip: {look: 'Fitz'}}}),
  Ln('f6', 'fitz_1p', 'roof', {acts: {Fitz: {look: 'Pip'}}}),
  Ln('p3', 'pip_1f', 'roof', {acts: {Pip: {look: 'Fitz'}}}),
  hold('ryze_1', 'roof', 0.6, {acts: {Ryze: {look: 'Pip'}}}),        // Ryze, thinking
  Ln('r5', 'ryze_o', 'roof', {pre: 0, acts: {Ryze: {look: 'Pip'}}}),
  Ln('p4', 'pip_o', 'roof', {acts: {Pip: {look: 'Ryze'}}}),
  Ln('r6', 'ryze_o', 'roof', {acts: {Ryze: {look: 'Pip'}}}),
  Ln('p5', 'pip_o', 'roof', {acts: {Pip: {look: 'Ryze'}}}),
  Ln('r7', 'ryze_1c', 'roof'),
  Ln('f7', 'fitz_1', 'roof'),
  Ln('r8', 'ryze_1', 'roof', {acts: {Ryze: {look: 'Pip'}}}),
  Ln('p6', 'pip_1c', 'roof', {acts: {Pip: {look: 'Ryze'}}}),
  Ln('f8', 'fitz_1', 'roof'),
  Ln('r9', 'roof_3', 'roof', {post: 0.45, acts: {Ryze: {look: 'Fitz'}}}),
  // scene 2: Bolt
  {tag: 's2', shot: 'bolt_est', stage: 'bolt', dur: 1.4},
  Ln('j1', 'bolt_grp', 'bolt', {acts: {Jett: {look: [[0, RIDGE], [1.0, 'Zane']]}}}),
  Ln('z1', 'zane_o', 'bolt', {acts: {Zane: {look: 'Jett'}}}),
  Ln('j2', 'jett_o', 'bolt', {acts: {Jett: {look: 'Zane'}}}),
  Ln('z2', 'zane_o', 'bolt', {acts: {Zane: {look: 'Jett'}}}),
  Ln('j3', 'jett_2c', 'bolt', {pre: 0.2, acts: {Jett: {look: 'Zane'}}}),
  Ln('b1', 'brick_2', 'bolt'),
  hold('zane_2b', 'bolt', 0.5, {acts: {Zane: {look: 'Brick'}}}),
  Ln('z3', 'zane_2c', 'bolt', {pre: 0}),
  Ln('b2', 'brick_2', 'bolt'),
  Ln('z4', 'zane_2b', 'bolt', {acts: {Zane: {look: 'Brick'}}}),
  Ln('j4', 'jett_2', 'bolt'),
  Ln('z5', 'zane_2c', 'bolt', {acts: {Zane: {look: 'Jett'}}}),
  Ln('j5', 'jett_o', 'bolt', {acts: {Jett: {look: 'Zane'}}}),
  Ln('z6', 'zane_2c', 'bolt', {acts: {Zane: {look: 'Jett'}}}),
  Ln('j6', 'jett_o', 'bolt', {acts: {Jett: {look: 'Zane'}}}),
  Ln('z7', 'zane_o', 'bolt', {acts: {Zane: {look: 'Jett'}}}),
  Ln('b3', 'brick_2', 'bolt'),
  hold('zane_2b', 'bolt', 0.5, {acts: {Zane: {look: 'Brick'}}}),
  Ln('z8', 'zane_2b', 'bolt', {pre: 0, acts: {Zane: {look: 'Brick'}}}),
  Ln('b4', 'brick_2c', 'bolt'),
  Ln('z9', 'zane_2b', 'bolt', {acts: {Zane: {look: 'Brick'}}}),
  Ln('b5', 'brick_2c', 'bolt'),
  Ln('z10', 'bolt_grp', 'bolt', {post: 0.45, acts: {Zane: {look: 'Brick'}}}),
  // scene 3: the rock
  {tag: 's3', ...Ln('p7', 'rock_pov', 'pipRock', {pre: 0.5})},
  hold('rock3_w', 'pipIn', 1.0),
  Ln('b6', 'rock3_w', 'pipIn', {pre: 0}),
  Ln('p8', 'pip_3', 'rock3'),
  Ln('b7', 'brick_3', 'rock3'),
  Ln('p9', 'pip_o3', 'rock3'),
  Ln('b8', 'brick_o3', 'rock3'),
  Ln('p10', 'pip_o3', 'rock3'),
  Ln('b9', 'brick_o3', 'rock3'),
  Ln('p11', 'pip_3c', 'rock3', {pre: 0.3}),                           // "...That's so sad."
  Ln('b10', 'rock3_two', 'rock3face', {post: 0.7}),                    // "Yeah." Both look at the rock.
  Ln('p12', 'pip_3', 'rock3', {acts: {Pip: {look: [[0, 'Brick'], [1.0, hd(PEB, -1.5)]]}}}),
  Ln('b11', 'brick_3', 'rock3', {acts: {Brick: {look: hd(PEB, -1.5)}}}),
  Ln('p13', 'pip_o3', 'rock3'),
  Ln('b12', 'brick_o3', 'rock3'),
  Ln('p14', 'pip_3c', 'rock3', {post: 0.4, acts: {Pip: {look: hd(PEB, -1.5)}}}), // "Oh no."
  Ln('b13', 'brick_3', 'rock3'),
  Ln('p15', 'pip_o3', 'rock3'),
  Ln('b14', 'brick_o3', 'rock3'),
  Ln('p16', 'pip_o3', 'rock3'),
  Ln('b15', 'brick_3', 'rock3'),
  Ln('p17', 'rock3_two', 'rock3'),
  Ln('b16', 'brick_o3', 'rock3'),
  Ln('p18', 'pip_o3', 'rock3'),
  Ln('b17', 'brick_3c', 'rock3'),
  hold('pip_3', 'rock3', 0.5),
  Ln('p19', 'rock3_w', 'rock3', {pre: 0, post: 0.5}),
  // scene 4: the standoff
  {tag: 's4', ...hold('rock_w', 'rock_in', 2.2)},
  Ln('r10', 'rock_w', 'rock_in', {pre: 0}),
  Ln('p20', 'pip_4', 'rock'),
  Ln('z11', 'zane_4b', 'rock', {acts: {Zane: {look: 'Brick'}}}),
  Ln('b18', 'brick_4', 'rock', {acts: {Brick: {look: 'Zane'}}}),
  Ln('z12', 'zane_4b', 'rock', {acts: {Zane: {look: 'Brick'}}}),
  Ln('b19', 'brick_4', 'rock', {acts: {Brick: {look: 'Zane'}}}),
  Ln('r11', 'ryze_4', 'rock'),
  Ln('z13', 'zane_4', 'rock'),
  Ln('r12', 'ryze_4', 'rock'),
  Ln('z14', 'zane_4', 'rock'),
  Ln('f9', 'knack_g', 'rock'),
  Ln('r13', 'ryze_4', 'rock'),
  Ln('z15', 'zane_4', 'rock'),
  Ln('f10', 'fitz_4', 'rock', {acts: {Fitz: {look: 'Zane'}}}),
  Ln('j7', 'jett_4', 'rock'),
  Ln('f11', 'fitz_4', 'rock', {acts: {Fitz: {look: 'Jett'}}}),
  Ln('j8', 'jett_4', 'rock', {acts: {Jett: {look: 'Fitz'}}}),
  // the contest: Ryze and Zane step up, visor to visor
  {tag: 's4c', ...Ln('p21', 'rz_wide', 'stepUp', {pre: 1.5})}, // they walk to the middle; Pip's line lands as they square up
  Ln('b20', 'brick_4c', 'contest', {acts: {Brick: {look: hd(ZC)}}}),
  hold('rz_two', 'contest', 1.2),
  Ln('z16', 'rz_two', 'contest', {pre: 0}),
  Ln('r14', 'ryze_oc', 'contest'),
  Ln('z17', 'zane_oc', 'contest'),
  Ln('j9', 'jett_4c', 'contest', {acts: {Jett: {look: hd(ZC)}}}),
  Ln('z18', 'zane_oc', 'contest', {acts: {Zane: {look: [[0, hd(RC)], [1.3, 'Pip']]}}}),
  Ln('p22', 'pip_4c', 'contest', {pre: 0.3, acts: {Pip: {look: [[0, FACE], [1.0, 'Zane']]}}}),
  Ln('r15', 'ryze_oc', 'contest', {acts: {Ryze: {look: FACE}}}),
  Ln('z19', 'zane_oc', 'contest', {acts: {Zane: {look: FACE}}}),
  Ln('b21', 'brick_4c', 'contest', {acts: {Brick: {look: 'Zane'}}}),
  Ln('j10', 'jett_4c', 'contest', {acts: {Jett: {look: FACE}}}),
  // Fitz's closing callback line is cut (Lucas, Dec 18): the episode ends on Jett's line and the pull-back
  {shot: 'end_hold', stage: 'contest', dur: 4.2, titleCard: true},
];
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett'}[b.line[0]];
ep.vcams = ep.cams;
// the 16:9 YouTube cut turns these shots sideways (fraction of the half-frame) so nobody is cut by the wider frame's edge
ep.lpan = {"fitz_1l": 0.18, "ryze_1": 0.02, "fitz_1": -0.22, "pip_1": 0.1, "fitz_1p": 0.16, "pip_1f": -0.08, "ryze_o": -0.26, "pip_o": 0.26, "zane_o": 0.04, "jett_o": -0.02, "jett_2c": 0.28, "brick_2": 0.38, "zane_2b": 0.38, "jett_2": -0.36, "brick_2c": -0.26, "pip_3": -0.26, "brick_3": 0.26, "pip_o3": 0.26, "brick_o3": -0.26, "zane_4b": -0.08, "jett_4": 0.24, "brick_4c": -0.3, "ryze_oc": 0.14, "zane_oc": -0.08, "pip_4c": -0.28};

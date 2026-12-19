// HOSTILE TERMS Season 2, Episode 3 "Flags" (Lucas's idea, Dec 16). The rock's name is a surprise for Lucas: keep it out of anything he reads. Both teams plant a flag on the big rock; the flags vanish whenever
// nobody's looking and each team blames the other. Brick finds both, side by side, way past the ridge, and felt like someone was watching.
// The last shot is the watcher's shadow: we never see him (Seven, watching for a while now). The flags are never seen moving: every
// disappearance happens across a cut or behind somebody's back.
// Camera rules (STYLE.md): every shot set by hand and locked, long lenses from about 5 m, camera at chest height, each scene keeps its line.
const PI = Math.PI, ROOF = 3.52;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const gy = p => p[1] ?? terrain(p[0], p[2]);
const hd = (p, dy = 0) => [p[0], gy(p) + 1.62 + dy, p[2]];
const hf = fov => Math.atan(Math.tan(fov * PI / 360) * 9 / 16); // half the frame's width, as an angle, in the tall 9:16 frame

// a camera dist away from p, swung ang degrees off the line p->q toward the open side S
function sgl(p, q, S, {dist, ang, fov, h, drop, pan = 0}) { // pan (m): the frame slides sideways, putting him that far right of centre (room for a flag in his right hand)
  const A = hd(p); let dx = q[0] - p[0], dz = q[2] - p[2]; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
  let px = -dz, pz = dx; if ((S[0] - p[0]) * px + (S[2] - p[2]) * pz < 0) { px = -px; pz = -pz; }
  const r = ang * PI / 180, cx = dx * Math.cos(r) + px * Math.sin(r), cz = dz * Math.cos(r) + pz * Math.sin(r);
  const rx = cz, rz = -cx; // the camera's right: the camera looks along -(cx, cz)
  return {pos: [A[0] + cx * dist - pan * rx, A[1] + h, A[2] + cz * dist - pan * rz], look: [A[0] - pan * rx, A[1] - drop, A[2] - pan * rz], fov, push: 0, focus: dist};
}
// a single: the first angle on the open side (never across the scene's line) where nobody stands in front of him,
// nobody is cut in half by the frame edge, and the camera sees his visor (within lim degrees of the way he faces F)
function single(name, cast, q, S, o, F = q, lim = 62) {
  const p = cast[name], fl = Math.hypot(F[0] - p[0], F[2] - p[2]), fx = (F[0] - p[0]) / fl, fz = (F[2] - p[2]) / fl, others = Object.entries(cast).filter(([k]) => k !== name).map(([, v]) => v);
  for (const ang of [o.ang, o.ang + 10, o.ang - 10, o.ang + 20, o.ang - 20, o.ang + 30, o.ang + 40, o.ang + 50, o.ang + 60, o.ang + 70].filter(a => a >= 0)) {
    const c = sgl(p, q, S, {...o, ang, pan: 0}), cp = c.pos; // the angle is chosen as if centred; a pan only slides the frame a few cm afterwards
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
    if (!bad && !sliced) return {...sgl(p, q, S, {...o, ang}), locked: true};
  }
  if (lim < 72) return single(name, cast, q, S, o, F, lim + 5);
  throw new Error('no clear single for ' + name + ' toward ' + JSON.stringify(q) + ' facing ' + JSON.stringify(F) + ' fov ' + o.fov);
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
const OT2 = {back: 2.0, side: 1.35}, OTC = {back: 1.6, side: 1.5, fov: 20}; // over-the-shoulder spacing tested in Ep 2: the near shoulder stays a soft edge, not half the frame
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

const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => (k => k * k * (3 - 2 * k))(clamp(x));
const aim = (pos, look, fov, x = {}) => lock({pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2]), ...x});
const mid = (a, b) => [(a[0] + b[0]) / 2, null, (a[2] + b[2]) / 2];
const top = (p, h = 2.0) => [p[0], gy(p) + h, p[2]]; // a point up a planted flag's pole
// the rock is at the origin: Knack's side is west (-x), Bolt's east (+x), the open sand south (+z), the ridge out to the south-east

// ---------- scenes 1 and 3: Knack's side of the rock (west). Cameras south-west ----------
const KF = [-4.9, null, -0.3];                 // the crack Ryze plants Knack's flag in, at the rock's foot
const R1 = [-7.0, null, 0.6], F1 = [-9.0, null, -0.8], P1 = [-8.8, null, 2.0], S1 = [-14, 0, 9];
const R1p = [-6.2, null, 0.45];                // Ryze after planting, beside his flag
const PL = [-3.6, 2.4, 2.5];                   // Pip up on the ledge against the rock ("get down off of him")
const P3 = [-8.7, null, 2.4];                  // Pip back on the ground, west of Ryze: Ryze faces him with his back to the rock
const kflag = {flag_k: {pos: KF, rot: 0.3}};
const C1 = {Ryze: R1, Fitz: F1, Pip: P1}, C1p = {Ryze: R1p, Fitz: F1, Pip: P1}, C3a = {Ryze: R1p, Fitz: F1, Pip: PL}, C3 = {Ryze: R1p, Fitz: F1, Pip: P3};
const TEAM1 = mid(F1, P1);
const k1 = {Ryze: {pos: R1, yaw: yawTo(R1, TEAM1), hold: 'flag_k', idleLook: 'speaker'}, Fitz: {pos: F1, yaw: yawTo(F1, R1), idleLook: 'speaker'}, Pip: {pos: P1, yaw: yawTo(P1, R1) - 0.45, idleLook: 'speaker'}}; // Pip's body opens a little toward the open side, so his single sees his face
const k1p = {props: kflag, Ryze: {pos: R1p, yaw: yawTo(R1p, TEAM1) + 0.5, idleLook: 'speaker'}, Fitz: {pos: F1, yaw: yawTo(F1, R1p), idleLook: 'speaker'}, Pip: {pos: P1, yaw: yawTo(P1, R1p) - 0.45, idleLook: 'speaker'}};
const k3a = {props: kflag, Ryze: {pos: R1p, yaw: yawTo(R1p, PL), look: 'Pip'}, Fitz: {pos: F1, yaw: yawTo(F1, PL), look: 'Pip'}, Pip: {pos: PL, yaw: yawTo(PL, R1p), look: hd(R1p)}}; // up on the ledge, turned to answer Ryze
const k3t = {props: kflag, Ryze: {pos: R1p, yaw: yawTo(R1p, P3), look: 'Pip'}, Fitz: {pos: F1, yaw: yawTo(F1, P3), look: 'Pip'}, Pip: {pos: P3, yaw: yawTo(P3, R1p), look: 'Ryze'}};
const backYaw = (a, b) => lt => a + (b - a) * ease((lt - 0.15) / 1.0);
const k3turn = {Ryze: {pos: R1p, yaw: backYaw(yawTo(R1p, P3), yawTo(R1p, KF) + 2 * PI * (yawTo(R1p, KF) < yawTo(R1p, P3) - PI ? 1 : 0)), look: lt => lt < 0.6 ? hd(P3) : top(KF, 1.4)},
  Fitz: k3t.Fitz, Pip: k3t.Pip}; // the flag is gone: no props
const k3 = {Ryze: {pos: R1p, yaw: yawTo(R1p, F1) + 0.5, idleLook: 'speaker'}, Fitz: {pos: F1, yaw: yawTo(F1, R1p), idleLook: 'speaker'}, Pip: {pos: P3, yaw: yawTo(P3, R1p) - 0.45, idleLook: 'speaker'}};

// ---------- scenes 2 and 4: Bolt's side (east). Cameras south-east ----------
const BF = [4.9, null, -0.6];
const Z2 = [8.0, null, -1.5], B2 = [6.2, null, 0.4], J2 = [9.2, null, 0.9], S2 = [14, 0, 9];
const lean = t => ({flag_b: {pos: BF, rot: -0.4, tilt: t}});
const C2 = {Zane: Z2, Brick: B2, Jett: J2}, TEAM2 = mid(Z2, J2);
const b2 = {Zane: {pos: Z2, yaw: yawTo(Z2, mid(B2, J2)), hold: 'flag_b', holdOut: 1, idleLook: 'speaker'}, Brick: {pos: B2, yaw: yawTo(B2, Z2), idleLook: 'speaker'}, Jett: {pos: J2, yaw: yawTo(J2, Z2), idleLook: 'speaker'}};
const b2p = {props: lean(0.16), Zane: {pos: Z2, yaw: yawTo(Z2, B2), idleLook: 'speaker'}, Brick: {pos: B2, yaw: yawTo(B2, BF), idleLook: 'speaker'}, Jett: {pos: J2, yaw: yawTo(J2, Z2), idleLook: 'speaker'}};
// the plant: it leans, and Brick reaches out and straightens it, very carefully (still a bit crooked after)
const tiltK = lt => 0.34 - 0.18 * ease((lt - 0.7) / 1.3);
const b2plant = {props: {flag_b: {pos: BF, rot: -0.4, tilt: tiltK}}, Zane: b2p.Zane, Jett: b2p.Jett,
  Brick: {pos: B2, yaw: yawTo(B2, BF), look: top(BF, 1.6), point: lt => ease((lt - 0.3) / 0.4) * (1 - ease((lt - 2.1) / 0.4)), pointAt: lt => { const t = tiltK(lt); return [BF[0] - Math.sin(t) * 1.2 * Math.cos(-0.4), gy(BF) + 1.2 * Math.cos(t), BF[2] + Math.sin(t) * 1.2 * Math.sin(-0.4)]; }}};
const Z4 = [7.0, null, -1.6], B4 = [9.2, null, -0.6], J4 = [9.6, null, -3.0], S4 = [13, 0, -10]; // up on the north side, clear of the tank; cameras north-east
const C4 = {Zane: Z4, Brick: B4, Jett: J4};
const b4 = {props: lean(0.16), Zane: {pos: Z4, yaw: yawTo(Z4, B4), idleLook: 'speaker'}, Brick: {pos: B4, yaw: yawTo(B4, Z4), idleLook: 'speaker'}, Jett: {pos: J4, yaw: yawTo(J4, Z4) - 0.6, hold: 'file', eat: 0.45, look: hd(J4, -0.9)}};
const zTurn = (() => { const a = yawTo(Z4, B4), b0 = yawTo(Z4, BF); const b = b0 - a > PI ? b0 - 2 * PI : b0 - a < -PI ? b0 + 2 * PI : b0; return backYaw(a, b); })();
const b4turn = {Zane: {pos: Z4, yaw: zTurn, look: lt => lt < 0.6 ? hd(B4) : top(BF, 1.4)}, Brick: b4.Brick, Jett: b4.Jett};
const b4g = {Zane: {pos: Z4, yaw: yawTo(Z4, BF), idleLook: 'speaker'}, Brick: {pos: B4, yaw: yawTo(B4, Z4), idleLook: 'speaker'}, Jett: {pos: J4, yaw: yawTo(J4, Z4), idleLook: 'speaker'}};

// ---------- scenes 5, 7 and 9: round the south side of the rock, face to face (Ep 2's tested standoff). Cameras south ----------
const S5 = [0, 0, 24];
const sp = {Pip: [-3.2, null, 7.7], Ryze: [-3.2, null, 9.4], Fitz: [-3.2, null, 11.1], Brick: [3.2, null, 7.7], Zane: [3.2, null, 9.4], Jett: [3.2, null, 11.1]};
const face = n => sp[n][0] < 0 ? PI / 2 + (n === 'Pip' ? -0.15 : n === 'Fitz' ? 0.15 : 0) : -PI / 2 + (n === 'Brick' ? 0.15 : n === 'Jett' ? -0.15 : 0);
const row = Object.fromEntries(Object.entries(sp).map(([n, p]) => [n, {pos: p, yaw: face(n), idleLook: 'speaker'}]));
// both teams come round the rock at the same moment (Knack from the west, Bolt from the east) and stop dead
const into = {Pip: walker([[-8.6, null, 4.8], sp.Pip], 1.45), Ryze: walker([[-8.9, null, 6.6], sp.Ryze], 1.45), Fitz: walker([[-9.4, null, 8.6], sp.Fitz], 1.45),
  Brick: walker([[8.6, null, 4.8], sp.Brick], 1.45), Zane: walker([[8.9, null, 6.6], sp.Zane], 1.45), Jett: walker([[9.4, null, 8.6], sp.Jett], 1.45)};
const meet = Object.fromEntries(Object.keys(sp).map(n => [n, walking(into[n], 's5', {look: sp[n][0] < 0 ? 'Zane' : 'Ryze'})]));
const RC = [-0.37, null, 9.4], ZC = [0.37, null, 9.4];
const nose = {...row, Ryze: {pos: RC, yaw: PI / 2, look: hd(ZC)}, Zane: {pos: ZC, yaw: -PI / 2, look: hd(RC)}};
const C5 = sp, C7 = {...sp, Ryze: RC, Zane: ZC};
const SE = [26, 1.4, 17.5];                     // out past the ridge
const brickOut = walker([sp.Brick, [7.4, null, 10.2], [13.5, null, 12.6]], 1.4);
const leaving = {...nose, Brick: walking(brickOut, 'bOut', {look: SE})};
const noBrick = Object.fromEntries(Object.entries(nose).filter(([n]) => n !== 'Brick').map(([n, s]) => [n, {...s, look: SE, slowLook: true}]));
// scene 9: Brick comes back with both flags
const brickBack = walker([[13.5, null, 12.6], [7.4, null, 10.2], sp.Brick], 1.3);
const back = {...Object.fromEntries(Object.entries(row).filter(([n]) => n !== 'Brick').map(([n, s]) => [n, {...s, look: 'Brick'}])), Brick: walking(brickBack, 's9', {hold: 'flags', look: 'Zane'})};
const row9 = {...row, Brick: {...row.Brick, hold: 'flags'}};
// they grab their own flags back off him and stomp off home, still yelling; Brick is left standing there
const stomp = {Ryze: walker([sp.Ryze, [-9, null, 9.6], [-16, null, 9]], 1.55), Pip: walker([sp.Pip, [-8, null, 8.2], [-15, null, 7.6]], 1.5), Fitz: walker([sp.Fitz, [-9.5, null, 11.4], [-16, null, 11]], 1.5),
  Zane: walker([sp.Zane, [9, null, 9.6], [16, null, 9]], 1.55), Jett: walker([sp.Jett, [9.5, null, 11.4], [16, null, 11]], 1.5)};
const home = {...Object.fromEntries(Object.entries(stomp).map(([n, w]) => [n, walking(w, 'stomp', {hold: n === 'Ryze' ? 'flag_k' : n === 'Zane' ? 'flag_b' : undefined, look: n === 'Ryze' ? [6, 1.6, 9.4] : n === 'Zane' ? [-6, 1.6, 9.4] : undefined})])),
  Brick: {pos: sp.Brick, yaw: face('Brick'), look: lt => lt < 2.2 ? 'Zane' : SE, slowLook: true}};
const alone = {Brick: {pos: sp.Brick, yaw: yawTo(sp.Brick, SE) - 0.5, look: SE, slowLook: true}};

// ---------- scene 6: guard duty. Spare flags on the rock's two shoulders; the guards face their flags (and each other). Cameras south ----------
const KF6 = [-1.2, null, 5.4], BF6 = [1.2, null, 5.4], P6 = [-3.0, null, 5.9], B6 = [3.0, null, 5.9], R6 = [-4.4, null, 7.8], Z6 = [4.4, null, 7.8];
const LR = [0.2, null, 9.6];                   // the little rock: a good one
const flags6 = {flag_k: {pos: KF6, rot: 0.4, tilt: 0.05}, flag_b: {pos: BF6, rot: -0.4, tilt: -0.07}, pebble: {pos: LR, rot: 0.7}};
const C6 = {Pip: P6, Brick: B6, Ryze: R6, Zane: Z6}, C6g = {Pip: P6, Brick: B6};
const guard = {props: flags6, Pip: {pos: P6, yaw: yawTo(P6, KF6), look: top(KF6, 1.7)}, Brick: {pos: B6, yaw: yawTo(B6, BF6), look: top(BF6, 1.7)},
  Ryze: {pos: R6, yaw: yawTo(R6, P6), look: 'Pip'}, Zane: {pos: Z6, yaw: yawTo(Z6, B6), look: 'Brick'}};
const rOff = walker([R6, [-9, null, 9.5], [-16, null, 9.5]], 1.4), zOff = walker([Z6, [9, null, 9.5], [16, null, 9.5]], 1.4);
const guardGo = {...guard, Ryze: walking(rOff, 'g6'), Zane: walking(zOff, 'g6')};
const stare = {props: flags6, Pip: {pos: P6, yaw: yawTo(P6, KF6), look: top(KF6, 1.7), idleLook: 'speaker'}, Brick: {pos: B6, yaw: yawTo(B6, BF6), look: top(BF6, 1.7)}};
const talk6 = {props: flags6, Pip: {pos: P6, yaw: yawTo(P6, KF6) + 0.25, idleLook: 'speaker'}, Brick: {pos: B6, yaw: yawTo(B6, BF6) - 0.25, idleLook: 'speaker'}};
const pointRock = {...talk6, Brick: {...talk6.Brick, look: hd(LR, -1.5), point: lt => ease((lt - 0.4) / 0.35), pointAt: [LR[0], gy(LR) + 0.2, LR[2]]}};
const lookRock = {...talk6, Pip: {...talk6.Pip, yaw: yawTo(P6, LR) - 0.3, look: [LR[0], gy(LR) + 0.1, LR[2]]}, Brick: {...talk6.Brick, yaw: yawTo(B6, LR) + 0.3, look: [LR[0], gy(LR) + 0.1, LR[2]]}};
const gone6 = {props: {pebble: {pos: LR, rot: 0.7}}, Pip: {pos: P6, yaw: yawTo(P6, KF6), look: top(KF6, 1.2)}, Brick: {pos: B6, yaw: yawTo(B6, BF6), look: top(BF6, 1.2)}};
const gone6t = {props: {pebble: {pos: LR, rot: 0.7}}, Pip: {...talk6.Pip}, Brick: {...talk6.Brick}};

// ---------- scene 8: past the ridge. Both flags standing side by side, perfectly straight ----------
const FF = [33.4, null, 20.2], FF2 = [33.95, null, 20.05], BS = [32.5, null, 21.0];
const farFlags = {flag_k: {pos: FF, rot: 0.9}, flag_b: {pos: FF2, rot: 0.9}};
const bWalk8 = walker([[22.5, null, 15.6], [28.5, null, 18.4], BS], 1.25);
const ridge = {props: farFlags, Brick: walking(bWalk8, 's8', {look: lt => lt < 3 ? [33.7, 1.5, 20.1] : [33.7, 1.4, 20.1]})};
const looks = {props: farFlags, Brick: {pos: BS, yaw: yawTo(BS, FF), look: lt => lt < 0.9 ? [33.7, 1.4, 20.1] : lt < 1.9 ? [40, 1.7, 27] : lt < 2.9 ? [38, 1.7, 13] : [33.7, 1.2, 20.1], slowLook: true}};
const carry8 = walker([BS, [28.5, null, 18.4], [22.5, null, 15.6]], 1.3);
const takes = {Brick: walking(carry8, 'carry', {hold: 'flags', look: [8, 1.6, 10]})};

// ---------- scene 10: the ridge. Somebody standing very still past the crest: we only ever see his shadow ----------
const W = [37.6, null, 22.2];                  // he stands here; the low sun (from the east-north-east) lays his shadow out toward the south-west
const watch = {Fitz: {pos: W, yaw: yawTo(W, [0, 0, 9]), look: [3, 1.6, 9], ghost: 1}}; // a stand-in body that casts a shadow and nothing else

const ep = module.exports = {
  id: 's2e3', file: 'Hostile Terms - S2 Ep 3 - Flags', out: 's2e3', keepOpen: true, voiceDir: 'voices_s2e3/lines', lockCams: true, checkCams: true, filmQ: '&wsmooth=12&nofan=1&nospike=1&armcap=55&cull=1&armbits=1&hipfix=1&reaw=1', /* rigid armour plates (as in both shorts): Zane's shoulder armour tore in the flag-holding close-ups (Dec 18) */
  speakers: {},
  title: {sub: 'Season 2'},
  stages: {k1, k1p, k3a, k3t, k3turn, k3, b2, b2plant, b2p, b4, b4turn, b4g, meet, row, nose, leaving, noBrick, back, row9, home, alone, guard, guardGo, stare, talk6, pointRock, lookRock, gone6, gone6t, ridge, looks, takes, watch},
  cams: {
    // scene 1: Knack's side. The rock behind them, every camera south-west of the group
    k_est: aim([-15.5, 2.3, 9.2], [-6.6, 1.5, 0.4], 34),
    k_two: aim([-11.2, 1.35, 8.3], [-8.25, 1.2, 0.5], 40),             // all three, from inside the sandbags (the old spot sat behind the concrete barrier)
    ryze_1: single('Ryze', C1, TEAM1, S1, {...MS, ang: 40, pan: 0.14}), ryze_1c: single('Ryze', C1, TEAM1, S1, {...CU, ang: 40}), // swung round so the flagpole in his hand clears his visor
    fitz_1: single('Fitz', C1, R1, S1, MS), fitz_1c: single('Fitz', C1, R1, S1, CU),
    pip_1: lock(sgl(P1, R1, S1, {...MS, ang: 62})), pip_1c: lock(sgl(P1, R1, S1, {...CU, ang: 62})), // swung well round: straight on sits inside the ledge
    pip_fe: ots('Pip', 'Fitz', C1, [-3, 0, -6], OT2), pip_fw: ots('Pip', 'Fitz', C1p, S1, OT2), // over Fitz's shoulder, each on the side Fitz's own shot was taken from
    k_plant: aim([-10.3, 1.55, 4.9], [-5.5, 1.45, 0.1], 26),             // Ryze beside his flag, the rock behind
    ryze_p: single('Ryze', C1p, TEAM1, S1, MS),
    pip_p: lock(sgl(P1, R1p, S1, {...MS, ang: 62})), fitz_p: single('Fitz', C1p, P1, S1, MS, P1), pip_pc: lock(sgl(P1, R1p, S1, {...CU, ang: 62})),
    // scene 3: Pip up on the ledge against the rock, then down; Ryze turns his back on the flag to deal with him
    k3_wide: aim([-14.6, 2.0, 11.9], [-5.1, 2.2, 1.7], 32),                // Ryze below, Pip up on the ledge; Fitz out of frame
    ryze_3: single('Ryze', C3a, PL, S1, MS), ryze_3c: single('Ryze', C3a, PL, S1, CU),
    pip_l: aim([-8.8, 2.5, 2.65], hd(PL, -0.25), 16),                        // looking up at him on the ledge, his face to Ryze
    k3_two: two('Ryze', 'Pip', C3, S1, {ang: 20, fov: 22, pad: 0.9}),
    k3_back: aim([-10.3, 1.55, 4.9], [-5.5, 1.65, 0.1], 28),             // the planting shot's own angle, so the empty crack reads: Ryze turns, the flag is gone
    ryze_k: single('Ryze', C3, F1, S1, MS, F1), ryze_kc: single('Ryze', C3, F1, S1, CU, F1),
    fitz_k: single('Fitz', C3, R1p, S1, MS), fitz_kc: single('Fitz', C3, R1p, S1, CU),
    pip_k: lock(sgl(P3, R1p, S1, {...MS, ang: 62})), ryze_ko: ots('Ryze', 'Fitz', C3, S1), fitz_ko: ots('Fitz', 'Ryze', C3, S1),
    // scene 2: Bolt's side. Every camera south-east
    b_est: aim([19.5, 2.5, -4.6], [7.8, 1.5, 0.3], 38),                    // from up the line, clear of the tank
    b_grp: two('Zane', 'Jett', C2, S2, {ang: 20, fov: 26, pad: 1.4}),
    zane_2: single('Zane', C2, B2, S2, {...MS, ang: 40}), zane_2c: single('Zane', C2, B2, S2, {...CU, ang: 40}), zane_2j: lock(sgl(Z2, J2, S2, {...MS, ang: 55})),                       // zane_2/2c swung round so the flagpole in his hand clears his chest and visor (Dec 18); zane_2j swung clear of the tank's fender
    jett_2: single('Jett', C2, Z2, S2, MS), jett_2c: single('Jett', C2, Z2, S2, CU),
    brick_2: single('Brick', C2, Z2, S2, MS), brick_2c: single('Brick', C2, Z2, S2, CU),
    jett_o2: ots('Jett', 'Zane', C2, S2, OT2),
    b_plant: aim([6.3, 1.7, -8.0], [5.5, 1.35, -0.1], 30),                 // from the north: Brick's face and the flag he's straightening
    // scene 4
    b4_two: two('Zane', 'Brick', C4, S4, {ang: 20, fov: 30, pad: 0.9}),
    zane_4: single('Zane', C4, B4, S4, MS), brick_4: single('Brick', C4, Z4, S4, MS), jett_4: lock(sgl(J4, Z4, S4, {...MS, ang: 60})),
    b4_back: aim([11.4, 1.6, -7.6], [5.95, 1.6, -1.1], 26),              // Zane full length, turning round, and the empty spot where Bolt's flag stood
    zane_4b: single('Zane', C4, BF, S4, CU, BF), jett_4b: lock(sgl(J4, Z4, S4, {...MS, ang: 60})),
    // scene 5: the meeting round the side of the rock
    rock_w: aim([0, 3.6, 31], [0, 1.4, 8.5], 40),                           // far enough back that both teams walk into frame
    knack_g: aim([3.4, 1.6, 18.4], [-3.2, 1.05, 9.4], 24), bolt_g: aim([-3.4, 1.6, 18.4], [3.2, 1.05, 9.4], 24),
    ryze_5: single('Ryze', C5, sp.Zane, S5, MS), ryze_5c: single('Ryze', C5, sp.Zane, S5, CU),
    zane_5: single('Zane', C5, sp.Ryze, S5, MS), zane_5c: single('Zane', C5, sp.Ryze, S5, CU),
    fitz_5: single('Fitz', C5, sp.Ryze, S5, MS, sp.Jett), jett_5: single('Jett', C5, sp.Fitz, S5, MS),
    pip_5: single('Pip', C5, sp.Ryze, S5, MS, sp.Brick), pip_5c: single('Pip', C5, sp.Fitz, S5, CU, sp.Fitz),
    brick_5: single('Brick', C5, sp.Zane, S5, MS, sp.Pip),
    rz_two5: two('Ryze', 'Zane', C5, S5, {ang: 0, fov: 30, pad: 0.8, drop: 0.5, h: 0.9}), // raised so the dune doesn't hide them
    // the four "Shut up, Fitz"s: each one turns on him in his own single
    ryze_f: single('Ryze', C5, sp.Fitz, S5, MS, sp.Fitz), zane_f: single('Zane', C5, sp.Fitz, S5, MS, sp.Fitz),
    jett_f: single('Jett', C5, sp.Fitz, S5, MS, sp.Fitz), brick_f: single('Brick', C5, sp.Fitz, S5, MS, sp.Fitz),
    fitz_5c: single('Fitz', C5, sp.Ryze, S5, CU, sp.Jett),
    // scene 6: guard duty
    g_est: aim([0, 3.2, 26.5], [0, 1.5, 6.0], 36),
    g_two: aim([-15.5, 1.5, 11.0], [0.4, 1.35, 5.6], 17),               // down the guard line from the west: Pip near, both flags, Brick facing us (a flat two-shot left them tiny at the edges)
    ryze_6: single('Ryze', C6, P6, S5, MS), zane_6: single('Zane', C6, B6, S5, MS),
    pip_6: single('Pip', C6g, KF6, S5, MS, KF6), pip_6c: single('Pip', C6g, KF6, S5, CU, KF6),
    brick_6: single('Brick', C6g, BF6, S5, MS, BF6), brick_6c: single('Brick', C6g, BF6, S5, CU, BF6),
    pip_6b: single('Pip', C6g, B6, S5, MS), brick_6p: single('Brick', C6g, P6, S5, MS),
    little: aim([0.2, 0.75, 8.0], [LR[0], gy(LR) + 0.12, LR[2]], 14),    // the little rock, from where they stand
    // scene 7: round two
    rz_two: two('Ryze', 'Zane', C7, S5, {ang: 0, fov: 15, pad: 0.55, drop: 0.3}),
    rz_wide: two('Ryze', 'Zane', C7, S5, {ang: 0, fov: 22, pad: 2.9, drop: 0.45}),
    zane_oc: ots('Zane', 'Ryze', C7, S5, OTC), ryze_oc: ots('Ryze', 'Zane', C7, S5, OTC),
    pip_7: single('Pip', C7, RC, S5, MS, sp.Brick), jett_7: single('Jett', C7, ZC, S5, MS, sp.Fitz), jett_7c: single('Jett', C7, ZC, S5, CU, sp.Fitz),
    brick_7: single('Brick', C7, ZC, S5, MS, sp.Pip),
    out_w: aim([1.0, 2.3, 5.6], [13.5, 1.0, 12.6], 30),                    // from behind the group: Brick walking away toward the ridge
    // scene 8: past the ridge
    r_far: aim([16.8, 1.7, 10.6], [31.0, 0.9, 19.4], 18),               // Brick small, walking into the empty sand; the two poles far off
    r_flags: aim([36.9, 1.25, 18.5], [33.0, 1.3, 20.7], 26),             // the two flags side by side in front, Brick walking up behind them
    r_brick: aim([35.6, 1.45, 23.6], hd(BS, -0.3), 20),                  // Brick, looking round
    // scene 9: the rock
    back_w: aim([1.0, 2.1, 5.6], [10, 1.2, 11.4], 30),                      // the same spot: Brick coming back across the sand
    brick_9: single('Brick', C5, sp.Zane, S5, MS, sp.Ryze), brick_9c: single('Brick', C5, sp.Zane, S5, CU, sp.Ryze),
    ryze_9: single('Ryze', C5, sp.Brick, S5, MS, sp.Brick), zane_9: single('Zane', C5, sp.Brick, S5, MS, sp.Brick),
    fitz_9: single('Fitz', C5, sp.Brick, S5, MS, sp.Brick), jett_9: single('Jett', C5, sp.Brick, S5, MS, sp.Brick), jett_9c: single('Jett', C5, sp.Brick, S5, CU, sp.Brick),
    pip_9: single('Pip', C5, sp.Ryze, S5, MS, sp.Brick),
    home_w: aim([1.0, 3.0, 25.0], [1.6, 1.3, 8.6], 38),                      // Brick stays in frame, left standing in the middle
    brick_end: aim([7.9, 1.6, 13.3], hd(sp.Brick, -0.2), 16),
    // scene 10: the shadow. Low, behind the head end of the shadow, tilted down so his feet stay above the frame
    shadow: aim([30.6, gy([30.6, null, 25.56]) + 1.3, 25.56], [34.78, gy([34.78, null, 24.18]), 24.18], 30), // clear of the boulders at his back
  },
  beats: [],
};
const Ln = (line, shot, stage, x = {}) => ({shot, stage, line, pre: 0.08, post: 0.14, ...x});
const hold = (shot, stage, dur, x = {}) => ({shot, stage, dur, ...x});
ep.beats = [
  // scene 1: Knack plants history
  {tag: 's1', shot: 'k_est', stage: 'k1', dur: 1.6},
  Ln('r1', 'ryze_1', 'k1'),
  Ln('f1', 'fitz_1', 'k1'),
  Ln('r2', 'ryze_1c', 'k1', {acts: {Ryze: {look: 'Fitz'}}}),
  Ln('p1', 'pip_1', 'k1'),
  Ln('r3', 'ryze_1', 'k1', {acts: {Ryze: {look: 'Pip'}}}),
  Ln('f10', 'fitz_1', 'k1', {acts: {Fitz: {look: 'Pip'}}}),            // hearing the rock's name for the first time
  Ln('p18', 'pip_fe', 'k1', {acts: {Pip: {look: 'Fitz'}}}),
  hold('fitz_1c', 'k1', 0.7, {acts: {Fitz: {look: 'Pip'}}}),            // a beat on Fitz
  Ln('p2', 'pip_1c', 'k1', {pre: 0}),
  Ln('r4', 'k_two', 'k1'),
  Ln('f2', 'fitz_1', 'k1'),
  Ln('r5', 'ryze_1c', 'k1', {post: 0.3}),
  hold('k_plant', 'k1p', 1.2, {acts: {Ryze: {look: top(KF, 1.6)}, Fitz: {look: top(KF, 1.6)}, Pip: {look: top(KF, 1.6)}}}), // it stands
  Ln('r6', 'k_plant', 'k1p', {pre: 0, post: 0.4, acts: {Ryze: {look: top(KF, 1.6)}}}),
  Ln('p3', 'pip_pc', 'k1p', {acts: {Pip: {look: top(KF, 0.6)}}}),
  Ln('f3', 'fitz_p', 'k1p', {acts: {Fitz: {look: 'Pip'}}}),
  Ln('p4', 'pip_fw', 'k1p', {post: 0.45, acts: {Pip: {look: 'Fitz'}}}),
  // scene 2: Bolt plants the future
  {tag: 's2', shot: 'b_est', stage: 'b2', dur: 1.5},
  Ln('z1', 'zane_2', 'b2'),
  Ln('j1', 'jett_2c', 'b2'),
  Ln('z2', 'zane_2j', 'b2', {acts: {Zane: {look: 'Jett'}}}),
  Ln('j2', 'jett_o2', 'b2', {acts: {Jett: {look: 'Zane'}}}),
  Ln('z3', 'zane_2j', 'b2', {acts: {Zane: {look: 'Jett'}}}),
  Ln('j3', 'jett_o2', 'b2', {acts: {Jett: {look: 'Zane'}}}),
  hold('zane_2', 'b2', 0.4, {acts: {Zane: {look: 'Brick'}}}),
  Ln('z4', 'zane_2', 'b2', {pre: 0, acts: {Zane: {look: 'Brick'}}}),
  Ln('b1', 'brick_2', 'b2'),
  Ln('z5', 'zane_2c', 'b2', {post: 0.3, acts: {Zane: {look: 'Brick'}}}),
  {shot: 'b_plant', stage: 'b2plant', dur: 2.6},                        // it leans; Brick straightens it, very carefully
  Ln('b2', 'brick_2c', 'b2p', {acts: {Brick: {look: top(BF, 1.6)}}}),
  Ln('z6', 'zane_2', 'b2p', {acts: {Zane: {look: top(BF, 1.8)}}}),
  Ln('b3', 'b_plant', 'b2p', {post: 0.5, acts: {Brick: {look: top(BF, 1.6)}}}),
  // scene 3: Knack's side. Pip has climbed up on the rock
  {tag: 's3', shot: 'k3_wide', stage: 'k3a', dur: 1.3},
  Ln('r7', 'ryze_3', 'k3a'),
  Ln('p5', 'pip_l', 'k3a'),
  Ln('r8', 'ryze_3c', 'k3a', {post: 0.3}),
  hold('k3_two', 'k3t', 1.4),                                           // Pip down; Ryze's back to the rock. A beat.
  {shot: 'k3_back', stage: 'k3turn', dur: 1.9},                         // he turns back round. The crack is empty.
  Ln('r9', 'ryze_kc', 'k3', {pre: 0.4}),
  Ln('f4', 'fitz_k', 'k3', {acts: {Fitz: {look: 'Ryze'}}}),
  Ln('r10', 'ryze_kc', 'k3'),
  Ln('f5', 'fitz_ko', 'k3', {acts: {Fitz: {look: 'Ryze'}}}),
  Ln('r11', 'ryze_ko', 'k3', {acts: {Ryze: {look: 'Fitz'}}}),
  Ln('f6', 'fitz_kc', 'k3', {acts: {Fitz: {look: top(KF, 1.2)}}}),
  Ln('r12', 'ryze_ko', 'k3', {acts: {Ryze: {look: 'Fitz'}}}),
  Ln('p6', 'pip_k', 'k3', {acts: {Pip: {look: top(KF, 1.2)}}}),
  hold('ryze_k', 'k3', 0.6, {acts: {Ryze: {look: [24, 3, 0], slowLook: true}}}),
  Ln('r13', 'ryze_kc', 'k3', {pre: 0, post: 0.45, acts: {Ryze: {look: [24, 3, 0]}}}),
  // scene 4: Bolt's side. Zane has his back to the flag
  {tag: 's4', ...Ln('z7', 'b4_two', 'b4', {pre: 0.6})},
  Ln('b4', 'brick_4', 'b4'),
  Ln('z8', 'zane_4', 'b4', {post: 0.3}),
  {shot: 'b4_back', stage: 'b4turn', dur: 1.9},                         // he turns round. Gone.
  Ln('z9', 'zane_4b', 'b4g', {pre: 0.3, acts: {Zane: {look: top(BF, 1.2)}}}),
  Ln('j4', 'jett_4b', 'b4g', {acts: {Jett: {look: top(BF, 1.2)}}}),
  hold('zane_4b', 'b4g', 0.5, {acts: {Zane: {look: [-24, 3, 0], slowLook: true}}}),
  Ln('z10', 'zane_4b', 'b4g', {pre: 0, post: 0.45, acts: {Zane: {look: [-24, 3, 0]}}}),
  // scene 5: both teams round the side of the rock at the same moment
  {tag: 's5', ...hold('rock_w', 'meet', 4.4)},
  Ln('r14', 'ryze_5', 'row'),
  Ln('z11', 'zane_5', 'row'),
  Ln('r15', 'ryze_5c', 'row'),
  Ln('z12', 'zane_5', 'row'),
  Ln('r16', 'ryze_5', 'row'),
  Ln('z13', 'zane_5c', 'row'),
  Ln('r17', 'ryze_5c', 'row'),
  Ln('f7', 'fitz_5', 'row', {acts: {Fitz: {look: 'Ryze'}}}),
  Ln('z14', 'zane_5', 'row'),
  Ln('r18', 'ryze_5', 'row'),
  Ln('z15', 'zane_5c', 'row', {pre: 0.15}),
  Ln('r19', 'ryze_5c', 'row'),
  Ln('z16', 'zane_5', 'row'),
  Ln('r20', 'ryze_5', 'row'),
  hold('zane_5', 'row', 0.5),
  Ln('z17', 'zane_5', 'row', {pre: 0}),
  Ln('r21', 'ryze_5c', 'row'),
  Ln('j5', 'jett_5', 'row'),
  Ln('f8', 'fitz_5', 'row', {pre: 0.2, acts: {Fitz: {look: 'Zane'}}}),
  Ln('r22', 'ryze_f', 'row', {acts: {Ryze: {look: 'Fitz'}}}),
  Ln('z18', 'zane_f', 'row', {pre: 0.04, acts: {Zane: {look: 'Fitz'}}}),
  Ln('j6', 'jett_f', 'row', {pre: 0.04, acts: {Jett: {look: 'Fitz'}}}),
  Ln('b5', 'brick_f', 'row', {pre: 0.04, acts: {Brick: {look: 'Fitz'}}}),
  hold('fitz_5c', 'row', 0.6),
  Ln('p7', 'pip_5c', 'row', {pre: 0.1, post: 0.6, acts: {Pip: {look: 'Fitz'}}}),
  // scene 6: guard duty. Spare flags, one on each shoulder of the rock
  {tag: 's6', ...hold('g_est', 'guard', 1.4)},
  Ln('r23', 'ryze_6', 'guard', {pre: 0}),
  Ln('p8', 'pip_6', 'guard'),
  Ln('z19', 'zane_6', 'guard'),
  Ln('b6', 'brick_6', 'guard', {acts: {Brick: {look: 'Zane'}}}),
  Ln('z20', 'zane_6', 'guard', {post: 0.3}),
  {tag: 'g6', ...hold('g_est', 'guardGo', 3.2)},                         // Ryze and Zane leave; the guards stare hard at their flags
  Ln('p9', 'pip_6c', 'stare', {pre: 0.4}),
  Ln('b7', 'brick_6c', 'stare'),
  Ln('p10', 'pip_6b', 'talk6'),
  Ln('b8', 'brick_6p', 'talk6', {acts: {Brick: {look: top(BF6, 1.6)}}}),
  Ln('p11', 'pip_6b', 'talk6', {acts: {Pip: {look: top(KF6, 1.6)}}}),
  Ln('b9', 'brick_6p', 'talk6', {pre: 0.3}),
  Ln('p12', 'pip_6b', 'talk6'),
  Ln('b10', 'g_two', 'pointRock'),
  hold('g_two', 'lookRock', 1.1),                                       // they both turn to look
  hold('little', 'lookRock', 1.2),                                      // a good rock
  hold('g_two', 'gone6', 1.3),                                          // they turn back: both flags gone
  Ln('p13', 'pip_6b', 'gone6t'),
  Ln('b11', 'brick_6p', 'gone6t'),
  Ln('p14', 'pip_6b', 'gone6t'),
  Ln('b12', 'brick_6p', 'gone6t'),
  Ln('p15', 'pip_6b', 'gone6t'),
  hold('g_two', 'gone6t', 0.6),
  Ln('b13', 'g_two', 'gone6t', {pre: 0, post: 0.6}),
  // scene 7: round two, visor to visor
  {tag: 's7', ...Ln('z21', 'rz_two', 'nose', {pre: 0.6})},
  Ln('r24', 'ryze_oc', 'nose'),
  Ln('z22', 'zane_oc', 'nose'),
  Ln('p16', 'pip_7', 'nose', {acts: {Pip: {look: 'Ryze'}}}),
  Ln('r25', 'ryze_oc', 'nose', {acts: {Ryze: {look: 'Pip'}}}),
  Ln('j7', 'jett_7c', 'nose'),
  Ln('z23', 'zane_oc', 'nose', {acts: {Zane: {look: 'Jett'}}}),
  Ln('j8', 'jett_7', 'nose', {acts: {Jett: {look: 'Zane'}}}),
  Ln('b14', 'brick_7', 'nose', {acts: {Brick: {look: SE}}}),
  {tag: 'bOut', ...Ln('z24', 'out_w', 'leaving', {post: 2.6})},          // he's already walking off toward the ridge
  // scene 8: past the ridge
  {tag: 's8', ...hold('r_far', 'ridge', 6.4)},
  hold('r_flags', 'ridge', 3.2),
  hold('r_brick', 'looks', 3.4),                                        // he looks round. Nobody.
  Ln('b15', 'r_brick', 'looks', {pre: 0.2, post: 0.6, acts: {Brick: {look: [33.7, 1.2, 20.1]}}}),
  {tag: 'carry', ...hold('r_far', 'takes', 3.0)},                        // he pulls both up and walks back
  // scene 9: the rock
  {tag: 's9', ...hold('back_w', 'back', 5.0)},
  Ln('b16', 'brick_9', 'row9'),
  Ln('r26', 'ryze_9', 'row9', {pre: 0.25}),
  Ln('b17', 'brick_9', 'row9', {acts: {Brick: {look: 'Ryze'}}}),
  Ln('z25', 'zane_9', 'row9'),
  Ln('b18', 'brick_9', 'row9', {acts: {Brick: {look: 'Zane'}}}),
  Ln('f9', 'fitz_9', 'row9'),
  hold('brick_9c', 'row9', 0.5, {acts: {Brick: {look: SE, slowLook: true}}}),
  Ln('b19', 'brick_9c', 'row9', {pre: 0, post: 0.5, acts: {Brick: {look: SE}}}),
  Ln('j9', 'jett_9c', 'row9', {pre: 0.2}),
  Ln('b20', 'brick_9', 'row9', {acts: {Brick: {look: 'Jett'}}}),
  Ln('z26', 'zane_9', 'row9'),
  Ln('r27', 'ryze_9', 'row9', {acts: {Ryze: {look: 'Zane'}}}),
  Ln('p17', 'pip_9', 'row9'),
  Ln('r28', 'ryze_9', 'row9', {acts: {Ryze: {look: 'Pip'}}, post: 0.3}),
  {tag: 'stomp', ...hold('home_w', 'home', 4.4)},                        // each grabs his own flag back and stomps off home
  hold('brick_end', 'alone', 2.6),                                      // Brick, alone, looking back at the ridge
  // scene 10: the ridge. A shadow, and nobody to cast it
  hold('shadow', 'watch', 2.6),
  {shot: 'home_w', stage: 'alone', dur: 3.6, titleCard: true},
];
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett'}[b.line[0]];
ep.vcams = ep.cams;
// the 16:9 YouTube cut turns these shots sideways (fraction of the half-frame) so nobody is cut by the wider frame's edge
ep.lpan = {"fitz_1": -0.08, "pip_fe": 0.34, "k_plant": -0.1, "pip_fw": -0.34, "jett_o2": 0.36, "b_plant": -0.04, "ryze_3": 0.16, "fitz_ko": 0.2, "brick_4": -0.12, "zane_4": 0.12, "b4_back": -0.2, "zane_4b": 0.26, "ryze_5": 0.32, "zane_5": -0.32, "fitz_5": -0.38, "jett_5": 0.24, "ryze_f": 0.18, "zane_f": -0.12, "jett_f": 0.24, "brick_f": -0.38, "ryze_6": -0.16, "zane_6": 0.16, "rz_two": 0.16, "ryze_oc": 0.08, "zane_oc": -0.08, "back_w": -0.16, "brick_9": -0.38, "zane_9": 0.18, "pip_9": 0.38, "home_w": -0.04};

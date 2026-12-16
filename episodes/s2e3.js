// HOSTILE TERMS Season 2, Episode 3 "Souvenir". Four scenes: Bolt's roof (Brick wakes up holding a sandwich nobody can explain),
// in front of Knack's bunker (watching across), the standoff beside the tank, and the tank a little later (nobody can eat with a helmet on).
// Same staging as before (the bunker-front and tank positions are Episode 5's tested ones). Camera work redone Dec 16: every camera is set by hand
// for the phone frame and stays put (lockCams); checkCams has the render test each one and log any that fail.
const PI = Math.PI, ROOF = 3.52;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const hd = (p, dy = 0) => [p[0], (p[1] ?? terrain(p[0], p[2])) + 1.62 + dy, p[2]];
function sgl(p, q, S, {dist = 3.0, ang = 28, fov = 38, h = -0.08, drop = 0.38, push = 0.1} = {}) {
  const A = hd(p); let dx = q[0] - p[0], dz = q[2] - p[2]; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
  let px = -dz, pz = dx; if ((S[0] - p[0]) * px + (S[2] - p[2]) * pz < 0) { px = -px; pz = -pz; }
  const r = ang * PI / 180, cx = dx * Math.cos(r) + px * Math.sin(r), cz = dz * Math.cos(r) + pz * Math.sin(r);
  return {pos: [A[0] + cx * dist, A[1] + h, A[2] + cz * dist], pos2: [A[0] + cx * dist * (1 - push), A[1] + h, A[2] + cz * dist * (1 - push)], look: [A[0], A[1] - drop, A[2]], fov, push: 0, focus: dist};
}
const cu = (p, q, S, o = {}) => sgl(p, q, S, {dist: 2.0, ang: 24, fov: 30, drop: 0.14, h: -0.04, push: 0.08, ...o});
function walker(pts, speed = 1.35) {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])), total = seg.reduce((a, b) => a + b, 0);
  const at = d => { d = Math.max(0, Math.min(total, d)); for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] ?? null, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * k]; } d -= seg[i]; } };
  return {pos: t => at(t * speed), walk: t => (t > 0 && t * speed < total ? 1 : 0), dur: total / speed};
}
const sceneT = tag => (ep.beats.find(x => x.tag === tag) || {start: 0}).start;
const walking = (w, tag, extra = {}) => ({pos: (lt, b) => w.pos(b.start + lt - sceneT(tag)), walk: (lt, b) => w.walk(b.start + lt - sceneT(tag)), ...extra});


// a single nobody stands in front of: try angles round the line to whoever he's talking to (the open side S first), keep the first clear one
function single(name, cast, q, S, o, F = q, lim = 62, lens = 1.2, avoid = () => false) {
  const p = cast[name], fl = Math.hypot(F[0] - p[0], F[2] - p[2]), fx = (F[0] - p[0]) / fl, fz = (F[2] - p[2]) / fl, others = Object.entries(cast).filter(([k]) => k !== name).map(([, v]) => v);
  for (const ang of [o.ang, o.ang + 12, o.ang - 12, o.ang + 24, -o.ang, o.ang + 36, -o.ang - 12, 0, -o.ang + 12, o.ang + 48, -o.ang - 24, o.ang + 60, -o.ang - 36, -o.ang - 48, o.ang + 72, -o.ang - 60, o.ang + 84, -o.ang - 72]) {
    const c = sgl(p, q, S, {...o, ang}), cp = c.pos;
    if (avoid(cp)) continue;
    { const ex = cp[0] - p[0], ez = cp[2] - p[2], el = Math.hypot(ex, ez); if ((ex * fx + ez * fz) / el < Math.cos(lim * PI / 180)) continue; } // never from behind or side-on to his helmet
    const L = Math.hypot(p[0] - cp[0], p[2] - cp[2]), vx = (p[0] - cp[0]) / L, vz = (p[2] - cp[2]) / L;
    const bad = others.some(r => { const rx = r[0] - cp[0], rz = r[2] - cp[2], t = rx * vx + rz * vz, d = Math.abs(rx * vz - rz * vx);
      if (Math.hypot(rx, rz) < lens) return true; // too close to the lens
      if (t > 0 && t < L - 0.3 && d < 0.7) return true; // in front of him
      if (t > L - 0.3 && t < L + 2.5 && d < 0.5 * (t / L) * 0.75) return true; // right behind him, sharing his outline
      return false; });
    // the render's own check: anyone close to the lens, or between the lens and him, is fully out of the tall frame; nobody else is cut in half by its edge
    const hf = Math.atan(Math.tan(o.fov * PI / 360) * 9 / 16), lx = c.look[0] - cp[0], lz = c.look[2] - cp[2];
    const sliced = others.some(r => { const ax = r[0] - cp[0], az = r[2] - cp[2], d = Math.hypot(ax, az); if (ax * lx + az * lz < 0) return false;
      const a = Math.abs(Math.atan2(ax * lz - az * lx, ax * lx + az * lz)), w = Math.atan(0.6 / Math.max(d, 0.1));
      if (d < 1.6 || d < L - 1.0) return a < hf + w; return !(a < hf - w || a > hf + w); });
    if (!bad && !sliced) return {...c, push: 0, locked: true};
  }
  if (lim < 72) return single(name, cast, q, S, o, F, lim + 5, lens - 0.1, avoid);
  throw new Error('no clear single for ' + name);
}
const MS = {dist: 2.5, ang: 30, fov: 34, drop: 0.3, h: -0.05, push: 0}; // waist-up singles, the helmet well inside the top of the frame
const MCU = {dist: 2.0, ang: 26, fov: 32, drop: 0.2, h: -0.03, push: 0};
const lock = c => ({...c, push: 0, locked: true});
const ahead = (p, yaw, d = 4) => [p[0] + Math.sin(yaw) * d, p[1], p[2] + Math.cos(yaw) * d];

const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// ---------- scene 1: Bolt's roof; Zane and Jett on watch, Brick asleep sitting against a crate, a sandwich in his fist ----------
const Z1 = [21.0, ROOF, -0.7], J1 = [21.8, ROOF, -1.9], BR1 = [22.3, ROOF, 1.1], CRATE = [23.15, ROOF, 1.1], OUT1 = [8, 2.6, 0.2], S1 = [16, 0, -9];
const LAP = [21.4, ROOF + 0.3, 1.1];
const crate = {crate: {pos: CRATE, rot: PI / 2}};
const brickSit = {pos: BR1, yaw: -PI / 2, sit: 1, hold: 'sandwich'};
const roofSleep = {props: crate, Zane: {pos: Z1, yaw: yawTo(Z1, OUT1) + 0.5, idleLook: 'speaker'}, Jett: {pos: J1, yaw: yawTo(J1, BR1) - 0.2, idleLook: 'speaker'}, Brick: {...brickSit, slump: 1, look: LAP}};
const roofAwake = {...roofSleep, Zane: {...roofSleep.Zane, yaw: yawTo(Z1, BR1) - 0.3}, Brick: {...brickSit, idleLook: 'speaker'}};
const R1C = {Zane: Z1, Jett: J1, Brick: BR1};
const wake = {Brick: {slump: lt => 1 - sm(0.2, 1.1, lt), look: [[0, LAP], [1.0, 'Zane']]}}; // he sits up, then looks round

// ---------- scene 2: in front of Knack's bunker, the three of them watching across toward Bolt ----------
const R3 = [-16.9, null, 0.5], P3 = [-16.7, null, 1.9], F3 = [-17.9, null, 3.7], S3 = [-6, 0, 3], EAST = [6, 1.6, 4];
const front = {Ryze: {pos: R3, yaw: yawTo(R3, EAST) - 0.3, idleLook: 'speaker'}, Pip: {pos: P3, yaw: yawTo(P3, EAST) - 0.1, idleLook: 'speaker'}, Fitz: {pos: F3, yaw: yawTo(F3, EAST) + 0.2, idleLook: 'speaker'}};

const ROOFB = [22.0, ROOF + 1.2, 0.6];
const FC = {Ryze: R3, Pip: P3, Fitz: F3};
const across = {Ryze: {look: ROOFB}, Pip: {look: ROOFB}, Fitz: {look: ROOFB}};

// ---------- scenes 3 and 4: the standoff beside the tank; Brick holds the sandwich ----------
const TANK = [12, 5], u = [-Math.cos(2.3), Math.sin(2.3)], n = [-u[1], u[0]], C = [TANK[0] + n[0] * 5.5, TANK[1] + n[1] * 5.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI;
const SPOT = {Pip: [-2.3, -1.35], Ryze: [-2.3, 0], Fitz: [-2.3, 1.35], Brick: [2.3, -1.35], Zane: [2.3, 0], Jett: [2.3, 1.35]}; // spread so each single can frame one man without slicing his neighbour
const T = Object.fromEntries(Object.entries(SPOT).map(([k, v]) => [k, at(...v)]));
const S4 = at(0, 10, 0), SW = at(1.85, -1.4, 1.05); // where the sandwich is, in Brick's fist
const tank = {
  Ryze: {pos: T.Ryze, yaw: FACE_U, idleLook: 'speaker'}, Pip: {pos: T.Pip, yaw: FACE_U - 0.25, idleLook: 'speaker'}, Fitz: {pos: T.Fitz, yaw: FACE_U + 0.25, idleLook: 'speaker'},
  Zane: {pos: T.Zane, yaw: FACE_BACK, idleLook: 'speaker'}, Brick: {pos: T.Brick, yaw: FACE_BACK - 0.25, idleLook: 'speaker', hold: 'sandwich'}, Jett: {pos: T.Jett, yaw: FACE_BACK + 0.25, idleLook: 'speaker'},
};
const toAB = p => { const dx = p[0] - C[0], dz = p[2] - C[1]; return [dx * u[0] + dz * u[1], dx * n[0] + dz * n[1]]; };
const offTank = cp => { const [ca, cb] = toAB(cp); return (ca > -3.9 && ca < 4.1 && cb < -3.0) || Math.hypot(cp[0] - 8.4, cp[2] - 1.9) < 1.1; }; // never inside the tank or the hull plate
const AHT = k => ahead(T[k], tank[k].yaw);
const atSandwich = Object.fromEntries(Object.entries(tank).map(([k, v]) => [k, {...v, look: k === 'Brick' ? 'speaker' : SW}]));
const silent = Object.fromEntries(Object.entries(tank).map(([k, v]) => [k, {...v, look: k === 'Brick' ? SW : 'Brick', slowLook: true}]));

const ep = module.exports = {
  id: 's2e3', file: 'Hostile Terms - S2 Ep 3 - Souvenir', out: 's2e3', keepOpen: true, voiceDir: 'voices_s2e3/lines', lockCams: true, checkCams: true,
  speakers: {},
  title: {sub: 'Season 2'},
  stages: {roofSleep, roofAwake, front, tank, atSandwich, silent},
  cams: {
    // scene 1
    roof_est: lock({pos: [11.5, 7.2, -7.5], pos2: [12.4, 7.0, -6.6], look: [22.2, ROOF + 0.6, 0.1], fov: 42}),
    roof_3: lock({pos: [18.4, ROOF + 1.7, -3.4], look: [21.9, ROOF + 0.75, 0.2], fov: 46, focus: 4.4}),
    jett_r: single('Jett', R1C, Z1, S1, MS, ahead(J1, roofSleep.Jett.yaw)), zane_r: single('Zane', R1C, J1, S1, MS, ahead(Z1, roofSleep.Zane.yaw)), zane_rb: single('Zane', R1C, BR1, S1, MS, ahead(Z1, roofAwake.Zane.yaw)),
    jett_rb: single('Jett', R1C, BR1, S1, MS, ahead(J1, roofSleep.Jett.yaw)),
    brick_r: lock({pos: [20.3, ROOF + 1.05, 0.2], look: [22.3, ROOF + 0.72, 1.1], fov: 40, focus: 2.2}),
    brick_rcu: lock({pos: [21.05, ROOF + 0.98, 0.55], look: [22.3, ROOF + 0.85, 1.1], fov: 32, focus: 1.4}),
    // scene 2
    front_w: lock({pos: [-4.6, 1.8, 3.2], pos2: [-5.4, 1.8, 3.1], look: [-17.2, 1.3, 2.6], fov: 48, focus: 12}),
    front_3: lock({pos: [-14.2, 1.65, 4.4], look: [-16.85, 1.15, 1.0], fov: 46, focus: 3.6}),
    ryze_f: single('Ryze', FC, P3, S3, MS, EAST), pip_f: single('Pip', FC, R3, S3, MS, EAST), fitz_f: single('Fitz', FC, P3, S3, MS, EAST), pip_fcu: single('Pip', FC, R3, S3, MCU, EAST),
    pip_fx: single('Pip', FC, ROOFB, S3, MS, EAST) /* looking across at Bolt's roof */,
    // scene 3
    tank_est: lock({pos: at(-6, 11, 4.2), pos2: at(-4.5, 9, 3.4), look: at(0, -2, 1.0), fov: 44}),
    tank_w: lock({pos: at(0.2, 11.5, 2.8), look: at(0, 0, 1.0), fov: 58, focus: 11.5}),
    bolt_t: lock({pos: at(-1.4, 3.2, 1.75), look: at(2.2, 0, 1.05), fov: 46, focus: 4.6}),
    knack_t: lock({pos: at(1.4, 3.2, 1.75), look: at(-2.2, 0, 1.05), fov: 46, focus: 4.6}),
    zane_t: single('Zane', T, T.Ryze, S4, MS, AHT('Zane'), 62, 1.2, offTank), ryze_t: single('Ryze', T, T.Zane, S4, MS, AHT('Ryze'), 62, 1.2, offTank), jett_t: single('Jett', T, T.Fitz, S4, MS, AHT('Jett'), 62, 1.2, offTank),
    brick_t: single('Brick', T, T.Ryze, S4, MS, AHT('Brick'), 62, 1.2, offTank), fitz_t: single('Fitz', T, T.Zane, S4, MS, AHT('Fitz'), 62, 1.2, offTank),
    pip_t: single('Pip', T, T.Brick, S4, MS, AHT('Pip'), 62, 1.2, offTank), fitz_tb: single('Fitz', T, T.Brick, S4, MS, AHT('Fitz'), 62, 1.2, offTank),
    zane_tb: single('Zane', T, T.Brick, S4, MS, (() => { const f = AHT('Zane'), q = T.Brick, z = T.Zane, l = Math.hypot(q[0] - z[0], q[2] - z[2]); return [f[0] + (q[0] - z[0]) / l * 4, null, f[2] + (q[2] - z[2]) / l * 4]; })(), 62, 1.2, offTank),
    zane_tcu: single('Zane', T, T.Ryze, S4, MCU, AHT('Zane'), 62, 1.2, offTank), ryze_tcu: single('Ryze', T, T.Zane, S4, MCU, AHT('Ryze'), 62, 1.2, offTank),
    sandwich_cu: (() => { const c = cu(T.Brick, T.Ryze, S4, {dist: 2.0, ang: 20, drop: 0.38, fov: 44}); const fx = c.look[0] - c.pos[0], fz = c.look[2] - c.pos[2], l = Math.hypot(fx, fz); c.look = [c.look[0] + fz / l * 0.2, c.look[1], c.look[2] - fx / l * 0.2]; return {...c, push: 0, locked: true}; })(), // his chest and the sandwich in his fist (aim nudged toward the fist, which sits screen-left)
    brick_tcu: single('Brick', T, T.Zane, S4, MCU, AHT('Brick'), 62, 1.2, offTank),
    // the end
    end_hold: {pos: at(0.2, 7.5, 2.2), pos2: at(0.2, 9.5, 3.6), look: at(0, 0, 1.1), look2: at(0, 0, 0.9), fov: 50, push: 0, locked: true},
  },
  beats: [
    // scene 1: Bolt's roof
    {tag: 's1', shot: 'roof_est', stage: 'roofSleep', dur: 2.6},
    {shot: 'jett_r', stage: 'roofSleep', line: 'j1', pre: 0.2, post: 0.3, acts: {Jett: {look: BR1}}},
    {shot: 'zane_r', stage: 'roofSleep', line: 'z1', pre: 0.2, post: 0.3},
    {shot: 'jett_r', stage: 'roofSleep', line: 'j2', pre: 0.2, post: 0.3},
    {shot: 'zane_r', stage: 'roofSleep', line: 'z2', pre: 0.2, post: 0.3},
    {shot: 'jett_r', stage: 'roofSleep', line: 'j3', pre: 0.2, post: 0.6},
    {shot: 'brick_rcu', stage: 'roofAwake', line: 'b1', pre: 1.5, post: 0.5, acts: wake},
    {shot: 'zane_rb', stage: 'roofAwake', line: 'z3', pre: 0.3, post: 0.3},
    {shot: 'brick_r', stage: 'roofAwake', line: 'b2', pre: 0.3, post: 0.3},
    {shot: 'jett_r', stage: 'roofAwake', line: 'j4', pre: 0.3, post: 0.3, acts: {Jett: {look: 'Brick'}}},
    {shot: 'brick_r', stage: 'roofAwake', line: 'b3', pre: 0.3, post: 0.3},
    {shot: 'roof_3', stage: 'roofAwake', line: 'z4', pre: 0.3, post: 0.2},
    {shot: 'brick_r', stage: 'roofAwake', line: 'b4', pre: 0.3, post: 0.3},
    {shot: 'zane_rb', stage: 'roofAwake', line: 'z5', pre: 0.2, post: 0.3},
    {shot: 'brick_rcu', stage: 'roofAwake', line: 'b5', pre: 0.4, post: 0.9},
    // scene 2: Knack, watching across
    {tag: 's2', shot: 'front_w', stage: 'front', dur: 2.2, acts: across},
    {shot: 'pip_f', stage: 'front', line: 'p1', pre: 0.2, post: 0.3, acts: {Pip: {look: ROOFB}}},
    {shot: 'fitz_f', stage: 'front', line: 'f1', pre: 0.3, post: 0.3},
    {shot: 'pip_f', stage: 'front', line: 'p2', pre: 0.3, post: 0.3},
    {shot: 'ryze_f', stage: 'front', line: 'r1', pre: 0.3, post: 0.3},
    {shot: 'fitz_f', stage: 'front', line: 'f2', pre: 0.2, post: 0.3},
    {shot: 'ryze_f', stage: 'front', line: 'r2', pre: 0.2, post: 0.3},
    {shot: 'pip_f', stage: 'front', line: 'p3', pre: 0.3, post: 0.3},
    {shot: 'fitz_f', stage: 'front', line: 'f3', pre: 0.2, post: 0.3},
    {shot: 'pip_f', stage: 'front', line: 'p4', pre: 0.3, post: 0.3},
    {shot: 'fitz_f', stage: 'front', line: 'f4', pre: 0.2, post: 0.3},
    {shot: 'pip_fcu', stage: 'front', line: 'p5', pre: 0.3, post: 0.4},
    {shot: 'ryze_f', stage: 'front', line: 'r3', pre: 0.3, post: 0.3, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_fcu', stage: 'front', line: 'p6', pre: 0.4, post: 0.9},
    // scene 3: the tank
    {tag: 's3', shot: 'tank_est', stage: 'tank', dur: 2.4},
    {shot: 'zane_t', stage: 'tank', line: 'z6', pre: 0.2, post: 0.3},
    {shot: 'ryze_t', stage: 'tank', line: 'r4', pre: 0.3, post: 0.3},
    {shot: 'zane_t', stage: 'tank', line: 'z7', pre: 0.2, post: 0.3},
    {shot: 'ryze_t', stage: 'tank', line: 'r5', pre: 0.2, post: 0.3},
    {shot: 'zane_tcu', stage: 'tank', line: 'z8', pre: 0.2, post: 0.4},
    {shot: 'fitz_t', stage: 'tank', line: 'f5', pre: 0.3, post: 0.3},
    {shot: 'sandwich_cu', stage: 'atSandwich', line: 'j5', pre: 0.3, post: 0.4, acts: {Brick: {eat: 0.3, look: SW}}},
    {shot: 'bolt_t', stage: 'tank', dur: 1.2},
    {shot: 'zane_tb', stage: 'tank', line: 'z9', pre: 0.1, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_t', stage: 'tank', line: 'b6', pre: 0.3, post: 0.3},
    {shot: 'jett_t', stage: 'tank', line: 'j6', pre: 0.3, post: 0.3},
    {shot: 'fitz_t', stage: 'tank', line: 'f6', pre: 0.2, post: 0.3},
    {shot: 'knack_t', stage: 'tank', line: 'p7', pre: 0.3, post: 0.3},
    {shot: 'jett_t', stage: 'tank', line: 'j7', pre: 0.2, post: 0.3},
    {shot: 'knack_t', stage: 'tank', line: 'p8', pre: 0.3, post: 0.4, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'zane_t', stage: 'tank', line: 'z10', pre: 0.3, post: 0.3},
    {shot: 'ryze_t', stage: 'tank', line: 'r6', pre: 0.3, post: 0.3},
    {shot: 'fitz_t', stage: 'tank', line: 'f7', pre: 0.3, post: 0.9},
    // scene 4: a little later
    {tag: 's4', shot: 'tank_w', stage: 'tank', dur: 2.0},
    {shot: 'ryze_t', stage: 'tank', line: 'r7', pre: 0.2, post: 0.3},
    {shot: 'zane_t', stage: 'tank', line: 'z11', pre: 0.2, post: 0.3},
    {shot: 'ryze_t', stage: 'tank', line: 'r8', pre: 0.3, post: 0.4},
    {shot: 'brick_t', stage: 'tank', line: 'b7', pre: 0.3, post: 0.3},
    {shot: 'zane_tb', stage: 'tank', line: 'z12', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_t', stage: 'tank', line: 'b8', pre: 0.3, post: 0.3},
    {shot: 'fitz_t', stage: 'tank', line: 'f8', pre: 0.3, post: 0.4, acts: {Fitz: {look: 'Brick'}}},
    {shot: 'brick_t', stage: 'tank', line: 'b9', pre: 0.3, post: 0.2},
    {shot: 'brick_t', stage: 'silent', dur: 2.6, acts: {Brick: {eat: lt => sm(0.3, 1.9, lt), look: [[0, SW], [1.6, 'Zane']]}}}, // he lifts it to his helmet, and stops
    {shot: 'brick_tcu', stage: 'silent', line: 'b10', pre: 0.6, post: 0.4, acts: {Brick: {eat: 1, look: 'Zane'}}},
    {shot: 'jett_t', stage: 'silent', line: 'j8', pre: 0.3, post: 0.3, acts: {Brick: {eat: lt => 1 - sm(0.2, 1.0, lt)}}},
    {shot: 'zane_t', stage: 'silent', line: 'z13', pre: 0.2, post: 0.3},
    {shot: 'knack_t', stage: 'silent', line: 'p9', pre: 0.3, post: 0.3, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'tank_w', stage: 'silent', dur: 3.0}, // long beat, nobody answers
    {shot: 'fitz_t', stage: 'tank', line: 'f9', pre: 0.2, post: 0.9, acts: {Fitz: {look: 'Brick'}}},
    {shot: 'end_hold', stage: 'silent', dur: 4.2, titleCard: true},
  ],
};
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett'}[b.line[0]];
ep.vcams = ep.cams;

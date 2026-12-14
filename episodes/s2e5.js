// HOSTILE TERMS Season 2, Episode 5 "Long Weekend". Four scenes: in front of Bolt's bunker (Zane walks back in, "gone a week"),
// in front of Knack's bunker (the others watching across), the standoff beside the tank, and Bolt's roof (Brick: "Welcome back anyway").
// Same set, same Season 2 camera rules as Episode 1; the roof, bunker-front and rock staging reuse Episode 1's tested positions.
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


// ---------- scene 1: in front of Bolt's bunker; Zane walks back in around the side of the bunker ----------
const J2 = [12.9, null, -0.5], Z2 = [13.2, null, 0.9], B2 = [13.6, null, 2.3], S2 = [20, 0, 9], FT2 = [14.83, null, 2.82];
const zIn = walker([[13.0, null, -9.0], [14.4, null, -2.2], Z2], 1.3); // in from the open sand, clear of the road barrier at (15.4, -3) and of Jett
const boltFace = {Jett: {pos: J2, yaw: yawTo(J2, FT2) - 0.25, idleLook: 'speaker'}, Brick: {pos: B2, yaw: yawTo(B2, FT2) + 0.35, idleLook: 'speaker'}};
const bolt_in = {Jett: {...boltFace.Jett, look: 'Zane'}, Brick: {...boltFace.Brick, look: 'Zane'}, Zane: walking(zIn, 's1', {look: 'Jett'})};
const bolt = {...boltFace, Zane: {pos: Z2, yaw: yawTo(Z2, FT2) - 0.1, idleLook: 'speaker'}};

// ---------- scene 2: in front of Knack's bunker, the three of them watching across toward Bolt ----------
const R3 = [-16.9, null, 0.5], P3 = [-16.7, null, 1.9], F3 = [-17.9, null, 3.7], S3 = [-6, 0, 3], EAST = [6, 1.6, 4];
const front = {Ryze: {pos: R3, yaw: yawTo(R3, EAST) - 0.3, idleLook: 'speaker'}, Pip: {pos: P3, yaw: yawTo(P3, EAST) - 0.1, idleLook: 'speaker'}, Fitz: {pos: F3, yaw: yawTo(F3, EAST) + 0.2, idleLook: 'speaker'}};
const across = {Ryze: {look: [13.2, 1.6, 0.9]}, Pip: {look: [13.2, 1.6, 0.9]}};

// ---------- scene 3: the standoff beside the tank (the Season 1 meeting spot), Zane in the middle of Bolt's row ----------
const TANK = [12, 5], u = [-Math.cos(2.3), Math.sin(2.3)], n = [-u[1], u[0]], C = [TANK[0] + n[0] * 5.5, TANK[1] + n[1] * 5.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI;
const SPOT = {Pip: [-2.2, -0.9], Ryze: [-2.2, 0], Fitz: [-2.2, 0.9], Brick: [2.2, -0.9], Zane: [2.2, 0], Jett: [2.2, 0.9]};
const T = Object.fromEntries(Object.entries(SPOT).map(([k, v]) => [k, at(...v)]));
const S4 = at(0, 10, 0);
const tank = {
  Ryze: {pos: T.Ryze, yaw: FACE_U, idleLook: 'speaker'}, Pip: {pos: T.Pip, yaw: FACE_U - 0.25, idleLook: 'speaker'}, Fitz: {pos: T.Fitz, yaw: FACE_U + 0.25, idleLook: 'speaker'},
  Zane: {pos: T.Zane, yaw: FACE_BACK, idleLook: 'speaker'}, Brick: {pos: T.Brick, yaw: FACE_BACK - 0.25, idleLook: 'speaker'}, Jett: {pos: T.Jett, yaw: FACE_BACK + 0.25, idleLook: 'speaker'},
};

// ---------- scene 4: Bolt's roof, late; Zane alone looking out, Brick comes over and stands beside him ----------
const Z4 = [21.1, ROOF, -0.5], B4 = [21.3, ROOF, 0.8], OUT4 = [8, 2.6, 0.2], S5 = [15, 0, -12];
const bIn = walker([[24.6, ROOF, 2.6], [22.4, ROOF, 1.6], B4], 1.1);
const zAlone = {Zane: {pos: Z4, yaw: yawTo(Z4, OUT4), look: OUT4}};
const roof_in = {...zAlone, Brick: walking(bIn, 's4', {look: 'Zane'})};
const roof = {Zane: {pos: Z4, yaw: yawTo(Z4, OUT4), idleLook: 'speaker'}, Brick: {pos: B4, yaw: yawTo(B4, OUT4) + 0.2, idleLook: 'speaker'}};
const outward = {Zane: {look: OUT4, slowLook: true}, Brick: {look: OUT4, slowLook: true}};

const ep = module.exports = {
  id: 's2e5', file: 'Hostile Terms - S2 Ep 5 - Long Weekend', out: 's2e5', keepOpen: true, voiceDir: 'voices_s2e5/lines',
  speakers: {},
  title: {sub: 'Season 2'},
  stages: {bolt_in, bolt, front, tank, roof_in, roof},
  cams: {
    // scene 1
    bolt_est: {pos: [4.5, 1.9, -8.5], pos2: [5.3, 1.9, -8.0], look: [15, 1.4, 0], look2: [14, 1.4, 1], fov: 50, push: 0},
    bolt_grp: {pos: [18.0, 1.55, -0.55], pos2: [17.8, 1.53, -0.45], look: [13.2, 1.3, 0.95], fov: 60, push: 0, focus: 5.2}, // through the gap between the two road barriers, clear of the tank
    jett_b: sgl(J2, Z2, S2), zane_b: sgl(Z2, J2, S2), brick_b: sgl(B2, Z2, S2), zane_bcu: cu(Z2, J2, S2), jett_bcu: cu(J2, Z2, S2),
    // scene 2
    front_w: {pos: [-4.6, 1.8, 3.2], pos2: [-5.4, 1.8, 3.1], look: [-17.2, 1.3, 2.6], fov: 48, push: 0, focus: 12},
    front_3: {pos: [-14.2, 1.65, 4.4], pos2: [-14.4, 1.65, 4.1], look: [-16.85, 1.15, 1.0], fov: 46, push: 0, focus: 3.6},
    ryze_f: sgl(R3, P3, S3), pip_f: sgl(P3, R3, S3), fitz_f: sgl(F3, P3, S3), ryze_fcu: cu(R3, P3, S3), pip_fcu: cu(P3, R3, S3),
    // scene 3
    tank_est: {pos: at(-6, 11, 4.2), pos2: at(-4.5, 9, 3.4), look: at(0, -2, 1.0), fov: 44, push: 0},
    tank_w: {pos: at(0.2, 11.5, 2.8), pos2: at(-0.2, 11.0, 2.7), look: at(0, 0, 1.0), fov: 58, push: 0, focus: 11.5},
    bolt_t: {pos: at(-1.4, 3.2, 1.75), pos2: at(-1.3, 3.0, 1.72), look: at(2.2, 0, 1.05), fov: 46, push: 0, focus: 4.6},
    knack_t: {pos: at(1.4, 3.2, 1.75), pos2: at(1.3, 3.0, 1.72), look: at(-2.2, 0, 1.05), fov: 46, push: 0, focus: 4.6},
    zane_t: sgl(T.Zane, T.Ryze, S4), ryze_t: sgl(T.Ryze, T.Zane, S4), jett_t: sgl(T.Jett, T.Fitz, S4), brick_t: sgl(T.Brick, T.Ryze, S4), fitz_t: sgl(T.Fitz, T.Zane, S4),
    zane_tcu: cu(T.Zane, T.Ryze, S4), ryze_tcu: cu(T.Ryze, T.Zane, S4),
    // scene 4
    roof_est: {pos: [9.5, 2.1, -11.5], pos2: [10.6, 2.6, -10.4], look: [22, 4.4, 0], look2: [22, 4.6, 0], fov: 46, push: 0},
    roof_2: {pos: [17.4, ROOF + 1.45, -1.6], pos2: [17.8, ROOF + 1.45, -1.4], look: [21.2, ROOF + 1.15, 0.2], fov: 44, push: 0, focus: 4.2},
    zane_r: sgl(Z4, OUT4, S5, {dist: 2.8, ang: 32}), brick_r: sgl(B4, OUT4, S5, {dist: 2.8, ang: 32}), zane_rcu: cu(Z4, OUT4, S5, {ang: 30}),
    end_hold: {pos: [17.4, ROOF + 1.4, -1.5], pos2: [8, 6.5, -6], look: [21.2, ROOF + 1.1, 0.2], look2: [21.5, ROOF + 0.5, 0.2], fov: 46, push: 0},
  },
  beats: [
    // scene 1: Bolt, Zane is back
    {tag: 's1', shot: 'bolt_est', stage: 'bolt_in', dur: zIn.dur + 0.2},
    {shot: 'zane_b', stage: 'bolt', line: 'z1', pre: 0.1, post: 0.3},
    {shot: 'jett_b', stage: 'bolt', line: 'j1', pre: 0.3, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z2', pre: 0.2, post: 0.3},
    {shot: 'brick_b', stage: 'bolt', line: 'b1', pre: 0.4, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z3', pre: 0.2, post: 0.3},
    {shot: 'brick_b', stage: 'bolt', line: 'b2', pre: 0.3, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z4', pre: 0.3, post: 0.3},
    {shot: 'jett_b', stage: 'bolt', line: 'j2', pre: 0.3, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z5', pre: 0.2, post: 0.3},
    {shot: 'jett_b', stage: 'bolt', line: 'j3', pre: 0.3, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z6', pre: 0.2, post: 0.3},
    {shot: 'jett_b', stage: 'bolt', line: 'j4', pre: 0.3, post: 0.4},
    {shot: 'bolt_grp', stage: 'bolt', line: 'z7', pre: 0.4, post: 0.9},
    // scene 2: Knack, watching across
    {tag: 's2', shot: 'front_w', stage: 'front', line: 'p1', pre: 1.2, post: 0.3, acts: across},
    {shot: 'fitz_f', stage: 'front', line: 'f1', pre: 0.2, post: 0.3},
    {shot: 'pip_f', stage: 'front', line: 'p2', pre: 0.2, post: 0.3},
    {shot: 'fitz_f', stage: 'front', line: 'f2', pre: 0.3, post: 0.3},
    {shot: 'ryze_f', stage: 'front', line: 'r1', pre: 0.3, post: 0.3, acts: {Ryze: {look: [13.2, 1.6, 0.9]}}},
    {shot: 'fitz_f', stage: 'front', line: 'f3', pre: 0.3, post: 0.3},
    {shot: 'ryze_fcu', stage: 'front', line: 'r2', pre: 0.3, post: 0.5, acts: {Ryze: {look: [13.2, 1.6, 0.9]}}},
    {shot: 'pip_f', stage: 'front', line: 'p3', pre: 0.4, post: 0.3},
    {shot: 'fitz_f', stage: 'front', line: 'f4', pre: 0.2, post: 0.3},
    {shot: 'pip_fcu', stage: 'front', line: 'p4', pre: 0.3, post: 0.4},
    {shot: 'ryze_f', stage: 'front', line: 'r3', pre: 0.5, post: 0.3},
    {shot: 'front_3', stage: 'front', line: 'f5', pre: 0.3, post: 0.9},
    // scene 3: the tank
    {tag: 's3', shot: 'tank_est', stage: 'tank', dur: 2.4},
    {shot: 'zane_t', stage: 'tank', line: 'z8', pre: 0.1, post: 0.3},
    {shot: 'ryze_t', stage: 'tank', line: 'r4', pre: 0.3, post: 0.3},
    {shot: 'zane_t', stage: 'tank', line: 'z9', pre: 0.2, post: 0.2, acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett_t', stage: 'tank', line: 'j5', pre: 0.3, post: 0.3, acts: {Jett: {look: 'Zane'}}},
    {shot: 'zane_t', stage: 'tank', line: 'z10', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett_t', stage: 'tank', line: 'j6', pre: 0.3, post: 0.4, acts: {Jett: {look: 'Zane'}}},
    {shot: 'bolt_t', stage: 'tank', line: 'z11', pre: 0.4, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_t', stage: 'tank', line: 'b3', pre: 0.3, post: 0.3, acts: {Brick: {look: 'Zane'}}},
    {shot: 'zane_t', stage: 'tank', line: 'z12', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_t', stage: 'tank', line: 'b4', pre: 0.3, post: 0.4, acts: {Brick: {look: 'Zane'}}},
    {shot: 'zane_tcu', stage: 'tank', line: 'z13', pre: 0.5, post: 0.4, acts: {Zane: {look: 'Brick'}}},
    {shot: 'fitz_t', stage: 'tank', line: 'f6', pre: 0.3, post: 0.3},
    {shot: 'zane_t', stage: 'tank', line: 'z14', pre: 0.3, post: 0.3, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'fitz_t', stage: 'tank', line: 'f7', pre: 0.3, post: 0.3},
    {shot: 'zane_tcu', stage: 'tank', line: 'z15', pre: 0.4, post: 0.4, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'ryze_tcu', stage: 'tank', line: 'r5', pre: 0.3, post: 0.3},
    {shot: 'zane_t', stage: 'tank', line: 'z16', pre: 0.3, post: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'jett_t', stage: 'tank', line: 'j7', pre: 0.3, post: 1.0, acts: {Jett: {look: 'Ryze'}}},
    // scene 4: Bolt's roof
    {tag: 's4', shot: 'roof_est', stage: 'roof_in', dur: bIn.dur + 0.5, acts: outward},
    {shot: 'roof_2', stage: 'roof', line: 'b5', pre: 0.4, post: 0.4},
    {shot: 'zane_r', stage: 'roof', line: 'z17', pre: 0.4, post: 0.4, acts: {Zane: {look: OUT4}}},
    {shot: 'brick_r', stage: 'roof', line: 'b6', pre: 0.4, post: 0.4},
    {shot: 'zane_r', stage: 'roof', line: 'z18', pre: 0.5, post: 0.5, acts: {Zane: {look: OUT4}}},
    {shot: 'brick_r', stage: 'roof', line: 'b7', pre: 0.4, post: 0.6},
    {shot: 'zane_rcu', stage: 'roof', line: 'z19', pre: 0.5, post: 0.4},
    {shot: 'brick_r', stage: 'roof', line: 'b8', pre: 0.3, post: 0.5, acts: {Brick: {look: OUT4}}},
    {shot: 'zane_rcu', stage: 'roof', line: 'z20', pre: 0.5, post: 0.4},
    {shot: 'roof_2', stage: 'roof', line: 'b9', pre: 0.6, post: 1.2, acts: {Brick: {look: OUT4}}},
    {shot: 'end_hold', stage: 'roof', dur: 4.2, titleCard: true, acts: outward},
  ],
};
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett'}[b.line[0]];
ep.vcams = ep.cams;

// HOSTILE TERMS Season 2, Episode 4 "Head Count". Four scenes: Knack's roof in the morning (everyone counts seven), in front of Bolt's bunker
// (Jett's roll call: six names, seven people), the standoff at the big rock ("whoever's extra, raise your hand"), and Knack's roof again that evening.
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

const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
// a finger that moves from one target to the next as each word lands (marks: [[seconds into the line, target]...])
const sweep = (pre, marks, move = 0.35) => lt => { const t = lt - pre; let cur = marks[0][1];
  for (let i = 1; i < marks.length; i++) { const [ti, q] = marks[i]; if (t >= ti - move) cur = mix(cur, q, sm(ti - move, ti, t)); } return cur; };

// ---------- scene 1: Knack's roof, morning ----------
const R1 = [-21.0, ROOF, 0.1], F1 = [-23.1, ROOF, 1.0], P1 = [-23.0, ROOF, -0.9], S1 = [-15, 0, 12];
const roof = {Ryze: {pos: R1, yaw: yawTo(R1, [-23, 0, 0]), idleLook: 'speaker'}, Fitz: {pos: F1, yaw: yawTo(F1, R1) - 0.15, idleLook: 'speaker'}, Pip: {pos: P1, yaw: yawTo(P1, R1) + 0.15, idleLook: 'speaker'}};
// Fitz turns to face out across the sand toward Bolt for his count; his finger runs on past Jett to nothing
const BOLT = {Zane: [13.2, 1.5, 0.9], Brick: [13.6, 1.5, 2.3], Jett: [12.9, 1.5, -0.5]}, NOTHING = [12.0, 2.2, -7.5];
const hR = [R1[0], ROOF + 1.45, R1[2]], hP = [P1[0], ROOF + 1.4, P1[2]], ME = [F1[0] + 0.7, ROOF + 0.9, F1[2] - 0.15];
const FPRE = 0.3, countAt = sweep(FPRE, [[0, hR], [2.61, hR], [4.36, hP], [6.02, ME], [7.46, BOLT.Zane], [9.17, BOLT.Brick], [10.5, BOLT.Jett], [11.4, NOTHING]], 0.4);
const roofCount = {...roof, Fitz: {pos: F1, yaw: yawTo(F1, [0, 0, 0.4]), look: lt => countAt(lt), point: lt => sm(FPRE + 1.6, FPRE + 2.5, lt), pointAt: countAt}};
const roofSeven = {...roof, Fitz: {pos: F1, yaw: yawTo(F1, [0, 0, 0.4]), look: NOTHING, point: 1, pointAt: NOTHING}};
const roofDown = {...roof, Fitz: {pos: F1, yaw: yawTo(F1, [0, 0, 0.4]), idleLook: 'speaker', point: lt => 1 - sm(0.3, 1.0, lt), pointAt: NOTHING}};
const roofOut = {...roof, Fitz: {pos: F1, yaw: yawTo(F1, [0, 0, 0.4]), idleLook: 'speaker'}};

// ---------- scene 2: in front of Bolt's bunker ----------
const J2 = [12.9, null, -0.5], Z2 = [13.2, null, 0.9], B2 = [13.6, null, 2.3], S2 = [20, 0, 9], FT2 = [14.83, null, 2.82];
const bolt = {Jett: {pos: J2, yaw: yawTo(J2, FT2) - 0.25, idleLook: 'speaker'}, Zane: {pos: Z2, yaw: yawTo(Z2, FT2) - 0.1, idleLook: 'speaker'}, Brick: {pos: B2, yaw: yawTo(B2, FT2) + 0.35, idleLook: 'speaker'}};

// ---------- scene 3: the standoff at the big rock ----------
const K = -2.2, B = 2.2, S4 = [0, 0, 24];
const sp = {Pip: [K, null, 8.2], Ryze: [K, null, 9.4], Fitz: [K, null, 10.6], Brick: [B, null, 7.85], Zane: [B, null, 9.4], Jett: [B, null, 10.95]};
const rock = Object.fromEntries(Object.entries(sp).map(([n, p]) => [n, {pos: p, yaw: p[0] < 0 ? PI / 2 + (n === 'Pip' ? -0.15 : n === 'Fitz' ? 0.15 : 0) : -PI / 2 + (n === 'Brick' ? 0.15 : n === 'Jett' ? -0.15 : 0), idleLook: 'speaker'}]));
const EMPTY = [K + 0.1, 1.45, 7.0]; // the empty space beside Pip, on the side away from Ryze
const handUp = {...rock, Pip: {...rock.Pip, raise: 1, look: 'Jett'}};
const rockLook = Object.fromEntries(Object.entries(rock).map(([n, s]) => [n, {...s, look: EMPTY, slowLook: true}]));

// ---------- scene 4: Knack's roof, that evening ----------
const R5 = [-21.2, ROOF, -0.4], F5 = [-21.4, ROOF, 1.2], OUT5 = [-8, 2.4, 0.5];
const dusk = {Ryze: {pos: R5, yaw: yawTo(R5, OUT5) + 0.25, idleLook: 'speaker'}, Fitz: {pos: F5, yaw: yawTo(F5, OUT5) - 0.2, idleLook: 'speaker'}};

const ep = module.exports = {
  id: 's2e4', file: 'Hostile Terms - S2 Ep 4 - Head Count', out: 's2e4', keepOpen: true, voiceDir: 'voices_s2e4/lines', evening: 's4',
  speakers: {},
  title: {sub: 'Season 2'},
  stages: {roof, roofCount, roofSeven, roofDown, roofOut, bolt, rock, handUp, rockLook, dusk},
  cams: {
    // scene 1
    roof_est: {pos: [-9.5, 2.1, 11.5], pos2: [-10.6, 2.6, 10.4], look: [-22, 4.4, 0], look2: [-22, 4.6, 0], fov: 46, push: 0},
    ryze_r: sgl(R1, F1, S1), ryze_rcu: cu(R1, F1, S1), pip_r: sgl(P1, R1, S1, {dist: 2.9}), fitz_r: sgl(F1, R1, S1, {dist: 2.9}), fitz_rcu: cu(F1, R1, S1),
    pip_rcu: cu(P1, R1, S1),
    fp_r: {pos: [-22.2, ROOF + 1.55, 4.8], pos2: [-22.3, ROOF + 1.52, 4.4], look: [-23.15, ROOF + 1.2, -0.3], fov: 46, push: 0, focus: 3.9},
    count_ots: {pos: [-25.3, ROOF + 1.85, 2.4], pos2: [-25.0, ROOF + 1.82, 2.25], look: [-18.5, ROOF + 0.9, -0.6], fov: 52, push: 0, focus: 2.6},
    count_far: {pos: [-25.6, ROOF + 1.7, 1.6], pos2: [-25.3, ROOF + 1.7, 1.5], look: [0, 1.6, -1.5], fov: 40, push: 0, focus: 2.6},
    fitz_front: {pos: [-20.4, ROOF + 1.5, 2.1], pos2: [-20.6, ROOF + 1.5, 2.0], look: [-23.1, ROOF + 1.3, 0.95], fov: 42, push: 0, focus: 2.9},
    // scene 2
    bolt_est: {pos: [4.5, 1.9, -8.5], pos2: [5.3, 1.9, -8.0], look: [17, 1.6, 7], fov: 50, push: 0},
    bolt_grp: {pos: [18.0, 1.55, -0.55], pos2: [17.8, 1.53, -0.45], look: [13.2, 1.3, 0.95], fov: 60, push: 0, focus: 5.2}, // through the gap between the two road barriers, clear of the tank
    jett_b: sgl(J2, Z2, S2), zane_b: sgl(Z2, J2, S2), brick_b: sgl(B2, Z2, S2), jett_bcu: cu(J2, Z2, S2), zane_bcu: cu(Z2, J2, S2),
    // scene 3
    rock_w: {pos: [-1.2, 3.6, 22.5], pos2: [0.4, 3.3, 21.8], look: [0, 1.4, 7.5], fov: 48, push: 0},
    bolt_g: {pos: [-1.6, 1.6, 14.3], pos2: [-1.4, 1.6, 14.0], look: [3.1, 0.8, 8.6], fov: 50, push: 0, focus: 6.4},
    knack_g: {pos: [1.0, 1.6, 13.5], pos2: [0.8, 1.6, 13.2], look: [-3.43, 0.77, 7.82], fov: 50, push: 0, focus: 5.3},
    zane_k: sgl(sp.Zane, sp.Ryze, S4), ryze_k: sgl(sp.Ryze, sp.Zane, S4), brick_k: sgl(sp.Brick, sp.Ryze, S4), jett_k: sgl(sp.Jett, sp.Fitz, S4), fitz_k: sgl(sp.Fitz, sp.Zane, S4), pip_k: sgl(sp.Pip, sp.Brick, S4),
    jett_kcu: cu(sp.Jett, sp.Fitz, S4), pip_kcu: cu(sp.Pip, sp.Brick, S4),
    pip_side: {pos: [0.9, 1.65, 6.0], pos2: [0.75, 1.65, 6.1], look: [-2.2, 1.15, 7.7], fov: 46, push: 0, focus: 3.4},
    rock_m: {pos: [0, 1.75, 20.2], pos2: [0, 1.72, 19.4], look: [0, 1.0, 9.4], fov: 54, push: 0, focus: 10.5},
    // scene 4
    dusk_est: {pos: [-9.5, 2.1, 11.5], pos2: [-10.3, 2.4, 10.7], look: [-21.5, 4.4, 0.4], fov: 44, push: 0},
    dusk_2: {pos: [-17.6, ROOF + 1.45, 2.6], pos2: [-17.9, ROOF + 1.45, 2.4], look: [-21.3, ROOF + 1.15, 0.4], fov: 44, push: 0, focus: 4.2},
    ryze_d: sgl(R5, OUT5, S1, {dist: 2.8, ang: 32}), fitz_d: sgl(F5, OUT5, S1, {dist: 2.8, ang: 32}), fitz_dcu: cu(F5, OUT5, S1, {ang: 30}),
    end_hold: {pos: [-17.6, ROOF + 1.4, 2.6], pos2: [-9, 6.5, 7], look: [-21.3, ROOF + 1.1, 0.4], look2: [-21.5, ROOF + 0.5, 0.4], fov: 46, push: 0},
  },
  beats: [
    // scene 1: the roof, morning
    {tag: 's1', shot: 'roof_est', stage: 'roof', dur: 2.4},
    {shot: 'ryze_r', stage: 'roof', line: 'r1', pre: 0.2, post: 0.3},
    {shot: 'pip_r', stage: 'roof', line: 'p1', pre: 0.3, post: 0.3, acts: {Pip: {look: [-2, 2, 1]}}},
    {shot: 'fitz_r', stage: 'roof', line: 'f1', pre: 0.3, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_r', stage: 'roof', line: 'p2', pre: 0.2, post: 0.3},
    {shot: 'fitz_r', stage: 'roof', line: 'f2', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_rcu', stage: 'roof', line: 'p3', pre: 0.3, post: 0.4},
    {shot: 'count_ots', stage: 'roofCount', line: 'f3', pre: FPRE, post: 0.9},
    {shot: 'fitz_front', stage: 'roofSeven', line: 'f4', pre: 0.4, post: 0.7},
    {shot: 'ryze_r', stage: 'roofSeven', line: 'r2', pre: 0.4, post: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_front', stage: 'roofDown', line: 'f5', pre: 0.3, post: 0.4},
    {shot: 'ryze_r', stage: 'roofOut', line: 'r3', pre: 0.3, post: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_r', stage: 'roofOut', line: 'f6', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_r', stage: 'roofOut', line: 'r4', pre: 0.2, post: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_rcu', stage: 'roofOut', line: 'f7', pre: 0.4, post: 0.9, acts: {Fitz: {look: 'Ryze'}}},
    // scene 2: Bolt's roll call
    {tag: 's2', shot: 'bolt_est', stage: 'bolt', dur: 2.2},
    {shot: 'jett_b', stage: 'bolt', line: 'j1', pre: 0.2, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z1', pre: 0.2, post: 0.3},
    {shot: 'jett_b', stage: 'bolt', line: 'j2', pre: 0.2, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z2', pre: 0.2, post: 0.3},
    {shot: 'jett_bcu', stage: 'bolt', line: 'j3', pre: 0.3, post: 0.4},
    {shot: 'brick_b', stage: 'bolt', line: 'b1', pre: 0.4, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z3', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_b', stage: 'bolt', line: 'b2', pre: 0.3, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z4', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_b', stage: 'bolt', line: 'b3', pre: 0.3, post: 0.5},
    {shot: 'bolt_grp', stage: 'bolt', line: 'j4', pre: 0.3, post: 0.2},
    {shot: 'bolt_grp', stage: 'bolt', line: 'z5', pre: 0.1, post: 0.2},
    {shot: 'bolt_grp', stage: 'bolt', line: 'j5', pre: 0.2, post: 0.2},
    {shot: 'bolt_grp', stage: 'bolt', line: 'b4', pre: 0.1, post: 0.3},
    {shot: 'jett_b', stage: 'bolt', line: 'j6', pre: 0.3, post: 0.4},
    {shot: 'zane_b', stage: 'bolt', line: 'z6', pre: 0.3, post: 0.3},
    {shot: 'jett_bcu', stage: 'bolt', line: 'j7', pre: 0.3, post: 0.4},
    {shot: 'zane_bcu', stage: 'bolt', line: 'z7', pre: 0.3, post: 0.3},
    {shot: 'jett_b', stage: 'bolt', line: 'j8', pre: 0.3, post: 0.9},
    // scene 3: the rock
    {tag: 's3', shot: 'rock_w', stage: 'rock', dur: 2.2},
    {shot: 'ryze_k', stage: 'rock', line: 'r5', pre: 0.2, post: 0.3},
    {shot: 'zane_k', stage: 'rock', line: 'z8', pre: 0.3, post: 0.3},
    {shot: 'ryze_k', stage: 'rock', line: 'r6', pre: 0.3, post: 0.3},
    {shot: 'fitz_k', stage: 'rock', line: 'f8', pre: 0.3, post: 0.4},
    {shot: 'zane_k', stage: 'rock', line: 'z9', pre: 0.3, post: 0.3},
    {shot: 'ryze_k', stage: 'rock', line: 'r7', pre: 0.3, post: 0.3},
    {shot: 'zane_k', stage: 'rock', line: 'z10', pre: 0.2, post: 0.3},
    {shot: 'ryze_k', stage: 'rock', line: 'r8', pre: 0.3, post: 0.4},
    {shot: 'bolt_g', stage: 'rock', line: 'z11', pre: 0.3, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_k', stage: 'rock', line: 'b5', pre: 0.4, post: 0.2, acts: {Brick: {look: 'Zane'}}},
    {shot: 'bolt_g', stage: 'rock', line: 'z12', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_k', stage: 'rock', line: 'b6', pre: 0.5, post: 0.5, acts: {Brick: {look: 'Zane'}}},
    {shot: 'jett_kcu', stage: 'rock', line: 'j9', pre: 0.3, post: 0.4},
    {shot: 'rock_m', stage: 'rock', dur: 2.0},
    {shot: 'pip_kcu', stage: 'rock', dur: 2.4, acts: {Pip: {raise: lt => sm(0.9, 1.6, lt), look: 'Jett'}}},
    {shot: 'fitz_k', stage: 'handUp', line: 'f9', pre: 0.3, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_k', stage: 'handUp', line: 'p4', pre: 0.3, post: 0.3, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'ryze_k', stage: 'handUp', line: 'r9', pre: 0.3, post: 0.3, acts: {Ryze: {look: 'Pip'}, Pip: {raise: lt => 1 - sm(0.8, 1.6, lt)}}},
    {shot: 'pip_side', stage: 'rock', line: 'p5', pre: 0.3, post: 0.3, acts: {Pip: {look: [[0, 'Ryze'], [1.2, EMPTY]], slowLook: true}}},
    {shot: 'rock_m', stage: 'rockLook', dur: 2.6},
    {shot: 'fitz_k', stage: 'rockLook', line: 'f10', pre: 0.3, post: 0.4},
    {shot: 'pip_side', stage: 'rockLook', line: 'p6', pre: 0.4, post: 0.9, acts: {Pip: {look: EMPTY, raise: lt => 0.55 * sm(2.2, 2.6, lt) * (1 - sm(3.6, 4.0, lt))}}},
    // scene 4: the roof, evening
    {tag: 's4', shot: 'dusk_est', stage: 'dusk', dur: 2.4},
    {shot: 'ryze_d', stage: 'dusk', line: 'r10', pre: 0.2, post: 0.3},
    {shot: 'fitz_d', stage: 'dusk', line: 'f11', pre: 0.3, post: 0.3},
    {shot: 'ryze_d', stage: 'dusk', line: 'r11', pre: 0.3, post: 0.3},
    {shot: 'fitz_d', stage: 'dusk', line: 'f12', pre: 0.3, post: 0.3},
    {shot: 'dusk_2', stage: 'dusk', line: 'r12', pre: 0.3, post: 0.5},
    {shot: 'fitz_dcu', stage: 'dusk', line: 'f13', pre: 0.5, post: 0.5},
    {shot: 'ryze_d', stage: 'dusk', line: 'r13', pre: 0.4, post: 1.0},
    {shot: 'end_hold', stage: 'dusk', dur: 4.2, titleCard: true},
  ],
};
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett'}[b.line[0]];
ep.vcams = ep.cams;

// HOSTILE TERMS Season 2, Episode 2 "Procedure". Four scenes: Knack's roof (Ryze's new rules), in front of Bolt's bunker (Jett's complaint box),
// in front of Knack's bunker (Pip tries to slip on purpose, twice, and can't), the standoff at the big rock (Brick slips without trying).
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

// ---------- scene 1: Knack's roof, Ryze reads out the new procedure ----------
const R1 = [-21.0, ROOF, 0.1], F1 = [-23.1, ROOF, 1.0], P1 = [-23.0, ROOF, -0.9], S1 = [-15, 0, 12];
const roof = {Ryze: {pos: R1, yaw: yawTo(R1, [-23, 0, 0]), idleLook: 'speaker'}, Fitz: {pos: F1, yaw: yawTo(F1, R1) - 0.15, idleLook: 'speaker'}, Pip: {pos: P1, yaw: yawTo(P1, R1) + 0.15, idleLook: 'speaker'}};

// ---------- scene 2: in front of Bolt's bunker, a huddle opened toward the camera ----------
const J2 = [12.9, null, -0.5], Z2 = [13.2, null, 0.9], B2 = [13.6, null, 2.3], S2 = [20, 0, 9], FT2 = [14.83, null, 2.82];
const bolt = {Jett: {pos: J2, yaw: yawTo(J2, FT2) - 0.25, idleLook: 'speaker'}, Zane: {pos: Z2, yaw: yawTo(Z2, FT2) - 0.1, idleLook: 'speaker'}, Brick: {pos: B2, yaw: yawTo(B2, FT2) + 0.35, idleLook: 'speaker'}};

// ---------- scene 3: in front of Knack's bunker; Pip walks out toward the ridge and straight back, twice ----------
const R3 = [-16.9, null, 0.5], P3 = [-16.0, null, 2.4], F3 = [-17.9, null, 3.7], S3 = [-6, 0, 3], EAST = [6, 1.6, 7];
const ROUND = [-15.0, null, 1.9]; // the path between the ridge and Pip's spot bends round the small rock at (-15.4, 3)
const pipIn = walker([[-12.4, null, 3.9], ROUND, P3], 1.4);
const pipOut = walker([P3, ROUND, [-12.4, null, 3.9], [-6.0, null, 5.6]], 1.45);
const pipBack = walker([[-11.2, null, 4.2], ROUND, P3], 1.4);
const watchers = look => ({Ryze: {pos: R3, yaw: yawTo(R3, EAST), look}, Fitz: {pos: F3, yaw: yawTo(F3, EAST), look}});
const front_in = {...watchers('Pip'), Pip: walking(pipIn, 's3', {look: 'Ryze'})};
const front2 = {Ryze: {pos: R3, yaw: yawTo(R3, P3) - 0.2, idleLook: 'speaker'}, Fitz: {pos: F3, yaw: yawTo(F3, P3) + 0.2, idleLook: 'speaker'}, Pip: {pos: P3, yaw: yawTo(P3, [-17.4, 0, 2.1]), idleLook: 'speaker'}};
const front_out = {...watchers('Pip'), Pip: walking(pipOut, 's3o', {look: [0, 1.6, 7]})};
const front_wait = watchers([-6, 1.4, 5.6]);
const front_back = {...watchers('Pip'), Pip: walking(pipBack, 's3b', {look: 'Ryze'})};

// ---------- scene 4: the standoff at the big rock; Brick slips while nobody's looking and walks back in behind Knack ----------
const K = -2.2, B = 2.2, S4 = [0, 0, 24];
const sp = {Pip: [K, null, 8.2], Ryze: [K, null, 9.4], Fitz: [K, null, 10.6], Brick: [B, null, 8.2], Zane: [B, null, 9.4], Jett: [B, null, 10.6]};
const rock = Object.fromEntries(Object.entries(sp).map(([n, p]) => [n, {pos: p, yaw: p[0] < 0 ? PI / 2 + (n === 'Pip' ? -0.15 : n === 'Fitz' ? 0.15 : 0) : -PI / 2 + (n === 'Brick' ? 0.15 : n === 'Jett' ? -0.15 : 0), idleLook: 'speaker'}]));
const noBrick = Object.fromEntries(Object.entries(rock).filter(([n]) => n !== 'Brick'));
const GAP = [B, 1.5, 8.2], BSPOT = [-3.5, null, 6.6];
const lookGap = Object.fromEntries(['Ryze', 'Fitz', 'Pip', 'Zane', 'Jett'].map(n => [n, {look: GAP, slowLook: true}]));
const brickIn = walker([[-9.5, null, 3.2], [-5.6, null, 5.0], BSPOT], 1.35);
const back = {...noBrick, Brick: walking(brickIn, 's4b', {look: 'Ryze'}), Ryze: {...rock.Ryze, look: 'Brick'}, Pip: {...rock.Pip, look: 'Brick'}, Fitz: {...rock.Fitz, look: 'Brick'}, Zane: {...rock.Zane, look: 'Brick'}, Jett: {...rock.Jett, look: 'Brick'}};
const back2 = {...back, Brick: {pos: BSPOT, yaw: yawTo(BSPOT, sp.Zane), idleLook: 'speaker'}};

const ep = module.exports = {
  id: 's2e2', file: 'Hostile Terms - S2 Ep 2 - Procedure', out: 's2e2', keepOpen: true, voiceDir: 'voices_s2e2/lines',
  speakers: {},
  title: {sub: 'Season 2'},
  stages: {roof, bolt, front_in, front2, front_out, front_wait, front_back, rock, noBrick, back, back2},
  cams: {
    // scene 1
    roof_est: {pos: [-9.5, 2.1, 11.5], pos2: [-10.6, 2.6, 10.4], look: [-22, 4.4, 0], look2: [-22, 4.6, 0], fov: 46, push: 0},
    ryze_r: sgl(R1, F1, S1), ryze_rcu: cu(R1, [-23, 0, 0], S1),
    fp_r: {pos: [-22.2, ROOF + 1.55, 4.8], pos2: [-22.3, ROOF + 1.52, 4.4], look: [-23.15, ROOF + 1.2, -0.3], fov: 46, push: 0, focus: 3.9},
    pip_r: sgl(P1, R1, S1, {dist: 2.9}), fitz_r: sgl(F1, R1, S1, {dist: 2.9}), fitz_rcu: cu(F1, R1, S1),
    // scene 2
    bolt_est: {pos: [4.5, 1.9, -8.5], pos2: [5.3, 1.9, -8.0], look: [17, 1.6, 7], fov: 50, push: 0},
    bolt_grp: {pos: [17.6, 1.65, 6.6], pos2: [17.2, 1.62, 6.2], look: [13.3, 1.0, 0.9], fov: 44, push: 0, focus: 7.4},
    jett_b: sgl(J2, Z2, S2), zane_b: sgl(Z2, J2, S2), brick_b: sgl(B2, Z2, S2), jett_bcu: cu(J2, Z2, S2),
    // scene 3
    front_w: {pos: [-4.6, 1.8, 3.2], pos2: [-5.4, 1.8, 3.1], look: [-17.2, 1.3, 2.6], look2: [-16.8, 1.3, 2.6], fov: 48, push: 0, focus: 12},
    front_3: {pos: [-14.2, 1.65, 4.4], pos2: [-14.4, 1.65, 4.1], look: [-16.85, 1.15, 1.0], fov: 46, push: 0, focus: 3.6},
    side_w: {pos: [-11.6, 1.75, 10.8], pos2: [-11.9, 1.75, 10.3], look: [-12.2, 1.1, 2.6], fov: 56, push: 0, focus: 8.5},
    ryze_f: sgl(R3, P3, S3), pip_f: sgl(P3, R3, S3), fitz_f: sgl(F3, P3, S3), ryze_fcu: cu(R3, P3, S3),
    // scene 4
    rock_w: {pos: [-1.2, 3.6, 22.5], pos2: [0.4, 3.3, 21.8], look: [0, 1.4, 7.5], fov: 48, push: 0},
    bolt_g: {pos: [-1.0, 1.6, 13.5], pos2: [-0.8, 1.6, 13.2], look: [3.43, 0.77, 7.82], fov: 50, push: 0, focus: 5.3},
    knack_g: {pos: [1.0, 1.6, 13.5], pos2: [0.8, 1.6, 13.2], look: [-3.43, 0.77, 7.82], fov: 50, push: 0, focus: 5.3},
    knack_back: {pos: [1.6, 1.7, 14.2], pos2: [1.3, 1.7, 13.8], look: [-4.2, 0.9, 6.9], fov: 56, push: 0, focus: 7.5},
    zane_k: sgl(sp.Zane, sp.Ryze, S4), ryze_k: sgl(sp.Ryze, sp.Zane, S4), brick_k: sgl(sp.Brick, sp.Ryze, S4), jett_k: sgl(sp.Jett, sp.Fitz, S4), fitz_k: sgl(sp.Fitz, sp.Zane, S4), pip_k: sgl(sp.Pip, sp.Brick, S4),
    ryze_kcu: cu(sp.Ryze, sp.Zane, S4), zane_kcu: cu(sp.Zane, sp.Ryze, S4, {drop: -0.05, dist: 2.2}), jett_kcu: cu(sp.Jett, sp.Fitz, S4),
    rock_m: {pos: [0, 1.75, 20.2], pos2: [0, 1.72, 19.4], look: [0, 1.0, 9.4], fov: 54, push: 0, focus: 10.5},
    end_hold: {pos: [-0.6, 2.4, 17.5], pos2: [-0.6, 7.5, 27], look: [-0.6, 1.2, 8.6], look2: [-0.6, 2.2, 4], fov: 50, push: 0},
  },
  beats: [
    // scene 1: the roof
    {tag: 's1', shot: 'roof_est', stage: 'roof', dur: 2.6},
    {shot: 'ryze_r', stage: 'roof', line: 'r1', pre: 0.3, post: 0.3},
    {shot: 'fitz_r', stage: 'roof', line: 'f1', pre: 0.2, post: 0.2},
    {shot: 'ryze_r', stage: 'roof', line: 'r2', pre: 0.2, post: 0.3},
    {shot: 'fitz_r', stage: 'roof', line: 'f2', pre: 0.2, post: 0.2},
    {shot: 'ryze_rcu', stage: 'roof', line: 'r3', pre: 0.3, post: 0.5},
    {shot: 'pip_r', stage: 'roof', line: 'p1', pre: 0.35, post: 0.3},
    {shot: 'fitz_r', stage: 'roof', line: 'f3', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'ryze_r', stage: 'roof', line: 'r4', pre: 0.3, post: 0.25},
    {shot: 'fitz_r', stage: 'roof', line: 'f4', pre: 0.2, post: 0.25},
    {shot: 'ryze_r', stage: 'roof', line: 'r5', pre: 0.2, post: 0.25},
    {shot: 'fitz_rcu', stage: 'roof', line: 'f5', pre: 0.25, post: 0.5},
    {shot: 'ryze_r', stage: 'roof', line: 'r6', pre: 0.3, post: 0.25},
    {shot: 'pip_r', stage: 'roof', line: 'p2', pre: 0.3, post: 0.2},
    {shot: 'ryze_r', stage: 'roof', line: 'r7', pre: 0.2, post: 0.3},
    {shot: 'pip_r', stage: 'roof', line: 'p3', pre: 0.3, post: 0.3},
    {shot: 'fp_r', stage: 'roof', line: 'f6', pre: 0.3, post: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_rcu', stage: 'roof', line: 'r8', pre: 0.4, post: 0.3},
    {shot: 'pip_r', stage: 'roof', line: 'p4', pre: 0.2, post: 0.9},
    // scene 2: Bolt, the complaint box
    {tag: 's2', shot: 'bolt_est', stage: 'bolt', dur: 2.2},
    {shot: 'bolt_grp', stage: 'bolt', line: 'j1', pre: 0.2, post: 0.2},
    {shot: 'zane_b', stage: 'bolt', line: 'z1', pre: 0.15, post: 0.2},
    {shot: 'jett_b', stage: 'bolt', line: 'j2', pre: 0.2, post: 0.25},
    {shot: 'brick_b', stage: 'bolt', line: 'b1', pre: 0.3, post: 0.2},
    {shot: 'jett_b', stage: 'bolt', line: 'j3', pre: 0.2, post: 0.2},
    {shot: 'zane_b', stage: 'bolt', line: 'z2', pre: 0.15, post: 0.2},
    {shot: 'jett_b', stage: 'bolt', line: 'j4', pre: 0.2, post: 0.4},
    {shot: 'brick_b', stage: 'bolt', line: 'b2', pre: 0.3, post: 0.25},
    {shot: 'jett_b', stage: 'bolt', line: 'j5', pre: 0.4, post: 0.5},
    {shot: 'zane_b', stage: 'bolt', line: 'z3', pre: 0.2, post: 0.2},
    {shot: 'bolt_grp', stage: 'bolt', line: 'j6', pre: 0.2, post: 0.3},
    {shot: 'zane_b', stage: 'bolt', line: 'z4', pre: 0.25, post: 0.2},
    {shot: 'jett_bcu', stage: 'bolt', line: 'j7', pre: 0.3, post: 0.9},
    // scene 3: Pip back from the ridge, then out and back again
    {tag: 's3', shot: 'front_w', stage: 'front_in', dur: pipIn.dur + 0.2},
    {shot: 'front_w', stage: 'front2', line: 'p5', pre: 0.1, post: 0.3},
    {shot: 'fitz_f', stage: 'front2', line: 'f7', pre: 0.2, post: 0.3},
    {shot: 'ryze_f', stage: 'front2', line: 'r9', pre: 0.3, post: 0.3},
    {shot: 'pip_f', stage: 'front2', line: 'p6', pre: 0.3, post: 0.25},
    {shot: 'fitz_f', stage: 'front2', line: 'f8', pre: 0.2, post: 0.25},
    {shot: 'pip_f', stage: 'front2', line: 'p7', pre: 0.2, post: 0.2},
    {shot: 'fitz_f', stage: 'front2', line: 'f9', pre: 0.2, post: 0.4},
    {shot: 'pip_f', stage: 'front2', line: 'p8', pre: 0.6, post: 0.2},
    {tag: 's3o', shot: 'side_w', stage: 'front_out', dur: 3.4},
    {shot: 'front_3', stage: 'front_wait', dur: 1.6},
    {tag: 's3b', shot: 'side_w', stage: 'front_back', dur: pipBack.dur + 0.15},
    {shot: 'front_3', stage: 'front2', line: 'p9', pre: 0.1, post: 0.4},
    {shot: 'ryze_fcu', stage: 'front2', line: 'r10', pre: 0.3, post: 0.9},
    // scene 4: the standoff
    {tag: 's4', shot: 'rock_w', stage: 'rock', dur: 2.2},
    {shot: 'bolt_g', stage: 'rock', line: 'z5', pre: 0.2, post: 0.2},
    {shot: 'ryze_k', stage: 'rock', line: 'r11', pre: 0.25, post: 0.2},
    {shot: 'jett_k', stage: 'rock', line: 'j8', pre: 0.2, post: 0.3},
    {shot: 'ryze_k', stage: 'rock', line: 'r12', pre: 0.2, post: 0.25},
    {shot: 'fitz_k', stage: 'rock', line: 'f10', pre: 0.3, post: 0.3},
    {shot: 'brick_k', stage: 'rock', line: 'b3', pre: 0.3, post: 0.2},
    {shot: 'zane_k', stage: 'rock', line: 'z6', pre: 0.2, post: 0.2, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_k', stage: 'rock', line: 'b4', pre: 0.3, post: 0.4},
    {shot: 'ryze_kcu', stage: 'rock', line: 'r13', pre: 0.3, post: 0.3},
    {shot: 'fitz_k', stage: 'rock', line: 'f11', pre: 0.2, post: 0.2},
    {shot: 'ryze_k', stage: 'rock', line: 'r14', pre: 0.2, post: 0.3},
    {shot: 'pip_k', stage: 'rock', line: 'p10', pre: 0.2, post: 0.3},
    {shot: 'zane_k', stage: 'noBrick', line: 'z7', pre: 0.3, post: 0.4},
    {shot: 'jett_kcu', stage: 'noBrick', line: 'j9', pre: 0.4, post: 0.3, acts: {Jett: {look: GAP}}},
    {shot: 'rock_m', stage: 'noBrick', dur: 2.2, acts: lookGap},
    {shot: 'zane_kcu', stage: 'noBrick', line: 'z8', pre: 0.3, post: 0.5, acts: {Zane: {look: GAP}}},
    {tag: 's4b', shot: 'knack_back', stage: 'back', dur: brickIn.dur + 0.2},
    {shot: 'knack_back', stage: 'back2', line: 'b5', pre: 0.2, post: 0.3},
    {shot: 'pip_k', stage: 'back2', line: 'p11', pre: 0.2, post: 0.9, acts: {Pip: {look: 'Zane'}}},
    {shot: 'end_hold', stage: 'back2', dur: 4.2, titleCard: true},
  ],
};
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett'}[b.line[0]];
ep.vcams = ep.cams;

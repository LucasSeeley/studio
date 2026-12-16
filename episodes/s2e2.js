// HOSTILE TERMS Season 2, Episode 2 "Procedure" (rewritten again Dec 16 from Lucas's call notes: Pip thinks a procedure is surgery, Jett's toll dollar, Brick pays "the guy"). Shots planned line by line with reaction holds.
// Four scenes: Knack's roof (Ryze's new procedure for leaving), in front of Bolt's bunker (Jett's complaint box and the toll),
// in front of Knack's bunker (Pip leaves on purpose, twice, and can't slip), the standoff at the big rock (Brick slips without trying).
// Same tested positions as before. Every camera is set by hand for the phone frame and stays put (lockCams); checkCams has the
// render test each one (face visible, nobody in the way, no set piece in front) and log any that fail.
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
function single(name, cast, q, S, o, F = q, lim = 62, lens = 1.2) {
  const p = cast[name], fl = Math.hypot(F[0] - p[0], F[2] - p[2]), fx = (F[0] - p[0]) / fl, fz = (F[2] - p[2]) / fl, others = Object.entries(cast).filter(([k]) => k !== name).map(([, v]) => v);
  for (const ang of [o.ang, o.ang + 12, o.ang - 12, o.ang + 24, -o.ang, o.ang + 36, -o.ang - 12, 0, -o.ang + 12, o.ang + 48, -o.ang - 24, o.ang + 60, -o.ang - 36, -o.ang - 48, o.ang + 72, -o.ang - 60, o.ang + 84, -o.ang - 72]) {
    const c = sgl(p, q, S, {...o, ang}), cp = c.pos;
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
  if (lim < 72) return single(name, cast, q, S, o, F, lim + 5, lens - 0.1);
  throw new Error('no clear single for ' + name);
}
const MS = {dist: 2.5, ang: 30, fov: 34, drop: 0.3, h: -0.05, push: 0}; // waist-up singles, the helmet well inside the top of the frame
const MCU = {dist: 2.0, ang: 26, fov: 32, drop: 0.2, h: -0.03, push: 0};
const lock = c => ({...c, push: 0, locked: true});
const ahead = (p, yaw, d = 4) => [p[0] + Math.sin(yaw) * d, p[1], p[2] + Math.cos(yaw) * d];

// ---------- scene 1: Knack's roof, Ryze reads out the new procedure ----------
const R1 = [-21.0, ROOF, 0.1], F1 = [-23.1, ROOF, 1.0], P1 = [-23.0, ROOF, -0.9], S1 = [-15, 0, 12];
const roof = {Ryze: {pos: R1, yaw: yawTo(R1, [-23, 0, 0]), idleLook: 'speaker'}, Fitz: {pos: F1, yaw: yawTo(F1, R1) - 0.15, idleLook: 'speaker'}, Pip: {pos: P1, yaw: yawTo(P1, R1) + 0.15, idleLook: 'speaker'}};
const C1 = {Ryze: R1, Fitz: F1, Pip: P1}, MID1 = [-23.05, ROOF, 0.05];

// ---------- scene 2: in front of Bolt's bunker, a huddle opened toward the camera ----------
const J2 = [12.9, null, -0.5], Z2 = [13.2, null, 0.9], B2 = [13.6, null, 2.3], S2 = [20, 0, 9], FT2 = [14.83, null, 2.82];
const bolt = {Jett: {pos: J2, yaw: yawTo(J2, FT2) - 0.25, idleLook: 'speaker'}, Zane: {pos: Z2, yaw: yawTo(Z2, FT2) - 0.1, idleLook: 'speaker'}, Brick: {pos: B2, yaw: yawTo(B2, FT2) + 0.35, idleLook: 'speaker'}};
const C2 = {Jett: J2, Zane: Z2, Brick: B2}, AH2 = k => ahead(C2[k], bolt[k].yaw);

// ---------- scene 3: in front of Knack's bunker; Pip walks back in from the ridge, out again, and straight back ----------
const R3 = [-16.9, null, 0.5], P3 = [-16.0, null, 2.4], F3 = [-17.9, null, 3.7], S3 = [-6, 0, 3], EAST = [6, 1.6, 7];
const ROUND = [-15.0, null, 1.9]; // the path between the ridge and Pip's spot bends round the small rock at (-15.4, 3)
const pipIn = walker([[-12.4, null, 3.9], ROUND, P3], 1.4);
const pipOut = walker([P3, ROUND, [-12.4, null, 3.9], [-6.0, null, 5.6]], 1.45);
const pipBack = walker([[-11.2, null, 4.2], ROUND, P3], 1.4);
const watchers = look => ({Ryze: {pos: R3, yaw: yawTo(R3, EAST), look}, Fitz: {pos: F3, yaw: yawTo(F3, EAST), look}});
const front_in = {...watchers('Pip'), Pip: walking(pipIn, 's3', {look: 'Ryze'})};
const front2 = {Ryze: {pos: R3, yaw: yawTo(R3, P3) - 0.2, idleLook: 'speaker'}, Fitz: {pos: F3, yaw: yawTo(F3, P3) + 0.2, idleLook: 'speaker'}, Pip: {pos: P3, yaw: yawTo(P3, [-17.4, 0, 2.1]), idleLook: 'speaker'}};
const front_out = {...watchers('Pip'), Pip: walking(pipOut, 's3o', {look: [0, 1.6, 7]})};
const GONE = [-6, 1.4, 5.6];
const front_wait = {Ryze: {pos: R3, yaw: yawTo(R3, EAST), look: GONE}, Fitz: {pos: F3, yaw: yawTo(F3, EAST), look: GONE}};
const front_talk = {Ryze: {pos: R3, yaw: yawTo(R3, EAST), idleLook: 'speaker'}, Fitz: {pos: F3, yaw: yawTo(F3, EAST), idleLook: 'speaker'}};
const front_back = {...watchers('Pip'), Pip: walking(pipBack, 's3b', {look: 'Ryze'})};
const C3 = {Ryze: R3, Fitz: F3, Pip: P3}, C3w = {Ryze: R3, Fitz: F3};

// ---------- scene 4: the standoff at the big rock; Brick slips while nobody's looking and walks back in behind Knack ----------
const K = -2.2, B = 2.2, S4 = [0, 0, 24];
const sp = {Pip: [K, null, 8.2], Ryze: [K, null, 9.4], Fitz: [K, null, 10.6], Brick: [B, null, 8.2], Zane: [B, null, 9.4], Jett: [B, null, 10.6]};
const rock = Object.fromEntries(Object.entries(sp).map(([n, p]) => [n, {pos: p, yaw: p[0] < 0 ? PI / 2 + (n === 'Pip' ? -0.15 : n === 'Fitz' ? 0.15 : 0) : -PI / 2 + (n === 'Brick' ? 0.15 : n === 'Jett' ? -0.15 : 0), idleLook: 'speaker'}]));
const noBrick = Object.fromEntries(Object.entries(rock).filter(([n]) => n !== 'Brick'));
const GAP = [B, 1.5, 8.2], BSPOT = [-3.5, null, 6.6];
const lookGap = Object.fromEntries(['Ryze', 'Fitz', 'Pip', 'Zane', 'Jett'].map(n => [n, {look: GAP, slowLook: true}]));
const brickIn = walker([[-9.5, null, 3.2], [-5.6, null, 5.0], BSPOT], 1.35);
const back = {...noBrick, Brick: walking(brickIn, 's4b', {look: 'Ryze'}), Ryze: {...rock.Ryze, look: 'Brick'}, Pip: {...rock.Pip, look: 'Brick'}, Fitz: {...rock.Fitz, look: 'Brick'}, Zane: {...rock.Zane, look: 'Brick'}, Jett: {...rock.Jett, look: 'Brick'}};
const back2 = {...rock, Brick: {pos: BSPOT, yaw: yawTo(BSPOT, sp.Zane), idleLook: 'speaker'}};
const C4 = sp, C4b = {...sp, Brick: BSPOT}, AH4 = k => ahead(sp[k], rock[k].yaw);

const ep = module.exports = {
  id: 's2e2', file: 'Hostile Terms - S2 Ep 2 - Procedure', out: 's2e2', keepOpen: true, voiceDir: 'voices_s2e2m/lines', lockCams: true, checkCams: true,
  speakers: {},
  title: {sub: 'Season 2'},
  stages: {roof, bolt, front_in, front2, front_out, front_wait, front_talk, front_back, rock, noBrick, back, back2},
  cams: {
    // scene 1: the roof
    roof_est: lock({pos: [-9.5, 2.1, 11.5], pos2: [-10.6, 2.6, 10.4], look: [-22, 4.4, 0], look2: [-22, 4.6, 0], fov: 46}),
    fp_r: lock({pos: [-22.2, ROOF + 1.55, 4.8], look: [-23.15, ROOF + 1.2, -0.3], fov: 46, focus: 3.9}),
    ryze_1: single('Ryze', C1, MID1, S1, MS), ryze_1c: single('Ryze', C1, MID1, S1, MCU),
    fitz_1: single('Fitz', C1, R1, S1, MS), fitz_1c: single('Fitz', C1, R1, S1, MCU),
    pip_1: single('Pip', C1, R1, S1, MS), pip_1c: single('Pip', C1, R1, S1, MCU),
    ryze_1p: single('Ryze', C1, MID1, S1, MCU, P1),
    // scene 2: Bolt
    bolt_est: lock({pos: [4.5, 1.9, -8.5], pos2: [5.3, 1.9, -8.0], look: [17, 1.6, 7], fov: 50}),
    bolt_grp: lock({pos: [17.6, 1.65, 6.6], look: [13.3, 1.0, 0.9], fov: 44, focus: 7.4}),
    jett_2: single('Jett', C2, Z2, S2, MS, AH2('Jett')), jett_2c: single('Jett', C2, Z2, S2, MCU, AH2('Jett')),
    zane_2: single('Zane', C2, J2, S2, MS, AH2('Zane')), zane_2c: single('Zane', C2, B2, S2, MCU, AH2('Zane')),
    brick_2: single('Brick', C2, Z2, S2, MS, AH2('Brick')), brick_2c: single('Brick', C2, Z2, S2, MCU, AH2('Brick')),
    // scene 3: in front of Knack's bunker
    front_w: lock({pos: [-4.6, 1.8, 3.2], pos2: [-5.4, 1.8, 3.1], look: [-17.2, 1.3, 2.6], look2: [-16.8, 1.3, 2.6], fov: 48, focus: 12}),
    front_3: lock({pos: [-14.2, 1.65, 4.4], look: [-16.85, 1.15, 1.0], fov: 46, focus: 3.6}),
    side_w: lock({pos: [-11.6, 1.75, 10.8], pos2: [-11.9, 1.75, 10.3], look: [-12.2, 1.1, 2.6], fov: 56, focus: 8.5}),
    ryze_3: single('Ryze', C3, P3, S3, MS), ryze_3c: single('Ryze', C3, P3, S3, MCU),
    fitz_3: single('Fitz', C3, P3, S3, MS), fitz_3c: single('Fitz', C3, P3, S3, MCU),
    pip_3: single('Pip', C3, R3, S3, MS, [-17.4, 0, 2.1]),
    ryze_3w: single('Ryze', C3w, F3, S3, MS, EAST), fitz_3w: single('Fitz', C3w, R3, S3, MCU, EAST),
    // scene 4: the standoff
    rock_w: lock({pos: [-1.2, 3.6, 22.5], pos2: [0.4, 3.3, 21.8], look: [0, 1.4, 7.5], fov: 48}),
    bolt_g: lock({pos: [-1.0, 1.6, 13.5], look: [3.43, 0.77, 7.82], fov: 50, focus: 5.3}),
    knack_g: lock({pos: [1.0, 1.6, 13.5], look: [-3.43, 0.77, 7.82], fov: 50, focus: 5.3}),
    knack_back: lock({pos: [1.6, 1.7, 14.2], look: [-4.2, 0.9, 6.9], fov: 56, focus: 7.5}),
    rock_m: lock({pos: [0, 1.75, 20.2], look: [0, 1.0, 9.4], fov: 54, focus: 10.5}),
    ryze_4: single('Ryze', C4, sp.Zane, S4, MS, AH4('Ryze')), ryze_4c: single('Ryze', C4, sp.Zane, S4, MCU, AH4('Ryze')),
    fitz_4: single('Fitz', C4, sp.Jett, S4, MS, AH4('Fitz')), pip_4: single('Pip', C4, sp.Brick, S4, MS, AH4('Pip')),
    zane_4: single('Zane', C4, sp.Ryze, S4, MS, AH4('Zane')), zane_4c: single('Zane', C4, sp.Ryze, S4, MCU, AH4('Zane')),
    jett_4: single('Jett', C4, sp.Fitz, S4, MS, AH4('Jett')), jett_4c: single('Jett', C4, sp.Fitz, S4, MCU, AH4('Jett')),
    brick_4: single('Brick', C4, sp.Pip, S4, MS, AH4('Brick')),
    pip_4b: single('Pip', C4b, sp.Zane, S4, MS, AH4('Pip')), pip_4bc: single('Pip', C4b, sp.Ryze, S4, MCU, AH4('Pip')),
    jett_4b: single('Jett', C4b, BSPOT, S4, MS, AH4('Jett')), ryze_4b: single('Ryze', C4b, sp.Zane, S4, MS, AH4('Ryze')),
    fitz_4b: single('Fitz', C4b, sp.Zane, S4, MCU, AH4('Fitz')), zane_4b: single('Zane', C4b, sp.Ryze, S4, MS, AH4('Zane')),
    fitz_4bb: single('Fitz', C4b, sp.Zane, S4, MCU, BSPOT), fitz_4bp: single('Fitz', C4b, sp.Zane, S4, MCU, sp.Pip), brick_4b: single('Brick', C4b, sp.Zane, S4, MS, sp.Zane),
    end_hold: {pos: [-0.6, 2.4, 17.5], pos2: [-0.6, 7.5, 27], look: [-0.6, 1.2, 8.6], look2: [-0.6, 2.2, 4], fov: 50, push: 0, locked: true},
  },
  beats: [
    // scene 1
    {tag: 's1', shot: 'roof_est', stage: 'roof', dur: 2.6},
    {shot: 'ryze_1', stage: 'roof', line: 'r1', pre: 0.12, post: 0.18},
    {shot: 'fitz_1', stage: 'roof', line: 'f1', pre: 0.12, post: 0.18},
    {shot: 'ryze_1c', stage: 'roof', line: 'r2', pre: 0.12, post: 0.18, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_1', stage: 'roof', line: 'f2', pre: 0.12, post: 0.18},
    {shot: 'ryze_1', stage: 'roof', line: 'r3', pre: 0.12, post: 0.18},
    {shot: 'pip_1', stage: 'roof', line: 'p13', pre: 0.12, post: 0.18, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'ryze_1p', stage: 'roof', line: 'r18', pre: 0.12, post: 0.18, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_1c', stage: 'roof', line: 'p14', pre: 0.12, post: 0.18},
    {shot: 'fitz_1', stage: 'roof', line: 'f17', pre: 0.12, post: 0.18, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_1', stage: 'roof', line: 'p15', pre: 0.12, post: 0.18},
    {shot: 'fitz_1', stage: 'roof', dur: 0.9, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'ryze_1', stage: 'roof', line: 'r5', pre: 0.12, post: 0.18},
    {shot: 'fitz_1c', stage: 'roof', line: 'f3', pre: 0.12, post: 0.18},
    {shot: 'ryze_1', stage: 'roof', line: 'r6', pre: 0.12, post: 0.18},
    {shot: 'ryze_1', stage: 'roof', line: 'r8', pre: 0.12, post: 0.18},
    {shot: 'pip_1c', stage: 'roof', line: 'p16', pre: 0.12, post: 0.18, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'ryze_1p', stage: 'roof', line: 'r19', pre: 0.12, post: 0.18, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_1', stage: 'roof', line: 'p17', pre: 0.12, post: 0.18},
    {shot: 'ryze_1p', stage: 'roof', dur: 0.8, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'fitz_1', stage: 'roof', line: 'f18', pre: 0.12, post: 0.18, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_1c', stage: 'roof', line: 'p18', pre: 0.12, post: 0.18},
    {shot: 'fitz_1', stage: 'roof', line: 'f7', pre: 0.12, post: 0.18},
    {shot: 'ryze_1', stage: 'roof', line: 'r9', pre: 0.12, post: 0.18, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_1', stage: 'roof', line: 'p5', pre: 0.12, post: 0.5},
    // scene 2
    {tag: 's2', shot: 'bolt_est', stage: 'bolt', dur: 2.2},
    {shot: 'bolt_grp', stage: 'bolt', line: 'j1', pre: 0.12, post: 0.18},
    {shot: 'zane_2', stage: 'bolt', line: 'z9', pre: 0.12, post: 0.18, acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett_2c', stage: 'bolt', line: 'j10', pre: 0.12, post: 0.18},
    {shot: 'zane_2', stage: 'bolt', line: 'z1', pre: 0.12, post: 0.18},
    {shot: 'jett_2', stage: 'bolt', line: 'j11', pre: 0.12, post: 0.18},
    {shot: 'zane_2', stage: 'bolt', line: 'z2', pre: 0.12, post: 0.18},
    {shot: 'jett_2', stage: 'bolt', line: 'j3', pre: 0.12, post: 0.18},
    {shot: 'brick_2', stage: 'bolt', line: 'b1', pre: 0.12, post: 0.18},
    {shot: 'jett_2c', stage: 'bolt', line: 'j4', pre: 0.12, post: 0.18, acts: {Jett: {look: 'Brick'}}},
    {shot: 'brick_2c', stage: 'bolt', line: 'b2', pre: 0.12, post: 0.18},
    {shot: 'zane_2c', stage: 'bolt', line: 'z3', pre: 0.12, post: 0.18, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_2', stage: 'bolt', line: 'b3', pre: 0.12, post: 0.18},
    {shot: 'zane_2c', stage: 'bolt', line: 'z10', pre: 0.12, post: 0.18, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_2', stage: 'bolt', line: 'b9', pre: 0.12, post: 0.18},
    {shot: 'zane_2c', stage: 'bolt', line: 'z11', pre: 0.12, post: 0.18, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_2c', stage: 'bolt', line: 'b10', pre: 0.12, post: 0.18},
    {shot: 'zane_2c', stage: 'bolt', dur: 0.8, acts: {Zane: {look: 'Brick'}}},
    {shot: 'jett_2', stage: 'bolt', line: 'j12', pre: 0.12, post: 0.18},
    {shot: 'bolt_grp', stage: 'bolt', line: 'z4', pre: 0.12, post: 0.18},
    {shot: 'jett_2', stage: 'bolt', line: 'j5', pre: 0.12, post: 0.18},
    {shot: 'brick_2', stage: 'bolt', line: 'b4', pre: 0.12, post: 0.18},
    {shot: 'jett_2c', stage: 'bolt', line: 'j6', pre: 0.12, post: 0.5},
    // scene 3
    {tag: 's3', shot: 'front_w', stage: 'front_in', dur: pipIn.dur + 0.2},
    {shot: 'front_w', stage: 'front2', line: 'p6', pre: 0.12, post: 0.18},
    {shot: 'ryze_3', stage: 'front2', line: 'r20', pre: 0.12, post: 0.18, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_3', stage: 'front2', line: 'p19', pre: 0.12, post: 0.18},
    {shot: 'fitz_3c', stage: 'front2', dur: 0.7, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'fitz_3', stage: 'front2', line: 'f8', pre: 0.12, post: 0.18},
    {shot: 'ryze_3', stage: 'front2', line: 'r10', pre: 0.12, post: 0.18},
    {shot: 'fitz_3c', stage: 'front2', line: 'f9', pre: 0.12, post: 0.18},
    {shot: 'pip_3', stage: 'front2', line: 'p20', pre: 0.12, post: 0.18},
    {shot: 'fitz_3c', stage: 'front2', line: 'f19', pre: 0.12, post: 0.18, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_3', stage: 'front2', line: 'p7', pre: 0.12, post: 0.18},
    {shot: 'fitz_3', stage: 'front2', line: 'f10', pre: 0.12, post: 0.18},
    {shot: 'pip_3', stage: 'front2', line: 'p8', pre: 0.12, post: 0.18},
    {tag: 's3o', shot: 'side_w', stage: 'front_out', dur: 3.4},
    {shot: 'front_3', stage: 'front_wait', dur: 1.4},
    {shot: 'fitz_3w', stage: 'front_wait', line: 'f11', pre: 0.12, post: 0.18},
    {shot: 'ryze_3w', stage: 'front_talk', line: 'r11', pre: 0.12, post: 0.18, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_3w', stage: 'front_wait', line: 'f12', pre: 0.12, post: 0.18},
    {shot: 'ryze_3w', stage: 'front_talk', line: 'r12', pre: 0.12, post: 0.18, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_3w', stage: 'front_wait', line: 'f13', pre: 0.12, post: 0.18},
    {tag: 's3b', shot: 'side_w', stage: 'front_back', dur: pipBack.dur + 0.15},
    {shot: 'front_3', stage: 'front2', line: 'p9', pre: 0.12, post: 0.18},
    {shot: 'ryze_3c', stage: 'front2', line: 'r13', pre: 0.12, post: 0.5},
    // scene 4
    {tag: 's4', shot: 'rock_w', stage: 'rock', dur: 2.2},
    {shot: 'bolt_g', stage: 'rock', line: 'z5', pre: 0.12, post: 0.18},
    {shot: 'ryze_4', stage: 'rock', line: 'r14', pre: 0.12, post: 0.18},
    {shot: 'jett_4', stage: 'rock', line: 'j13', pre: 0.12, post: 0.18},
    {shot: 'fitz_4', stage: 'rock', line: 'f14', pre: 0.12, post: 0.18},
    {shot: 'ryze_4', stage: 'rock', line: 'r15', pre: 0.12, post: 0.18},
    {shot: 'fitz_4', stage: 'rock', line: 'f15', pre: 0.12, post: 0.18},
    {shot: 'brick_4', stage: 'rock', line: 'b5', pre: 0.12, post: 0.18},
    {shot: 'zane_4', stage: 'rock', line: 'z6', pre: 0.12, post: 0.18, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_4', stage: 'rock', line: 'b6', pre: 0.12, post: 0.18},
    {shot: 'ryze_4c', stage: 'rock', line: 'r16', pre: 0.12, post: 0.18},
    {shot: 'pip_4', stage: 'rock', line: 'p10', pre: 0.12, post: 0.18},
    {shot: 'zane_4', stage: 'rock', line: 'z7', pre: 0.12, post: 0.18},
    {shot: 'bolt_g', stage: 'noBrick', line: 'j8', pre: 0.12, post: 0.18, acts: {Jett: {look: GAP}}},
    {shot: 'rock_m', stage: 'noBrick', dur: 1.3, acts: lookGap},
    {shot: 'bolt_g', stage: 'noBrick', line: 'z8', pre: 0.12, post: 0.18, acts: {Zane: {look: GAP}, Jett: {look: GAP}}},
    {tag: 's4b', shot: 'knack_back', stage: 'back', dur: brickIn.dur + 0.2},
    {shot: 'knack_back', stage: 'back2', line: 'b7', pre: 0.12, post: 0.18},
    {shot: 'pip_4b', stage: 'back2', line: 'p11', pre: 0.12, post: 0.18, acts: {Pip: {look: 'Zane'}}},
    {shot: 'jett_4b', stage: 'back2', line: 'j9', pre: 0.12, post: 0.18, acts: {Jett: {look: 'Brick'}}},
    {shot: 'brick_4b', stage: 'back2', line: 'b12', pre: 0.12, post: 0.18},
    {shot: 'zane_4b', stage: 'back2', line: 'z12', pre: 0.12, post: 0.18, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_4b', stage: 'back2', line: 'b13', pre: 0.12, post: 0.18},
    {shot: 'fitz_4bb', stage: 'back2', line: 'f20', pre: 0.12, post: 0.18, acts: {Fitz: {look: 'Brick'}}},
    {shot: 'brick_4b', stage: 'back2', line: 'b14', pre: 0.12, post: 0.18},
    {shot: 'rock_m', stage: 'back2', dur: 1.0},
    {shot: 'jett_4b', stage: 'back2', line: 'j14', pre: 0.12, post: 0.18, acts: {Jett: {look: 'Brick'}}},
    {shot: 'zane_4b', stage: 'back2', line: 'z13', pre: 0.12, post: 0.18, acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett_4b', stage: 'back2', line: 'j15', pre: 0.12, post: 0.18, acts: {Jett: {look: 'Zane'}}},
    {shot: 'ryze_4b', stage: 'back2', line: 'r17', pre: 0.12, post: 0.18, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'pip_4bc', stage: 'back2', line: 'p21', pre: 0.12, post: 0.18, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'fitz_4bp', stage: 'back2', line: 'f21', pre: 0.12, post: 0.18, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_4bc', stage: 'back2', line: 'p22', pre: 0.12, post: 0.18, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'fitz_4bp', stage: 'back2', dur: 1.0, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'end_hold', stage: 'back2', dur: 4.2, titleCard: true},
  ],
};
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett'}[b.line[0]];
ep.vcams = ep.cams;

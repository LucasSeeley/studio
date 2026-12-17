// HOSTILE TERMS Season 2, Christmas Special "The Stocking". Pip hangs Fitz's sock on the cannon for Santa. That night, one by one, everybody sneaks back with a present.
// Three scenes at the decorated tank: late afternoon, night, Christmas morning. Every camera is set by hand and stays put (lockCams).
const PI = Math.PI;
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

// ---------- the tank and the meeting spot beside it (same frame as Episode 5 and The Radio) ----------
const TANK = [12, 5], u = [-Math.cos(2.3), Math.sin(2.3)], n = [-u[1], u[0]], C = [TANK[0] + n[0] * 5.5, TANK[1] + n[1] * 5.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const P = (a, b) => at(a, b);
const S4 = at(0, 10, 0); // the open side: every camera stays on this side of the action (one consistent screen direction)
const SOCK = at(-3.82, -3.85, 1.8), MUZZLE = at(-3.82, -3.85, 5.1);
const face = (p, q) => yawTo(p, q);
// a single for someone sitting on the ground (head about a metre up)
function sitShot(p, toward, {dist = 1.9, ang = 30, fov = 36, h = 0.05, drop = 0.28, push = 0} = {}) {
  const A = [p[0], terrain(p[0], p[2]) + 0.88, p[2]]; let dx = toward[0] - p[0], dz = toward[2] - p[2]; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
  let px = -dz, pz = dx; if ((S4[0] - p[0]) * px + (S4[2] - p[2]) * pz < 0) { px = -px; pz = -pz; }
  const r = ang * PI / 180, cx = dx * Math.cos(r) + px * Math.sin(r), cz = dz * Math.cos(r) + pz * Math.sin(r);
  return {pos: [A[0] + cx * dist, A[1] + h, A[2] + cz * dist], pos2: [A[0] + cx * dist * (1 - push), A[1] + h, A[2] + cz * dist * (1 - push)], look: [A[0], A[1] - drop, A[2]], fov, focus: dist, locked: true};
}
const lock = c => ({...c, push: 0, locked: true});
// a single that nobody stands in front of: try angles round the line to whoever he's talking to (the open side first), keep the first clear one
const toAB = p => { const dx = p[0] - C[0], dz = p[2] - C[1]; return [dx * u[0] + dz * u[1], dx * n[0] + dz * n[1]]; };
const OBST = [[8.4, 1.9, 1.1]]; // the hull plate leaning in the sand
function single(name, cast, q, o, F = q) {
  const p = cast[name], fl = Math.hypot(F[0] - p[0], F[2] - p[2]), fx = (F[0] - p[0]) / fl, fz = (F[2] - p[2]) / fl, others = Object.entries(cast).filter(([k]) => k !== name).map(([, v]) => v);
  for (const ang of [o.ang, o.ang + 12, o.ang - 12, o.ang + 24, -o.ang, o.ang + 36, -o.ang - 12, 0, -o.ang + 12, o.ang + 48, -o.ang - 24, o.ang + 60, -o.ang - 36, -o.ang - 48]) {
    const c = sgl(p, q, S4, {...o, ang}), cp = c.pos, [ca, cb] = toAB(cp);
    if (ca > -3.9 && ca < 4.1 && cb < -3.0) continue; // in the tank
    if (OBST.some(([x, z, r]) => Math.hypot(cp[0] - x, cp[2] - z) < r)) continue;
    { const ex = cp[0] - p[0], ez = cp[2] - p[2], el = Math.hypot(ex, ez); if ((ex * fx + ez * fz) / el < Math.cos(70 * PI / 180)) continue; } // never from behind his body
    const L = Math.hypot(p[0] - cp[0], p[2] - cp[2]), vx = (p[0] - cp[0]) / L, vz = (p[2] - cp[2]) / L;
    const bad = others.some(r => { const rx = r[0] - cp[0], rz = r[2] - cp[2], t = rx * vx + rz * vz, d = Math.abs(rx * vz - rz * vx);
      if (Math.hypot(rx, rz) < 0.95) return true; // too close to the lens
      if (t > 0 && t < L - 0.3 && d < 0.62) return true; // in front of him
      if (t > L - 0.3 && t < L + 2.5 && d < 0.5 * (t / L) * 0.75) return true; // right behind him, sharing his outline
      return false; });
    if (!bad) return lock(c);
  }
  throw new Error('no clear single for ' + name + ' talking to ' + JSON.stringify(toAB(q)));
}
const MS = {dist: 2.5, ang: 30, fov: 34, drop: 0.3, h: -0.05, push: 0}; // waist-up singles, the helmet well inside the top of the frame
const MCU = {dist: 2.0, ang: 26, fov: 32, drop: 0.2, h: -0.03, push: 0};
const SFX = f => 'web/sfx/' + f + '.wav';

// ---------- scene 1: late afternoon, the tank in lights, the sock on the cannon ----------
const A1 = {Pip: P(-3.0, -1.8), Ryze: P(-3.3, 0.4), Fitz: P(-1.9, -2.5), Jett: P(-0.2, -2.5), Zane: P(0.9, -1.4), Brick: P(1.1, 0.4)};
const G1 = P(-1.1, -0.6);
const s1 = Object.fromEntries(Object.entries(A1).map(([k, p]) => [k, {pos: p, yaw: face(p, G1), idleLook: 'speaker'}]));
s1.env = {xmas: 1, sock: 0, hat: 'Pip'};
const s1c = {...s1, Brick: {...s1.Brick, hold: 'cookie'}}; // Brick has his cookie out
const s1look = (k, at) => ({[k]: {look: at}});
// ---------- scene 2: that night. One by one they sneak back with a present ----------
const A2 = {Ryze: P(-3.8, -1.4), Fitz: P(-2.9, -2.4), Zane: P(-1.7, -2.6), Brick: P(-0.6, -2.0), Jett: P(0.1, -0.9)};
const FROM = {Ryze: P(-6.6, 2.6), Fitz: P(0.6, 4.6), Zane: P(5.6, 1.6), Brick: P(5.2, 4.2), Jett: P(2.6, 6.2)};
const GIFT = {Ryze: 'bullet', Fitz: 'sock', Zane: 'card', Brick: 'cookie', Jett: 'file'};
const G2 = P(-1.8, -0.4);
const walk2 = Object.fromEntries(Object.keys(A2).map(k => [k, walker([FROM[k], A2[k]], k === 'Brick' ? 1.5 : 1.25)]));
const stand2 = k => ({pos: A2[k], yaw: face(A2[k], G2), idleLook: 'speaker', hold: GIFT[k]});
const NIGHT = {xmas: 1, sock: 0, night: 1};
const st2 = (here, coming, tag) => { const s = {env: NIGHT}; for (const k of here) s[k] = stand2(k); for (const k of coming) s[k] = walking(walk2[k], tag, {hold: GIFT[k], look: G2}); return s; };
const n_empty = {env: NIGHT}, n_in1 = st2([], ['Ryze', 'Fitz'], 'in1'), n_a = st2(['Ryze', 'Fitz'], []), n_in2 = st2(['Ryze', 'Fitz'], ['Zane'], 'in2'), n_b = st2(['Ryze', 'Fitz', 'Zane'], []);
const n_in3 = st2(['Ryze', 'Fitz', 'Zane'], ['Brick'], 'in3'), n_c = st2(['Ryze', 'Fitz', 'Zane', 'Brick'], []), n_in4 = st2(['Ryze', 'Fitz', 'Zane', 'Brick'], ['Jett'], 'in4'), n_all = st2(['Ryze', 'Fitz', 'Zane', 'Brick', 'Jett'], []);
const IN1 = Math.max(walk2.Ryze.dur, walk2.Fitz.dur);
// ---------- scene 3: Christmas morning. Pip on the ground with the full sock; everybody acting casual ----------
const A3 = {Pip: P(-3.2, -1.6), Fitz: P(-2.4, -2.7), Ryze: P(-1.3, -2.8), Jett: P(-0.3, -2.2), Zane: P(0.4, -1.2), Brick: P(0.6, 0.0)};
const G3 = P(-1.6, 0.4), F3 = k => { const a = A3.Pip, g = G3; return k === 'Pip' ? g : [(a[0] + g[0] * 2) / 3, null, (a[2] + g[2] * 2) / 3]; };
const s3 = Object.fromEntries(Object.entries(A3).map(([k, p]) => [k, k === 'Pip' ? {pos: p, yaw: face(p, G3), sit: 1, look: lt => [[0, 'speaker']], idleLook: 'speaker'} : {pos: p, yaw: face(p, F3(k)), idleLook: 'Pip', look: 'Pip'}]));
s3.Pip.look = undefined;
s3.env = {xmas: 1, hat: 'Pip'}; s3.props = {stocking: {pos: at(-3.6, -2.3), rot: face(A3.Pip, G3) + 0.9}};
const pipHolds = (what, lift = 0) => ({Pip: {...s3.Pip, hold: what, eat: lift, look: lift ? undefined : undefined}});
const snowIn = (a, b) => ({...s3.env, snow: lt => sm(a, b, lt)});
const s3snow = {...s3, env: {...s3.env, snow: 1}};
const JZ = [A3.Zane[0] * 0.8 + A3.Pip[0] * 0.2, 1.55 + terrain(A3.Zane[0], A3.Zane[2]), A3.Zane[2] * 0.8 + A3.Pip[2] * 0.2]; // Jett's side-eye at Zane: most of the way round, not a full neck twist (his collar tears past ~45 degrees)

const ep = module.exports = {
  id: 's2st', file: 'Hostile Terms - S2 Christmas Special - The Stocking', out: 's2st', keepOpen: true, voiceDir: 'voices_s2st/lines', lockCams: true, quietTitle: true,
  speakers: {},
  title: {sub: 'Christmas Special'},
  stages: {s1, s1c, n_empty, n_in1, n_a, n_in2, n_b, n_in3, n_c, n_in4, n_all, s3, s3snow},
  cams: {
    // scene 1
    est1: lock({pos: at(2.2, 10.5, 3.4), pos2: at(1.8, 9.6, 3.2), look: at(-2.2, -2.8, 2.3), fov: 54}),
    sock_cu: lock({pos: at(-5.3, -2.2, 2.1), look: SOCK, fov: 30}),
    gun_up: lock({pos: at(-1.2, 0.6, 1.5), look: at(-3.6, -3.8, 3.9), fov: 50}),
    pipfitz: lock({pos: at(-1.6, 2.6, 1.7), look: at(-2.45, -2.15, 1.25), fov: 40}),
    group1: lock({pos: at(-0.6, 7.2, 2.4), look: at(-0.9, -1.0, 1.25), fov: 50}),
    pip1: single('Pip', A1, A1.Zane, {...MS, drop: 0.22}, G1), pip1c: single('Pip', A1, A1.Ryze, {...MCU, drop: 0.05, ang: 44}, G1) /* room above for the hat */,
    fitz1: single('Fitz', A1, A1.Pip, MS, G1), zane1: single('Zane', A1, A1.Pip, MS, G1), brick1: single('Brick', A1, A1.Zane, MS, G1), brick1o: single('Brick', A1, A1.Zane, {...MS, ang: -30}, G1), brick1w: single('Brick', A1, A1.Zane, {...MS, dist: 3.3, fov: 36}, G1), brick1f: single('Brick', A1, A1.Zane, {...MS, ang: 8}, G1), ryze1: single('Ryze', A1, A1.Pip, MS, G1),
    brick1c: single('Brick', A1, A1.Zane, MCU, G1),
    // scene 2
    est2: lock({pos: at(1.4, 8.6, 2.9), look: at(-2.2, -2.2, 1.8), fov: 54}),
    night_w: lock({pos: at(0.8, 5.8, 2.3), look: at(-1.8, -1.6, 1.25), fov: 50}),
    ryze2: single('Ryze', A2, A2.Fitz, MS, G2), fitz2: single('Fitz', A2, A2.Ryze, MS, G2), zane2: single('Zane', A2, A2.Fitz, MS, G2), brick2: single('Brick', A2, A2.Zane, MS, G2), jett2: single('Jett', A2, A2.Zane, MS, G2),
    zane2c: single('Zane', A2, A2.Jett, MCU, G2), jett2c: single('Jett', A2, A2.Zane, MCU, G2),
    // scene 3
    est3: lock({pos: at(1.2, 9.5, 3.0), pos2: at(1.0, 8.8, 2.9), look: at(-2.0, -1.8, 1.6), fov: 52}),
    group3: lock({pos: at(-1.3, 9.5, 3.0), look: at(-1.3, -1.6, 1.0), fov: 50}), // far enough back that the whole half-circle, Pip on the ground included, fits the tall frame
    pip3: sitShot(A3.Pip, G3, {dist: 2.3, fov: 36}), pip3c: sitShot(A3.Pip, G3, {dist: 1.8, fov: 32, drop: 0.1}), pip3cc: sitShot(A3.Pip, G3, {dist: 1.5, fov: 28, drop: 0.02, push: 0.12}),
    ryze3: single('Ryze', A3, A3.Pip, MS, F3('Ryze')), fitz3: single('Fitz', A3, A3.Pip, MS, F3('Fitz')), fitz3c: single('Fitz', A3, A3.Pip, MCU, F3('Fitz')), zane3: single('Zane', A3, A3.Pip, MS, F3('Zane')), zane3c: single('Zane', A3, A3.Pip, MCU, F3('Zane')),
    brick3: single('Brick', A3, A3.Pip, MS, F3('Brick')), jett3: single('Jett', A3, A3.Pip, MS, F3('Jett')), ryze3c: single('Ryze', A3, A3.Pip, MCU, F3('Ryze')),
    end_hold: {pos: at(-0.4, 6.0, 2.0), pos2: at(-0.2, 11.5, 5.2), look: at(-1.8, -1.0, 1.1), look2: at(-1.8, -2.0, 2.2), fov: 50, push: 0, locked: true},
  },
  beats: [
    // ===== 1. the decorated tank, late afternoon =====
    {tag: 's1', shot: 'est1', stage: 's1', dur: 3.2, sfx: [{at: 0.2, f: SFX('sleigh'), vol: 0.5}]},
    {shot: 'pipfitz', stage: 's1', line: 'f1', pre: 0.3, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip1', stage: 's1', line: 'p1', pre: 0.2, post: 0.4, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'fitz1', stage: 's1', line: 'f2', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip1', stage: 's1', line: 'p2', pre: 0.2, post: 0.4, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'zane1', stage: 's1', line: 'z1', pre: 0.2, post: 0.2, acts: {Zane: {look: SOCK}}},
    {shot: 'sock_cu', stage: 's1', dur: 1.4},
    {shot: 'pip1', stage: 's1', line: 'p3', pre: 0.1, post: 0.3, acts: {Pip: {look: 'Zane'}}},
    {shot: 'fitz1', stage: 's1', line: 'f3', pre: 0.5, post: 0.3, acts: {Fitz: {look: SOCK, slowLook: true}}},
    {shot: 'pip1', stage: 's1', line: 'p4', pre: 0.2, post: 0.3, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'fitz1', stage: 's1', line: 'f4', pre: 0.3, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'zane1', stage: 's1', line: 'z2', pre: 0.1, post: 0.3, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'fitz1', stage: 's1', line: 'f5', pre: 0.3, post: 0.5, acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane1', stage: 's1', line: 'z3', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Pip'}}},
    {shot: 'pip1', stage: 's1', line: 'p5', pre: 0.2, post: 0.3, acts: {Pip: {look: 'Zane'}}},
    {shot: 'zane1', stage: 's1', line: 'z4', pre: 0.2, post: 0.2, acts: {Zane: {look: 'Pip'}}},
    {shot: 'ryze1', stage: 's1', line: 'r1', pre: 0.2, post: 0.3, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane1', stage: 's1', line: 'z5', pre: 0.2, post: 0.4, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'brick1', stage: 's1', line: 'b1', pre: 0.3, post: 0.3, acts: {Brick: {look: 'Pip'}}},
    {shot: 'pip1', stage: 's1', line: 'p6', pre: 0.2, post: 0.4, acts: {Pip: {look: [[0, 'Brick'], [0.5, MUZZLE]]}}},
    {shot: 'gun_up', stage: 's1', dur: 1.3},
    {shot: 'fitz1', stage: 's1', line: 'f6', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip1', stage: 's1', line: 'p7', pre: 0.2, post: 0.4, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'zane1', stage: 's1', line: 'z6', pre: 0.3, post: 0.4, acts: {Zane: {look: [[0, 'Pip'], [1.4, MUZZLE], [3.4, 'Pip']]}}},
    {shot: 'brick1c', stage: 's1', line: 'b2', pre: 0.5, post: 0.5, acts: {Brick: {look: MUZZLE, slowLook: true}}},
    {shot: 'zane1', stage: 's1', line: 'z7', pre: 0.1, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick1c', stage: 's1', line: 'b3', pre: 0.4, post: 0.7, acts: {Brick: {look: MUZZLE}}},
    {shot: 'ryze1', stage: 's1', line: 'r2', pre: 0.5, post: 0.4, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip1c', stage: 's1', line: 'p8', pre: 0.3, post: 0.3, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'fitz1', stage: 's1', line: 'f7', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip1c', stage: 's1', line: 'p9', pre: 0.2, post: 0.5, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'zane1', stage: 's1', line: 'z8', pre: 0.2, post: 0.4, acts: {Zane: {look: 'Pip'}}},
    {shot: 'brick1w', stage: 's1c', line: 'b4', pre: 0.6, post: 0.3, acts: {Brick: {look: 'Zane', hold: 'cookie', eat: lt => 0.25 * sm(0, 0.6, lt)}}},
    {shot: 'zane1', stage: 's1c', line: 'z9', pre: 0.1, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick1w', stage: 's1c', line: 'b5', pre: 0.2, post: 0.3, acts: {Brick: {look: 'Zane', hold: 'cookie', eat: 0.25}}},
    {shot: 'zane1', stage: 's1c', line: 'z10', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick1w', stage: 's1c', line: 'b6', pre: 0.3, post: 0.3, acts: {Brick: {look: 'Zane', hold: 'cookie', eat: 0.25}}},
    {shot: 'zane1', stage: 's1c', line: 'z11', pre: 0.3, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick1w', stage: 's1c', line: 'b7', pre: 0.3, post: 0.3, acts: {Brick: {look: 'Zane', hold: 'cookie', eat: 0.25}}},
    {shot: 'zane1', stage: 's1c', line: 'z12', pre: 0.3, post: 0.4, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick1c', stage: 's1c', line: 'b8', pre: 0.4, post: 1.2, acts: {Brick: {look: 'Zane', hold: 'cookie', eat: 0.25}}},
    {shot: 'fitz1', stage: 's1c', line: 'f8', pre: 0.4, post: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip1', stage: 's1c', line: 'p10', pre: 0.3, post: 0.8, acts: {Pip: {look: 'Fitz'}}},
    // ===== 2. that night: one by one they sneak back with a present =====
    {tag: 's2', shot: 'est2', stage: 'n_empty', dur: 2.6},
    {tag: 'in1', shot: 'est2', stage: 'n_in1', dur: IN1 + 0.2},
    {shot: 'ryze2', stage: 'n_a', line: 'r3', pre: 0.2, post: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz2', stage: 'n_a', line: 'f9', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze2', stage: 'n_a', line: 'r4', pre: 0.2, post: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz2', stage: 'n_a', line: 'f10', pre: 0.4, post: 0.4, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze2', stage: 'n_a', line: 'r5', pre: 0.2, post: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz2', stage: 'n_a', line: 'f11', pre: 0.2, post: 0.5, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'fitz2', stage: 'n_a', line: 'f12', pre: 0.3, post: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze2', stage: 'n_a', line: 'r6', pre: 0.2, post: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz2', stage: 'n_a', line: 'f13', pre: 0.2, post: 0.3, acts: {Fitz: {look: [[0, SOCK], [0.5, 'Ryze']]}}},
    {shot: 'ryze2', stage: 'n_a', line: 'r7', pre: 0.2, post: 0.5, acts: {Ryze: {look: 'Fitz'}}},
    {tag: 'in2', shot: 'night_w', stage: 'n_in2', dur: walk2.Zane.dur + 0.1, acts: {Ryze: {look: 'Zane'}, Fitz: {look: 'Zane'}}},
    {shot: 'zane2', stage: 'n_b', line: 'z13', pre: 0.1, post: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'zane2', stage: 'n_b', line: 'z14', pre: 0.4, post: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'fitz2', stage: 'n_b', line: 'f14', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane2', stage: 'n_b', line: 'z15', pre: 0.1, post: 0.4, acts: {Zane: {look: 'Fitz'}}},
    {tag: 'in3', shot: 'night_w', stage: 'n_in3', line: 'b9', pre: 0.8, post: 0.2, acts: {Ryze: {look: 'Brick'}, Fitz: {look: 'Brick'}, Zane: {look: 'Brick'}}},
    {shot: 'zane2c', stage: 'n_c', line: 'z16', pre: 0.1, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick2', stage: 'n_c', line: 'b10', pre: 0.3, post: 0.4, acts: {Brick: {look: 'Zane'}}},
    {tag: 'in4', shot: 'night_w', stage: 'n_in4', line: 'j1', pre: walk2.Jett.dur - 1.2, post: 0.3, acts: {Ryze: {look: 'Jett'}, Fitz: {look: 'Jett'}, Zane: {look: 'Jett'}, Brick: {look: 'Jett'}}},
    {shot: 'zane2', stage: 'n_all', line: 'z17', pre: 0.2, post: 0.3, acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett2', stage: 'n_all', line: 'j2', pre: 0.2, post: 0.5, acts: {Jett: {look: 'Zane'}}},
    {shot: 'ryze2', stage: 'n_all', line: 'r8', pre: 0.5, post: 0.3, acts: {Ryze: {look: G2, hold: 'bullet', eat: lt => 0.35 * sm(1.0, 1.8, lt)}}},
    {shot: 'fitz2', stage: 'n_all', line: 'f15', pre: 0.2, post: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze2', stage: 'n_all', line: 'r9', pre: 0.2, post: 0.5, acts: {Ryze: {look: 'Fitz', hold: 'bullet', eat: 0.35}}},
    {shot: 'fitz2', stage: 'n_all', line: 'f16', pre: 0.4, post: 0.3, acts: {Fitz: {look: [[0, 'Ryze'], [0.8, SOCK]], hold: 'sock', eat: lt => 0.4 * sm(0.6, 1.4, lt)}}},
    {shot: 'zane2', stage: 'n_all', line: 'z18', pre: 0.1, post: 0.3, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'fitz2', stage: 'n_all', line: 'f17', pre: 0.3, post: 0.5, acts: {Fitz: {look: [[0, 'Zane'], [1.2, SOCK]], hold: 'sock', eat: 0.4}}},
    {shot: 'brick2', stage: 'n_all', line: 'b11', pre: 0.2, post: 0.3, acts: {Brick: {look: 'Fitz', hold: 'cookie', eat: lt => 0.35 * sm(0, 0.6, lt)}}},
    {shot: 'zane2', stage: 'n_all', line: 'z19', pre: 0.5, post: 0.3, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick2', stage: 'n_all', line: 'b12', pre: 0.3, post: 0.7, acts: {Brick: {look: 'Zane', hold: 'cookie', eat: 0.35}}},
    {shot: 'jett2', stage: 'n_all', line: 'j3', pre: 0.3, post: 0.2, acts: {Jett: {look: 'Zane'}}},
    {shot: 'zane2c', stage: 'n_all', line: 'z20', pre: 0.1, post: 0.2, acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett2c', stage: 'n_all', line: 'j4', pre: 0.2, post: 0.3, acts: {Jett: {look: 'Zane'}}},
    {shot: 'zane2c', stage: 'n_all', line: 'z21', pre: 0.1, post: 0.6, acts: {Zane: {look: 'Jett', hold: 'card', eat: lt => 0.3 * sm(0, 0.5, lt)}}},
    {shot: 'fitz2', stage: 'n_all', line: 'f18', pre: 0.3, post: 0.3, acts: {Fitz: {look: 'Jett'}}},
    {shot: 'jett2', stage: 'n_all', line: 'j5', pre: 0.4, post: 0.3, acts: {Jett: {look: 'Fitz', hold: 'file', eat: lt => 0.4 * sm(0, 0.8, lt)}}},
    {shot: 'ryze2', stage: 'n_all', line: 'r10', pre: 0.2, post: 0.3, acts: {Ryze: {look: 'Jett'}}},
    {shot: 'jett2', stage: 'n_all', line: 'j6', pre: 0.2, post: 0.6, acts: {Jett: {look: 'Ryze', hold: 'file', eat: 0.4}}},
    {shot: 'jett2c', stage: 'n_all', line: 'j7', pre: 0.6, post: 0.9, acts: {Jett: {look: [[0, 'Ryze'], [0.3, SOCK]], hold: 'file', eat: 0.4, slowLook: true}}},
    {shot: 'zane2c', stage: 'n_all', line: 'z22', pre: 0.6, post: 0.5, acts: {Zane: {look: [[0, 'Jett'], [0.3, 'Ryze']]}}},
    {shot: 'brick2', stage: 'n_all', line: 'b13', pre: 0.2, post: 0.2, acts: {Brick: {look: 'Zane'}}},
    {shot: 'night_w', stage: 'n_all', line: 'z23', pre: 0.1, post: 0.4, acts: {Zane: {look: 'Brick'}, Ryze: {look: 'Brick'}, Fitz: {look: 'Brick'}, Jett: {look: 'Brick'}}},
    {shot: 'est2', stage: 'n_all', dur: 2.6, acts: Object.fromEntries(Object.keys(A2).map(k => [k, {look: SOCK, slowLook: true}]))},
    // ===== 3. Christmas morning =====
    {tag: 's3', shot: 'est3', stage: 's3', dur: 3.0, sfx: [{at: 0.2, f: SFX('sleigh'), vol: 0.35}]},
    {shot: 'pip3', stage: 's3', line: 'p11', pre: 0.4, post: 0.5, acts: pipHolds('stocking', 0.3)},
    {shot: 'zane3', stage: 's3', line: 'z24', pre: 0.2, post: 0.3, acts: {Zane: {look: [[0, 'Pip'], [0.4, at(2, 4, 3)]]}}},
    {shot: 'pip3', stage: 's3', line: 'p12', pre: 0.4, post: 0.3, acts: pipHolds('bullet', 0.4)},
    {shot: 'ryze3', stage: 's3', line: 'r11', pre: 0.2, post: 0.3},
    {shot: 'pip3', stage: 's3', line: 'p13', pre: 0.3, post: 0.3, acts: pipHolds('sock', 0.4)},
    {shot: 'fitz3', stage: 's3', line: 'f19', pre: 0.2, post: 0.3, acts: {Fitz: {look: [[0, 'Pip'], [0.6, at(2, 4, 3)]]}}},
    {shot: 'pip3', stage: 's3', line: 'p14', pre: 0.3, post: 0.3, acts: pipHolds('cookie', 0.4)},
    {shot: 'brick3', stage: 's3', line: 'b14', pre: 0.0, post: 0.2},
    {shot: 'zane3', stage: 's3', line: 'z25', pre: 0.1, post: 0.2, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick3', stage: 's3', line: 'b15', pre: 0.3, post: 0.5, acts: {Brick: {look: [[0, 'Zane'], [0.8, 'Pip']]}}},
    {shot: 'pip3c', stage: 's3', line: 'p15', pre: 0.5, post: 0.5, acts: pipHolds('card', 1)},
    {shot: 'pip3c', stage: 's3', line: 'p16', pre: 0.4, post: 0.4, acts: pipHolds('card', 1)},
    {shot: 'zane3', stage: 's3', line: 'z26', pre: 0.2, post: 0.2},
    {shot: 'jett3', stage: 's3', line: 'j8', pre: 0.1, post: 0.2, acts: {Jett: {look: JZ}}},
    {shot: 'zane3', stage: 's3', line: 'z27', pre: 0.1, post: 0.5, acts: {Zane: {look: 'Jett'}}},
    {shot: 'pip3c', stage: 's3', line: 'p17', pre: 0.5, post: 0.6, acts: pipHolds('file', 0.9)},
    {shot: 'jett3', stage: 's3', line: 'j9', pre: 0.4, post: 0.4},
    {shot: 'jett3', stage: 's3', line: 'j10', pre: 0.2, post: 1.0, acts: {Jett: {look: [[0, 'Pip'], [0.4, JZ]]}}},
    {shot: 'pip3', stage: 's3', line: 'p18', pre: 0.9, post: 0.8, acts: {Pip: {...s3.Pip, look: 'Fitz'}}},
    {shot: 'fitz3', stage: 's3', line: 'f20', pre: 0.5, post: 0.5},
    {shot: 'pip3c', stage: 's3', line: 'p19', pre: 0.6, post: 0.5, acts: {Pip: {...s3.Pip, look: lt => [A3.Pip[0] + 1.2, 0.4, A3.Pip[2] + 0.3]}}},
    {shot: 'pip3c', stage: 's3', line: 'p20', pre: 0.5, post: 1.2, acts: {Pip: {...s3.Pip, look: lt => [A3.Pip[0] + 1.2, 0.4, A3.Pip[2] + 0.3]}}},
    {shot: 'group3', stage: 's3', dur: 1.6, acts: Object.fromEntries(Object.keys(A3).filter(k => k !== 'Pip').map(k => [k, {look: 'Pip'}]))},
    {shot: 'ryze3c', stage: 's3', line: 'r12', pre: 0.4, post: 0.6},
    {shot: 'ryze3c', stage: 's3', line: 'r13', pre: 0.3, post: 1.0},
    {shot: 'pip3cc', stage: 's3', line: 'p21', pre: 0.8, post: 1.2, acts: {Pip: {...s3.Pip, look: lt => lt < 0.8 ? 'Ryze' : 'Fitz', slowLook: true}}},
    {shot: 'brick3', stage: 's3', line: 'b16', pre: 0.2, post: 0.3},
    {shot: 'zane3', stage: 's3', line: 'z28', pre: 0.1, post: 0.6, acts: {Zane: {look: 'Brick'}}},
    {shot: 'fitz3', stage: 's3', line: 'f21', pre: 0.4, post: 0.3, env: snowIn(0.4, 4.0)},
    {shot: 'pip3', stage: 's3snow', line: 'p22', pre: 0.2, post: 0.3, acts: {Pip: {...s3.Pip, look: 'Fitz'}}},
    {shot: 'fitz3', stage: 's3snow', line: 'f22', pre: 0.2, post: 0.3},
    {shot: 'pip3', stage: 's3snow', line: 'p23', pre: 0.2, post: 0.4, acts: {Pip: {...s3.Pip, look: 'Fitz'}}},
    {shot: 'fitz3', stage: 's3snow', line: 'f23', pre: 0.3, post: 0.6},
    {shot: 'zane3', stage: 's3snow', line: 'z29', pre: 0.3, post: 0.4, acts: {Zane: {look: at(-1.0, 1.0, 9)}}},
    {shot: 'jett3', stage: 's3snow', line: 'j11', pre: 0.2, post: 0.4, acts: {Jett: {look: at(-1.0, -1.0, 9)}}},
    {shot: 'ryze3', stage: 's3snow', line: 'r14', pre: 0.4, post: 0.8, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'end_hold', stage: 's3snow', dur: 6.0, titleCard: true, sfx: [{at: 1.2 - 40.32, f: 'web/silent_night_box.wav', vol: 0.32}], // the music box's last chord lands as the title comes up
      acts: Object.fromEntries(Object.keys(A3).filter(k => k !== 'Pip').map(k => [k, {look: at(-1.5, 0, 9), slowLook: true}]))},
  ],
};
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett'}[b.line[0]];
ep.vcams = ep.cams;

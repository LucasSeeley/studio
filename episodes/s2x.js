// HOSTILE TERMS Season 2, Christmas Special "The Radio". Christmas Eve at the tank: its radio, dark for eleven years, comes on.
// A weatherman, the bells, then the hour of messages from home, one of them for Pip. One place, one evening, Episode 5's tank staging.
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


// ---------- the tank and the meeting spot beside it (same frame as Episode 5) ----------
const TANK = [12, 5], u = [-Math.cos(2.3), Math.sin(2.3)], n = [-u[1], u[0]], C = [TANK[0] + n[0] * 5.5, TANK[1] + n[1] * 5.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI, OUTW = Math.atan2(n[0], n[1]); // OUTW: facing away from the tank
const RADIO = at(-0.02, -4.17, 1.62); // the radio on the hull top (worked out from the engine's tank transform: body centre at y 1.59)
const SPOT = {Pip: [-2.2, -0.9], Ryze: [-2.2, 0], Fitz: [-2.2, 0.9], Brick: [2.2, -0.9], Zane: [2.2, 0], Jett: [2.2, 0.9]};
const NEAR = Object.fromEntries(Object.entries(SPOT).map(([k, [a, b]]) => [k, [a * 0.5, b - 1.6]])); // a couple of steps closer, toward the radio: the two teams huddle in around it
const T = Object.fromEntries(Object.entries(SPOT).map(([k, v]) => [k, at(...v)]));
const N = Object.fromEntries(Object.entries(NEAR).map(([k, v]) => [k, at(...v)]));
const S4 = at(0, 10, 0);
const yawOf = k => ['Pip', 'Ryze', 'Fitz'].includes(k) ? FACE_U : FACE_BACK;
const spread = {Pip: -0.25, Fitz: 0.25, Brick: -0.25, Jett: 0.25};
const tank = Object.fromEntries(Object.keys(SPOT).map(k => [k, {pos: T[k], yaw: yawOf(k) + (spread[k] || 0), idleLook: 'speaker'}]));
const listen = Object.fromEntries(Object.keys(SPOT).map(k => [k, {...tank[k], look: RADIO}]));
const runs = Object.fromEntries(Object.keys(SPOT).map(k => [k, walker([T[k], N[k]], 2.2)]));
const RUN = Math.max(...Object.values(runs).map(w => w.dur));
const comeIn = Object.fromEntries(Object.keys(SPOT).map(k => [k, walking(runs[k], 'run', {look: RADIO})]));
const midYaw = (a, b) => Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b)); // half turned toward the radio
const near = Object.fromEntries(Object.keys(SPOT).map(k => [k, {pos: N[k], yaw: midYaw(Math.atan2(RADIO[0] - N[k][0], RADIO[2] - N[k][2]), yawOf(k)), idleLook: 'speaker'}]));
const nearRadio = Object.fromEntries(Object.keys(SPOT).map(k => [k, {...near[k], look: RADIO}]));
// when they give Pip the moment, each walks a couple of steps away from him and stands with his back to him: a loose arc, nobody in front of anybody
const AW = {Ryze: [-3.1, -1.2], Fitz: [0.3, 0.2], Zane: [1.5, -0.6], Brick: [2.6, -2.6], Jett: [3.4, -0.4]};
const AWP = Object.fromEntries(Object.entries(AW).map(([k, v]) => [k, at(...v)]));
const awDir = k => { const dx = AWP[k][0] - N.Pip[0], dz = AWP[k][2] - N.Pip[2], l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
const AWYAW = Object.fromEntries(Object.keys(AW).map(k => [k, Math.atan2(...awDir(k))]));
const FRONT = k => { const [dx, dz] = awDir(k); return [AWP[k][0] + dx * 6, 1.5, AWP[k][2] + dz * 6]; }; // out in front of them, once they face away
// everyone but Pip turns his back, one by one, to give him the moment (a few steps on the spot as he turns)
const ORDER = {Ryze: 0.4, Brick: 1.3, Jett: 2.0, Fitz: 2.7, Zane: 4.0};
const turning = (k, base) => ({pos: lt => { const t = sm(ORDER[k] + 0.4, ORDER[k] + 1.8, lt); return [N[k][0] + (AWP[k][0] - N[k][0]) * t, null, N[k][2] + (AWP[k][2] - N[k][2]) * t]; },
  yaw: lt => base + (((AWYAW[k] - base + 3 * PI) % (2 * PI)) - PI) * sm(ORDER[k], ORDER[k] + 0.8, lt), walk: lt => (lt > ORDER[k] && lt < ORDER[k] + 1.9 ? 1 : 0), look: lt => lt < ORDER[k] + 0.6 ? 'Pip' : FRONT(k)});
const turnAway = {Pip: {...near.Pip, look: RADIO}, ...Object.fromEntries(Object.keys(ORDER).map(k => [k, turning(k, near[k].yaw)]))};
const away = {Pip: {...near.Pip, look: RADIO}, ...Object.fromEntries(Object.keys(ORDER).map(k => [k, {pos: AWP[k], yaw: AWYAW[k], look: FRONT(k)}]))};

// the radio's dial light: dark, flickering on, steady while it plays, a stutter under static
const flick = (a, b) => lt => lt < a ? 0 : lt > b ? 1 : (Math.sin(lt * 53) > 0.1 ? 1 : 0.15) * sm(a, b, lt);
const AO = {dist: 2.4, ang: 18, fov: 32, drop: 0.2}; // the singles once they've turned away: close, so the next man along stays out of frame
const NO = {dist: 2.0, ang: 38, fov: 34}; // the huddle singles: closer and wider round, so the next man along drops out of frame
const SFX = f => 'web/sfx/' + f + '.wav';

const ep = module.exports = {
  id: 's2x', file: 'Hostile Terms - S2 Christmas Special - The Radio', out: 's2x', keepOpen: true, voiceDir: 'voices_s2x/lines', evening: 's1', radioSet: true,
  radioLines: ['w1', 'w2', 'w3', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6'],
  speakers: {},
  title: {sub: 'Christmas Special'},
  stages: {tank, listen, comeIn, nearRadio, near, turnAway, away},
  cams: {
    tank_est: {pos: at(-6, 11, 4.2), pos2: at(-4.5, 9, 3.4), look: at(0, -2, 1.0), fov: 44, push: 0},
    tank_w: {pos: at(0.2, 11.5, 2.8), pos2: at(-0.2, 11.0, 2.7), look: at(0, 0, 1.0), fov: 58, push: 0, focus: 11.5},
    radio_cu: {pos: at(0.2, -2.15, 1.85), pos2: at(0.15, -2.3, 1.83), look: RADIO, fov: 34, push: 0, focus: 2.05, locked: true},
    radio_w: {pos: at(0.3, 2.8, 2.6), pos2: at(0.2, 2.4, 2.5), look: at(-0.2, -3.6, 1.25), fov: 50, push: 0, focus: 5.5},
    bolt_t: {pos: at(-1.4, 3.2, 1.75), pos2: at(-1.3, 3.0, 1.72), look: at(2.2, 0, 1.05), fov: 46, push: 0, focus: 4.6},
    knack_t: {pos: at(1.4, 3.2, 1.75), pos2: at(1.3, 3.0, 1.72), look: at(-2.2, 0, 1.05), fov: 46, push: 0, focus: 4.6},
    zane_t: sgl(T.Zane, T.Ryze, S4), ryze_t: sgl(T.Ryze, T.Zane, S4), jett_t: sgl(T.Jett, T.Fitz, S4), brick_t: sgl(T.Brick, T.Ryze, S4), fitz_t: sgl(T.Fitz, T.Zane, S4),
    // closer to the radio
    zane_n: sgl(N.Zane, N.Ryze, S4, NO), ryze_n: sgl(N.Ryze, N.Zane, S4, NO), jett_n: sgl(N.Jett, N.Fitz, S4, NO), brick_n: sgl(N.Brick, N.Ryze, S4, NO), fitz_n: sgl(N.Fitz, N.Zane, S4, NO), pip_n: sgl(N.Pip, N.Brick, S4, NO),
    ryze_ncu: cu(N.Ryze, N.Zane, S4), brick_ncu: cu(N.Brick, N.Ryze, S4), zane_ncu: cu(N.Zane, N.Ryze, S4),
    pip_ncu: cu(N.Pip, RADIO, S4, {dist: 1.7, ang: 34}),
    group_n: {pos: at(0, 6.2, 2.4), pos2: at(0, 5.7, 2.35), look: at(0, -1.6, 1.25), fov: 56, push: 0, focus: 7.8},
    // facing away from Pip, toward the open sand
    away_w: {pos: at(0, 6.5, 2.2), pos2: at(0, 6.0, 2.15), look: at(-0.4, -1.4, 1.2), fov: 64, push: 0, focus: 8.2},
    brick_a: sgl(AWP.Brick, FRONT('Brick'), S4, AO), fitz_a: sgl(AWP.Fitz, FRONT('Fitz'), S4, AO), zane_a: sgl(AWP.Zane, FRONT('Zane'), S4, AO), ryze_a: sgl(AWP.Ryze, FRONT('Ryze'), S4, AO), jett_a: sgl(AWP.Jett, FRONT('Jett'), S4, AO),
    end_hold: {pos: at(0.2, 5.5, 1.9), pos2: at(0.2, 9.5, 3.8), look: at(0, -2.4, 1.2), look2: at(0, -2.6, 1.0), fov: 50, push: 0},
  },
  beats: [
    // the radio wakes up
    {tag: 's1', shot: 'tank_est', stage: 'tank', dur: 3.4, radio: flick(1.2, 2.6), sfx: [{at: 1.0, f: SFX('radio_on'), vol: 0.8}]},
    {shot: 'fitz_t', stage: 'listen', line: 'f1', pre: 0.3, post: 0.3, radio: 1, sfx: [{at: 0, f: SFX('radio_bed'), vol: 0.0}]},
    {shot: 'brick_t', stage: 'listen', line: 'b1', pre: 0.2, post: 0.3, radio: 1, acts: {Brick: {look: 'Fitz'}}},
    {shot: 'jett_t', stage: 'listen', line: 'j1', pre: 0.2, post: 0.3, radio: 1, acts: {Jett: {look: 'Brick'}}},
    {shot: 'brick_t', stage: 'listen', line: 'b2', pre: 0.2, post: 0.3, radio: 1, acts: {Brick: {look: 'Jett'}}},
    {shot: 'radio_cu', stage: 'listen', line: 'w1', pre: 0.3, post: 0.4, radio: 1},
    {tag: 'run', shot: 'tank_w', stage: 'comeIn', dur: RUN + 0.4, radio: 1}, // both teams come running
    {shot: 'zane_n', stage: 'nearRadio', line: 'z1', pre: 0.1, post: 0.3, radio: 1},
    {shot: 'ryze_n', stage: 'nearRadio', line: 'r1', pre: 0.2, post: 0.3, radio: 1, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_n', stage: 'nearRadio', line: 'z2', pre: 0.2, post: 0.3, radio: 1},
    {shot: 'radio_cu', stage: 'nearRadio', line: 'w2', pre: 0.3, post: 0.3, radio: 1},
    {shot: 'zane_n', stage: 'nearRadio', line: 'z3', pre: 0.2, post: 0.3, radio: 1},
    {shot: 'fitz_n', stage: 'near', line: 'f2', pre: 0.2, post: 0.3, radio: 1, acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane_n', stage: 'near', line: 'z4', pre: 0.2, post: 0.3, radio: 1, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'fitz_n', stage: 'near', line: 'f3', pre: 0.2, post: 0.3, radio: 1, acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane_ncu', stage: 'near', line: 'z5', pre: 0.3, post: 0.4, radio: 1, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'jett_n', stage: 'near', line: 'j2', pre: 0.2, post: 0.4, radio: 1},
    {shot: 'brick_n', stage: 'near', line: 'b3', pre: 0.3, post: 0.3, radio: 1, acts: {Brick: {look: 'Zane'}}},
    {shot: 'zane_n', stage: 'near', line: 'z6', pre: 0.1, post: 0.3, radio: 1, acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_n', stage: 'nearRadio', line: 'b4', pre: 0.4, post: 0.3, radio: 1},
    {shot: 'radio_cu', stage: 'nearRadio', line: 'w3', pre: 0.3, post: 0.2, radio: 1, sfx: [{at: 0, f: SFX('bells_radio'), vol: 0.0}]},
    {tag: 'bells', shot: 'group_n', stage: 'nearRadio', dur: 4.2, radio: 1, sfx: [{at: 0.1, f: SFX('bells_radio'), vol: 0.55}]}, // the bells, faint and tinny
    {shot: 'brick_ncu', stage: 'nearRadio', line: 'b5', pre: 0.3, post: 0.4, radio: 1},
    {shot: 'fitz_n', stage: 'near', line: 'f4', pre: 0.2, post: 0.3, radio: 1, acts: {Fitz: {look: 'Brick'}}},
    {shot: 'brick_n', stage: 'nearRadio', line: 'b6', pre: 0.3, post: 0.6, radio: 1},
    // the messages from home
    {shot: 'pip_n', stage: 'nearRadio', line: 'p1', pre: 0.4, post: 0.3, radio: 1},
    {shot: 'jett_n', stage: 'near', line: 'j3', pre: 0.2, post: 0.3, radio: 1, acts: {Jett: {look: 'Pip'}}},
    {shot: 'pip_n', stage: 'near', line: 'p2', pre: 0.2, post: 0.3, radio: 1, acts: {Pip: {look: 'Jett'}}},
    {shot: 'jett_n', stage: 'near', line: 'j4', pre: 0.2, post: 0.5, radio: 1, acts: {Jett: {look: 'Pip'}}},
    {shot: 'radio_w', stage: 'nearRadio', line: 'v1', pre: 0.6, post: 0.4, radio: 1, acts: Object.fromEntries(Object.keys(SPOT).map(k => [k, {look: RADIO, slowLook: true}]))},
    {shot: 'zane_n', stage: 'nearRadio', line: 'z7', pre: 0.3, post: 0.2, radio: 1},
    {shot: 'fitz_n', stage: 'nearRadio', line: 'f5', pre: 0.2, post: 0.3, radio: 1},
    {shot: 'radio_cu', stage: 'nearRadio', line: 'v2', pre: 0.3, post: 0.3, radio: 1},
    {shot: 'brick_n', stage: 'nearRadio', line: 'b7', pre: 0.2, post: 0.3, radio: 1},
    {shot: 'jett_n', stage: 'nearRadio', line: 'j5', pre: 0.2, post: 0.3, radio: 1},
    {shot: 'radio_cu', stage: 'nearRadio', line: 'v3', pre: 0.3, post: 0.3, radio: 1},
    {shot: 'ryze_n', stage: 'nearRadio', line: 'r2', pre: 0.2, post: 0.4, radio: 1},
    {shot: 'radio_cu', stage: 'nearRadio', line: 'v4', pre: 0.3, post: 2.0, radio: lt => lt < 1.2 ? 1 : (Math.sin(lt * 41) > 0 ? 0.8 : 0.2), sfx: [{at: 1.05, f: SFX('static_burst'), vol: 0.75}]}, // "To Sergeant..." and static swallows it
    {shot: 'ryze_ncu', stage: 'nearRadio', line: 'r3', pre: 0.8, post: 1.6, radio: 0.8, acts: {Ryze: {look: RADIO}}, sfx: [{at: 0, f: SFX('static_burst'), vol: 0.25}]},
    {shot: 'group_n', stage: 'nearRadio', line: 'v5', pre: 0.5, post: 0.8, radio: 1, acts: Object.fromEntries(['Ryze', 'Fitz', 'Zane', 'Brick', 'Jett'].map((k, i) => [k, {look: [[0, RADIO], [1.0 + i * 0.35, 'Pip']], slowLook: true}]))}, // everyone turns slowly to Pip
    {shot: 'pip_ncu', stage: 'nearRadio', line: 'v6', pre: 0.4, post: 0.6, radio: 1},
    {shot: 'pip_ncu', stage: 'nearRadio', dur: 2.2, radio: lt => 1 - sm(0.2, 0.7, lt), sfx: [{at: 0.2, f: SFX('radio_off'), vol: 0.6}]}, // static, and the radio goes dark
    {tag: 'away', shot: 'away_w', stage: 'turnAway', dur: 6.0, radio: 0}, // long silence; one by one they turn their backs to give him the moment
    {shot: 'brick_a', stage: 'away', line: 'b8', pre: 0.4, post: 0.4, radio: 0},
    {shot: 'pip_ncu', stage: 'away', line: 'p3', pre: 0.4, post: 0.4, radio: 0},
    {shot: 'fitz_a', stage: 'away', line: 'f6', pre: 0.3, post: 0.3, radio: 0},
    {shot: 'pip_ncu', stage: 'away', line: 'p4', pre: 0.3, post: 0.6, radio: 0},
    {shot: 'zane_a', stage: 'away', line: 'z8', pre: 0.4, post: 0.3, radio: 0},
    {shot: 'pip_ncu', stage: 'away', line: 'p5', pre: 0.3, post: 0.3, radio: 0},
    {shot: 'zane_a', stage: 'away', line: 'z9', pre: 0.3, post: 0.6, radio: 0},
    {shot: 'ryze_a', stage: 'away', line: 'r4', pre: 0.4, post: 0.3, radio: 0},
    {shot: 'pip_ncu', stage: 'away', line: 'p6', pre: 0.3, post: 0.3, radio: 0},
    {shot: 'ryze_a', stage: 'away', line: 'r5', pre: 0.3, post: 0.4, radio: 0},
    {shot: 'pip_ncu', stage: 'away', line: 'p7', pre: 0.5, post: 0.6, radio: 0},
    {shot: 'jett_a', stage: 'away', line: 'j6', pre: 0.3, post: 0.6, radio: 0},
    {shot: 'away_w', stage: 'away', dur: 3.4, radio: flick(0.6, 1.0), sfx: [{at: 0.5, f: SFX('bells_radio'), vol: 0.22}]}, // one more crackle: faint bells
    {shot: 'brick_a', stage: 'away', line: 'b9', pre: 0.2, post: 1.2, radio: lt => 1 - sm(0.8, 1.6, lt)},
    {shot: 'end_hold', stage: 'away', dur: 4.6, radio: 0, titleCard: true},
  ],
};
for (const b of ep.beats) for (const x of b.sfx || []) if (!x.vol) b.sfx = b.sfx.filter(y => y.vol); // drop the placeholders
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = {r: 'Ryze', f: 'Fitz', p: 'Pip', z: 'Zane', b: 'Brick', j: 'Jett', w: 'Radio', v: 'Radio'}[b.line[0]];
ep.vcams = ep.cams;

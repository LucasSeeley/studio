// HOSTILE TERMS — Episode 8 "Trade Deadline"
const PI = Math.PI;
const {tall} = require('../shots');
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, clamp((lt - at) / dur)); v[1] = null; return v; };
// neutral ground in front of the big rock: u runs between the teams, n points away from the rock (toward camera)
const u = [-1, 0];
const n = [-u[1], u[0]];                                      // (0, -1)
const C = [0, -8.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI;
const head = (a, b) => at(a, b, 1.5);
const camFor = (a, b, side) => ({pos: at(a + side * 2.8, b + 0.6, 1.74), look: at(a, b, 1.5), fov: 23}); // from the other team's side, on the camera side of the line
const yawTo = (p, q) => Math.atan2(q[0] - p[0], q[2] - p[2]);

// each team side by side facing the other, 4.4m apart
const SPOT = {Pip: [-2.2, -0.9], Ryze: [-2.2, 0], Fitz: [-2.2, 0.9], Brick: [2.2, -0.9], Zane: [2.2, 0], Jett: [2.2, 0.9]};
const stand = (pos, yaw) => ({pos: at(...pos), yaw, idleLook: 'speaker'});
const standoff = {
  Ryze: stand(SPOT.Ryze, FACE_U), Pip: stand(SPOT.Pip, FACE_U - 0.25), Fitz: stand(SPOT.Fitz, FACE_U + 0.25),
  Zane: stand(SPOT.Zane, FACE_BACK), Brick: stand(SPOT.Brick, FACE_BACK - 0.25), Jett: stand(SPOT.Jett, FACE_BACK + 0.25),
};
// the swap: Pip takes Jett's spot, Jett takes Pip's, passing each other in the middle
const PIP_NEW = SPOT.Jett, JETT_NEW = SPOT.Pip, SW = 4.4;
const two = (p0, mid, p1) => {
  const A = at(...p0), M = at(...mid), B = at(...p1);
  return {pos: lt => lt < SW / 2 ? path(A, M, 0, SW / 2)(lt) : path(M, B, SW / 2, SW / 2)(lt),
    yaw: lt => lt < SW / 2 ? yawTo(A, M) : yawTo(M, B), walk: lt => lt < SW ? 1 : 0};
};
const swap = {...standoff,
  Pip: {...two(SPOT.Pip, [0, 0.8], PIP_NEW), look: at(2.2, 0, 1.6)},
  Jett: {...two(SPOT.Jett, [0, -0.8], JETT_NEW), look: at(-2.2, 0, 1.6)},
  Ryze: {...standoff.Ryze, look: at(0, 0, 1.5)}, Fitz: {...standoff.Fitz, look: [[0, at(0, 0, 1.5)], [2.6, at(-2.2, -0.9, 1.5)]]},
  Zane: {...standoff.Zane, look: at(0, 0, 1.5)}, Brick: {...standoff.Brick, look: at(0, 0, 1.5)},
};
const after = {...standoff, Pip: stand(PIP_NEW, FACE_BACK + 0.25), Jett: stand(JETT_NEW, FACE_U - 0.25)};

module.exports = {
  id: 'ep8', file: 'Hostile Terms - Ep 8 - Trade Deadline',
  voiceDir: 'voices_ep8/lines',
  speakers: {z1: 'Zane', r1: 'Ryze', z2: 'Zane', f1: 'Fitz', z3: 'Zane', j1: 'Jett', z4: 'Zane', j2: 'Jett', r2: 'Ryze', z5: 'Zane', j3: 'Jett', p1: 'Pip', f2: 'Fitz', p2: 'Pip',
    r3: 'Ryze', b1: 'Brick', f3: 'Fitz', b2: 'Brick', p3: 'Pip', f4: 'Fitz', p4: 'Pip', j4: 'Jett', f5: 'Fitz', j5: 'Jett', z6: 'Zane', p5: 'Pip', z7: 'Zane', r4: 'Ryze'},
  title: {sub: 'Episode 8 - Trade Deadline'},
  stages: {standoff, swap, after},
  cams: {
    est: {pos: at(-8, 11, 6.0), pos2: at(-6.5, 8.5, 4.2), look: at(0.5, -0.5, 0.8), fov: 46},
    ryze_cu: camFor(...SPOT.Ryze, 1), pip_cu: camFor(...SPOT.Pip, 1), fitz_cu: camFor(...SPOT.Fitz, 1),
    zane_cu: camFor(...SPOT.Zane, -1), jett_cu: camFor(...SPOT.Jett, -1), brick_cu: camFor(...SPOT.Brick, -1),
    jett_knack: camFor(...JETT_NEW, 1), pip_bolt: camFor(...PIP_NEW, -1),
    wide: {pos: at(-5.0, 6.0, 2.7), pos2: at(-4.6, 5.6, 2.6), look: at(0.6, -0.3, 1.0), fov: 48},
    swap_wide: {pos: at(0, 6.2, 2.4), look: at(0, 0, 1.0), fov: 50},
    end_wide: {pos: at(-6, 8, 3.5), pos2: at(-10, 13, 8), look: at(0.5, -1, 0.8), fov: 44},
  },
  beats: [
    {shot: 'est', stage: 'standoff', dur: 3.4},
    {shot: 'zane_cu', stage: 'standoff', line: 'z1', pre: 0.3, acts: {Zane: {look: 'Ryze', arm: lt => lt > 1.8 ? 0.6 : 0}}},
    {shot: 'ryze_cu', stage: 'standoff', line: 'r1', pre: 0.4, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'standoff', line: 'z2', pre: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'fitz_cu', stage: 'standoff', line: 'f1', pre: 0.4, acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'standoff', line: 'z3', pre: 0.3, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'jett_cu', stage: 'standoff', line: 'j1', pre: 0.5, acts: {Jett: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'standoff', line: 'z4', acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett_cu', stage: 'standoff', line: 'j2', acts: {Jett: {look: 'Zane'}}},
    {shot: 'ryze_cu', stage: 'standoff', line: 'r2', pre: 0.5, acts: {Ryze: {look: [[0, 'Jett'], [1.0, 'Zane']]}}},
    {shot: 'zane_cu', stage: 'standoff', line: 'z5', acts: {Zane: {look: 'Ryze'}}},
    {shot: 'jett_cu', stage: 'standoff', line: 'j3', pre: 0.4, acts: {Jett: {look: 'Zane'}}},
    {shot: 'pip_cu', stage: 'standoff', line: 'p1', pre: 0.6, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'fitz_cu', stage: 'standoff', line: 'f2', pre: 0.3, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'standoff', line: 'p2', acts: {Pip: {look: 'Fitz'}}},
    {shot: 'ryze_cu', stage: 'standoff', line: 'r3', pre: 0.6, acts: {Ryze: {look: 'Zane', arm: lt => lt > 1.2 ? 0.7 : 0}}},
    {shot: 'brick_cu', stage: 'standoff', line: 'b1', pre: 0.5, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'fitz_cu', stage: 'standoff', line: 'f3', pre: 0.3, acts: {Fitz: {look: 'Brick'}}},
    {shot: 'brick_cu', stage: 'standoff', line: 'b2', pre: 0.4, post: 0.6, acts: {Brick: {look: 'Fitz'}}},
    {shot: 'pip_cu', stage: 'standoff', line: 'p3', pre: 0.5, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'standoff', line: 'f4', acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'standoff', line: 'p4', pre: 0.3, post: 0.4, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'swap_wide', stage: 'swap', dur: SW + 0.5},
    {shot: 'jett_knack', stage: 'after', line: 'j4', pre: 0.5, acts: {Jett: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'after', line: 'f5', pre: 0.3, acts: {Fitz: {look: 'Jett'}}},
    {shot: 'jett_knack', stage: 'after', line: 'j5', pre: 0.5, post: 0.4, acts: {Jett: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'after', line: 'z6', pre: 0.4, acts: {Zane: {look: 'Pip'}}},
    {shot: 'pip_bolt', stage: 'after', line: 'p5', pre: 0.4, post: 1.0, acts: {Pip: {look: 'Zane'}}},
    {shot: 'wide', stage: 'after', dur: 1.4},
    {shot: 'zane_cu', stage: 'after', line: 'z7', pre: 0.2, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'after', line: 'r4', pre: 0.5, post: 0.6, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'end_wide', stage: 'after', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

// phone cut: the close-ups kept where they are, re-lensed for the tall frame; wides use the wide framing
module.exports.vcams = Object.fromEntries(['ryze_cu', 'pip_cu', 'fitz_cu', 'zane_cu', 'jett_cu', 'brick_cu', 'jett_knack', 'pip_bolt'].map(k => ['v_' + k, tall(module.exports.cams[k])]));

// HOSTILE TERMS — Episode 11 "Returns Policy" (Pip and Jett get traded back)
const PI = Math.PI;
const {tall} = require('../shots');
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const path = (from, to, t0, dur) => lt => { const v = lerp(from, to, clamp((lt - t0) / dur)); v[1] = null; return v; };
const u = [-1, 0];
const n = [-u[1], u[0]];
const C = [0, -8.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI;
const camFor = (a, b, side) => ({pos: at(a + side * 2.8, b + 0.6, 1.74), look: at(a, b, 1.5), fov: 23});
const yawTo = (p, q) => Math.atan2(q[0] - p[0], q[2] - p[2]);

// start: where episode 10 left them (Jett on Knack, Pip on Bolt)
const SPOT = {Jett: [-2.2, -0.9], Ryze: [-2.2, 0], Fitz: [-2.2, 0.9], Brick: [2.2, -0.9], Zane: [2.2, 0], Pip: [2.2, 0.9]};
const stand = (pos, yaw) => ({pos: at(...pos), yaw, idleLook: 'speaker'});
const across = {
  Ryze: stand(SPOT.Ryze, FACE_U), Jett: stand(SPOT.Jett, FACE_U - 0.25), Fitz: stand(SPOT.Fitz, FACE_U + 0.25),
  Zane: stand(SPOT.Zane, FACE_BACK), Brick: stand(SPOT.Brick, FACE_BACK - 0.25), Pip: stand(SPOT.Pip, FACE_BACK + 0.25),
};
// the swap back: each walks to the other's spot, passing in the middle
const PIP_HOME = SPOT.Jett, JETT_HOME = SPOT.Pip, SW = 4.4;
const two = (p0, mid, p1) => {
  const A = at(...p0), M = at(...mid), B = at(...p1);
  return {pos: lt => lt < SW / 2 ? path(A, M, 0, SW / 2)(lt) : path(M, B, SW / 2, SW / 2)(lt),
    yaw: lt => lt < SW / 2 ? yawTo(A, M) : yawTo(M, B), walk: lt => lt < SW ? 1 : 0};
};
const swap = {...across,
  Pip: {...two(SPOT.Pip, [0, 0.8], PIP_HOME), look: at(-2.2, 0.9, 1.6)},
  Jett: {...two(SPOT.Jett, [0, -0.8], JETT_HOME), look: at(2.2, 0, 1.6)},
  Ryze: {...across.Ryze, look: at(0, 0, 1.5)}, Fitz: {...across.Fitz, look: at(0, 0.4, 1.5)},
  Zane: {...across.Zane, look: at(0, 0, 1.5)}, Brick: {...across.Brick, look: at(0, 0, 1.5)},
};
// home: Pip back beside Ryze, turned toward Fitz
const home = {...across, Pip: stand(PIP_HOME, FACE_U + 0.6), Jett: stand(JETT_HOME, FACE_BACK + 0.25), Fitz: stand(SPOT.Fitz, FACE_U - 0.5)};

module.exports = {
  id: 'ep11', file: 'Hostile Terms - Ep 11 - Returns Policy',
  voiceDir: 'voices_ep11/lines',
  speakers: {z1: 'Zane', r1: 'Ryze', z2: 'Zane', b1: 'Brick', p1: 'Pip', b2: 'Brick', z3: 'Zane', r2: 'Ryze', p2: 'Pip', z4: 'Zane', f1: 'Fitz', j1: 'Jett', f2: 'Fitz', j2: 'Jett',
    r3: 'Ryze', f3: 'Fitz', r4: 'Ryze', z5: 'Zane', r5: 'Ryze', z6: 'Zane', r6: 'Ryze', z7: 'Zane', r7: 'Ryze', p3: 'Pip', f4: 'Fitz', p4: 'Pip', f5: 'Fitz', p5: 'Pip'},
  title: {sub: 'Episode 11 - Returns Policy'},
  stages: {across, swap, home},
  cams: {
    est: {pos: at(-8, 11, 6.0), pos2: at(-6.5, 8.5, 4.2), look: at(0.5, -0.5, 0.8), fov: 46},
    ryze_cu: camFor(...SPOT.Ryze, 1), jett_cu: camFor(...SPOT.Jett, 1), fitz_cu: camFor(...SPOT.Fitz, 1),
    zane_cu: camFor(...SPOT.Zane, -1), pip_cu: camFor(...SPOT.Pip, -1), brick_cu: camFor(...SPOT.Brick, -1),
    pip_home: camFor(...PIP_HOME, 1),
    knack_group: {pos: at(1.2, 1.4, 1.8), pos2: at(1.0, 1.3, 1.78), look: at(-2.2, 0, 1.3), fov: 42},
    wide: {pos: at(-5.0, 6.0, 2.7), pos2: at(-4.6, 5.6, 2.6), look: at(0.6, -0.3, 1.0), fov: 48},
    swap_wide: {pos: at(0, 6.2, 2.4), look: at(0, 0, 1.0), fov: 50},
    end_wide: {pos: at(-6, 8, 3.5), pos2: at(-10, 13, 8), look: at(0.5, -1, 0.8), fov: 44},
  },
  beats: [
    {shot: 'est', stage: 'across', dur: 3.2},
    {shot: 'zane_cu', stage: 'across', line: 'z1', pre: 0.3, acts: {Zane: {look: 'Ryze', arm: lt => lt > 0.3 ? 0.6 : 0}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r1', pre: 0.4, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'across', line: 'z2', pre: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'brick_cu', stage: 'across', line: 'b1', pre: 0.4, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'pip_cu', stage: 'across', line: 'p1', pre: 0.4, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'brick_cu', stage: 'across', line: 'b2', pre: 0.5, post: 0.4, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'zane_cu', stage: 'across', line: 'z3', pre: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r2', pre: 0.3, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'pip_cu', stage: 'across', line: 'p2', pre: 0.3, post: 0.4, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'zane_cu', stage: 'across', line: 'z4', pre: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'fitz_cu', stage: 'across', line: 'f1', pre: 0.4, acts: {Fitz: {look: 'Zane'}}},
    {shot: 'jett_cu', stage: 'across', line: 'j1', pre: 0.3, acts: {Jett: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'across', line: 'f2', pre: 0.4, acts: {Fitz: {look: 'Jett'}}},
    {shot: 'jett_cu', stage: 'across', line: 'j2', pre: 0.6, acts: {Jett: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r3', pre: 0.4, acts: {Ryze: {look: 'Jett'}}},
    {shot: 'fitz_cu', stage: 'across', line: 'f3', pre: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r4', pre: 0.4, post: 0.4, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'zane_cu', stage: 'across', line: 'z5', pre: 0.4, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r5', pre: 0.4, acts: {Ryze: {look: 'Zane', arm: lt => lt > 0.6 ? 0.6 : 0}}},
    {shot: 'zane_cu', stage: 'across', line: 'z6', pre: 0.2, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r6', pre: 0.5, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'across', line: 'z7', pre: 0.2, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r7', pre: 0.6, post: 0.5, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'swap_wide', stage: 'swap', dur: SW + 0.5},
    {shot: 'pip_home', stage: 'home', line: 'p3', pre: 0.3, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'home', line: 'f4', pre: 0.4, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_home', stage: 'home', line: 'p4', pre: 0.3, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'home', line: 'f5', pre: 0.5, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_home', stage: 'home', line: 'p5', pre: 0.4, post: 0.8, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'end_wide', stage: 'home', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

// phone cut: the close-ups kept where they are, re-lensed for the tall frame; wides and huddles use the wide framing
module.exports.vcams = Object.fromEntries(Object.keys(module.exports.cams).filter(k => k.endsWith('_cu') || k === 'pip_home').map(k => ['v_' + k, tall(module.exports.cams[k])]));

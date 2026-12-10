// HOSTILE TERMS — Episode 12 "Talent Show" (back in original teams, at the broken tank)
const PI = Math.PI;
const {tall} = require('../shots');
const TANK = [12, 5];
const u = [-Math.cos(2.3), Math.sin(2.3)];
const n = [-u[1], u[0]];
const C = [TANK[0] + n[0] * 5.5, TANK[1] + n[1] * 5.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI;
const camFor = (a, b, side) => ({pos: at(a + side * 2.8, b + 0.6, 1.74), look: at(a, b, 1.5), fov: 23});

const SPOT = {Pip: [-2.2, -0.9], Ryze: [-2.2, 0], Fitz: [-2.2, 0.9], Brick: [2.2, -0.9], Zane: [2.2, 0], Jett: [2.2, 0.9]};
const stand = (name, yaw) => ({pos: at(...SPOT[name]), yaw, idleLook: 'speaker'});
const all = {
  Ryze: stand('Ryze', FACE_U), Pip: stand('Pip', FACE_U - 0.25), Fitz: stand('Fitz', FACE_U + 0.25),
  Zane: stand('Zane', FACE_BACK), Brick: stand('Brick', FACE_BACK - 0.25), Jett: stand('Jett', FACE_BACK + 0.25),
};
// Pip's act: everyone stares at him, he stares straight ahead
const lookPip = {Ryze: {look: 'Pip'}, Fitz: {look: 'Pip'}, Zane: {look: 'Pip'}, Brick: {look: 'Pip'}, Jett: {look: 'Pip'}, Pip: {look: at(2.2, -0.9, 1.6)}};

module.exports = {
  id: 'ep12', file: 'Hostile Terms - Ep 12 - Talent Show',
  voiceDir: 'voices_ep12/lines',
  speakers: {z1: 'Zane', r1: 'Ryze', z2: 'Zane', f1: 'Fitz', z3: 'Zane', b1: 'Brick', j1: 'Jett', f2: 'Fitz', j2: 'Jett', b2: 'Brick', r2: 'Ryze', p1: 'Pip', z4: 'Zane',
    f3: 'Fitz', p2: 'Pip', f4: 'Fitz', b3: 'Brick', z5: 'Zane', b4: 'Brick', r3: 'Ryze', b5: 'Brick', r4: 'Ryze', b6: 'Brick', r5: 'Ryze', p3: 'Pip'},
  title: {sub: 'Episode 12 - Talent Show'},
  stages: {all},
  cams: {
    est: {pos: at(-6, 11, 4.2), pos2: at(-4.5, 9, 3.4), look: at(0, -2, 1.0), fov: 44},
    ryze_cu: camFor(...SPOT.Ryze, 1), pip_cu: camFor(...SPOT.Pip, 1), fitz_cu: camFor(...SPOT.Fitz, 1),
    zane_cu: camFor(...SPOT.Zane, -1), jett_cu: camFor(...SPOT.Jett, -1), brick_cu: camFor(...SPOT.Brick, -1),
    knack_group: {pos: at(1.2, 1.4, 1.8), pos2: at(1.0, 1.3, 1.78), look: at(-2.2, 0, 1.3), fov: 42},
    wide: {pos: at(-5.6, 6.0, 2.8), pos2: at(-5.2, 5.6, 2.7), look: at(0.8, -1.4, 1.0), fov: 50},
    quiet_wide: {pos: at(0, 6.4, 2.2), pos2: at(0, 5.6, 2.0), look: at(0, -0.2, 1.1), fov: 52},
    end_wide: {pos: at(-4, 8.5, 3.5), pos2: at(-5.5, 13, 7.5), look: at(0.5, -2, 0.8), fov: 44},
  },
  beats: [
    {shot: 'est', stage: 'all', dur: 3.4},
    {shot: 'zane_cu', stage: 'all', line: 'z1', pre: 0.3, acts: {Zane: {look: 'Ryze', arm: lt => lt > 0.4 ? 0.6 : 0}}},
    {shot: 'ryze_cu', stage: 'all', line: 'r1', pre: 0.5, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'all', line: 'z2', pre: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'fitz_cu', stage: 'all', line: 'f1', pre: 0.4, acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'all', line: 'z3', pre: 0.3, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'brick_cu', stage: 'all', line: 'b1', pre: 0.6, post: 0.4, acts: {Brick: {look: 'Fitz'}}},
    {shot: 'jett_cu', stage: 'all', line: 'j1', pre: 0.4, acts: {Jett: {look: 'Brick'}}},
    {shot: 'fitz_cu', stage: 'all', line: 'f2', pre: 0.2, acts: {Fitz: {look: 'Jett'}}},
    {shot: 'jett_cu', stage: 'all', line: 'j2', pre: 0.3, acts: {Jett: {look: 'Brick'}}},
    {shot: 'brick_cu', stage: 'all', line: 'b2', pre: 0.1, post: 0.4, acts: {Brick: {look: 'Jett'}}},
    {shot: 'ryze_cu', stage: 'all', line: 'r2', pre: 0.4, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'all', line: 'p1', pre: 0.5, post: 0.3, acts: {Pip: {look: 'Brick'}}},
    {shot: 'quiet_wide', stage: 'all', dur: 3.2, acts: lookPip},
    {shot: 'pip_cu', stage: 'all', dur: 1.4, acts: lookPip},
    {shot: 'zane_cu', stage: 'all', line: 'z4', pre: 0.2, acts: {...lookPip, Zane: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'all', line: 'f3', pre: 0.4, acts: {...lookPip, Fitz: {look: 'Zane'}}},
    {shot: 'pip_cu', stage: 'all', line: 'p2', pre: 1.0, acts: {...lookPip, Pip: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'all', line: 'f4', pre: 0.5, post: 0.4, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'brick_cu', stage: 'all', line: 'b3', pre: 0.6, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'zane_cu', stage: 'all', line: 'z5', pre: 0.1, acts: {Zane: {look: 'Brick', arm: lt => lt > 0.3 ? 0.7 : 0}}},
    {shot: 'brick_cu', stage: 'all', line: 'b4', pre: 0.5, post: 0.4, acts: {Brick: {look: 'Zane'}}},
    {shot: 'ryze_cu', stage: 'all', line: 'r3', pre: 0.3, acts: {Ryze: {look: 'Brick', arm: lt => lt > 0.3 ? 0.8 : 0}}},
    {shot: 'brick_cu', stage: 'all', line: 'b5', pre: 0.4, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'all', line: 'r4', pre: 0.4, acts: {Ryze: {look: 'Brick'}}},
    {shot: 'brick_cu', stage: 'all', line: 'b6', pre: 0.5, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'all', line: 'r5', pre: 0.4, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'all', line: 'p3', pre: 0.8, post: 1.0, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'end_wide', stage: 'all', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

// phone cut: the close-ups kept where they are, re-lensed for the tall frame; wides and huddles use the wide framing
module.exports.vcams = Object.fromEntries(Object.keys(module.exports.cams).filter(k => k.endsWith('_cu') || k === 'pip_home').map(k => ['v_' + k, tall(module.exports.cams[k])]));

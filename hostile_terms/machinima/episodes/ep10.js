// HOSTILE TERMS — Episode 10 "Arms Race" (Jett on Knack, Pip on Bolt)
const PI = Math.PI;
const {tall} = require('../shots');
const u = [-1, 0];
const n = [-u[1], u[0]];
const C = [0, -8.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI;
const camFor = (a, b, side) => ({pos: at(a + side * 2.8, b + 0.6, 1.74), look: at(a, b, 1.5), fov: 23});

// same spots as the end of episode 8
const SPOT = {Jett: [-2.2, -0.9], Ryze: [-2.2, 0], Fitz: [-2.2, 0.9], Brick: [2.2, -0.9], Zane: [2.2, 0], Pip: [2.2, 0.9]};
const stand = (pos, yaw) => ({pos: at(...pos), yaw, idleLook: 'speaker'});
// both sides shouting across
const across = {
  Ryze: stand(SPOT.Ryze, FACE_U), Jett: stand(SPOT.Jett, FACE_U - 0.25), Fitz: stand(SPOT.Fitz, FACE_U + 0.25),
  Zane: stand(SPOT.Zane, FACE_BACK), Brick: stand(SPOT.Brick, FACE_BACK - 0.25), Pip: stand(SPOT.Pip, FACE_BACK + 0.25),
};
// each side questioning its new man: half-turned toward each other
const huddle = {
  Ryze: stand(SPOT.Ryze, FACE_U + 0.5), Jett: stand(SPOT.Jett, FACE_U + 0.3), Fitz: stand(SPOT.Fitz, FACE_U - 0.6),
  Zane: stand(SPOT.Zane, FACE_BACK - 0.5), Pip: stand(SPOT.Pip, FACE_BACK + 0.6), Brick: stand(SPOT.Brick, FACE_BACK + 0.3),
};

module.exports = {
  id: 'ep10', file: 'Hostile Terms - Ep 10 - Arms Race',
  voiceDir: 'voices_ep10/lines',
  speakers: {r1: 'Ryze', f1: 'Fitz', r2: 'Ryze', f2: 'Fitz', j1: 'Jett', r3: 'Ryze', j2: 'Jett', z1: 'Zane', b1: 'Brick', r4: 'Ryze', f3: 'Fitz', r5: 'Ryze', f4: 'Fitz',
    r6: 'Ryze', f5: 'Fitz', z2: 'Zane', p1: 'Pip', p2: 'Pip', b2: 'Brick', p3: 'Pip', r7: 'Ryze', z3: 'Zane', j3: 'Jett', b3: 'Brick', p4: 'Pip', f6: 'Fitz'},
  title: {sub: 'Episode 10 - Arms Race'},
  stages: {across, huddle},
  cams: {
    est: {pos: at(-8, 11, 6.0), pos2: at(-6.5, 8.5, 4.2), look: at(0.5, -0.5, 0.8), fov: 46},
    knack_huddle: {pos: at(1.2, 1.4, 1.8), pos2: at(1.0, 1.3, 1.78), look: at(-2.2, 0, 1.3), fov: 42},
    bolt_group: {pos: at(-1.2, 1.4, 1.8), pos2: at(-1.0, 1.3, 1.78), look: at(2.2, 0, 1.3), fov: 42},
    ryze_cu: camFor(...SPOT.Ryze, 1), jett_cu: camFor(...SPOT.Jett, 1), fitz_cu: camFor(...SPOT.Fitz, 1),
    zane_cu: camFor(...SPOT.Zane, -1), pip_cu: camFor(...SPOT.Pip, -1), brick_cu: camFor(...SPOT.Brick, -1),
    wide: {pos: at(-5.0, 6.0, 2.7), pos2: at(-4.6, 5.6, 2.6), look: at(0.6, -0.3, 1.0), fov: 48},
    end_wide: {pos: at(-6, 8, 3.5), pos2: at(-10, 13, 8), look: at(0.5, -1, 0.8), fov: 44},
  },
  beats: [
    {shot: 'est', stage: 'across', dur: 3.2},
    {shot: 'knack_huddle', stage: 'huddle', line: 'r1', pre: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'huddle', line: 'f1', pre: 0.4, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'huddle', line: 'r2', pre: 0.3, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'huddle', line: 'f2', pre: 0.6, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'jett_cu', stage: 'huddle', line: 'j1', pre: 0.4, acts: {Jett: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'huddle', line: 'r3', pre: 0.3, acts: {Ryze: {look: 'Jett'}}},
    {shot: 'jett_cu', stage: 'across', line: 'j2', pre: 0.4, acts: {Jett: {look: [[0, 'Ryze'], [1.6, 'Zane']]}}},
    {shot: 'zane_cu', stage: 'across', line: 'z1', pre: 0.1, acts: {Zane: {look: 'Jett', arm: lt => lt > 0.2 ? 0.7 : 0}}},
    {shot: 'brick_cu', stage: 'across', line: 'b1', pre: 0.5, post: 0.4, acts: {Brick: {look: 'Jett'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r4', pre: 0.4, acts: {Ryze: {look: 'Zane', arm: lt => lt > 1.4 ? 0.6 : 0}}},
    {shot: 'fitz_cu', stage: 'across', line: 'f3', pre: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r5', pre: 0.3, acts: {Ryze: {look: [[0, 'Fitz']]}}},
    {shot: 'fitz_cu', stage: 'across', line: 'f4', pre: 1.2, acts: {Fitz: {look: [[0, at(-2.6, 1.4, 0.9)], [1.0, 'Ryze']]}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r6', pre: 0.4, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'across', line: 'f5', pre: 0.4, post: 0.3, acts: {Fitz: {look: [[0, 'Ryze'], [1.4, 'Pip']]}}},
    {shot: 'wide', stage: 'across', dur: 1.4, acts: {Ryze: {look: 'Pip'}, Fitz: {look: 'Pip'}, Jett: {look: 'Pip'}, Zane: {look: 'Pip'}, Brick: {look: 'Pip'}, Pip: {look: 'Fitz'}}},
    {shot: 'zane_cu', stage: 'across', line: 'z2', pre: 0.2, acts: {Zane: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'across', line: 'p1', pre: 0.3, post: 0.7, acts: {Pip: {look: 'Zane'}}},
    {shot: 'pip_cu', stage: 'across', line: 'p2', pre: 0.1, acts: {Pip: {look: 'Zane'}}},
    {shot: 'brick_cu', stage: 'across', line: 'b2', pre: 0.4, acts: {Brick: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'across', line: 'p3', pre: 0.4, post: 0.6, acts: {Pip: {look: 'Brick'}}},
    {shot: 'ryze_cu', stage: 'across', line: 'r7', pre: 0.4, acts: {Ryze: {look: 'Zane', arm: lt => lt > 0.6 ? 0.7 : 0}}},
    {shot: 'zane_cu', stage: 'across', line: 'z3', pre: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'jett_cu', stage: 'across', line: 'j3', pre: 0.5, acts: {Jett: {look: 'Pip'}}},
    {shot: 'brick_cu', stage: 'across', line: 'b3', pre: 0.6, post: 0.4, acts: {Brick: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'across', line: 'p4', pre: 0.5, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'fitz_cu', stage: 'across', line: 'f6', pre: 0.5, post: 0.8, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'end_wide', stage: 'across', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

// phone cut: the close-ups kept where they are, re-lensed for the tall frame; wides and huddles use the wide framing
module.exports.vcams = Object.fromEntries(Object.keys(module.exports.cams).filter(k => k.endsWith('_cu') || k === 'pip_home').map(k => ['v_' + k, tall(module.exports.cams[k])]));

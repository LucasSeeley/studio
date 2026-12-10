// HOSTILE TERMS — Episode 6 "Happy Birthday, Pip"
const PI = Math.PI;
const {tall} = require('../shots');
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, clamp((lt - at) / dur)); v[1] = null; return v; };
const CAKE = {pos: [-13.4, null, 2.0]};
const knack = {
  Pip: {pos: [-14.6, null, 1.6], yaw: -2.16, idleLook: 'speaker'},
  Fitz: {pos: [-15.8, null, 0.8], yaw: 0.98, idleLook: 'speaker'},
  Ryze: {pos: [-16.4, null, 2.6], yaw: 2.08, idleLook: 'speaker'},
};
const knackEast = {
  Pip: {pos: [-14.6, null, 1.6], yaw: PI / 2, idleLook: 'speaker'},
  Fitz: {pos: [-15.8, null, 0.8], yaw: PI / 2 - 0.3, idleLook: 'speaker'},
  Ryze: {pos: [-16.4, null, 2.6], yaw: PI / 2 + 0.2, idleLook: 'speaker'},
};
const bolt = {
  Zane: {pos: [-12.2, null, 1.0], yaw: -PI / 2, idleLook: 'speaker'},
  Brick: {pos: [-11.7, null, 2.5], yaw: -PI / 2, idleLook: 'speaker'},
  Jett: {pos: [-12.4, null, 3.7], yaw: -PI / 2 - 0.3, idleLook: 'speaker'},
};
const walkers = { // they come round the rock (clear of it and the ledge), then stop
  Zane: {pos: path([-6.4, 0, 0.6], [-9.0, 0, 0.9], 0, 2.0), yaw: -PI / 2, walk: lt => lt < 2.0 ? 1 : 0, idleLook: [-15, 1.6, 1.5]},
  Brick: {pos: path([-5.9, 0, 2.2], [-8.1, 0, 2.4], 0, 1.7), yaw: -PI / 2, walk: lt => lt < 1.7 ? 1 : 0, idleLook: [-15, 1.6, 1.5]},
  Jett: {pos: path([-6.1, 0, 3.6], [-8.7, 0, 3.8], 0, 2.0), yaw: -PI / 2, walk: lt => lt < 2.0 ? 1 : 0, idleLook: [-15, 1.6, 1.5]},
};

module.exports = {
  id: 'ep6', file: 'Hostile Terms - Ep 6 - Happy Birthday Pip',
  voiceDir: 'voices_ep6/lines',
  speakers: {p1: 'Pip', f1: 'Fitz', p2: 'Pip', f2: 'Fitz', p3: 'Pip', r1: 'Ryze', f3: 'Fitz', r2: 'Ryze', p4: 'Pip', r3: 'Ryze', z1: 'Zane', j1: 'Jett',
    b1: 'Brick', z2: 'Zane', j2: 'Jett', f4: 'Fitz', p5: 'Pip', f5: 'Fitz', p6: 'Pip', b2: 'Brick', p7: 'Pip', f6: 'Fitz', p8: 'Pip', r4: 'Ryze', z3: 'Zane', r5: 'Ryze'},
  title: {sub: 'Episode 6 - Happy Birthday Pip'},
  stages: {
    knack,
    walk: {...knackEast, ...walkers},
    party: {...knackEast, ...bolt, props: {cake: CAKE}},
    after: {...knackEast, ...bolt},
  },
  cams: {
    est: {pos: [-4, 4.5, 12], pos2: [-6, 3.8, 10], look: [-15, 1.0, 1.5], fov: 44},
    two_pf: {pos: [-12.9, 1.75, -1.4], pos2: [-13.2, 1.72, -1.1], look: [-15.2, 1.4, 1.2], fov: 40},
    pip_cu: {pos: [-17.4, 1.74, 1.05], look: [-14.6, 1.5, 1.6], fov: 32},
    fitz_cu: {pos: [-14.2, 1.74, 3.17], look: [-15.8, 1.5, 0.8], fov: 32},
    ryze_cu: {pos: [-14.4, 1.75, 3.7], look: [-16.4, 1.55, 2.6], fov: 36},
    knack_wide: {pos: [-12.0, 2.1, 5.6], look: [-15.4, 1.0, 1.6], fov: 42},
    bolt_walk: {pos: [-7.0, 1.6, 7.5], pos2: [-8.5, 1.6, 7.5], look: [-4.5, 1.1, 2.2], look2: [-8.5, 1.1, 2.2], fov: 42},
    party_wide: {pos: [-13.8, 2.4, 7.8], pos2: [-13.8, 2.3, 7.2], look: [-13.8, 0.8, 1.9], fov: 46},
    zane_cu: {pos: [-14.5, 1.75, 0.2], look: [-12.2, 1.55, 1.0], fov: 36},
    jett_cu: {pos: [-14.6, 1.75, 4.4], look: [-12.4, 1.55, 3.7], fov: 36},
    brick_cu: {pos: [-14.4, 1.75, 2.9], look: [-11.7, 1.55, 2.5], fov: 36},
    cake_cu: {pos: [-12.6, 0.95, 3.4], look: [-13.4, 0.3, 2.0], fov: 40},
    pip_east: {pos: [-12.9, 1.72, 2.2], look: [-14.6, 1.55, 1.6], fov: 36},
    fitz_east: {pos: [-13.7, 1.72, 0.2], look: [-15.8, 1.55, 0.8], fov: 36},
    ryze_east: {pos: [-14.2, 1.75, 3.4], look: [-16.4, 1.55, 2.6], fov: 36},
    end_wide: {pos: [-10, 5, 13], pos2: [-9, 7, 17], look: [-14, 0.8, 2], fov: 42},
  },
  beats: [
    {shot: 'est', stage: 'knack', dur: 3.0},
    {shot: 'two_pf', stage: 'knack', line: 'p1', pre: 0.3},
    {shot: 'fitz_cu', stage: 'knack', line: 'f1', pre: 0.4},
    {shot: 'pip_cu', stage: 'knack', line: 'p2', pre: 0.3},
    {shot: 'fitz_cu', stage: 'knack', line: 'f2', pre: 0.3},
    {shot: 'pip_cu', stage: 'knack', line: 'p3'},
    {shot: 'knack_wide', stage: 'knack', line: 'r1', pre: 0.5, acts: {Pip: {look: 'Ryze'}, Fitz: {look: 'Ryze'}}},
    {shot: 'fitz_cu', stage: 'knack', line: 'f3', acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'knack', line: 'r2', acts: {Ryze: {look: 'Pip', arm: lt => lt > 3.2 ? 0.8 : 0}}},
    {shot: 'pip_cu', stage: 'knack', line: 'p4', pre: 0.5, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'knack', line: 'r3', pre: 0.4, post: 0.6, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'bolt_walk', stage: 'walk', dur: 4.2},
    {shot: 'party_wide', stage: 'party', line: 'z1', pre: 0.3, acts: {Zane: {arm: lt => lt > 1.6 ? 0.7 : 0}}},
    {shot: 'cake_cu', stage: 'party', dur: 1.3},
    {shot: 'jett_cu', stage: 'party', line: 'j1', pre: 0.2, acts: {Jett: {look: [-13.4, 0.3, 2.0]}}},
    {shot: 'brick_cu', stage: 'party', line: 'b1', pre: 0.4, acts: {Brick: {look: [-13.4, 0.3, 2.0]}}},
    {shot: 'zane_cu', stage: 'party', line: 'z2', acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett_cu', stage: 'party', line: 'j2', acts: {Jett: {look: 'Zane'}}},
    {shot: 'fitz_east', stage: 'party', line: 'f4', pre: 0.4, acts: {Fitz: {look: [[0, 'Zane'], [2.0, 'Pip']]}}},
    {shot: 'pip_east', stage: 'party', line: 'p5', pre: 0.5, acts: {Pip: {look: [-13.4, 0.3, 2.0]}}},
    {shot: 'fitz_east', stage: 'party', line: 'f5', pre: 0.2, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'party_wide', stage: 'after', v: 'v_pip_east', line: 'p6', pre: 0.8, post: 1.0, acts: {Pip: {look: [-12, 1.7, 7]}}},
    {shot: 'brick_cu', stage: 'after', line: 'b2', pre: 0.3, post: 0.4, acts: {Brick: {look: 'Pip'}}},
    {shot: 'pip_east', stage: 'after', line: 'p7', pre: 0.4, acts: {Pip: {look: [[0, 'Fitz'], [2.0, 'Ryze']]}}},
    {shot: 'fitz_east', stage: 'after', line: 'f6', acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_east', stage: 'after', line: 'p8', post: 0.6, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'ryze_east', stage: 'after', line: 'r4', pre: 0.4, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'after', line: 'z3', acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_east', stage: 'after', line: 'r5', post: 0.5, acts: {Ryze: {look: 'Zane', arm: lt => lt > 0.5 ? 0.9 : 0}}},
    {shot: 'end_wide', stage: 'after', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

// phone cut: every close-up kept where it is, re-lensed for the tall frame; wides and two-shots use the wide framing
module.exports.vcams = Object.fromEntries(['pip_cu', 'fitz_cu', 'ryze_cu', 'zane_cu', 'jett_cu', 'brick_cu', 'cake_cu', 'pip_east', 'fitz_east', 'ryze_east']
  .map(k => ['v_' + k, tall(module.exports.cams[k], k === 'cake_cu' ? 1.2 : 1.8)]));

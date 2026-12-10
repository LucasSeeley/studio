// HOSTILE TERMS — Episode 2 "Confirmed Kill"
const PI = Math.PI, ROOF = 3.52;
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, clamp((lt - at) / dur)); v[1] = null; return v; };
const fitzDead = {pos: [-17.4, null, 0], yaw: PI / 2, pose: 'dead', poseT: 1, idleLook: [-14, 0.2, 0]};
const funeral = {
  Ryze: {pos: [-16.5, null, -1.7], yaw: 0, idleLook: [-16.3, 0.3, 0]},
  Pip: {pos: [-16.5, null, 1.7], yaw: PI, idleLook: [-16.3, 0.3, 0]},
  Fitz: fitzDead,
};
const boltRoof = {
  Zane: {pos: [21, ROOF, -1.8], yaw: -PI / 2, idleLook: [-16, 1, 0]},
  Brick: {pos: [21, ROOF, 0], yaw: -PI / 2, idleLook: [-16, 1, 0]},
  Jett: {pos: [21, ROOF, 1.8], yaw: -PI / 2, idleLook: [-16, 1, 0]},
};
// Bolt walks over past the north side of the rock
const walkers = {
  Zane: {pos: path([9, 0, -7.2], [1, 0, -7.6], 0, 5.5), yaw: -PI / 2 + 0.05, walk: 1, idleLook: [-10, 1.6, -7]},
  Brick: {pos: path([10.6, 0, -6.2], [2.6, 0, -6.6], 0, 5.5), yaw: -PI / 2 + 0.05, walk: 1, idleLook: [-10, 1.6, -6]},
  Jett: {pos: path([11.2, 0, -8.4], [3.2, 0, -8.8], 0, 5.5), yaw: -PI / 2 + 0.05, walk: 1, idleLook: [-10, 1.6, -8]},
};
const arrived = {
  Zane: {pos: [-13.2, null, -0.4], yaw: -PI / 2, idleLook: 'Ryze'},
  Brick: {pos: [-12.6, null, -2.2], yaw: -PI / 2 - 0.2, idleLook: 'Ryze'},
  Jett: {pos: [-12.4, null, 1.5], yaw: -PI / 2 + 0.2, idleLook: 'Ryze'},
};
const faceBolt = {Ryze: {pos: [-16.5, null, -1.7], yaw: 1.2, idleLook: 'Zane'}, Pip: {pos: [-16.5, null, 1.7], yaw: 1.9, idleLook: 'Zane'}, Fitz: fitzDead};
const fitzUp = {...faceBolt, Fitz: {pos: [-17.4, null, 0], yaw: PI / 2, idleLook: 'Zane'}};

module.exports = {
  id: 'ep2', file: 'Hostile Terms - Ep 2 - Confirmed Kill',
  voiceDir: 'voices_ep2/lines',
  speakers: {r1: 'Ryze', p1: 'Pip', r2: 'Ryze', p2: 'Pip', r3: 'Ryze', f1: 'Fitz', r4: 'Ryze', p3: 'Pip', z1: 'Zane', j1: 'Jett', z2: 'Zane', b1: 'Brick',
    z3: 'Zane', j2: 'Jett', z4: 'Zane', z5: 'Zane', r5: 'Ryze', b2: 'Brick', z6: 'Zane', f2: 'Fitz', p4: 'Pip', r6: 'Ryze', f3: 'Fitz', r7: 'Ryze', z7: 'Zane',
    p5: 'Pip', f4: 'Fitz', p6: 'Pip'},
  title: {sub: 'Episode 2 - Confirmed Kill'},
  stages: {
    funeral: {...funeral, ...boltRoof},
    walk: {...funeral, ...walkers},
    standoff: {...faceBolt, ...arrived},
    alive: {...fitzUp, ...arrived},
  },
  cams: {
    est: {pos: [-3, 6.0, 15], pos2: [-5, 5.0, 12], look: [-17, 1.2, 0], fov: 45},
    funeral_wide: {pos: [-10.6, 1.8, 1.4], pos2: [-11.2, 1.75, 1.1], look: [-16.8, 0.8, 0], fov: 42},
    ryze_cu: {pos: [-15.0, 1.75, 0.5], look: [-16.5, 1.55, -1.7], fov: 36},
    pip_cu: {pos: [-15.0, 1.75, -0.5], look: [-16.5, 1.5, 1.7], fov: 36},
    fitz_ground: {pos: [-14.4, 0.4, 0.9], pos2: [-14.6, 0.38, 0.6], look: [-15.9, 0.3, 0], fov: 42},
    bolt_roof: {pos: [16.4, 4.6, 1.4], look: [21, 4.7, 0], fov: 42},
    bolt_walk: {pos: [6.5, 1.5, -15.5], pos2: [3.5, 1.5, -15.5], look: [7.5, 1.1, -7.5], look2: [2.5, 1.1, -7.5], fov: 40},
    standoff: {pos: [-14.8, 1.9, 7.4], look: [-14.8, 0.9, -0.3], fov: 40},
    zane_cu: {pos: [-15.4, 1.75, -1.6], look: [-13.2, 1.6, -0.4], fov: 36},
    ryze_bolt: {pos: [-14.4, 1.75, -2.6], look: [-16.5, 1.6, -1.7], fov: 36},
    fitz_cu: {pos: [-15.3, 1.75, 1.2], look: [-17.4, 1.6, 0], fov: 36},
    ryze_fitz: {pos: [-17.9, 1.8, 1.0], look: [-16.5, 1.55, -1.7], fov: 36},
    pipfitz: {pos: [-14.2, 1.8, 3.4], look: [-17.0, 1.4, 0.8], fov: 40},
  },
  beats: [
    {shot: 'est', stage: 'funeral', dur: 3.0},
    {shot: 'funeral_wide', stage: 'funeral', line: 'r1', pre: 0.3},
    {shot: 'pip_cu', stage: 'funeral', line: 'p1', acts: {Pip: {look: [-16.3, 0.3, 0]}}},
    {shot: 'ryze_cu', stage: 'funeral', line: 'r2', acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'funeral', line: 'p2', acts: {Pip: {look: [[0, 'Ryze'], [3.5, [-16.3, 0.3, 0]], [6.5, 'Ryze']]}}},
    {shot: 'funeral_wide', stage: 'funeral', line: 'r3', pre: 0.5, acts: {Ryze: {shake: lt => lt < 1.2 ? 0.7 : 0}}},
    {shot: 'fitz_ground', stage: 'funeral', line: 'f1', pre: 0.6, post: 0.8},
    {shot: 'funeral_wide', stage: 'funeral', line: 'r4', pre: 0.2, acts: {Ryze: {look: [[0, [-15.8, 0.3, 0]], [1.0, 'Pip']]}, Pip: {look: [-15.8, 0.3, 0]}}},
    {shot: 'pip_cu', stage: 'funeral', line: 'p3', pre: 0.3, post: 0.6, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'bolt_roof', stage: 'funeral', line: 'z1', pre: 0.4},
    {shot: 'bolt_roof', stage: 'funeral', line: 'j1', acts: {Jett: {look: [[0, [-16, 1, 0]], [1.8, 'Zane']]}}},
    {shot: 'bolt_roof', stage: 'funeral', line: 'z2', acts: {Zane: {look: 'Brick'}}},
    {shot: 'bolt_roof', stage: 'funeral', line: 'b1', acts: {Brick: {look: 'Zane'}}},
    {shot: 'bolt_roof', stage: 'funeral', line: 'z3', pre: 0.4, acts: {Zane: {look: [[0, [-16, 1, 0]], [3.2, 'Brick'], [5.4, 'Jett']], arm: lt => lt > 5.0 ? 0.9 : 0}}},
    {shot: 'bolt_roof', stage: 'funeral', line: 'j2', acts: {Jett: {look: 'Zane'}}},
    {shot: 'bolt_roof', stage: 'funeral', line: 'z4', pre: 0.5, post: 0.4, acts: {Zane: {look: 'Jett'}}},
    {shot: 'bolt_walk', stage: 'walk', dur: 5.5},
    {shot: 'standoff', stage: 'standoff', line: 'z5', pre: 0.6},
    {shot: 'ryze_bolt', stage: 'standoff', line: 'r5'},
    {shot: 'zane_cu', stage: 'standoff', line: 'b2', pre: 0.3, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'zane_cu', stage: 'standoff', line: 'z6', acts: {Zane: {look: [[0, 'Ryze'], [3.4, [-15.8, 0.2, 0]]], arm: lt => lt > 3.4 ? 0.8 : 0}}},
    {shot: 'standoff', stage: 'alive', line: 'f2', pre: 0.2, thuds: [0.45],
      acts: {Fitz: {pose: 'topple', poseT: lt => 1 - clamp((lt - 0.15) / 0.3)}, Ryze: {look: 'Fitz'}, Pip: {look: 'Fitz'}}},
    {shot: 'pip_cu', stage: 'alive', line: 'p4', pre: 0.4, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'ryze_fitz', stage: 'alive', line: 'r6', acts: {Ryze: {look: 'Fitz', yaw: -0.49, arm: lt => lt > 0.6 ? 1 : 0}}},
    {shot: 'fitz_cu', stage: 'alive', line: 'f3', acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_fitz', stage: 'alive', line: 'r7', acts: {Ryze: {look: 'Fitz', yaw: -0.49}}},
    {shot: 'zane_cu', stage: 'alive', line: 'z7', pre: 0.9, post: 0.6, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'pipfitz', stage: 'alive', line: 'p5', pre: 0.5, acts: {Pip: {look: 'Fitz'}, Fitz: {look: 'Ryze'}}},
    {shot: 'fitz_cu', stage: 'alive', line: 'f4', acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pipfitz', stage: 'alive', line: 'p6', post: 1.6, acts: {Pip: {look: [[0, 'Fitz'], [1.2, [-16.0, 0.2, 0]], [3.5, 'Fitz']]}, Fitz: {look: 'Pip', shake: lt => lt > 4.0 ? 0.6 : 0}}},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

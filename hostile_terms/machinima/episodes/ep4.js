// HOSTILE TERMS — Episode 4 "Leverage"
const PI = Math.PI, ROOF = 3.52;
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, clamp((lt - at) / dur)); v[1] = null; return v; };
const captive = {
  Pip: {pos: [15.6, null, 0.3], yaw: PI / 2, idleLook: 'speaker'},
  Zane: {pos: [18.0, null, -1.1], yaw: -PI / 2 - 0.3, idleLook: 'Pip'},
  Jett: {pos: [17.8, null, 2.0], yaw: -PI / 2 + 0.3, idleLook: 'speaker'},
  Brick: {pos: [18.1, null, 0.6], yaw: -PI / 2, idleLook: 'speaker'}, // in front of the sandbags
};
const yell = {...captive, Zane: {pos: [20.6, ROOF, -0.6], yaw: -PI / 2, idleLook: [-20, 4, 0]}};
const knackRoof = {
  Ryze: {pos: [-20.7, ROOF, -0.7], yaw: PI / 2, idleLook: [20, 4, 0]},
  Fitz: {pos: [-20.8, ROOF, 1.2], yaw: PI / 2, idleLook: 'speaker'},
};
const later = { // six hours later: Pip has made himself at home on the Bolt roof
  Zane: {pos: [20.6, ROOF, -0.6], yaw: -PI / 2, idleLook: [-20, 4, 0]},
  Pip: {pos: [20.9, ROOF, 1.0], yaw: -PI / 2 - 0.5, idleLook: 'Zane'},
  Jett: {pos: [16.6, null, 2.0], yaw: -PI / 2, idleLook: [-20, 4, 0]},
  Brick: {pos: [16.8, null, -1.2], yaw: -PI / 2, idleLook: [-20, 4, 0]},
};
const meet = {
  Ryze: {pos: [-3.2, null, 9.0], yaw: PI / 2, idleLook: 'speaker'},
  Fitz: {pos: [-3.8, null, 10.6], yaw: PI / 2 - 0.2, idleLook: 'speaker'},
  Zane: {pos: [3.0, null, 8.9], yaw: -PI / 2, idleLook: 'speaker'},
  Brick: {pos: [3.6, null, 10.5], yaw: -PI / 2 + 0.2, idleLook: 'speaker'},
  Jett: {pos: [3.7, null, 7.6], yaw: -PI / 2 - 0.2, idleLook: 'speaker'},
  Pip: {pos: [0.6, null, 8.0], yaw: -PI / 2, idleLook: 'speaker'},
};

module.exports = {
  id: 'ep4', file: 'Hostile Terms - Ep 4 - Leverage',
  voiceDir: 'voices_ep4/lines',
  speakers: {z1: 'Zane', p1: 'Pip', j1: 'Jett', b1: 'Brick', p2: 'Pip', z2: 'Zane', z3: 'Zane', r1: 'Ryze', f1: 'Fitz', r2: 'Ryze', f2: 'Fitz', z4: 'Zane',
    p3: 'Pip', z5: 'Zane', j2: 'Jett', z6: 'Zane', r3: 'Ryze', z7: 'Zane', r4: 'Ryze', b2: 'Brick', r5: 'Ryze', p4: 'Pip', b3: 'Brick', z8: 'Zane', r6: 'Ryze'},
  title: {sub: 'Episode 4 - Leverage'},
  stages: {
    captive: {...captive, ...knackRoof},
    yell: {...yell, ...knackRoof},
    knack: {...yell, ...knackRoof},
    later: {...later, ...knackRoof},
    meet,
  },
  cams: {
    est: {pos: [7, 5.5, -13], pos2: [9, 4.5, -10], look: [18, 1.4, 0], fov: 46},
    front_wide: {pos: [15.0, 1.85, 3.9], pos2: [15.2, 1.8, 3.6], look: [17.4, 1.2, 0.4], fov: 54}, // clear of the tank
    zane_cu: {pos: [15.3, 1.75, -2.4], look: [18.0, 1.6, -1.1], fov: 36},
    pip_cu: {pos: [17.4, 1.75, 0.5], look: [15.6, 1.5, 0.3], fov: 38},
    jett_cu: {pos: [15.2, 1.75, 3.4], look: [17.8, 1.6, 2.0], fov: 36},
    brick_cu: {pos: [15.0, 1.8, 1.8], look: [18.1, 1.6, 0.6], fov: 36},
    bolt_yell: {pos: [16.0, 4.9, 1.6], look: [20.6, 4.9, -0.3], fov: 40},
    knack_roof: {pos: [-16.4, 4.9, 1.6], look: [-20.7, 4.8, 0.2], fov: 40},
    meet_wide: {pos: [-0.2, 2.1, 15.9], pos2: [-0.2, 2.05, 15.4], look: [0, 1.0, 9.2], fov: 47},
    meet_ryze: {pos: [1.6, 1.75, 11.2], look: [-3.2, 1.55, 9.0], fov: 34},
    meet_bolt: {pos: [-1.6, 1.75, 11.2], look: [3.0, 1.55, 8.9], fov: 34},
    meet_end: {pos: [0, 4.5, 21], pos2: [0, 6.5, 24], look: [0, 0.8, 9.2], fov: 42},
  },
  beats: [
    {shot: 'est', stage: 'captive', dur: 3.0},
    {shot: 'front_wide', stage: 'captive', line: 'z1', pre: 0.2, acts: {Zane: {arm: 1}}},
    {shot: 'pip_cu', stage: 'captive', line: 'p1', pre: 0.4, acts: {Pip: {look: 'Zane'}}},
    {shot: 'jett_cu', stage: 'captive', line: 'j1', acts: {Jett: {look: [[0, 'Zane'], [1.6, 'Pip']]}}},
    {shot: 'brick_cu', stage: 'captive', line: 'b1', acts: {Brick: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'captive', line: 'p2', acts: {Pip: {look: [[0, [20, 1.2, 0]], [2.0, 'Brick']]}}},
    {shot: 'zane_cu', stage: 'captive', line: 'z2', pre: 0.5, acts: {Zane: {look: [[0, 'Pip'], [1.0, 'Jett']]}}},
    {shot: 'bolt_yell', stage: 'yell', line: 'z3', pre: 0.4, acts: {Zane: {arm: lt => lt > 1.6 ? 1 : 0}}},
    {shot: 'knack_roof', stage: 'knack', line: 'r1', pre: 0.5, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'knack_roof', stage: 'knack', line: 'f1', acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'knack_roof', stage: 'knack', line: 'r2', pre: 0.9, acts: {Ryze: {look: [20, 4, 0]}}},
    {shot: 'knack_roof', stage: 'knack', line: 'f2', pre: 0.3, post: 0.5, acts: {Fitz: {look: [20, 4, 0], arm: 0.6}}},
    {shot: 'bolt_yell', stage: 'yell', line: 'z4', pre: 0.4},
    {shot: 'pip_cu', stage: 'yell', line: 'p3', pre: 0.3, acts: {Pip: {look: [20.6, 5.1, -0.6]}}},
    {shot: 'bolt_yell', stage: 'yell', line: 'z5', acts: {Zane: {look: [[0, 'Pip'], [1.2, 'Jett']]}}},
    {shot: 'jett_cu', stage: 'yell', line: 'j2', acts: {Jett: {look: [20.6, 5.1, -0.6]}}},
    {shot: 'black', dur: 2.0, text: 'SIX HOURS LATER'},
    {shot: 'bolt_yell', stage: 'later', line: 'z6', pre: 0.4, acts: {Zane: {arm: lt => lt > 1.4 ? 0.9 : 0}}},
    {shot: 'knack_roof', stage: 'later', line: 'r3', pre: 0.3},
    {shot: 'bolt_yell', stage: 'later', line: 'z7', pre: 0.2, post: 0.5},
    {shot: 'meet_wide', stage: 'meet', line: 'r4', pre: 0.6, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'meet_bolt', stage: 'meet', line: 'b2', pre: 0.3, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'meet_ryze', stage: 'meet', line: 'r5', acts: {Ryze: {look: 'Brick'}}},
    {shot: 'meet_wide', stage: 'meet', line: 'p4', pre: 0.4,
      acts: {Pip: {pos: path([0.6, 0, 8.0], [-4.3, 0, 10.6], 0.3, 3.4), walk: lt => lt > 0.3 && lt < 3.7 ? 1 : 0, yaw: -PI / 2 - 0.4, look: [[0, 'Zane'], [1.4, 'Brick'], [2.4, 'Jett']]}}},
    {shot: 'meet_bolt', stage: 'meet', line: 'b3', pre: 0.8, acts: {Brick: {look: 'Zane'}, Pip: {pos: [-4.3, null, 10.6], yaw: PI / 2}}},
    {shot: 'meet_bolt', stage: 'meet', line: 'z8', pre: 0.4, acts: {Zane: {look: 'Ryze'}, Pip: {pos: [-4.3, null, 10.6], yaw: PI / 2}}},
    {shot: 'meet_ryze', stage: 'meet', line: 'r6', pre: 0.5, acts: {Ryze: {look: 'Zane'}, Pip: {pos: [-4.3, null, 10.6], yaw: PI / 2}}},
    {shot: 'meet_end', stage: 'meet', dur: 2.4, acts: {Pip: {pos: [-4.3, null, 10.6], yaw: PI / 2, look: 'Zane'}}},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

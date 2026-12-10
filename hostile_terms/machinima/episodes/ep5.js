// HOSTILE TERMS — Episode 5 "Group Therapy"
const PI = Math.PI;
const {single, two, tall} = require('../shots');
const C = [-11, 0, 3];
// standing in a circle: angle 0 = south side; everyone faces the middle
const ring = (names, r = 1.9, start = 0) => Object.fromEntries(names.map((n, i) => {
  const a = start + i / names.length * 2 * PI;
  return [n, {pos: [C[0] + Math.sin(a) * r, null, C[2] + Math.cos(a) * r], yaw: a + PI, idleLook: 'speaker', a}];
}));
const three = ring(['Fitz', 'Ryze', 'Pip'], 1.6, 0.3);
const six = ring(['Fitz', 'Jett', 'Ryze', 'Zane', 'Pip', 'Brick'], 2.3, 0.15);
const boltNear = {
  Zane: {pos: [-7.2, null, 4.4], yaw: -PI / 2 - 0.3, idleLook: 'speaker'},
  Brick: {pos: [-6.6, null, 2.8], yaw: -PI / 2, idleLook: 'speaker'},
  Jett: {pos: [-6.9, null, 6.0], yaw: -PI / 2 - 0.5, idleLook: 'speaker'},
};
const top = {
  Ryze: {pos: [-0.9, 6.3, 0.3], yaw: PI / 2, idleLook: 'Zane'},
  Zane: {pos: [0.8, 6.25, -0.3], yaw: -PI / 2, idleLook: 'Ryze'},
};
const UP = [0, 7.6, 0];
const below = {
  Pip: {pos: [0.6, null, 7.6], yaw: PI + 0.1, idleLook: UP},
  Fitz: {pos: [-0.9, null, 8.0], yaw: PI + 0.3, idleLook: UP},
  Brick: {pos: [2.2, null, 7.9], yaw: PI - 0.3, idleLook: UP},
  Jett: {pos: [3.3, null, 8.9], yaw: PI - 0.5, idleLook: UP},
};
// over-the-shoulder close-up of someone in a ring: camera behind the person opposite them
// close-up of someone in a ring, shot from just inside the middle of the ring so nobody's back blocks them
const cu = (set, name, fov = 38) => { const s = set[name], a = s.a + PI;
  return {pos: [C[0] + Math.sin(a) * 0.5, 1.68, C[2] + Math.cos(a) * 0.5], look: [s.pos[0], 1.5, s.pos[2]], fov}; };
const strip = set => Object.fromEntries(Object.entries(set).map(([n, s]) => [n, (({a, ...rest}) => rest)(s)]));

module.exports = {
  id: 'ep5', file: 'Hostile Terms - Ep 5 - Group Therapy',
  voiceDir: 'voices_ep5/lines',
  speakers: {f1: 'Fitz', r1: 'Ryze', f2: 'Fitz', r2: 'Ryze', f3: 'Fitz', p1: 'Pip', z1: 'Zane', f4: 'Fitz', z2: 'Zane', f5: 'Fitz', z3: 'Zane', j1: 'Jett',
    b1: 'Brick', r3: 'Ryze', f6: 'Fitz', r4: 'Ryze', j2: 'Jett', r5: 'Ryze', z4: 'Zane', r6: 'Ryze', p2: 'Pip', f7: 'Fitz', b2: 'Brick', j3: 'Jett', p3: 'Pip'},
  title: {sub: 'Episode 5 - Group Therapy'},
  stages: {
    three: strip(three),
    visit: {...strip(three), ...boltNear},
    six: strip(six),
    rock: {...top, ...below},
  },
  cams: {
    est: {pos: [-2, 4.5, 16], pos2: [-4, 4.0, 13], look: [-11, 1.0, 3], fov: 44},
    three_wide: {pos: [-11, 2.6, 9.6], pos2: [-11, 2.5, 9.0], look: [-11, 0.9, 3], fov: 40},
    fitz3: cu(three, 'Fitz'), ryze3: cu(three, 'Ryze'), pip3: cu(three, 'Pip'),
    bolt_near: {pos: [-10.0, 1.8, 6.8], look: [-6.9, 1.5, 4.4], fov: 38},
    six_wide: {pos: [-11, 3.4, 10.8], pos2: [-11, 3.2, 10.0], look: [-11, 0.8, 3], fov: 42},
    fitz6: cu(six, 'Fitz'), zane6: cu(six, 'Zane'), jett6: cu(six, 'Jett'), brick6: cu(six, 'Brick'), ryze6: cu(six, 'Ryze'),
    rock_top: {pos: [0.1, 6.9, 5.6], look: [0, 7.0, 0], fov: 38},
    below: {pos: [4.2, 1.45, 5.6], look: [1.2, 1.4, 8.3], fov: 44},
    up_shot: {pos: [0.4, 1.0, 8.6], look: [0, 6.8, 0], fov: 50},
    end_wide: {pos: [0, 4, 30], pos2: [0, 6, 36], look: [0, 3.5, 2], fov: 40},
  },
  // phone cut: the ring close-ups re-lensed for the tall frame, plus hand-set singles on the rock and below it
  vcams: (() => {
    const c = module.exports.cams, v = {}, N = p => [p[0], null, p[2] - 10];
    for (const k of ['fitz3', 'ryze3', 'pip3', 'fitz6', 'zane6', 'jett6', 'brick6', 'ryze6']) v['v_' + k] = tall(c[k]);
    const P = below.Pip.pos, F = below.Fitz.pos, B = below.Brick.pos, J = below.Jett.pos, R = top.Ryze.pos, Z = top.Zane.pos;
    const near = {dist: 1.7, ang: 38};
    Object.assign(v, {
      v_bolt_near: single(boltNear.Zane.pos, three.Fitz.pos, 1),
      v_ryze_top: single(R, Z, 1, {fov: 42}),
      v_pip_b: single(P, F, 1, near), v_fitz_up: single(F, N(F), -1, {...near, drop: 0.3}), v_brick_b: single(B, J, -1, near), v_jett_b: single(J, B, 1, near),
      v_pip_up: single(P, N(P), 1, {...near, drop: 0.3}),
    });
    return v;
  }),
  beats: [
    {shot: 'est', stage: 'three', dur: 3.0},
    {shot: 'three_wide', stage: 'three', line: 'f1', pre: 0.3},
    {shot: 'ryze3', stage: 'three', line: 'r1', acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz3', stage: 'three', line: 'f2', acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze3', stage: 'three', line: 'r2', pre: 0.5, acts: {Ryze: {look: [-15, 1.6, -2]}}},
    {shot: 'fitz3', stage: 'three', line: 'f3', pre: 0.4, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip3', stage: 'three', line: 'p1', pre: 0.4, post: 0.4, acts: {Pip: {look: [[0, [-11, 30, 3]], [6.0, 'Fitz']]}}},
    {shot: 'three_wide', stage: 'three', dur: 1.4, acts: {Fitz: {look: 'Pip'}, Ryze: {look: 'Pip'}}},
    {shot: 'bolt_near', stage: 'visit', line: 'z1', pre: 0.3},
    {shot: 'fitz3', stage: 'visit', line: 'f4', acts: {Fitz: {look: 'Zane'}}},
    {shot: 'bolt_near', stage: 'visit', line: 'z2', post: 0.4, acts: {Zane: {look: [[0, 'Fitz'], [1.4, 'Brick']], shake: lt => lt < 0.8 ? 0.6 : 0}}},
    {shot: 'six_wide', stage: 'six', dur: 2.0},
    {shot: 'fitz6', stage: 'six', line: 'f5', pre: 0.2, acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane6', stage: 'six', line: 'z3', pre: 0.6},
    {shot: 'six_wide', stage: 'six', dur: 1.3},
    {shot: 'jett6', stage: 'six', line: 'j1'},
    {shot: 'brick6', stage: 'six', line: 'b1', pre: 0.6},
    {shot: 'ryze6', stage: 'six', line: 'r3', pre: 0.2},
    {shot: 'fitz6', stage: 'six', line: 'f6', acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze6', stage: 'six', line: 'r4', acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'jett6', stage: 'six', line: 'j2', acts: {Jett: {look: 'Ryze'}}},
    {shot: 'ryze6', stage: 'six', line: 'r5', pre: 0.4, acts: {Ryze: {look: [[0, 'Jett'], [1.0, 'Zane']]}}},
    {shot: 'six_wide', stage: 'six', dur: 1.8, acts: {Ryze: {look: [[0, 'Zane'], [0.9, [0, 3, 0]]]}, Zane: {look: [[0, 'Ryze'], [0.9, [0, 3, 0]]]}}},
    {shot: 'rock_top', stage: 'rock', line: 'z4', pre: 0.8},
    {shot: 'rock_top', stage: 'rock', v: 'v_ryze_top', line: 'r6', acts: {Ryze: {arm: lt => lt > 0.4 ? 1 : 0}}},
    {shot: 'below', stage: 'rock', v: 'v_pip_b', line: 'p2', pre: 0.5, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'below', stage: 'rock', v: 'v_fitz_up', line: 'f7', acts: {Fitz: {look: UP, shake: lt => lt > 0.6 ? 0.5 : 0}}},
    {shot: 'below', stage: 'rock', v: 'v_brick_b', line: 'b2', pre: 0.4, acts: {Brick: {look: 'Jett'}}},
    {shot: 'below', stage: 'rock', v: 'v_jett_b', line: 'j3', acts: {Jett: {look: 'Brick'}}},
    {shot: 'below', stage: 'rock', v: 'v_pip_up', line: 'p3', pre: 0.4, post: 1.4, acts: {Pip: {look: [[0, 'Jett'], [2.4, UP]]}}},
    {shot: 'end_wide', stage: 'rock', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

module.exports.vcams = module.exports.vcams();

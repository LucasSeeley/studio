// HOSTILE TERMS — Episode 5 "Group Therapy". Staged the Red vs Blue way (like ep3.js / ep4.js):
// wides set up each place, every move is shown walking, people stand still and turn their heads to whoever they talk to,
// and each line is shot from the listener's side so the speaker's visor faces the lens.
const PI = Math.PI;
const {single} = require('../shots');
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const ease = k => k * k * (3 - 2 * k);
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, ease(clamp((lt - at) / dur))); v[1] = null; return v; };
const walking = (at, dur) => lt => lt > at && lt < at + dur ? 1 : 0;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const w = (who, from, to, at, dur, yaw) => ({[who]: {pos: path(from, to, at, dur), walk: walking(at, dur), ...(yaw !== undefined ? {yaw} : {})}});

// the therapy circle, on Knack's side; Knack hold three of the six places, Bolt walk into the other three
const C = [-11, 0, 3], RAD = 2.3;
const slot = i => { const a = 0.15 + i / 6 * 2 * PI; return [C[0] + Math.sin(a) * RAD, null, C[2] + Math.cos(a) * RAD]; };
const order = ['Fitz', 'Jett', 'Ryze', 'Zane', 'Pip', 'Brick'], P = Object.fromEntries(order.map((n, i) => [n, slot(i)]));
const inRing = n => ({pos: P[n], yaw: yawTo(P[n], C), idleLook: 'speaker'});
const knack = {Fitz: inRing('Fitz'), Ryze: inRing('Ryze'), Pip: inRing('Pip')};
const six = Object.fromEntries(order.map(n => [n, inRing(n)]));
// the rock: Ryze and Zane end up on top, the other four stay in the circle looking up at them
const ROCKTOP = {Ryze: [-0.9, 6.3, 0.3], Zane: [0.8, 6.25, -0.3]}, UP = [0, 7.2, 0];
const top = {
  Ryze: {pos: ROCKTOP.Ryze, yaw: PI / 2, idleLook: 'Zane'}, Zane: {pos: ROCKTOP.Zane, yaw: -PI / 2, idleLook: 'Ryze'},
  ...Object.fromEntries(['Fitz', 'Jett', 'Pip', 'Brick'].map(n => [n, {pos: P[n], yaw: yawTo(P[n], [0, 0, 0]), idleLook: UP}])),
};
const BASE = [-5.4, 0, 4.4];   // foot of the rock, on the circle's side
const M = {dist: 2.6, drop: 0.62, fov: 40};
const S = (a, b, side) => single(P[a], P[b], side, M);

const cams = {
  est: {pos: [-3.0, 4.2, 14.0], pos2: [-4.5, 3.6, 12.0], look: [-11, 0.9, 3], fov: 44},          // the three of them, small, out in the canyon
  ring_wide: {pos: [-11, 3.3, 12.4], look: [-11, 0.9, 3], fov: 50},
  fitz_ryze: S('Fitz', 'Ryze', 1), ryze_fitz: S('Ryze', 'Fitz', -1), fitz_pip: S('Fitz', 'Pip', -1), pip_fitz: S('Pip', 'Fitz', 1),
  bolt_in: {pos: [-15.6, 2.1, 9.0], look: [-8.0, 1.1, 2.6], fov: 46},                                // Bolt walking over from their side
  zane_fitz: S('Zane', 'Fitz', 1), fitz_zane: S('Fitz', 'Zane', -1), jett_zane: S('Jett', 'Zane', 1), brick_ryze: S('Brick', 'Ryze', 1),
  ryze_brick: S('Ryze', 'Brick', -1), ryze_zane: S('Ryze', 'Zane', 1), ryze_zane_b: S('Ryze', 'Zane', -1), jett_ryze: S('Jett', 'Ryze', -1), zane_ryze: S('Zane', 'Ryze', -1),
  run: {pos: [-8.0, 2.2, 11.5], look: [-5.5, 1.4, 1.0], fov: 50},                                    // Ryze and Zane racing for the rock
  rock_wide: {pos: [-13.8, 2.3, 8.6], look: [-2.0, 4.4, 0.6], fov: 50},                              // from behind the circle: the four below, the two on top
  ryze_top: single(ROCKTOP.Ryze, ROCKTOP.Zane, 1, {dist: 2.6, drop: 0.5, fov: 40}), zane_top: single(ROCKTOP.Zane, ROCKTOP.Ryze, -1, {dist: 2.6, drop: 0.5, fov: 40}),
  pip_up: single(P.Pip, P.Fitz, 1, M), fitz_up: single(P.Fitz, P.Pip, -1, M), brick_up: single(P.Brick, P.Jett, -1, M), jett_up: (() => { const j = P.Jett, d = Math.hypot(j[0], j[2]), ux = -j[0] / d, uz = -j[2] / d; return {pos: [j[0] + ux * 3.3 + uz * 0.6, 1.2, j[2] + uz * 3.3 - ux * 0.6], look: [j[0], 1.2, j[2]], fov: 40}; })(),   // from the rock side: Jett looking up at the two on top
  end_wide: {pos: [-14, 2.6, 13], pos2: [-17, 3.6, 17], look: [-4, 3.2, 1], fov: 48},
};

module.exports = {
  id: 'ep5', file: 'Hostile Terms - Ep 5 - Group Therapy',
  voiceDir: 'voices_ep5/lines',
  speakers: {f1: 'Fitz', r1: 'Ryze', f2: 'Fitz', r2: 'Ryze', f3: 'Fitz', p1: 'Pip', z1: 'Zane', f4: 'Fitz', z2: 'Zane', f5: 'Fitz', z3: 'Zane', j1: 'Jett',
    b1: 'Brick', r3: 'Ryze', f6: 'Fitz', r4: 'Ryze', j2: 'Jett', r5: 'Ryze', z4: 'Zane', r6: 'Ryze', p2: 'Pip', f7: 'Fitz', b2: 'Brick', j3: 'Jett', p3: 'Pip'},
  title: {sub: 'Episode 5 - Group Therapy'},
  stages: {knack, six, top},
  cams, vcams: cams,
  beats: [
    {shot: 'est', stage: 'knack', dur: 2.8},
    {shot: 'ring_wide', stage: 'knack', line: 'f1', pre: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_fitz', stage: 'knack', line: 'r1', acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_ryze', stage: 'knack', line: 'f2', acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_fitz', stage: 'knack', line: 'r2', pre: 0.5, acts: {Ryze: {look: [-20, 1.6, -4]}}},
    {shot: 'fitz_pip', stage: 'knack', line: 'f3', pre: 0.4, acts: {Fitz: {look: [[0, 'Pip'], [1.4, UP]]}}},
    {shot: 'pip_fitz', stage: 'knack', line: 'p1', pre: 0.4, post: 0.4, acts: {Pip: {look: [[0, [-11, 30, 3]], [6.0, 'Fitz']]}}},
    // Bolt wander over and take the empty places
    {shot: 'bolt_in', stage: 'six', dur: 4.6, acts: {...w('Zane', [-3.6, 0, 8.4], P.Zane, 0.0, 4.2, yawTo([-3.6, 0, 8.4], P.Zane)), ...w('Jett', [-4.4, 0, 7.2], P.Jett, 0.2, 4.2, yawTo([-4.4, 0, 7.2], P.Jett)),
      ...w('Brick', [-3.4, 0, 9.8], P.Brick, 0.3, 4.2, yawTo([-3.4, 0, 9.8], P.Brick)), Fitz: {look: 'Zane'}, Ryze: {look: 'Zane'}, Pip: {look: 'Zane'}}},
    {shot: 'zane_fitz', stage: 'six', line: 'z1', acts: {Zane: {look: 'Fitz'}}},
    {shot: 'fitz_zane', stage: 'six', line: 'f4', acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane_fitz', stage: 'six', line: 'z2', acts: {Zane: {look: 'Fitz'}}},
    {shot: 'fitz_zane', stage: 'six', line: 'f5', acts: {Fitz: {look: 'Zane'}}},
    {shot: 'zane_fitz', stage: 'six', line: 'z3', pre: 0.5, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'jett_zane', stage: 'six', line: 'j1', acts: {Jett: {look: 'Zane'}}},
    {shot: 'brick_ryze', stage: 'six', line: 'b1', pre: 0.4, acts: {Brick: {look: [0, 3, 0]}}},
    {shot: 'ryze_brick', stage: 'six', line: 'r3', acts: {Ryze: {look: 'Brick'}}},
    {shot: 'fitz_ryze', stage: 'six', line: 'f6', acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_zane_b', stage: 'six', line: 'r4', acts: {Ryze: {look: 'Zane'}}},
    {shot: 'jett_ryze', stage: 'six', line: 'j2', acts: {Jett: {look: 'Ryze'}}},
    {shot: 'ryze_zane', stage: 'six', line: 'r5', post: 0.3, acts: {Ryze: {look: [[0, 'Zane'], [1.2, [0, 6, 0]]]}, Zane: {look: [0, 6, 0]}}},
    // the race to the rock
    {shot: 'run', stage: 'six', dur: 3.6, acts: {...w('Ryze', P.Ryze, BASE, 0.2, 3.2, yawTo(P.Ryze, BASE)), ...w('Zane', P.Zane, [-5.0, 0, 6.0], 0.0, 3.0, yawTo(P.Zane, [-5, 0, 6])),
      Fitz: {look: 'Ryze'}, Pip: {look: 'Ryze'}, Jett: {look: 'Zane'}, Brick: {look: 'Zane'}}},
    {shot: 'rock_wide', stage: 'top', dur: 1.6},
    {shot: 'zane_top', stage: 'top', line: 'z4', acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_top', stage: 'top', line: 'r6', acts: {Ryze: {look: 'Zane'}}},
    {shot: 'pip_up', stage: 'top', line: 'p2', pre: 0.6, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'fitz_up', stage: 'top', line: 'f7', acts: {Fitz: {look: [[0, 'Pip'], [1.4, UP]]}}},
    {shot: 'rock_wide', stage: 'top', dur: 1.4},
    {shot: 'brick_up', stage: 'top', line: 'b2', acts: {Brick: {look: 'Jett'}}},
    {shot: 'jett_up', stage: 'top', line: 'j3', acts: {Jett: {look: [[0, 'Brick'], [0.7, [0, 3.2, 0]]]}}},
    {shot: 'pip_up', stage: 'top', line: 'p3', pre: 0.3, post: 0.5, acts: {Pip: {look: [[0, 'Jett'], [2.2, 'Fitz']]}}},
    {shot: 'end_wide', stage: 'top', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

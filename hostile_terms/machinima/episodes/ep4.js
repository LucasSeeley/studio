// HOSTILE TERMS — Episode 3 "Leverage" (file ep4.js; voices_ep4). Restaged Dec 11 the Red vs Blue way:
// every move between places is shown, people stand still and face whoever they talk to, and each line is shot from the side of
// the person being spoken to (so the speaker's visor faces the lens). Wides open each scene; mediums carry the talk.
const PI = Math.PI, ROOF = 3.52;
const {single, ots, two} = require('../shots');
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const ease = k => k * k * (3 - 2 * k);
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, ease(clamp((lt - at) / dur))); v[1] = null; return v; };
const walking = (at, dur) => lt => lt > at && lt < at + dur ? 1 : 0;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);

// Bolt base front (their bunker is behind them to the east, the canyon and Knack base to the west)
const P = [15.8, null, 0.3], Z = [17.6, null, -0.7], B = [18.3, null, 0.9], J = [17.9, null, 2.2];
const Zy = [15.0, null, -1.4];                 // where Zane steps out to yell across the canyon
const PIN = [13.6, null, -7.0];                 // where Pip walks in from (round the south side, clear of the wrecked tank)
// Knack roof
const R = [-20.7, ROOF, -0.7], F = [-20.8, ROOF, 1.2];
// the trade, out in the open south of the rock
const Rm = [-3.2, null, 9.0], Fm = [-3.8, null, 10.6], Zm = [3.0, null, 8.9], Bm = [3.6, null, 10.5], Jm = [3.7, null, 7.6], Pm = [2.0, null, 7.2], Pend = [-2.4, null, 7.6];
const W = p => [p[0] - 10, p[1], p[2]], E = p => [p[0] + 10, p[1], p[2]];

const bolt = {
  Pip: {pos: P, yaw: yawTo(P, Z), idleLook: 'speaker'},
  Zane: {pos: Z, yaw: yawTo(Z, P), idleLook: 'Pip'},
  Brick: {pos: B, yaw: yawTo(B, P), idleLook: 'speaker'},
  Jett: {pos: J, yaw: yawTo(J, P), idleLook: 'speaker'},
};
const yell = {...bolt, Zane: {pos: Zy, yaw: -PI / 2, idleLook: [-20, 4.5, 0]}, Pip: {pos: P, yaw: yawTo(P, Zy), idleLook: 'Zane'},
  Brick: {pos: B, yaw: yawTo(B, Zy), idleLook: 'Zane'}, Jett: {pos: J, yaw: yawTo(J, Zy), idleLook: 'Zane'}};
const knack = {
  Ryze: {pos: R, yaw: PI / 2, idleLook: [20, 4.5, 0]},
  Fitz: {pos: F, yaw: PI / 2, idleLook: [20, 4.5, 0]},
};
const meet = {
  Ryze: {pos: Rm, yaw: PI / 2, idleLook: 'speaker'}, Fitz: {pos: Fm, yaw: PI / 2 - 0.25, idleLook: 'speaker'},
  Zane: {pos: Zm, yaw: -PI / 2, idleLook: 'speaker'}, Brick: {pos: Bm, yaw: -PI / 2 + 0.25, idleLook: 'speaker'},
  Jett: {pos: Jm, yaw: -PI / 2 - 0.2, idleLook: 'speaker'}, Pip: {pos: Pm, yaw: -PI / 2, idleLook: 'speaker'},
};
const M = {dist: 3.1, drop: 0.62, fov: 40};      // medium: waist up
const MC = {dist: 2.4, drop: 0.45, fov: 40};     // medium close: for the punchlines

const cams = {
  // Bolt base
  bolt_wide: {pos: [9.8, 2.2, -3.4], look: [15.6, 1.1, -1.4], fov: 54},            // Pip wanders in; the three of them watch
  zane_m: ots(Z, P, 1, {back: 1.2, wide: 0.45, fov: 42}),                          // over Pip's shoulder onto Zane
  pip_m: ots(P, Z, -1, {back: 1.2, wide: 0.45, fov: 42}),                          // over Zane's shoulder onto Pip
  jett_m: single(J, P, 1, M), brick_m: single(B, P, -1, {dist: 3.5, drop: 0.5, fov: 40}), pip_mc: single(P, B, 1, MC),
  bolt_three: {pos: [14.0, 1.9, -3.4], look: [17.5, 1.15, 0.6], fov: 50},          // Zane and his team, Pip in the foreground edge
  zane_yell: single(Zy, [5, null, -6], -1, {dist: 3.4, up: -0.7, drop: 0.55, fov: 44}),   // from the canyon side, looking up at him yelling
  pip_ots_zane: ots(P, Zy, 1, {back: 1.2, wide: 0.45, fov: 42}),
  zane_ots_pip: ots(Zy, P, -1, {back: 1.2, wide: 0.45, fov: 42}),
  jett_zane: single(J, Zy, 1, MC),
  // Knack roof, seen from out front (the Bolt side)
  knack_wide: {pos: [-13.6, 1.7, 3.0], look: [-20.6, 4.2, 0.2], fov: 50},          // from the ground: both of them up on the roof
  knack_two: {pos: [-14.6, 5.0, 0.3], look: [-20.75, 4.5, 0.25], fov: 40},
  ryze_roof: single(R, E(R), 1, {dist: 3.0, up: -0.6, drop: 0.55, fov: 42}),
  fitz_roof: single(F, E(F), -1, {dist: 2.6, up: -0.5, drop: 0.45, fov: 42}),
  // the trade
  meet_wide: {pos: [-11.5, 2.3, 14.2], look: [0.5, 1.0, 8.8], fov: 44},           // from the side: Knack walk away from us, Bolt walk toward us                  // both teams walk into frame from the sides
  brick_mm: single(Bm, Rm, -1, M), ryze_mm: single(Rm, Bm, 1, M), ryze_mc: single(Rm, Zm, 1, MC),
  pip_walk: {pos: [-0.6, 1.65, 13.9], look: [0.0, 1.15, 7.4], follow: 'Pip', fov: 44},
  brick_zane: single(Bm, Zm, -1, MC), zane_mm: single(Zm, Rm, -1, M),
  meet_end: {pos: [7.5, 3.0, 16.5], pos2: [9.5, 5.5, 19.5], look: [0, 0.9, 9.0], fov: 44},
};

const w = (who, from, to, at, dur) => ({[who]: {pos: path(from, to, at, dur), walk: walking(at, dur)}});
module.exports = {
  id: 'ep4', file: 'Hostile Terms - Ep 4 - Leverage',
  voiceDir: 'voices_ep4/lines',
  speakers: {z1: 'Zane', p1: 'Pip', j1: 'Jett', b1: 'Brick', p2: 'Pip', z2: 'Zane', z3: 'Zane', r1: 'Ryze', f1: 'Fitz', r2: 'Ryze', f2: 'Fitz', z4: 'Zane',
    p3: 'Pip', z5: 'Zane', j2: 'Jett', z6: 'Zane', r3: 'Ryze', z7: 'Zane', r4: 'Ryze', b2: 'Brick', r5: 'Ryze', p4: 'Pip', b3: 'Brick', z8: 'Zane', r6: 'Ryze'},
  title: {sub: 'Episode 3 - Leverage'},
  stages: {bolt, yell, knack, meet},
  cams, vcams: cams,
  beats: [
    // Pip just walks up to the Bolt bunker
    {shot: 'bolt_wide', stage: 'bolt', dur: 5.4, acts: {...w('Pip', PIN, P, 0.6, 4.2), Zane: {look: 'Pip'}, Brick: {look: 'Pip'}, Jett: {look: 'Pip'}}},
    {shot: 'zane_m', stage: 'bolt', line: 'z1', acts: {Zane: {look: 'Pip'}}},
    {shot: 'pip_m', stage: 'bolt', line: 'p1', acts: {Pip: {look: 'Zane'}}},
    {shot: 'jett_m', stage: 'bolt', line: 'j1', acts: {Jett: {look: [[0, 'Zane'], [1.4, 'Pip']]}}},
    {shot: 'brick_m', stage: 'bolt', line: 'b1', acts: {Brick: {look: 'Pip'}}},
    {shot: 'pip_mc', stage: 'bolt', line: 'p2', acts: {Pip: {look: 'Brick'}}},
    {shot: 'bolt_three', stage: 'bolt', line: 'z2', pre: 0.4, acts: {Zane: {look: [[0, 'Brick'], [1.8, 'Pip']]}}},
    // Zane steps out past Pip and yells across the canyon
    {shot: 'zane_yell', stage: 'yell', line: 'z3', pre: 1.6, acts: {...w('Zane', Z, Zy, 0.0, 1.5)}},
    {shot: 'knack_wide', stage: 'knack', line: 'r1', pre: 0.8, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'knack_two', stage: 'knack', line: 'f1', acts: {Fitz: {look: 'Ryze'}, Ryze: {look: 'Fitz'}}},
    {shot: 'ryze_roof', stage: 'knack', line: 'r2', pre: 0.4, acts: {Ryze: {look: 'Fitz'}}},
    {shot: 'fitz_roof', stage: 'knack', line: 'f2', pre: 0.3, post: 0.4, acts: {Fitz: {yaw: PI / 2, look: [20, 4.5, 0]}}},
    {shot: 'zane_yell', stage: 'yell', line: 'z4', pre: 0.3},
    {shot: 'pip_ots_zane', stage: 'yell', line: 'p3', pre: 0.3, acts: {Pip: {look: 'Zane'}, Zane: {yaw: yawTo(Zy, P), look: 'Pip'}}},
    {shot: 'zane_ots_pip', stage: 'yell', line: 'z5', acts: {Zane: {yaw: yawTo(Zy, P), look: 'Pip'}}},
    {shot: 'jett_zane', stage: 'yell', line: 'j2', acts: {Jett: {look: 'Zane'}, Zane: {yaw: yawTo(Zy, J), look: 'Jett'}}},
    {shot: 'black', dur: 2.0, text: 'SIX HOURS LATER'},
    {shot: 'zane_yell', stage: 'yell', line: 'z6', pre: 0.5},
    {shot: 'ryze_roof', stage: 'knack', line: 'r3', pre: 0.3},
    {shot: 'zane_yell', stage: 'yell', line: 'z7', pre: 0.2},
    {shot: 'ryze_roof', stage: 'knack', line: 'r4', pre: 0.3, post: 0.4},
    // both teams walk out to the middle for the trade; Pip comes along with Bolt
    {shot: 'meet_wide', stage: 'meet', dur: 5.2, acts: {...w('Ryze', [-9.8, 0, 9.0], Rm, 0.2, 4.4), ...w('Fitz', [-10.4, 0, 10.6], Fm, 0.4, 4.4),
      ...w('Zane', [9.4, 0, 8.9], Zm, 0.2, 4.4), ...w('Brick', [10.0, 0, 10.5], Bm, 0.5, 4.4), ...w('Jett', [9.9, 0, 7.6], Jm, 0.3, 4.4), ...w('Pip', [8.4, 0, 7.2], Pm, 0.4, 4.4)}},
    {shot: 'brick_mm', stage: 'meet', line: 'b2', pre: 0.3, acts: {Brick: {look: 'Ryze'}}},
    {shot: 'ryze_mm', stage: 'meet', line: 'r5', acts: {Ryze: {look: 'Brick'}}},
    {shot: 'pip_walk', stage: 'meet', line: 'p4', pre: 0.4,
      acts: {Pip: {pos: path(Pm, Pend, 0.3, 3.6), walk: walking(0.3, 3.6), look: [[0, 'Zane'], [1.4, 'Brick'], [2.4, 'Jett']]}}},
    {shot: 'brick_zane', stage: 'meet', line: 'b3', pre: 0.6, acts: {Brick: {look: 'Zane'}, Pip: {pos: Pend, yaw: PI / 2}}},
    {shot: 'zane_mm', stage: 'meet', line: 'z8', pre: 0.4, acts: {Zane: {look: 'Ryze'}, Pip: {pos: Pend, yaw: PI / 2}}},
    {shot: 'ryze_mc', stage: 'meet', line: 'r6', pre: 0.5, acts: {Ryze: {look: 'Zane'}, Pip: {pos: Pend, yaw: PI / 2}}},
    {shot: 'meet_end', stage: 'meet', dur: 2.4, acts: {Pip: {pos: Pend, yaw: PI / 2, look: 'Zane'}}},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

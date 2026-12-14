// HOSTILE TERMS — Episode 4 "Mail Call" (file ep3.js; voices_ep3). Staged the Red vs Blue way like Leverage:
// wides open each place, every trip between places is shown walking, people stand still and turn their heads to whoever they talk to,
// and each line is shot from the listener's side so the speaker's visor faces the lens.
const PI = Math.PI, ROOF = 3.52;
const {single, ots, group} = require('../shots');
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const ease = k => k * k * (3 - 2 * k);
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, ease(clamp((lt - at) / dur))); v[1] = null; return v; };
const walking = (at, dur) => lt => lt > at && lt < at + dur ? 1 : 0;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const w = (who, from, to, at, dur) => ({[who]: {pos: path(from, to, at, dur), walk: walking(at, dur)}});

// the crate comes down south-west of the rock, on Knack's side of the canyon
const CRATE = [-6.4, null, 7.0], SKY = [-6.4, 20, 7.0], DOWN = [-6.4, 0.2, 7.0];
const crateFall = (at, dur = 1.0) => ({pos: lt => { const k = clamp((lt - at) / dur); return [CRATE[0], k < 1 ? 26 * (1 - k * k) + 0.01 : null, CRATE[2]]; }, rot: 0.4, tilt: 0.08});
const crate = {pos: CRATE, rot: 0.4, tilt: 0.08}, crateOpen = {...crate, open: 1};
// Knack base: Ryze up on the roof, Fitz and Pip on the ground out front
const R = [-20.7, ROOF, 0.0], Fk = [-15.9, null, 1.3], Pk = [-15.8, null, -0.9];
// Bolt base front
const Z = [17.6, null, -0.7], B = [18.3, null, 0.9], J = [17.9, null, 2.2];
// round the crate: Knack on the west side, Bolt on the east, Pip right at the crate (he opens it)
const Rc = [-9.5, null, 6.3], Fc = [-9.7, null, 8.9], Pc = [-7.5, null, 9.3], Zc = [-3.3, null, 6.3], Bc = [-3.1, null, 8.9], Jc = [-4.1, null, 11.2];

const knack = {
  Ryze: {pos: R, yaw: PI / 2, idleLook: [-6, 1, 7]},
  Fitz: {pos: Fk, yaw: yawTo(Fk, Pk) - 0.5, idleLook: 'speaker'},
  Pip: {pos: Pk, yaw: yawTo(Pk, Fk) + 0.5, idleLook: 'speaker'},
};
const bolt = {
  Zane: {pos: Z, yaw: -PI / 2, idleLook: 'speaker'},
  Brick: {pos: B, yaw: -PI / 2 - 0.2, idleLook: 'speaker'},
  Jett: {pos: J, yaw: -PI / 2 - 0.35, idleLook: 'speaker'},
};
const around = {
  Ryze: {pos: Rc, yaw: yawTo(Rc, CRATE), idleLook: 'speaker'}, Fitz: {pos: Fc, yaw: yawTo(Fc, CRATE), idleLook: 'speaker'},
  Pip: {pos: Pc, yaw: yawTo(Pc, CRATE), idleLook: 'speaker'}, Zane: {pos: Zc, yaw: yawTo(Zc, CRATE), idleLook: 'speaker'},
  Brick: {pos: Bc, yaw: yawTo(Bc, CRATE), idleLook: 'speaker'}, Jett: {pos: Jc, yaw: yawTo(Jc, CRATE), idleLook: 'speaker'},
};
const allAt = look => Object.fromEntries(['Ryze', 'Fitz', 'Pip', 'Zane', 'Brick', 'Jett'].map(n => [n, {look}]));
const M = {dist: 3.1, drop: 0.62, fov: 40};
const S = (a, b, side) => single(a, b, side, M);

const cams = {
  // Knack base
  knack_wide: {pos: [-10.0, 1.7, 1.4], look: [-18.0, 2.3, -0.3], fov: 54},           // from out front: Ryze on the roof, Fitz and Pip below
  drop: {pos: [-6.4, 1.7, 19.5], look: [-6.4, 6.0, 7.0], look2: [-6.4, 1.2, 7.0], fov: 50},
  fitz_up: {pos: [-19.2, 4.3, 2.4], look: [-15.9, 1.2, 1.3], fov: 42},             // from the roof edge: Fitz looking up at Ryze
  ryze_low: {pos: [-16.4, 1.7, -2.6], look: [-20.7, 4.7, 0.0], fov: 36},           // from the ground: Ryze up on the roof
  pip_ots: ots(Pk, Fk, -1, {back: 1.2, wide: 0.45, fov: 42}), fitz_ots: ots(Fk, Pk, 1, {back: 1.2, wide: 0.45, fov: 42}),   // over each other's shoulder, from the open side
  // Bolt base
  bolt_three: {pos: [10.8, 2.0, -1.4], look: [17.9, 1.1, 0.7], fov: 54},
  zane_b: S(Z, [8, null, -0.7], -1), jett_b: S(J, [8, null, 2.2], 1), brick_b: S(B, [8, null, 0.9], 1),
  // round the crate
  crate_wide: {pos: [-6.4, 3.0, 21.0], look: [-6.4, 1.0, 7.4], fov: 46},
  ryze_zane: S(Rc, Zc, 1), zane_ryze: S(Zc, Rc, -1), jett_ryze: S(Jc, Rc, 1), fitz_jett: S(Fc, Jc, -1), brick_pip: S(Bc, Pc, 1),
  pip_read: single(Pc, CRATE, 1, {dist: 4.6, ang: 14, up: 0.55, drop: 0.55, fov: 40}),   // from beyond the crate, high enough to see over the open lid            // across the open crate onto Pip
  ryze_pip: S(Rc, Pc, -1), zane_pip: S(Zc, Pc, -1), jett_pip: S(Jc, Pc, -1), brick_jett: ots(Bc, Jc, 1, {back: 1.2, wide: 0.45, fov: 42}), jett_brick: ots(Jc, Bc, -1, {back: 1.2, wide: 0.45, fov: 42}),
  fitz_ryze: S(Fc, Rc, 1), zane_fitz: S(Zc, Fc, -1), fitz_zane: S(Fc, Zc, -1), pip_ryze: S(Pc, Rc, 1), pip_zane: S(Pc, Zc, -1),
  end_wide: {pos: [-6.4, 5.5, 19.5], pos2: [-6.4, 7.5, 23.0], look: [-6.4, 0.9, 7.2], fov: 46},
};

module.exports = {
  id: 'ep3', file: 'Hostile Terms - Ep 4 - Mail Call',
  voiceDir: 'voices_ep3/lines',
  speakers: {r1: 'Ryze', f1: 'Fitz', r2: 'Ryze', p1: 'Pip', f2: 'Fitz', p2: 'Pip', z1: 'Zane', j1: 'Jett', b1: 'Brick', z2: 'Zane', r3: 'Ryze', z3: 'Zane',
    r4: 'Ryze', j2: 'Jett', f3: 'Fitz', b2: 'Brick', p3: 'Pip', r5: 'Ryze', p4: 'Pip', z4: 'Zane', j3: 'Jett', b3: 'Brick', j4: 'Jett', r6: 'Ryze',
    f4: 'Fitz', z5: 'Zane', f5: 'Fitz', p5: 'Pip', z6: 'Zane', p6: 'Pip'},
  title: {sub: 'Episode 4 - Mail Call'},
  stages: {knack, kcrate: {...knack, props: {crate}}, bolt: {...bolt, props: {crate}}, around: {...around, props: {crate}}, opened: {...around, props: {crate: crateOpen}}},
  cams, vcams: cams,
  beats: [
    // something is coming down on Knack
    {shot: 'knack_wide', stage: 'knack', line: 'r1', pre: 0.8, post: 0.2, acts: {Ryze: {look: SKY}, Fitz: {look: SKY}, Pip: {look: SKY}}},
    {shot: 'drop', stage: 'knack', dur: 2.6, thuds: [1.0], props: {crate: crateFall(0.0)}},
    {shot: 'knack_wide', stage: 'kcrate', line: 'f1', pre: 0.4, acts: {Fitz: {look: 'Ryze'}, Pip: {look: DOWN}}},
    {shot: 'ryze_low', stage: 'kcrate', line: 'r2', pre: 0.3, acts: {Ryze: {look: DOWN}}},
    {shot: 'pip_ots', stage: 'kcrate', line: 'p1', pre: 0.4, acts: {Pip: {look: 'Fitz'}, Fitz: {look: 'Pip'}}},
    {shot: 'fitz_ots', stage: 'kcrate', line: 'f2', acts: {Fitz: {look: 'Pip'}, Pip: {look: 'Fitz'}}},
    {shot: 'pip_ots', stage: 'kcrate', line: 'p2', post: 0.4, acts: {Pip: {look: 'Fitz'}, Fitz: {look: 'Pip'}}},
    // Bolt saw it too
    {shot: 'bolt_three', stage: 'bolt', line: 'z1', pre: 0.6, acts: {Zane: {look: [[0, DOWN], [1.0, 'Brick']]}, Brick: {look: DOWN}, Jett: {look: DOWN}}},
    {shot: 'jett_b', stage: 'bolt', line: 'j1', pre: 0.2, acts: {Jett: {look: DOWN}}},
    {shot: 'brick_b', stage: 'bolt', line: 'b1', acts: {Brick: {look: 'Zane'}}},
    {shot: 'zane_b', stage: 'bolt', line: 'z2', post: 0.3, acts: {Zane: {look: 'Brick'}}},
    // both teams walk out to the crate; Bolt get there first
    {shot: 'crate_wide', stage: 'around', dur: 5.4, acts: {...w('Zane', [1.0, 0, 6.3], Zc, 0.0, 3.4), ...w('Brick', [1.4, 0, 8.9], Bc, 0.2, 3.4), ...w('Jett', [0.6, 0, 11.4], Jc, 0.1, 3.4),
      ...w('Ryze', [-14.5, 0, 6.3], Rc, 1.2, 4.0), ...w('Fitz', [-14.8, 0, 8.9], Fc, 1.4, 4.0), ...w('Pip', [-13.4, 0, 9.3], Pc, 1.3, 4.0)}},
    {shot: 'ryze_zane', stage: 'around', line: 'r3', acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_ryze', stage: 'around', line: 'z3', acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_zane', stage: 'around', line: 'r4', acts: {Ryze: {look: [[0, DOWN], [1.4, 'Zane']]}}},
    {shot: 'jett_ryze', stage: 'around', line: 'j2', acts: {Jett: {look: 'Ryze'}}},
    {shot: 'fitz_jett', stage: 'around', line: 'f3', acts: {Fitz: {look: [[0, 'Jett'], [1.2, 'Ryze']]}}},
    {shot: 'brick_pip', stage: 'around', line: 'b2', pre: 0.4, acts: {Brick: {look: 'Pip'}}},
    {shot: 'crate_wide', stage: 'around', dur: 1.6, props: {crate: {...crate, open: lt => lt > 0.6 ? 1 : 0}}, acts: allAt(DOWN)},
    {shot: 'pip_read', stage: 'opened', line: 'p3', pre: 0.3, acts: {Pip: {look: DOWN}}},
    {shot: 'ryze_pip', stage: 'opened', line: 'r5', acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_read', stage: 'opened', line: 'p4', pre: 0.3, acts: {Pip: {look: DOWN}}},
    {shot: 'zane_pip', stage: 'opened', line: 'z4', pre: 0.3, acts: {Zane: {look: [[0, 'Pip'], [1.0, DOWN]]}}},
    {shot: 'jett_pip', stage: 'opened', line: 'j3', acts: {Jett: {look: DOWN}}},
    {shot: 'brick_jett', stage: 'opened', line: 'b3', acts: {Brick: {yaw: yawTo(Bc, Jc), look: 'Jett'}, Jett: {yaw: yawTo(Jc, Bc), look: 'Brick'}}},
    {shot: 'jett_brick', stage: 'opened', line: 'j4', acts: {Jett: {yaw: yawTo(Jc, Bc), look: 'Brick'}, Brick: {yaw: yawTo(Bc, Jc), look: 'Jett'}}},
    {shot: 'ryze_zane', stage: 'opened', line: 'r6', pre: 0.4, acts: {Ryze: {look: [[0, 'Pip'], [1.0, 'Zane']]}}},
    {shot: 'fitz_ryze', stage: 'opened', line: 'f4', pre: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'zane_fitz', stage: 'opened', line: 'z5', acts: {Zane: {look: 'Fitz'}}},
    {shot: 'fitz_zane', stage: 'opened', line: 'f5', acts: {Fitz: {look: 'Zane'}}},
    {shot: 'pip_ryze', stage: 'opened', line: 'p5', pre: 0.5, acts: {Pip: {look: [[0, DOWN], [1.0, 'Ryze']]}}},
    {shot: 'zane_pip', stage: 'opened', line: 'z6', acts: {Zane: {look: 'Pip'}}},
    {shot: 'pip_zane', stage: 'opened', line: 'p6', pre: 0.4, post: 0.4, acts: {Pip: {look: 'Zane'}}},
    {shot: 'end_wide', stage: 'opened', dur: 2.6, acts: {...allAt('Pip'), Pip: {look: DOWN}}},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

// HOSTILE TERMS — Episode 7 "Salvage Rights"
const PI = Math.PI;
const {tall} = require('../shots');
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, clamp((lt - at) / dur)); v[1] = null; return v; };
// everything is laid out along the broken tank's long side: u runs along the tank, n points away from it (toward camera)
const TANK = [12, 5];
const u = [-Math.cos(2.3), Math.sin(2.3)];                  // (0.666, 0.746)
const n = [-u[1], u[0]];                                      // (-0.746, 0.666)
const C = [TANK[0] + n[0] * 5.5, TANK[1] + n[1] * 5.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI;
const head = (a, b) => at(a, b, 1.5);
const camFor = (a, b, side) => ({pos: at(a + side * 2.8, b + 0.6, 1.74), look: at(a, b, 1.5), fov: 23}); // from the other team's side, on the camera side of the line

// each team stands side by side facing the other team, 4.4m apart
const SPOT = {Pip: [-2.2, -0.9], Ryze: [-2.2, 0], Fitz: [-2.2, 0.9], Brick: [2.2, -0.9], Zane: [2.2, 0], Jett: [2.2, 0.9]};
const stand = (name, yaw) => ({pos: at(...SPOT[name]), yaw, idleLook: 'speaker'});
const knack = {Ryze: stand('Ryze', FACE_U), Pip: stand('Pip', FACE_U - 0.25), Fitz: stand('Fitz', FACE_U + 0.25)};
const knackIn = {Ryze: stand('Ryze', FACE_U), Pip: stand('Pip', FACE_U - 0.8), Fitz: stand('Fitz', FACE_U + 0.8)}; // turned in to talk among themselves
const knackTank = {Ryze: {...knack.Ryze, yaw: FACE_U - 0.9}, Pip: {...knack.Pip, yaw: FACE_U - 0.6}, Fitz: {...knack.Fitz, yaw: FACE_U - 0.5}};
const bolt2 = {Zane: stand('Zane', FACE_BACK), Jett: stand('Jett', FACE_BACK + 0.25)};
const walkIn = (name, dur) => ({pos: path(at(SPOT[name][0] - 4.4, SPOT[name][1]), at(...SPOT[name]), 0, dur * 0.63), yaw: FACE_U, walk: lt => lt < dur * 0.63 ? 1 : 0, idleLook: [TANK[0], 1.6, TANK[1]]}); // starts clear of the big rock
const boltIn = (name, dur) => ({pos: path(at(SPOT[name][0] + 7, SPOT[name][1]), at(...SPOT[name]), 0, dur), yaw: FACE_BACK, walk: 1, idleLook: head(-2.2, 0)});
// Brick comes out from behind the far end of the tank: along the back, then round the corner to his spot
const B0 = at(5.4, -9.0), B1 = at(5.4, -2.4), B2 = at(...SPOT.Brick);
const yawTo = (p, q) => Math.atan2(q[0] - p[0], q[2] - p[2]);
const brickIn = {pos: lt => lt < 2.0 ? path(B0, B1, 0, 2.0)(lt) : path(B1, B2, 2.0, 1.4)(lt),
  yaw: lt => lt < 2.0 ? yawTo(B0, B1) : lt < 3.4 ? yawTo(B1, B2) : FACE_BACK - 0.25, walk: lt => lt < 3.4 ? 1 : 0, idleLook: head(-2.2, 0)};
const all = {...knack, ...bolt2, Brick: stand('Brick', FACE_BACK - 0.25)};

module.exports = {
  id: 'ep7', file: 'Hostile Terms - Ep 7 - Salvage Rights',
  voiceDir: 'voices_ep7/lines',
  speakers: {r1: 'Ryze', f1: 'Fitz', r2: 'Ryze', p1: 'Pip', r3: 'Ryze', z1: 'Zane', f2: 'Fitz', j1: 'Jett', r4: 'Ryze', p2: 'Pip', f3: 'Fitz', p3: 'Pip',
    z2: 'Zane', j2: 'Jett', f4: 'Fitz', r5: 'Ryze', z3: 'Zane', j3: 'Jett', b1: 'Brick', z4: 'Zane', b2: 'Brick', f5: 'Fitz', b3: 'Brick', p4: 'Pip', b4: 'Brick', r6: 'Ryze'},
  title: {sub: 'Episode 7 - Salvage Rights'},
  stages: {
    walkin: {Ryze: walkIn('Ryze', 4.6), Pip: walkIn('Pip', 4.6), Fitz: walkIn('Fitz', 4.6)},
    knack: knackTank,
    talk: knackIn,
    boltin: {...knack, Zane: boltIn('Zane', 3.6), Jett: boltIn('Jett', 3.6)},
    standoff: {...knack, ...bolt2},
    brick: {...knack, ...bolt2, Brick: brickIn},
    all,
  },
  cams: {
    est: {pos: at(-6, 11, 4.2), pos2: at(-4.5, 9, 3.4), look: at(-2, -2, 1.0), fov: 44},
    knack_two: {pos: at(0.8, 3.0, 1.8), look: at(-2.2, 0, 1.3), fov: 40},
    tank_hero: {pos: at(0.2, 2.6, 0.55), pos2: at(0.8, 2.6, 0.5), look: [TANK[0], 1.9, TANK[1]], fov: 44},
    ryze_cu: camFor(...SPOT.Ryze, 1), pip_cu: camFor(...SPOT.Pip, 1), fitz_cu: camFor(...SPOT.Fitz, 1),
    zane_cu: camFor(...SPOT.Zane, -1), jett_cu: camFor(...SPOT.Jett, -1), brick_cu: camFor(...SPOT.Brick, -1),
    bolt_walk: {pos: at(4.5, 5.2, 1.7), pos2: at(3.2, 5.2, 1.7), look: at(6.5, 0.6, 1.1), look2: at(2.4, 0.6, 1.1), fov: 42},
    wide: {pos: at(-5.6, 6.0, 2.8), pos2: at(-5.2, 5.6, 2.7), look: at(0.8, -1.4, 1.0), fov: 50},
    brick_wide: {pos: at(0.5, 7.8, 2.4), look: at(3.0, -2.0, 1.0), fov: 50},
    end_wide: {pos: at(-4, 8.5, 3.5), pos2: at(-5.5, 13, 7.5), look: at(0.5, -2, 0.8), fov: 44},
  },
  beats: [
    {shot: 'est', stage: 'walkin', dur: 4.6},
    {shot: 'knack_two', stage: 'knack', line: 'r1', pre: 0.4, post: 0.3, acts: {Ryze: {look: [TANK[0], 1.6, TANK[1]], arm: lt => lt > 0.9 ? 0.8 : 0}, Pip: {look: [TANK[0], 1.6, TANK[1]]}, Fitz: {look: [TANK[0], 1.6, TANK[1]]}}},
    {shot: 'tank_hero', stage: 'knack', dur: 1.6},
    {shot: 'fitz_cu', stage: 'talk', line: 'f1', pre: 0.3, acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'talk', line: 'r2', acts: {Ryze: {look: [[0, 'Fitz'], [1.6, 'Pip']]}}},
    {shot: 'pip_cu', stage: 'talk', line: 'p1', pre: 0.4, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'ryze_cu', stage: 'talk', line: 'r3', pre: 0.5, post: 0.6, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'bolt_walk', stage: 'boltin', dur: 3.6},
    {shot: 'wide', stage: 'standoff', v: 'v_zane_cu', line: 'z1', pre: 0.2, acts: {Zane: {look: 'Ryze', arm: lt => lt > 1.2 ? 0.7 : 0}}},
    {shot: 'fitz_cu', stage: 'standoff', line: 'f2', acts: {Fitz: {look: 'Zane'}}},
    {shot: 'jett_cu', stage: 'standoff', line: 'j1', acts: {Jett: {look: 'Fitz'}}},
    {shot: 'ryze_cu', stage: 'standoff', line: 'r4', pre: 0.3, acts: {Ryze: {look: 'Zane', arm: lt => lt > 2.0 ? 0.6 : 0}}},
    {shot: 'pip_cu', stage: 'standoff', line: 'p2', pre: 0.5, acts: {Pip: {look: [[0, 'Ryze'], [1.6, [TANK[0], 1.6, TANK[1]]]]}}},
    {shot: 'fitz_cu', stage: 'standoff', line: 'f3', pre: 0.4, post: 0.2, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_cu', stage: 'standoff', line: 'p3', pre: 0.3, post: 0.4, acts: {Pip: {look: [TANK[0], 1.6, TANK[1]]}}},
    {shot: 'zane_cu', stage: 'standoff', line: 'z2', pre: 0.3, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'wide', stage: 'standoff', dur: 1.8},
    {shot: 'jett_cu', stage: 'standoff', line: 'j2', acts: {Jett: {look: [[0, 'Zane'], [1.0, 'Ryze']]}}},
    {shot: 'fitz_cu', stage: 'standoff', line: 'f4', pre: 0.3, acts: {Fitz: {look: 'Jett'}}},
    {shot: 'ryze_cu', stage: 'standoff', line: 'r5', pre: 0.5, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_cu', stage: 'standoff', line: 'z3', pre: 0.4, acts: {Zane: {look: 'Ryze'}}},
    {shot: 'jett_cu', stage: 'standoff', line: 'j3', pre: 0.2, acts: {Jett: {look: 'Zane'}}},
    {shot: 'brick_wide', stage: 'brick', line: 'b1', pre: 2.2, post: 0.6, acts: {Zane: {look: 'Brick'}, Jett: {look: 'Brick'}, Ryze: {look: 'Brick'}, Pip: {look: 'Brick'}, Fitz: {look: 'Brick'}, Brick: {look: head(0, 0.4)}}},
    {shot: 'zane_cu', stage: 'all', line: 'z4', acts: {Zane: {look: 'Brick'}}},
    {shot: 'brick_cu', stage: 'all', line: 'b2', pre: 0.4, post: 0.5, acts: {Brick: {look: 'Zane'}}},
    {shot: 'fitz_cu', stage: 'all', line: 'f5', pre: 0.3, acts: {Fitz: {look: 'Brick'}}},
    {shot: 'brick_cu', stage: 'all', line: 'b3', pre: 0.3, acts: {Brick: {look: 'Fitz'}}},
    {shot: 'pip_cu', stage: 'all', line: 'p4', pre: 0.5, acts: {Pip: {look: 'Brick'}}},
    {shot: 'brick_cu', stage: 'all', line: 'b4', pre: 0.5, post: 0.4, acts: {Brick: {look: 'Pip'}}},
    {shot: 'ryze_cu', stage: 'all', line: 'r6', pre: 0.6, post: 0.6, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'end_wide', stage: 'all', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

// phone cut: the close-ups kept where they are, re-lensed for the tall frame; wides use the wide framing
module.exports.vcams = Object.fromEntries(['ryze_cu', 'pip_cu', 'fitz_cu', 'zane_cu', 'jett_cu', 'brick_cu'].map(k => ['v_' + k, tall(module.exports.cams[k])]));

// HOSTILE TERMS Season 2 short "Combat Roll" (Dec 18, Lucas's pick and his okayed lines): in front of Knack's bunker Pip shows Fitz
// his tactical roll. He rolls out of frame, keeps rolling across the canyon, and comes up nose to nose with Brick at Bolt's bunker.
// A long silence. Brick: "...Hi." Pip: "Wrong base." He rolls slowly back out. Jett: "Did you just..." Pip: "Recon."
// Rolls are the real forward and backward rolls (S2P 'roll' / 'rollBack'): the body travels along his facing during the roll with the
// feet planted, and every stage after a roll puts his root exactly where the roll left him, so nothing snaps or slides.
// Camera rules (STYLE.md): every shot set by hand and locked; all cameras on the +z side, so Pip always travels left to right
// (Knack is screen left, Bolt screen right), except the backward rolls, which go right to left because he's going back.
const PI = Math.PI;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const gy = p => p[1] ?? terrain(p[0], p[2]);
const hd = (p, dy = 0) => [p[0], gy(p) + 1.62 + dy, p[2]];
const lock = c => ({push: 0, locked: true, ...c});
const aim = (pos, look, fov, x = {}) => lock({pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2]), ...x});

const RD = 1.7, RDZ = 3.5243;    // one forward roll: 1.7 s, 3.52 m along his facing
const BD = 3.3, BDZ = -2.6897;   // one slow backward roll: 3.3 s, 2.69 m back
const east = (p, d) => [p[0] + d, null, p[2]];

// ---------- Knack: in front of the bunker (door at x -20.5 faces east; sandbag face at x -18.44) ----------
const PA = [-14.6, null, 0.8];          // Pip, facing east across the canyon
const PA1 = east(PA, RDZ);              // where the first roll leaves him (out of shot by then)
const F = [-15.4, null, 2.0];           // Fitz, a step back and to the side, watching
// ---------- the montage roll: in front of the big rock, on the flat sand south of it ----------
const PM = [-5.3, null, 8.5], PM1 = east(PM, RDZ);
// ---------- Bolt: in front of their sandbag wall (its face at x 18.44, the door behind it) ----------
const B = [17.7, null, 0.3];            // Brick, standing guard, facing west
const PE = [17.1, null, 0.3];           // where Pip comes up: nose to nose with Brick
const PS = east(PE, -RDZ);              // where that roll starts
const PB = east(PE, BDZ);               // after one roll back
const PB2 = east(PB, BDZ);              // after the second
const J = [16.0, null, -1.6];           // Jett, a few steps off, on the near side of the wall's end
const JL = [16.9, 1.3, 0.3];            // where Jett looks: the two of them

const fitz = {pos: F, yaw: 1.9, look: 'Pip'};
const brick = {pos: B, yaw: -PI / 2, look: hd(PE, -0.15)};
const jett = {pos: J, yaw: yawTo(J, JL), look: JL};
const pipK = {pos: PA, yaw: PI / 2, look: hd(F)};

const ep = module.exports = {
  id: 's2cr', file: 'Hostile Terms - S2 Short - Combat Roll', out: 's2cr', keepOpen: true, noTheme: true, voiceDir: 'voices_s2cr/lines', lockCams: true, checkCams: true,
  speakers: {p1: 'Pip', b1: 'Brick', p2: 'Pip', j1: 'Jett', p3: 'Pip'},
  stages: {
    knack: {Fitz: fitz, Pip: pipK},
    knackGone: {Fitz: {...fitz, look: hd([2, null, 2], -0.4), slowLook: true}, Pip: {pos: PA1, yaw: PI / 2}}, // Pip is off down the canyon by now; Fitz stares after him
    mont1: {Pip: {pos: PM, yaw: PI / 2}},
    mont2: {Pip: {pos: PM1, yaw: PI / 2}},
    // Brick on guard looking out west, then at the thing that just rolled up to him
    arrive: {Brick: {...brick, look: [[0, hd([8, null, 0.6], -0.3)], [0.55, hd(PE, -0.15)]]}, Jett: {...jett, look: [[0, hd([8, null, 0.6], -0.3)], [0.8, JL]]}, Pip: {pos: PS, yaw: PI / 2}},
    nose: {Brick: brick, Jett: jett, Pip: {pos: PE, yaw: PI / 2, look: hd(B, -0.05)}},
    back: {Brick: {...brick, look: [[0, hd(PE, -0.15)], [1.4, hd(PB, -0.5)], [2.6, hd(PB, -0.05)]]}, Jett: {...jett, look: [[0, JL], [1.6, hd(PB, -0.2)]]}, Pip: {pos: PE, yaw: PI / 2}},
    after: {Brick: {...brick, look: hd(PB)}, Jett: {...jett, look: hd(PB)}, Pip: {pos: PB, yaw: PI / 2, look: [[0, hd(B)], [0.2, hd(J)]]}},
    back2: {Brick: {...brick, look: [[0, hd(PB)], [1.5, hd(PB2, -0.5)]]}, Jett: {...jett, look: [[0, hd(PB)], [1.7, hd(PB2, -0.4)]]}, Pip: {pos: PB, yaw: PI / 2}},
  },
  filmQ: '&rigid=1&legrigid=1', // rigid armour plates, the undersuit and the hip/waist plate fixes: the rolls fold the whole body
  cams: {
    // Pip and Fitz, both full body, from the south-east: Pip a little deeper, Fitz nearer. Pip's roll carries him out of frame right.
    two: aim([-11.6, 1.35, 6.6], [-14.9, 0.95, 1.4], 30),
    // Fitz alone, staring after him
    fitz_cu: aim([-12.0, 1.5, 3.8], hd(F, -0.12), 13),
    // the montage: tiny Pip rolling across the flat sand in front of the big rock, left to right
    mont: aim([-1.8, 1.4, 19.0], [-1.8, 1.0, 8.5], 30),
    // Bolt, from a little above so the concrete barrier in front stays below frame: Brick on guard, Pip tumbles in from the left
    bolt_w: aim([14.4, 2.3, 7.4], [15.7, 0.8, 0.3], 34),
    // the nose-to-nose profile two-shot, waist up
    nose: aim([17.35, 1.5, 4.7], [17.4, 1.4, 0.3], 20),
    // Jett, flat, from his side
    jett_s: aim([16.6, 1.5, 4.0], hd(J, -0.1), 16),
    // Pip, back from Brick, explaining himself
    pip_s: aim([14.0, 1.5, 3.6], hd(PB, -0.15), 18),
  },
  beats: [],
};
const Ln = (line, shot, stage, x = {}) => ({shot, stage, line, pre: 0.1, post: 0.18, ...x});
const rollAct = (at, x = {}) => ({Pip: {pose: 'roll', poseAt: at, poseDur: RD, poseBefore: true, ...x}});
const backAct = (at) => ({Pip: {pose: 'rollBack', poseAt: at, poseDur: BD, poseBefore: true}});
ep.beats = [
  {shot: 'two', stage: 'knack', dur: 0.45},
  Ln('p1', 'two', 'knack', {pre: 0, post: 0.12}),                                            // "Watch this. Tactical roll."
  {shot: 'two', stage: 'knack', dur: RD + 0.15, acts: {...rollAct(0.1), Fitz: {look: [[0, hd(PA, -0.3)], [0.55, hd(PA1, -0.7)]]}}, thuds: [0.6]},            // crouch, dive, over, up, and gone out of frame right
  {shot: 'fitz_cu', stage: 'knackGone', dur: 1.35},                                           // Fitz watches him go. Nothing.
  {shot: 'mont', stage: 'mont1', dur: RD, acts: rollAct(0), thuds: [0.5]},                    // still rolling, past the rock
  {shot: 'mont', stage: 'mont2', dur: RD - 0.35, acts: rollAct(0), thuds: [0.5]},             // and again (cut as he comes up)
  {shot: 'bolt_w', stage: 'arrive', dur: RD - 0.45 + 0.4, acts: rollAct(-0.45), thuds: [0.05]},   // tumbles in mid-roll and comes up right in Brick's face
  {shot: 'nose', stage: 'nose', dur: 1.7},                                                    // nose to nose. A long silence.
  Ln('b1', 'nose', 'nose', {pre: 0, post: 0.75}),                                             // "...Hi."
  Ln('p2', 'nose', 'nose', {pre: 0.1, post: 0.35}),                                           // "Wrong base."
  {shot: 'bolt_w', stage: 'back', dur: BD + 0.25, acts: backAct(0.1), thuds: [1.25]},         // he rolls slowly backward, away from Brick
  Ln('j1', 'jett_s', 'after', {pre: 0.25, post: 0.3}),                                        // "Did you just..."
  Ln('p3', 'pip_s', 'after', {pre: 0.05, post: 0.45}),                                        // "Recon."
  {shot: 'bolt_w', stage: 'back2', dur: BD + 0.7, acts: backAct(0.1), thuds: [1.25]},         // and rolls back out the way he came, both of them watching
];
ep.vcams = ep.cams;

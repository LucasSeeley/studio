// HOSTILE TERMS Season 2 short "Combat Roll" (Dec 18, Lucas's pick and his okayed lines): in front of Knack's bunker Pip shows Fitz
// his tactical roll. He rolls out of frame, keeps rolling across the canyon, and comes up nose to nose with Brick at Bolt's bunker.
// A long silence. Brick: "...Hi." Pip: "Wrong base." He rolls slowly back out. Jett: "Did you just..." Pip says nothing, glances up at him and rolls away.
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
const B = [18.0, null, -1.9];           // Brick, on guard by the awning post in front of the sandbag wall, facing west (here the flagpole and the post both stay clear of the two of them in every shot)
const PE = [17.2, null, -1.9];           // where Pip comes up: nose to nose with Brick (0.8 m apart: any closer and his helmet bumps Brick's visor as he comes up out of the roll)
const PS = east(PE, -RDZ);              // where that roll starts
const PB = east(PE, BDZ);               // after one roll back
const PB2 = east(PB, BDZ);              // after the second
const ROOF = 3.52, J = [21.3, ROOF, -2.0]; // Jett up on Bolt's roof, the same spot as in the stealth short
const JL = [17.6, 1.2, -1.9];           // where Jett looks: down at the two of them

const fitz = {pos: F, yaw: 1.9, look: 'Pip'};
const brick = {pos: B, yaw: -PI / 2, look: hd(PE, -0.15)};
const jett = {pos: J, yaw: yawTo(J, JL) + 0.25, look: JL}; // turned a touch toward the camera side
const pipK = {pos: PA, yaw: PI / 2, look: hd(F)};

const ep = module.exports = {
  id: 's2cr', file: 'Hostile Terms - S2 Short - Combat Roll', out: 's2cr', keepOpen: true, noTheme: true, voiceDir: 'voices_s2cr/lines', lockCams: true, checkCams: true,
  speakers: {p1: 'Pip', b1: 'Brick', p2: 'Pip', j1: 'Jett'},
  stages: {
    knack: {Fitz: fitz, Pip: pipK},
    knackGone: {Fitz: {...fitz, look: hd([2, null, 2], -0.4), slowLook: true}, Pip: {pos: PA1, yaw: PI / 2}}, // Pip is off down the canyon by now; Fitz stares after him
    mont1: {Pip: {pos: PM, yaw: PI / 2}},
    mont2: {Pip: {pos: PM1, yaw: PI / 2}},
    // Brick on guard looking out west, then at the thing that just rolled up to him
    arrive: {Brick: {...brick, look: [[0, hd([8, null, -0.4], -0.3)], [0.55, hd(PE, -0.15)]]}, Jett: {...jett, look: [[0, [8, 1.2, -0.4]], [0.8, JL]]}, Pip: {pos: PS, yaw: PI / 2}},
    nose: {Brick: brick, Jett: jett, Pip: {pos: PE, yaw: PI / 2, look: hd(B, -0.05)}},
    back: {Brick: {...brick, look: [[0, hd(PE, -0.15)], [1.4, hd(PB, -0.5)], [2.6, hd(PB, -0.05)]]}, Jett: {...jett, look: [[0, JL], [1.6, [PB[0], 0.8, PB[2]]]]}, Pip: {pos: PE, yaw: PI / 2}},
    after: {Brick: {...brick, look: hd(PB)}, Jett: {...jett, look: [PB[0], 1.3, PB[2]]}, Pip: {pos: PB, yaw: PI / 2, look: [[0, hd(B)], [0.35, [J[0], J[1] + 1.6, J[2]]]]}},
    back2: {Brick: {...brick, look: [[0, hd(PB)], [1.5, hd(PB2, -0.5)]]}, Jett: {...jett, look: [[0, [PB[0], 1.3, PB[2]]], [1.7, [PB2[0], 0.6, PB2[2]]]]}, Pip: {pos: PB, yaw: PI / 2}},
  },
  filmQ: '&rigid=1&legrigid=1', // rigid armour plates, the undersuit and the hip/waist plate fixes: the rolls fold the whole body
  cams: {
    // Pip and Fitz, both full body, from the south-east: Pip a little deeper, Fitz nearer. Pip's roll carries him out of frame right.
    two: aim([-11.3, 1.35, 7.2], [-15.0, 0.85, 1.4], 42), // vertical frame: Fitz left, Pip right, both full body
    // Fitz alone, staring after him
    fitz_cu: aim([-12.0, 1.5, 3.8], hd(F, -0.12), 13),
    // the montage: tiny Pip rolling across the flat sand in front of the big rock, left to right
    mont: aim([-1.8, 1.7, 22.5], [-1.8, 0.9, 8.5], 48), // wide enough to hold both rolls
    // Bolt, from the south-west at head height, between the wrecked tank and the props: Brick on guard right of centre with the
    // sandbag wall and the awning post behind him, Pip tumbles in from the left. The red tool chest, the jerrycan, the barrels and the
    // concrete barriers all fall outside the frame; the flagpole is at the left edge and the post at the right, clear of both of them.
    bolt_w: aim([15.0, 1.6, 3.5], [17.5, 1.0, -1.9], 32),
    // the nose-to-nose two-shot, waist up, a little off profile from Pip's side so Bolt's flagpole is out of frame (dead side-on it
    // stood right between their helmets) and the awning post is off the right edge
    nose: aim([16.2, 1.5, 2.3], [17.6, 1.38, -1.9], 24),
    // Jett on the roof, from the ground below (his line comes down from above)
    jett_s: aim([15.4, 1.8, 2.6], [J[0], J[1] + 1.45, J[2]], 20),
    // Pip, back from Brick, explaining himself
    pip_s: aim([16.1, 1.55, 0.5], hd(PB, -0.2), 26),
    // the last roll: Pip side-on in the middle of the canyon floor (the wrecked tank behind the camera), facing Bolt's base, rolling
    // slowly backward out of frame left; we hold on the empty sand for a beat
    out: aim([14.6, 1.6, 2.4], [14.0, 0.85, -1.9], 40),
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
  {shot: 'pip_s', stage: 'after', dur: 1.0},                                                 // Pip glances up at Jett and says nothing (Lucas, Dec 18: no "Recon." line)
  {shot: 'out', stage: 'back2', dur: 2.55, acts: backAct(0.1), thuds: [1.25]},            // and rolls back out the way he came, out of frame left (gone at ~1.95 s); a short beat on the empty sand, then cut (Lucas, Dec 18: no dead air)
];
ep.vcams = ep.cams;

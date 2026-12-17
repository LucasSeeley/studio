// HOSTILE TERMS Season 2 short "Stealth" (Dec 16, Lucas's pick): Pip sneaks up on Ryze in front of Knack's bunker, narrating
// his own stealth mission and making noise the whole way. Ryze never turns round: "Pip. I can hear you. Bolt can hear you."
// Pip looks across the canyon: "...Hi, Bolt." Brick waves back from Bolt's roof.
// Camera rules (STYLE.md): every shot set by hand and locked, long lenses from about 5 m, camera at chest height, all cameras on the
// south side of the line between Pip and Ryze (the one exception is the far shot of Bolt's roof, which is what they're looking at).
const PI = Math.PI, ROOF = 3.52;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const gy = p => p[1] ?? terrain(p[0], p[2]);
const hd = (p, dy = 0) => [p[0], gy(p) + 1.62 + dy, p[2]];
const clamp = x => Math.max(0, Math.min(1, x));
const lock = c => ({push: 0, locked: true, ...c});
// a camera at pos aimed at a point, focus on that point
const aim = (pos, look, fov, x = {}) => lock({pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2]), ...x});

function walker(pts, speed) {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])), total = seg.reduce((a, b) => a + b, 0);
  const at = d => { d = Math.max(0, Math.min(total, d)); for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, null, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * k]; } d -= seg[i]; } };
  return {pos: t => at(t * speed), walk: t => (t > 0 && t * speed < total ? 1 : 0), dur: total / speed, end: pts[pts.length - 1]};
}
const sceneT = tag => (ep.beats.find(x => x.tag === tag) || {start: 0}).start;
const walking = (w, tag, extra = {}) => ({pos: (lt, b) => w.pos(b.start + lt - sceneT(tag)), walk: (lt, b) => w.walk(b.start + lt - sceneT(tag)), ...extra});

// ---------- the set: in front of Knack's bunker (its door at x -20.5 faces east, toward the canyon and Bolt) ----------
const R = [-13.6, null, 0.15];             // Ryze, at the front, looking out across the canyon at Bolt's bunker
const OUT = [24, 4.6, -3.0];               // where Ryze looks: Bolt's roof, far off past the big rock's north side
const P0 = [-17.95, null, 2.3];            // Pip, already outside: crouched in front of the sandbag wall (its face is at x -18.44), off to the south side
const P1 = [-17.75, null, 0.72];           // he creeps along the front of the wall, then turns toward Ryze's back
const TR = [-16.95, null, 0.72];           // where Pip trips (the pebble is just ahead of his right foot)
const PEB = [-16.67, null, 0.86];
const TRUP = [-15.65, null, 0.72];         // where he's standing once he's back up: the stumble carries him forward onto his front, and he gets up off it there
const T2 = [-14.85, null, 0.75];           // where Pip freezes, right behind Ryze
const BR = [21.2, ROOF, -3.6], JT = [21.3, ROOF, -2.0]; // Brick and Jett on Bolt's roof, looking back at them
const CREEP = 0.4, SPEED = 1.35 * CREEP;   // a slow creep: the stride slowed with it, so the feet don't slide
const w1 = walker([P0, P1, TR], SPEED), w2 = walker([TRUP, T2], SPEED);
// each creep is timed to end exactly when its beat ends (the lines set the length), with the stride slowed or sped to match
const creep = (w, from, to) => { const span = () => Math.max(0.5, sceneT(to) - sceneT(from)), clk = (lt, b) => (b.start + lt - sceneT(from)) * w.dur / span();
  return {pos: (lt, b) => w.pos(clk(lt, b)), walk: (lt, b) => w.walk(clk(lt, b)), walkRate: () => CREEP * w.dur / span()}; };
const pebble = {pebble: {pos: PEB, rot: 0.7}};

const ryze = {pos: R, yaw: PI / 2, look: OUT, slowLook: true};
const sneak1 = {props: pebble, Ryze: ryze, Pip: {...creep(w1, 's1', 'trip'), look: hd(R), sneak: 1, sneakArms: 0}};
const tripS = {props: pebble, Ryze: ryze, Pip: {pos: TR, yaw: PI / 2, look: hd(R)}};
const down = {props: pebble, Ryze: ryze, Pip: {pos: TR, yaw: PI / 2, pose: 'trip', poseT: 1}};
// after the get-up he's close behind Ryze: he holds still in the crouch, gathers himself, then creeps the last bit in the closing seconds of the line
// he eases into the creep over half a second (the stride blends in from the crouch and his speed builds up) instead of popping from standing to mid-stride
const EASE = 0.5;
const creepLate = (w, from, to, hold) => { const span = () => Math.max(0.5, sceneT(to) - sceneT(from) - hold), u = (lt, b) => b.start + lt - sceneT(from) - hold,
    clk = (lt, b) => { const x = u(lt, b), e = x <= 0 ? 0 : x < EASE ? x * x / (2 * EASE) : x - EASE / 2; return e * w.dur / (span() - EASE / 2); };
  return {pos: (lt, b) => w.pos(clk(lt, b)), walk: (lt, b) => w.walk(clk(lt, b)) * Math.min(1, Math.max(0, u(lt, b)) / EASE), walkRate: () => CREEP * w.dur / (span() - EASE / 2), walkClock: (lt, b) => { const x = Math.max(0, u(lt, b)); return (x < EASE ? x * x / (2 * EASE) : x - EASE / 2) * CREEP * w.dur / (span() - EASE / 2); }}; };
const sneak2 = {props: pebble, Ryze: ryze, Pip: {...creepLate(w2, 's2', 'snap', 1.8), yaw: PI / 2, look: hd(R), sneak: 1, sneakArms: 0}};
const up = {props: pebble, Ryze: ryze, Pip: {pos: TRUP, yaw: PI / 2, look: hd(R), sneak: 1, sneakArms: 0}};
const frozen = {props: pebble, Ryze: ryze, Pip: {pos: T2, yaw: yawTo(T2, R), look: hd(R), sneak: 1, sneakArms: 0}};
const waving = {props: pebble, Ryze: ryze, Pip: {pos: T2, yaw: PI / 2 - 0.1, look: hd(BR, -0.2), wave: 1}};
const boltRoof = {...waving, Brick: {pos: BR, yaw: -PI / 2 + 0.05, look: hd(T2), wave: lt => clamp((lt - 0.35) / 0.25)}, Jett: {pos: JT, yaw: -PI / 2 - 0.05, look: hd(T2)}};
const turn = {...waving, Ryze: {pos: R, yaw: lt => PI / 2 - (k => k * k * (3 - 2 * k))(clamp((lt - 0.3) / 1.2)) * 1.7, look: 'Pip', slowLook: true}}; // a slow, flat quarter turn; his head finishes the job

const ep = module.exports = {
  id: 's2sh', file: 'Hostile Terms - S2 Short - Stealth', out: 's2sh', keepOpen: true, noTheme: true, voiceDir: 'voices_s2sh/lines', lockCams: true, checkCams: true,
  speakers: {},
  stages: {sneak1, tripS, down, up, sneak2, frozen, waving, boltRoof, turn},
  filmQ: '&rigid=1', // rigid armour plates and the undersuit: the real fall, get-up and wave bend the arms far enough to need them
  cams: {
    // the gag in one frame: Ryze in front, facing us and the canyon; Pip creeping out of the doorway behind him
    wide: aim([-5.0, 1.55, 2.4], [-15.75, 1.0, 1.15], 40),
    // Pip creeping, the camera panning with him (south-east of his path, so we see the front of him)
    pip_s: aim([-12.0, 1.3, 3.0], hd(TR, -0.45), 22, {follow: 'Pip'}),
    // Pip face down in the sand, from above and to the side
    pip_down: aim([-15.15, 5.2, 3.6], [-15.15, 0.2, 0.55], 44), // high overhead from the open side, centred between his boots and his helmet: from along his length the camera saw only his legs
    // the trip and the scramble up, whole body in frame (no follow: the fall stays put)
    pip_trip: aim([-12.0, 1.3, 4.4], [-15.55, 0.6, 0.72], 48),
    // Ryze, close, not moving a muscle
    ryze_cu: aim([-9.43, 1.5, 2.09], hd(R, -0.1), 10),
    // Pip creeping again, then frozen
    pip_s2: aim([-12.4, 1.3, 4.5], hd(T2, -0.45), 18, {follow: 'Pip'}), // aimed lower: in the crouch his helmet is ~0.3 m down
    pip_frz: aim([-12.4, 1.3, 4.5], hd(T2, -0.45), 18),
    // the sneak two-shot: Pip in the hunched tiptoe right behind Ryze, both full body, feet in frame
    two_s: aim([-7.05, 1.2, 5.2], [-14.2, 0.85, 0.45], 28),
    pip_m: aim([-11.6, 1.2, 4.2], [T2[0], 0.75, T2[2]], 32),
    // the deep two-shot: Ryze sharp in front, Pip frozen mid-creep a couple of metres behind his shoulder
    deep: aim([-8.2, 1.5, 1.32], [-14.6, 1.1, 0.32], 28, {focus: 5.4}),
    deep_w: aim([-8.2, 1.5, 1.32], [-14.6, 1.05, 0.32], 34, {focus: 5.4}), // the same, a touch wider, so Pip's wave stays in frame
    // Pip waving across the canyon
    pip_wave: aim([-11.2, 1.45, 2.95], hd(T2, -0.05), 29),
    // what they're looking at: Brick and Jett on Bolt's roof, far off, on a very long lens
    bolt_far: aim([-12.5, 2.4, -7.5], [21.25, ROOF + 0.95, -2.8], 12), // from the north of the rock, so it's clear of it
  },
  beats: [],
};
const Ln = (line, shot, stage, x = {}) => ({shot, stage, line, pre: 0.1, post: 0.18, ...x});
ep.beats = [
  {tag: 's1', shot: 'wide', stage: 'sneak1', dur: 0.5},
  Ln('p1', 'wide', 'sneak1', {pre: 0}),
  Ln('p2', 'pip_s', 'sneak1', {post: 0}),
  {tag: 'trip', shot: 'pip_trip', stage: 'tripS', dur: 1.65, thuds: [0.72], acts: {Pip: {pose: 'trip', poseAt: 0, poseDur: 1.35}}}, // his boot catches the pebble: he stumbles, lurches a step, throws his hands out and goes down on his front
  Ln('p3', 'pip_down', 'down', {pre: 0.35, post: 0.2}),                                     // "...The shadow is fine." Face down.
  {shot: 'pip_trip', stage: 'down', dur: 2.15, acts: {Pip: {pose: 'getup', poseAt: 0.1, poseDur: 1.9, poseBefore: true}}}, // hands under his shoulders, push up, a knee under him, and up
  {shot: 'ryze_cu', stage: 'up', dur: 0.75},                                              // Ryze hasn't moved
  {tag: 's2', ...Ln('p4', 'two_s', 'sneak2', {pre: 0.2, post: 0})},
  {tag: 'snap', shot: 'pip_m', stage: 'frozen', dur: 0.9, sfx: [{at: 0.1, f: 'web/sfx/twig_snap.wav', vol: 1.1}], acts: {Pip: {yaw: PI / 2, look: [T2[0] + 0.35, 0.05, T2[2] + 0.1]}}}, // snap. He looks down at his boot.
  Ln('p5', 'two_s', 'frozen', {pre: 0.2, post: 0.2}),                                  // "He definitely suspects nothing."
  Ln('rs1', 'deep', 'frozen', {pre: 0.2, post: 0.45}),                                      // Ryze, without turning round
  Ln('p6', 'pip_wave', 'waving', {pre: 0.3, post: 0.15}),                                   // "...Hi, Bolt." He waves.
  {shot: 'bolt_far', stage: 'boltRoof', dur: 1.7},                                         // Brick waves back. Jett doesn't.
  {shot: 'deep_w', stage: 'turn', dur: 1.8},                                                // Ryze slowly turns to look at him
];
for (const b of ep.beats) if (b.line) ep.speakers[b.line] = b.line.startsWith('rs') ? 'Ryze' : 'Pip';
ep.vcams = ep.cams;

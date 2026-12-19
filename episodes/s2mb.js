// HOSTILE TERMS Season 2 short "Message Boy" (Dec 18, Lucas's pick and his approved script): Ryze sends Pip across the canyon to
// call Zane a limp-dicked sand goblin. Zane kicks him in the nuts without a word. Pip crawls all the way back. "Well? What'd he say?"
// "He didn't really say anything." "Then show me." Pip gets up and kicks Ryze in the nuts. Fitz: "Why would you say show me?"
// Ryze, face down: "Was it that hard?" Pip: "Harder." He winds up again. Ryze: "NO." Cut.
// Camera rules (STYLE.md): every shot set by hand and locked; Knack is screen left and Bolt screen right, so Pip goes out left to right
// and comes back right to left. The long lens across the canyon (script shot 2) is shot from Bolt's side of the big rock: from Knack's
// yard the rock stands right between the two bunkers.
const PI = Math.PI;
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const gy = p => p[1] ?? terrain(p[0], p[2]);
const hd = (p, dy = 0) => [p[0], gy(p) + 1.62 + dy, p[2]];
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => (k => k * k * (3 - 2 * k))(clamp(x));
const lock = c => ({push: 0, locked: true, ...c});
const aim = (pos, look, fov, x = {}) => lock({pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2]), ...x});
const off = (p, dx, dz = 0) => [p[0] + dx, null, p[2] + dz];

// the S2P move lengths (seconds), from film_s2.html's <S2POSE> block
const KD = 0.8, FD = 2.0, GT = 1.9, WD = 0.7, LUD = 0.3;
const crawlD = n => 2 * n * 0.6 + 0.4, crawlZ = n => 2 * n * 0.16 + 0.03; // how long a crawl of n strokes takes and how far it carries him
const waitD = n => n * 0.45 + 0.4;
const CONTACT = 0.36;   // the kicking foot lands this far into the kick
const KNEES = 1.05;     // the fold has him down on his knees, doubled over, this far in (he tips onto his front after that: we're gone by then)
// a kick lands when the one kicked stands 0.86 m in front of the kicker and 0.36 m to the kicker's right (the right foot comes up there)
const KICK_F = 0.86, KICK_R = 0.36;

// a walk that eases in and out: the stride clock follows the distance covered (1.35 m a second at the stock stride), so the feet never slide
const WALK = 1.702; // the stock walk's own stride covers 1.702 m a second (measured off the clip's planted foot, Dec 19); the stride clock below runs on distance / WALK so a planted foot never slides
function walker(pts, speed, E = 0.45) {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])), total = seg.reduce((a, b) => a + b, 0);
  const at = d => { d = Math.max(0, Math.min(total, d)); for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, null, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * k]; } d -= seg[i]; } return pts[pts.length - 1]; };
  const T = total / speed + E; // accelerating over E and slowing over E costs E in all
  const dist = u => u <= 0 ? 0 : u >= T ? total : u < E ? speed * u * u / (2 * E) : u > T - E ? total - speed * (T - u) ** 2 / (2 * E) : speed * (u - E / 2);
  return {T, end: pts[pts.length - 1], pos: u => at(dist(u)), walk: u => u <= 0 ? 0 : u < T ? Math.min(1, u / 0.2) : u < T + 0.3 ? 1 - (u - T) / 0.3 : 0 /* full stride the whole time he moves (the clock slows with him, so no slide); he settles into his stance only once he's stopped */, clock: u => dist(u) / WALK, rate: speed / WALK};
}
const walking = (w, t0 = 0, cut = false) => ({pos: lt => w.pos(lt - t0), walk: lt => w.walk(lt - t0) || (cut && lt > t0 ? 1 : 0), walkClock: lt => w.clock(lt - t0), walkRate: w.rate});

// ---------- Knack: in front of the bunker (door at x -20.5 faces east; sandbag face at x -18.44) ----------
const R = [-14.6, null, 0.8];                 // Ryze, facing east across the canyon
const F = [-15.75, null, 2.35];               // Fitz, a step back and to the side
const P0 = [-13.72, null, 0.06];              // Pip, by Ryze, getting his orders
const ACROSS = [17.0, 1.6, -2.0];             // where Ryze points: Bolt's bunker
const PK = off(R, KICK_F, KICK_R);            // where Pip stands to kick Ryze (facing west; Ryze is on his right)
const PG = off(PK, 0.69);                     // where the get-up leaves him (the get-up carries him 1.3 m forward)
const PC = off(PG, 1.3);                      // where he lies face down at Ryze's boots (the root of the prone pose)
const PC0 = off(PC, crawlZ(1));               // where the last crawl stroke starts
const PB = off(R, 0.25, -0.33);               // after the cut: Pip behind Ryze's boots (Ryze is down on his front), facing east, Ryze between his feet's line and his right
// ---------- Bolt: in front of their sandbag wall (its face at x 18.44) ----------
const Z = [17.6, null, -1.9];                 // Zane on guard, facing west
const PZ = [Z[0] - KICK_F, null, Z[2] - KICK_R]; // Pip, right in Zane's face, facing east, on Zane's right (where Zane's right foot comes up)
// ---------- the crawl: mid-canyon on the flat sand south of the big rock, heading west ----------
const PW = [3.2, null, 8.6], PW2 = off(PW, -0.62);

const ryze = {pos: R, yaw: PI / 2, look: [[0, ACROSS]]};
const fitz = {pos: F, yaw: 1.75, look: ACROSS};
const zane = {pos: Z, yaw: -PI / 2, look: [[0, [6, 1.5, -1.5]], [1.0, hd(PZ, -0.1)]]};
const goOut = walker([P0, off(P0, 0.6, 0.15), [-6.0, null, 2.1]], 1.95);
const comeIn = walker([[12.6, null, PZ[2]], PZ], 1.95);
const stepIn = walker([PG, PK], 0.9, 0.3);

const ep = module.exports = {
  id: 's2mb', file: 'Hostile Terms - S2 Short - Message Boy', out: 's2mb', keepOpen: true, cutEnd: true /* the script's hard cut on "NO.": no fade */, noTheme: true, voiceDir: 'voices_s2mb/lines', lockCams: true, checkCams: true,
  speakers: {r1: 'Ryze', p1: 'Pip', r2: 'Ryze', p2: 'Pip', r3: 'Ryze', f1: 'Fitz', r4: 'Ryze', p3: 'Pip', r5: 'Ryze'},
  stages: {
    // 1. orders: Ryze points across the canyon, his arm coming up from the shoulder; Pip looks where he's pointing, then at him
    orders: {Fitz: fitz, Ryze: {...ryze, look: [[0, hd(P0)], [0.5, ACROSS]], point: lt => ease((lt - 0.25) / 0.5), pointAt: ACROSS}, Pip: {pos: P0, yaw: yawTo(P0, R), look: [[0, hd(R)], [0.8, ACROSS], [1.9, hd(R)]]}},
    onIt: {Fitz: fitz, Ryze: {...ryze, look: hd(P0), point: lt => 1 - ease((lt - 0.2) / 0.5), pointAt: ACROSS}, Pip: {pos: P0, yaw: yawTo(P0, R), look: hd(R)}},
    go: {Fitz: {...fitz, look: 'Pip', slowLook: true}, Ryze: {...ryze, look: 'Pip', slowLook: true}, Pip: {...walking(goOut, 0.15, true), look: [[0, hd(R)], [0.4, [4, 1.5, 1.5]]]}},
    // 2. far off at Bolt: Pip hurries up to Zane and leans right into his visor
    arrive: {Zane: zane, Pip: {...walking(comeIn), yaw: PI / 2, look: hd(Z), pose: lt => lt > comeIn.T ? 'lean' : undefined, poseT: lt => ease((lt - comeIn.T - 0.15) / 0.5) - ease((lt - comeIn.T - 1.35) / 0.4)}},
    // 3. low at knee height: Zane's boot comes up. Not a word.
    kick1: {Zane: {...zane, look: hd(PZ, -0.25)}, Pip: {pos: PZ, yaw: PI / 2, look: hd(Z)}},
    // 4. back at Knack: silence. Fitz slowly turns his head to Ryze.
    watch: {Ryze: {...ryze, look: ACROSS}, Fitz: {...fitz, look: [[0, ACROSS], [0.7, hd(R)]], slowLook: true}},
    // 5. the crawl, side on and low: tiny Pip on his elbows in the middle of the canyon, right to left
    crawl1: {Pip: {pos: PW, yaw: -PI / 2, pose: 'crawl', crawlN: 3}},
    tap: {Ryze: {...ryze, look: ACROSS, pose: 'tap', taps: 4}, Fitz: {...fitz, look: ACROSS}}, // no crossed arms (Dec 19: the forearms passed through each other): Ryze's arms hang, he taps his boot
    crawl2: {Pip: {pos: PW2, yaw: -PI / 2, pose: 'crawl', crawlN: 2}},
    // 6. he crawls up to Ryze's boots and stops face down
    home: {Fitz: {...fitz, look: [PC[0] - 2.2, 0.3, PC[2]]}, Ryze: {...ryze, look: [PC[0] - 2.2, 0.3, PC[2]]}, Pip: {pos: PC0, yaw: -PI / 2, pose: 'crawl', crawlN: 1}},
    down: {Fitz: {...fitz, look: [PC[0] - 2.2, 0.3, PC[2]]}, Ryze: {...ryze, look: [PC[0] - 2.2, 0.3, PC[2]]}, Pip: {pos: PC, yaw: -PI / 2, pose: 'prone', poseT: 0}},
    rise: {Fitz: {...fitz, look: 'Pip'}, Ryze: {...ryze, look: [[0, [PC[0] - 2.2, 0.3, PC[2]]], [1.0, hd(PG, -0.4)], [1.7, hd(PG)]]}, Pip: {pos: PC, yaw: -PI / 2, look: hd(R)}},
    face: {Fitz: {...fitz, look: 'Pip'}, Ryze: {...ryze, look: 'Pip'}, Pip: {...walking(stepIn, 0.1), yaw: -PI / 2, look: hd(R)}},
    // 7. the kick
    kick2: {Fitz: {...fitz, look: 'Pip'}, Ryze: {...ryze, look: hd(PK)}, Pip: {pos: PK, yaw: -PI / 2, look: hd(R, -0.3)}},
    // 8. Fitz, flat
    fitzLine: {Fitz: {...fitz, look: [R[0] + 1.4, 0.4, R[2]]}, Ryze: {pos: R, yaw: PI / 2, pose: 'prone', poseT: 0}, Pip: {pos: PB, yaw: PI / 2, look: [R[0] + 2.2, 0.3, R[2]]}},
    // 9. Ryze face down; Pip's boots behind him
    floor: {Fitz: {...fitz, look: [R[0] + 1.4, 0.4, R[2]]}, Ryze: {pos: R, yaw: PI / 2, pose: 'prone', poseT: 0}, Pip: {pos: PB, yaw: PI / 2, look: [R[0] + 1.6, 0.3, R[2]]}},
    // 10. the wind-up; Ryze's head snaps up
    wind: {Fitz: {...fitz, look: [R[0] + 1.4, 0.4, R[2]]}, Ryze: {pos: R, yaw: PI / 2, pose: 'prone', poseT: 0}, Pip: {pos: PB, yaw: PI / 2, look: [R[0] + 1.3, 0.4, R[2]]}},
  },
  filmQ: '&rigid=1&legrigid=1&armbits=1&hipfix=1&reaw=1&natarm=1', // rigid plates and undersuit, the hip plates held together (kicks, folds and crawling fold the hip right up), and the arm that rises from the shoulder
  cams: {
    // Ryze and Pip side by side, from the north: Ryze left, Pip right (clear of each other); Pip goes out of frame right
    k2: aim([-12.0, 1.5, 6.5], [-14.15, 1.2, 0.6], 30),
    // the long lens: from the north, past the tank (clear of it), same side as the low shot: Pip coming in from the left to Zane on the right
    far: aim([18.5, 2.2, 11.0], [17.17, 1.0, -2.08], 18),
    // low, at knee height, side on: Pip left, Zane right
    low: aim([16.6, 0.55, 1.7], [17.17, 0.72, -2.08], 34),
    // Ryze and Fitz, both in frame, from the south-east: full body, heads high
    two: aim([-9.54, 1.5, -0.48], [-15.06, 1.05, 1.42], 32),
    // the crawl: side on, from the south, low to the sand
    wide: aim([1.6, 0.55, 21.0], [1.6, 0.35, 8.6], 40),
    // low over Pip, looking up at Ryze
    over: aim([-10.6, 0.75, 2.85], [-14.4, 1.45, 0.95], 34),
    // medium, side on from the south: both full body
    side: aim([-13.9, 1.15, 6.6], [-14.2, 0.9, 0.95], 33),
    // Fitz waist up
    fitz_s: aim([-12.6, 1.2, 4.8], hd(F, -0.12), 16), // from a touch below his chin: a camera above the collar shows the neck-hole fill beside his helmet (Dec 19)
    // low and close on Ryze's face in the sand, from in front of him; Pip's boots behind him
    floor: aim([-10.2, 0.35, 1.9], [-12.5, 0.32, 0.72], 26),
  },
  beats: [],
};
const Ln = (line, shot, stage, x = {}) => ({shot, stage, line, pre: 0.1, post: 0.18, ...x});
const K1 = 0.25, K2 = 0.3;
ep.beats = [
  {shot: 'k2', stage: 'orders', dur: 0.35},
  Ln('r1', 'k2', 'orders', {pre: 0.35, post: 0.2}),                                 // "Pip. Go tell Zane he's a limp-dicked sand goblin."
  Ln('p1', 'k2', 'onIt', {pre: 0.05, post: 0.05}),                                    // "On it."
  {shot: 'k2', stage: 'go', dur: 1.7},                                                // he hurries off, out of frame right
  {shot: 'far', stage: 'arrive', dur: comeIn.T + 2.0},                                 // far off: up to Zane, leans right into his visor
  {shot: 'low', stage: 'kick1', dur: K1 + CONTACT + KNEES - 0.03,                      // Zane's boot comes up. Pip folds onto his knees.
    acts: {Zane: {pose: 'kick', poseAt: K1, poseDur: KD}, Pip: {pose: 'fold', poseAt: K1 + CONTACT - 0.03, poseDur: FD}}, thuds: [K1 + CONTACT]},
  {shot: 'two', stage: 'watch', dur: 2.1},                                            // silence. Fitz turns his head to Ryze.
  {shot: 'wide', stage: 'crawl1', dur: 3.5, acts: {Pip: {pose: 'crawl', crawlN: 3, poseAt: 0, poseDur: crawlD(3)}}},
  {shot: 'two', stage: 'tap', dur: 2.0, acts: {Ryze: {pose: 'tap', taps: 4, poseAt: 0, poseDur: waitD(4)}}},
  {shot: 'wide', stage: 'crawl2', dur: 2.0, acts: {Pip: {pose: 'crawl', crawlN: 2, poseAt: 0, poseDur: crawlD(2)}}},
  {shot: 'over', stage: 'home', dur: crawlD(1) + 0.25, acts: {Pip: {pose: 'crawl', crawlN: 1, poseAt: 0, poseDur: crawlD(1)}}},
  Ln('r2', 'over', 'down', {pre: 0.2}),                                                // "Well? What'd he say?"
  Ln('p2', 'over', 'down', {pre: 0.15}),                                                // "He didn't really say anything." (into the sand)
  Ln('r3', 'over', 'down', {pre: 0.2, post: 0.25}),                                    // "Then show me."
  {shot: 'over', stage: 'rise', dur: GT + 0.05, acts: {Pip: {pose: 'getup', poseAt: 0, poseDur: GT}}},   // hands under him, a knee under him, up
  {shot: 'over', stage: 'face', dur: stepIn.T + 0.1 + 0.5},                            // he steps in. A beat, face to face.
  {shot: 'side', stage: 'kick2', dur: K2 + CONTACT + KNEES - 0.03,                     // Pip kicks Ryze in the nuts. Ryze folds onto his knees.
    acts: {Pip: {pose: 'kick', poseAt: K2, poseDur: KD}, Ryze: {pose: 'fold', poseAt: K2 + CONTACT - 0.03, poseDur: FD}}, thuds: [K2 + CONTACT]},
  Ln('f1', 'fitz_s', 'fitzLine', {pre: 0.35, post: 0.3}),                              // "Why would you say show me?"
  Ln('r4', 'floor', 'floor', {pre: 0.3, post: 0.2}),                                   // "Was it that hard?" (wheezing, face in the sand)
  Ln('p3', 'floor', 'floor', {pre: 0.15, post: 0.15}),                                 // "Harder."
  // he winds up a huge kick; Ryze's head snaps up off the sand; "NO." and a hard cut on the word
  Ln('r5', 'side', 'wind', {pre: 0.55, post: 0.0, acts: {Pip: {pose: 'windup', poseAt: 0.05, poseDur: WD}, Ryze: {pose: 'lookUp', poseAt: 0.3, poseDur: LUD, poseBefore: true}}}),
];
ep.vcams = ep.cams;

// HOSTILE TERMS opening credits (Dec 18, Lucas: the western theme is close, but far fewer cuts, longer held shots, and real
// character moments instead of everyone nodding). Five long shots, no dialogue, cut on the music (desert-standoff western, 100 bpm,
// a beat every 0.6 s): the canyon from the sky; a slow dolly along Knack's three; the same along Bolt's three; both sides walking out
// to face off in front of the big rock; the standoff, held, and the title.
const PI = Math.PI;
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const gy = p => p[1] ?? terrain(p[0], p[2]);
const hd = (p, dy = 0) => [p[0], gy(p) + 1.62 + dy, p[2]];
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => (k => k * k * (3 - 2 * k))(clamp(x));
const lock = c => ({push: 0, locked: true, ...c});
const aim = (pos, look, fov, x = {}) => lock({pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2]), ...x});
const WALK = 1.702; // the stock walk's own stride covers 1.702 m a second (measured off the clip's planted foot, Dec 19); the stride clock below runs on distance / WALK so a planted foot never slides
function walker(pts, speed, E = 0.45) {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])), total = seg.reduce((a, b) => a + b, 0);
  const at = d => { d = Math.max(0, Math.min(total, d)); for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, d / seg[i]) : 1; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, null, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * k]; } d -= seg[i]; } };
  const T = total / speed + E;
  const dist = u => u <= 0 ? 0 : u >= T ? total : u < E ? speed * u * u / (2 * E) : u > T - E ? total - speed * (T - u) ** 2 / (2 * E) : speed * (u - E / 2);
  return {T, pos: u => at(dist(u)), walk: u => u <= 0 ? 0 : u < T ? Math.min(1, u / 0.2) : u < T + 0.3 ? 1 - (u - T) / 0.3 : 0 /* full stride the whole time he moves (the clock slows with him, so no slide); he settles into his stance only once he's stopped */, clock: u => dist(u) / WALK, rate: speed / WALK};
}
// walking on the episode clock (t0 = when he sets off), so a walk carries across a cut
const walkAbs = (w, t0) => ({pos: (lt, b) => w.pos(b.start + lt - t0), walk: (lt, b) => w.walk(b.start + lt - t0), walkClock: (lt, b) => w.clock(b.start + lt - t0), walkRate: w.rate});

const B = 0.6, PH = 0.06;                       // the beat and where the first one falls in the song
const T1 = PH + 8 * B, T2 = T1 + 8 * B, T3 = T2 + 8 * B, T4 = T3 + 8 * B, END = 24.36;  // the cuts: 4.86, 9.66, 14.46, 19.26
const Z0 = 13.0, XK = -9.2, XB = 9.2; // the lines face each other across the open sand south of the big rock
const KN = {Fitz: [XK, null, Z0 - 1.2], Ryze: [XK, null, Z0], Pip: [XK, null, Z0 + 1.2]};
const BO = {Jett: [XB, null, Z0 - 1.2], Zane: [XB, null, Z0], Brick: [XB, null, Z0 + 1.2]};
// where the walk out stops: the two leaders 4.4 m apart, each flanked a step behind
const STOP = {Ryze: [-2.2, null, Z0], Fitz: [-2.8, null, Z0 - 0.8], Pip: [-2.8, null, Z0 + 0.8], Zane: [2.2, null, Z0], Jett: [2.8, null, Z0 - 0.8], Brick: [2.8, null, Z0 + 0.8]};
// the dollies: 3.8 m in front of each line, sliding past all three
const DK = {pos: [XK + 3.8, 1.45, Z0 - 1.9], pos2: [XK + 3.8, 1.45, Z0 + 1.9]}, DB = {pos: [XB - 3.8, 1.45, Z0 + 1.9], pos2: [XB - 3.8, 1.45, Z0 - 1.9]};
const ss = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const dollyAt = (D, k) => D.pos.map((x, i) => x + (D.pos2[i] - x) * ss(k));
// walking out: each side steps off together and stops facing the other
const wk = {}; for (const [n, p] of Object.entries({...KN, ...BO})) wk[n] = walker([p, STOP[n]], Math.hypot(STOP[n][0] - p[0], STOP[n][2] - p[2]) / 6.6 * 1.55); // the leaders and flankers arrive together
const ACROSS_K = [XB, 1.6, Z0], ACROSS_B = [XK, 1.6, Z0];

const line = (team, yaw, extra = {}) => Object.fromEntries(Object.entries(team).map(([n, p]) => [n, {pos: p, yaw, look: yaw > 0 ? ACROSS_K : ACROSS_B, ...(extra[n] || {})}]));
const ep = module.exports = {
  id: 's2oc', file: 'Hostile Terms - Opening', out: 's2oc', keepOpen: true, noTheme: true, voiceDir: 'voices_s2mb/lines', lockCams: true, speakers: {},
  stages: {
    sky: {...line(KN, PI / 2), ...line(BO, -PI / 2)},
    // Knack: Fitz watches the camera come, then looks away, tired; Ryze taps a boot, impatient; Pip leans right into the lens like it's his mom filming
    // (Dec 19: no crossed arms and no raised-arm wave: the armour can't do either without the forearms passing through each other or the shoulder plate lifting off)
    knack: {...line(KN, PI / 2, {
      Fitz: {look: (lt) => lt < 1.9 ? hd(dollyAt(DK, (lt + 0.4) / (T2 - T1)), -1.6) : [XK + 6, 1.4, Z0 - 6], slowLook: true},
      Ryze: {look: (lt) => hd(dollyAt(DK, lt / (T2 - T1)), -1.6), slowLook: true},
      Pip: {look: (lt) => hd(dollyAt(DK, lt / (T2 - T1)), -1.6)}}), ...line(BO, -PI / 2)},
    // Bolt: Zane won't even look at the camera; Jett, the skeptic, eyes it slowly all the way past; Brick's head turns to follow the camera all the way past him
    bolt: {...line(KN, PI / 2), ...line(BO, -PI / 2, {
      Zane: {look: [XB + 3, 1.75, Z0 - 7]},
      Jett: {look: (lt) => hd(dollyAt(DB, lt / (T3 - T2)), -1.6), slowLook: true},
      Brick: {look: (lt) => hd(dollyAt(DB, lt / (T3 - T2)), -1.6), slowLook: true}})},
    // both sides step out at once and walk to the middle; the leaders stop 4.4 m apart
    walk: {...Object.fromEntries(Object.entries(wk).map(([n, w]) => [n, {...walkAbs(w, T3), yaw: n in KN ? PI / 2 : -PI / 2, look: n in KN ? ACROSS_K : ACROSS_B}]))},
  },
  filmQ: '&rigid=1&legrigid=1&armbits=1&hipfix=1&reaw=1&natarm=1&unrock=-13.65,13.51,2;-13.40,11.57,2;-3.83,11.91,1.5;-17,14,1.5', // two stones and a dead tree sat on the walk camera's path
  cams: {
    // the canyon from high above the open sand, craning down toward the big rock
    sky: aim([0, 11, 34], [0, 2.5, 0], 38, {pos2: [0, 4.5, 26], look2: [0, 2.0, 0]}),
    // the dollies: chest height, sliding along each line
    knack: aim(DK.pos, [XK, 1.25, Z0 - 1.9], 30, {pos2: DK.pos2, look2: [XK, 1.25, Z0 + 1.9], focus: 3.8}),
    bolt: aim(DB.pos, [XB, 1.25, Z0 + 1.9], 30, {pos2: DB.pos2, look2: [XB, 1.25, Z0 - 1.9], focus: 3.8}),
    // low behind Knack as they walk away from us; Bolt coming the other way, the big rock behind them
    walk: aim([-17.5, 2.7, Z0 + 1.0], [0, 1.0, Z0 - 0.5], 36, {pos2: [-14.8, 2.7, Z0 + 1.0], look2: [0, 1.0, Z0 - 0.5]}),
    // the standoff: low from the south, both lines face to face, the big rock behind; held for the title
    face: aim([0, 0.75, Z0 + 16.0], [0, 2.4, Z0 - 2], 46, {pos2: [0, 0.75, Z0 + 15.0], look2: [0, 2.4, Z0 - 2]}),
  },
  beats: [
    {shot: 'sky', stage: 'sky', dur: T1},
    {shot: 'knack', stage: 'knack', dur: T2 - T1, acts: {Ryze: {pose: 'tap', taps: 8, poseAt: 0.2, poseDur: 8 * 0.45 + 0.4}, Pip: {pose: 'lean', poseAt: 2.3, poseDur: 0.5}}},
    {shot: 'bolt', stage: 'bolt', dur: T3 - T2},
    {shot: 'walk', stage: 'walk', dur: T4 - T3},
    {shot: 'face', stage: 'walk', dur: END - T4},
  ],
};
ep.vcams = ep.cams;
// where each name card goes: the moment the dolly passes each soldier (seconds into the opening)
const passK = z => { for (let k = 0; k <= 1; k += 0.002) if (dollyAt(DK, k)[2] >= z) return T1 + k * (T2 - T1); }, passB = z => { for (let k = 0; k <= 1; k += 0.002) if (dollyAt(DB, k)[2] <= z) return T2 + k * (T3 - T2); };
ep.cards = {Fitz: passK(KN.Fitz[2]), Ryze: passK(KN.Ryze[2]), Pip: passK(KN.Pip[2]), Brick: passB(BO.Brick[2]), Zane: passB(BO.Zane[2]), Jett: passB(BO.Jett[2]), title: T4 + 2 * B, T: [T1, T2, T3, T4, END]};

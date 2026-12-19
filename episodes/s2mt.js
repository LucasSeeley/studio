// Motion test (Dec 19, Lucas: "Start the test" ... "I want to see those and also a dance"): one soldier, Pip, moving with captured human motion
// from the free CMU library (retargeted offline onto the soldier's skeleton by tools/retarget.mjs) instead of code-built poses: a walk, a wave,
// folded arms and a dance. Every shot locked and full-body so the feet and arms can be judged.
const PI = Math.PI;
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const lock = c => ({push: 0, locked: true, ...c});
const aim = (pos, look, fov, x = {}) => lock({pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2]), ...x});
const P = [0, null, 20];                  // open sand south of the big rock
const WALK = 1.702; // the stock walk's stride covers 1.702 m a second; the stride clock runs on distance / WALK so a planted foot never slides (as in every episode now)
const A = [-2.6, null, 20], Bp = [2.6, null, 20], SP = 1.7, E = 0.45, LEN = Bp[0] - A[0], TW = LEN / SP + E;
const dist = u => u <= 0 ? 0 : u >= TW ? LEN : u < E ? SP * u * u / (2 * E) : u > TW - E ? LEN - SP * (TW - u) ** 2 / (2 * E) : SP * (u - E / 2);
const DUR = {walk: TW + 0.7, wave: 2.4, dance: 4.6};
// yaw that turns each clip to face the camera (the clips' own headings at yaw 0, measured offline: wave -2.4, dance -2.3; the walk heads +x)
const mo = (name, yaw, pos = P) => ({Zane: {pos, yaw, pose: 'mocap', mocap: name, mocapT: lt => lt}});
const ep = module.exports = {
  id: 's2mt', file: 'Hostile Terms - Motion test', out: 's2mt', keepOpen: true, noTheme: true, voiceDir: 'voices_s2mb/lines', lockCams: true, speakers: {},
  filmQ: '&wsmooth=12&nofan=1&nospike=1&armcap=55&armbits=1&hipfix=1&reaw=1&mocap=wave,dance', // Dec 19: Zane, with the armour fixes that stop tearing (smoothed weights, no caps or collar spikes) and both captured clips foot-locked (tools/footlock.mjs)
  stages: {
    walk: {Zane: {pos: lt => [A[0] + dist(lt - 0.15), null, 20], walk: lt => { const u = lt - 0.15; return u <= 0 ? 0 : u < TW ? Math.min(1, u / 0.2) : u < TW + 0.3 ? 1 - (u - TW) / 0.3 : 0; }, walkClock: lt => dist(lt - 0.15) / WALK, walkRate: SP / WALK, yaw: PI / 2}}, // the episodes' own walk, with the stride fix, side on so the feet can be judged
    wave: mo('wave', 2.4),
    dance: mo('dance', 2.3),
  },
  cams: {
    walk: aim([0, 1.2, 26.8], [-2.4, 1.0, 20], 34, {follow: 'Zane'}),   // the camera turns with him as he crosses
    wave: aim([0.3, 1.3, 25.4], [0, 1.2, 20], 36),
    dance: aim([0.2, 1.2, 26.2], [0.2, 1.05, 20], 36),
  },
  beats: [
    {shot: 'walk', stage: 'walk', dur: DUR.walk},
    {shot: 'wave', stage: 'wave', dur: DUR.wave},
    {shot: 'dance', stage: 'dance', dur: DUR.dance},
  ],
};
ep.vcams = ep.cams;

// Motion test (Dec 19, Lucas: "Start the test" ... "I want to see those and also a dance"): one soldier, Pip, moving with captured human motion
// from the free CMU library (retargeted offline onto the soldier's skeleton by tools/retarget.mjs) instead of code-built poses: a walk, a wave,
// folded arms and a dance. Every shot locked and full-body so the feet and arms can be judged.
const PI = Math.PI;
const SRC = require('fs').readFileSync(__dirname + '/../web/film_s2.html', 'utf8');
const terrain = new Function(SRC.slice(SRC.indexOf('const ACT ='), SRC.indexOf('// ---------- ground mesh')) + '; return terrain;')();
const lock = c => ({push: 0, locked: true, ...c});
const aim = (pos, look, fov, x = {}) => lock({pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2]), ...x});
const P = [0, null, 20];                  // open sand south of the big rock
const DUR = {walk: 2.05, wave: 2.4, dance: 4.6};
// yaw that turns each clip to face the camera (the clips' own headings at yaw 0, measured offline: wave -2.4, dance -2.3; the walk heads +x)
const mo = (name, yaw, pos = P) => ({Pip: {pos, yaw, pose: 'mocap', mocap: name, mocapT: lt => lt}});
const ep = module.exports = {
  id: 's2mt', file: 'Hostile Terms - Motion test', out: 's2mt', keepOpen: true, noTheme: true, voiceDir: 'voices_s2mb/lines', lockCams: true, speakers: {},
  filmQ: '&rigid=1&legrigid=1&mocap=walk,wave,dance',
  stages: {
    walk: mo('walk', 0, [-2.1, null, 20]),
    wave: mo('wave', 2.4),
    dance: mo('dance', 2.3),
  },
  cams: {
    walk: aim([0, 1.2, 26.5], [-1.6, 1.0, 20], 34, {look2: [1.6, 1.0, 20]}),   // a slow pan following him across
    wave: aim([0.3, 1.25, 24.2], [0, 1.15, 20], 34),
    dance: aim([0.2, 1.2, 25.5], [0.2, 1.0, 20], 34),
  },
  beats: [
    {shot: 'walk', stage: 'walk', dur: DUR.walk},
    {shot: 'wave', stage: 'wave', dur: DUR.wave},
    {shot: 'dance', stage: 'dance', dur: DUR.dance},
  ],
};
ep.vcams = ep.cams;

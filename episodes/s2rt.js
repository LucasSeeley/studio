// Armour rebuild test (Dec 19, Lucas: "we need an actual fix"): Zane rebuilt with rig2 (armour in solid pieces, shoulder pads on their
// own bones, a properly skinned undersuit) held in six test poses (relaxed, arm out, arm high, arm overhead, both arms up, arm
// forward and up), seen from the front and from behind his shoulder. Stills only, to judge the armour before any motion.
const PI = Math.PI;
const lock = c => ({push: 0, locked: true, ...c});
const aim = (pos, look, fov, x = {}) => lock({pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2]), ...x});
const P = [0, null, 20];
const hold = k => ({Zane: {pos: P, yaw: 0, pose: 'mocap', mocap: 'armtest', mocapT: () => k}});
const stages = {}, beats = []; for (let k = 0; k < 6; k++) stages['p' + k] = hold(k);
const clipAt = (c, t) => ({Zane: {pos: P, yaw: 0, pose: 'mocap', mocap: c, mocapT: () => t}}); stages.p6 = clipAt('wave_r2', 0.75); stages.p7 = clipAt('wave_r2', 1.2); stages.p8 = clipAt('dance_r2', 0.25); stages.p9 = clipAt('dance_r2', 0.6);
const ep = module.exports = {
  id: 's2rt', file: 'Hostile Terms - Armour test', out: 's2rt', keepOpen: true, noTheme: true, voiceDir: 'voices_s2mb/lines', lockCams: true, speakers: {},
  filmQ: '&rig2=1&mocap=armtest,wave_r2,dance_r2',
  stages,
  cams: {front: aim([1.2, 1.45, 23.2], [0, 1.25, 20], 34), back: aim([-1.6, 1.7, 17.6], [0, 1.3, 20], 34), side: aim([3.2, 1.4, 20.4], [0, 1.25, 20], 34)},
  beats,
};
for (const c of ['front', 'back', 'side']) for (let k = 0; k < 10; k++) beats.push({shot: c, stage: 'p' + k, dur: 0.5});
ep.vcams = ep.cams;

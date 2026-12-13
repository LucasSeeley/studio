// scratch: TikTok profile picture of Pip (still only), standing in the late sun with the canyon behind him
const d = require('./s2demo');
const P = [2, null, 12], D = [0.996, 0.09], yaw = Math.atan2(D[0], D[1]);
const cam = (k, h, f) => ({pos: [P[0] + D[0] * k, h, P[2] + D[1] * k], look: [P[0], 1.52, P[2]], fov: f, push: 0, focus: k + 0.2});
module.exports = {...d, title: null, out: 's2pfp', stages: {solo: {Pip: {pos: P, yaw, look: [P[0] + D[0] * 5, 2.35, P[2] + D[1] * 5]}}},
  cams: {a: cam(1.5, 1.62, 32), b: cam(2.3, 1.58, 30)},
  beats: [{shot: 'a', stage: 'solo', dur: 1, stillAt: 0.5}, {shot: 'b', stage: 'solo', dur: 1, stillAt: 0.5}]};
module.exports.vcams = module.exports.cams;

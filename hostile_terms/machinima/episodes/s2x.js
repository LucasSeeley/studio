// scratch: camera exploration for the Season 2 demo set (stills only)
const d = require('./s2demo');
const X = JSON.parse(process.env.XCAMS);
module.exports = {...d, title: null, out: 's2x', cams: {...d.cams, ...Object.fromEntries(X.map((c, i) => ['x' + i, {...c, push: 0}]))},
  beats: X.map((c, i) => ({shot: 'x' + i, stage: 'all', dur: 1, stillAt: 0.5, acts: d.beats[4].acts}))};
module.exports.vcams = module.exports.cams;

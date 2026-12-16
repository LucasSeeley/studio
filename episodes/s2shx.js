// Test only (not an episode): which part of Pip's sneak pose tears the armor at his sides. One still per variant, same close camera.
const base = require('./s2sh.js'), PI = Math.PI;
const fr = base.stages.frozen, v = (o) => ({...fr, Pip: {...fr.Pip, ...o}});
const ep = module.exports = {...base, id: 's2shx', file: 'Hostile Terms - test - sneak tearing', out: 's2shx', speakers: {}, beats: []};
ep.stages = {foreOnly: v({sneakArms: 1, sneakUpper: 0}), foreLow: v({sneakArms: 1, sneakUpper: 0, sneakForeUp: -0.25, sneakWrist: 0.5})};
ep.cams = {...base.cams, side: {push: 0, locked: true, pos: [-15.9, 1.2, 5.5], look: [-15.9, 1.0, 0.75], fov: 24, focus: 4.75}};
ep.vcams = ep.cams;
for (const k of Object.keys(ep.stages)) ep.beats.push({shot: 'pip_frz', stage: k, dur: 0.4}, {shot: 'side', stage: k, dur: 0.4}, {shot: 'deep', stage: k, dur: 0.4});

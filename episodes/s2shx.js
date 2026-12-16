// Test only (not an episode): which part of Pip's sneak pose tears the armor at his sides. One still per variant, same close camera.
const base = require('./s2sh.js'), PI = Math.PI;
const fr = base.stages.frozen, v = (o) => ({...fr, Pip: {...fr.Pip, ...o}});
const ep = module.exports = {...base, id: 's2shx', file: 'Hostile Terms - test - sneak tearing', out: 's2shx', speakers: {}, beats: []};
ep.stages = {all: v({}), upperOnly: v({sneakFore: 0, sneakWrist: 0}), mild: v({sneakArmFwd: 0.3}), noArms: v({sneakArms: 0}), rest: v({sneak: 0})};
ep.cams = {...base.cams, side: {push: 0, locked: true, pos: [-15.9, 1.2, 5.5], look: [-15.9, 1.0, 0.75], fov: 24, focus: 4.75}};
ep.vcams = ep.cams;
for (const k of Object.keys(ep.stages)) ep.beats.push({shot: 'pip_frz', stage: k, dur: 0.4});
for (const k of ['all', 'rest']) ep.beats.push({shot: 'side', stage: k, dur: 0.4});

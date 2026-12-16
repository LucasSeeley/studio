// Test only (not an episode): which part of Pip's sneak pose tears the armor at his sides. One still per variant, same close camera.
const base = require('./s2sh.js'), PI = Math.PI;
const fr = base.stages.frozen, v = (o) => ({...fr, Pip: {...fr.Pip, ...o}});
const ep = module.exports = {...base, id: 's2shx', file: 'Hostile Terms - test - sneak tearing', out: 's2shx', speakers: {}, beats: []};
ep.stages = {all: v({}), noArms: v({sneakArms: 0}), noLean: v({sneakLean: 0}), noLegs: v({sneakLegs: 0}), leanOnly: v({sneakArms: 0, sneakLegs: 0}), armsOnly: v({sneakLean: 0, sneakLegs: 0}), legsOnly: v({sneakArms: 0, sneakLean: 0})};
const P = [-15.9, 0, 0.75];
ep.cams = {...base.cams, side: {push: 0, locked: true, pos: [-15.9, 1.2, 5.5], look: [-15.9, 1.0, 0.75], fov: 24, focus: 4.75}, back: {push: 0, locked: true, pos: [-20.5, 1.2, 2.5], look: [-15.9, 1.0, 0.75], fov: 24, focus: 4.9}};
ep.vcams = ep.cams;
for (const k of Object.keys(ep.stages)) ep.beats.push({shot: 'pip_frz', stage: k, dur: 0.4});
for (const k of ['all', 'noArms', 'noLegs']) ep.beats.push({shot: 'side', stage: k, dur: 0.4}, {shot: 'back', stage: k, dur: 0.4});

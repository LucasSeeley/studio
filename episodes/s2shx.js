// Test only (not an episode): the sneak still. Pip in the hunched tiptoe right behind Ryze, both full body, a few camera angles.
const base = require('./s2sh.js'), PI = Math.PI;
const fr = base.stages.frozen, R = [-13.6, null, 0.15];
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const at = (P, o = {}) => ({...fr, Pip: {...fr.Pip, pos: P, yaw: yawTo(P, R), ...o}});
const NEAR = [-14.85, null, 0.5];
const ep = module.exports = {...base, id: 's2shx', file: 'Hostile Terms - test - sneak still', out: 's2shx', speakers: {}, beats: []};
ep.stages = {near: at(NEAR), nearStep: at(NEAR, {walk: 1, walkRate: 0.4}), storyStep: at([-15.9, null, 0.75], {walk: 1, walkRate: 0.4})};
const cam = (pos, look, fov) => ({push: 0, locked: true, pos, look, fov, focus: Math.hypot(look[0] - pos[0], look[2] - pos[2])});
ep.cams = {...base.cams,
  tw1: cam([-9.4, 1.15, 3.6], [-14.4, 0.85, 0.35], 30),
  tw2: cam([-10.6, 1.1, 5.2], [-14.4, 0.85, 0.35], 30),
  tw3: cam([-13.0, 1.0, 7.4], [-14.4, 0.85, 0.35], 26)};
ep.vcams = ep.cams;
for (const k of Object.keys(ep.stages)) for (const c of ['tw1', 'tw2', 'tw3']) ep.beats.push({shot: c, stage: k, dur: 0.6});

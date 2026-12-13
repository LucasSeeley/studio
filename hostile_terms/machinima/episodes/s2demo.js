// Season 2 demo short (~15 s): both teams across from each other at the tank, a 3-line exchange from Ep 12 re-shot in the Season 2 look, title hold
const base = require('./ep12');
const TANK = [12, 5], u = [-Math.cos(2.3), Math.sin(2.3)], n = [-u[1], u[0]], C = [TANK[0] + n[0] * 5.5, TANK[1] + n[1] * 5.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const pick = id => ({...base.beats.find(b => b.line === id)});
const ep = module.exports = {
  ...base, out: 's2demo', file: 'Hostile Terms - Season 2 Demo', keepOpen: true,
  title: {sub: 'Season 2'},
  cams: {...base.cams,
    // v4: open high and wide over Knack's shoulder (bunker, wreck, canyon all in view) and ease down toward the teams
    open_wide: process.env.OW ? eval('(' + process.env.OW + ')') : {pos: [-6.5, 7.8, 13.5], pos2: [-4.8, 6.6, 12.4], look: [12, 1.0, 6], look2: [11, 1.0, 6.5], fov: 55, push: 0},
    // Bolt's row from just in front of Knack, one continuous slow push across all three lines (each line picks up where the last left off)
    bolt3a: {pos: at(-2.0, 0.45, 1.55), pos2: at(-1.86, 0.45, 1.53), look: at(3.3, -0.12, 0.9), fov: 70, push: 0, focus: 4.1},
    bolt3b: {pos: at(-1.86, 0.45, 1.53), pos2: at(-1.66, 0.45, 1.51), look: at(3.3, -0.12, 0.9), fov: 70, push: 0, focus: 3.95},
    bolt3c: {pos: at(-1.66, 0.45, 1.51), pos2: at(-1.61, 0.45, 1.5), look: at(3.3, -0.12, 0.9), fov: 70, push: 0, focus: 3.8},
    // v4: the closing pull-back rises over the camp so the whole canyon opens up under the title
    end_hold: {pos: [-4.8, 6.6, 12.4], pos2: [-10, 11, 17.5], look: [11, 1.0, 6.5], look2: [11, 1.5, 5.5], fov: 55, push: 0},
  },
  beats: [
    {shot: 'open_wide', stage: 'all', dur: 2.4},
    {...pick('b3'), shot: 'bolt3a'}, {...pick('z5'), shot: 'bolt3b', acts: {Zane: {look: 'Ryze'}}}, {...pick('b4'), shot: 'bolt3c', post: 0.6},
    {shot: 'end_hold', stage: 'all', dur: 2.9, titleCard: true, acts: {Zane: {look: 'Brick'}, Brick: {look: 'Pip'}, Pip: {look: 'Brick'}, Ryze: {look: 'Pip'}, Fitz: {look: 'Pip'}, Jett: {look: 'Zane'}}},
  ],
};
ep.vcams = ep.cams;
// a little more room between teammates than Ep 12, so hanging hands never touch (read as holding hands)
const SPOT = {Pip: [-2.2, -1.05], Ryze: [-2.2, 0], Fitz: [-2.2, 1.05], Brick: [2.2, -1.05], Zane: [2.2, 0], Jett: [2.2, 1.05]};
ep.stages = {all: Object.fromEntries(Object.entries(base.stages.all).map(([k, v]) => [k, {...v, pos: SPOT[k] ? at(...SPOT[k]) : v.pos}]))};

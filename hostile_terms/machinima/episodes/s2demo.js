// Season 2 demo short (~15 s): both teams across from each other at the tank, a 3-line exchange from Ep 12 re-shot in the Season 2 look, title hold
const base = require('./ep12');
const TANK = [12, 5], u = [-Math.cos(2.3), Math.sin(2.3)], n = [-u[1], u[0]], C = [TANK[0] + n[0] * 5.5, TANK[1] + n[1] * 5.5];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const pick = id => ({...base.beats.find(b => b.line === id)});
const ep = module.exports = {
  ...base, out: 's2demo', file: 'Hostile Terms - Season 2 Demo', keepOpen: true,
  title: {sub: 'Season 2'},
  cams: {...base.cams,
    open_wide: process.env.OW ? eval('(' + process.env.OW + ')') : {pos: at(-7.5, 5.2, 2.6), pos2: at(-6.8, 4.6, 2.4), look: at(0.6, -0.2, 0.95), fov: 58, push: 0},
    end_hold: {pos: at(-7.6, 5.3, 2.7), pos2: at(-8.8, 6.4, 3.4), look: at(0.6, -0.2, 0.95), fov: 58, push: 0},
  },
  beats: [
    {shot: 'open_wide', stage: 'all', dur: 1.9},
    pick('b3'), pick('z5'), {...pick('b4'), post: 0.6},
    {shot: 'end_hold', stage: 'all', dur: 3.2, titleCard: true, acts: {Zane: {look: 'Brick'}, Brick: {look: 'Pip'}, Pip: {look: 'Brick'}, Ryze: {look: 'Pip'}, Fitz: {look: 'Pip'}, Jett: {look: 'Zane'}}},
  ],
};
ep.vcams = ep.cams;

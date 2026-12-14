// HOSTILE TERMS — Episode 6 "Happy Birthday, Pip"
const PI = Math.PI;
const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const clamp = k => Math.max(0, Math.min(1, k));
const path = (from, to, at, dur) => lt => { const v = lerp(from, to, clamp((lt - at) / dur)); v[1] = null; return v; };
const {single} = require('../shots');
const yawTo = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
// Red vs Blue staging: Knack stand in a loose triangle out front of their base; Bolt walk all the way over and stop facing them across the cake
const PP = [-13.4, null, 1.4], FF = [-15.9, null, 0.0], RR = [-16.6, null, 3.2];
const ZZ = [-10.4, null, 0.2], BB = [-9.9, null, 1.9], JJ = [-10.3, null, 3.6];
const CAKE = {pos: [-11.9, null, 1.8]};
const tri = {Pip: {pos: PP, yaw: yawTo(PP, [-15.6, 0, 1.4]), idleLook: 'speaker'}, Fitz: {pos: FF, yaw: yawTo(FF, [-14.9, 0, 2.0]), idleLook: 'speaker'}, Ryze: {pos: RR, yaw: yawTo(RR, [-14.6, 0, 1.4]), idleLook: 'speaker'}};
const east = {Pip: {pos: PP, yaw: PI / 2, idleLook: 'speaker'}, Fitz: {pos: FF, yaw: PI / 2 - 0.25, idleLook: 'speaker'}, Ryze: {pos: RR, yaw: PI / 2 + 0.25, idleLook: 'speaker'}};
const knack = tri, knackEast = east;
const bolt = {Zane: {pos: ZZ, yaw: -PI / 2, idleLook: 'speaker'}, Brick: {pos: BB, yaw: -PI / 2, idleLook: 'speaker'}, Jett: {pos: JJ, yaw: -PI / 2 - 0.2, idleLook: 'speaker'}};
const ease = k => k * k * (3 - 2 * k);
const go = (from, to, dur) => ({pos: lt => { const v = lerp(from, to, ease(clamp(lt / dur))); v[1] = null; return v; }, yaw: yawTo(from, to), walk: lt => lt < dur ? 1 : 0, idleLook: [-15, 1.6, 1.5]});
const walkers = {Zane: go([-1.6, 0, 6.4], ZZ, 6.2), Brick: go([-1.2, 0, 7.8], BB, 6.0), Jett: go([-1.8, 0, 9.2], JJ, 6.2)};   // the long walk over, south of the rock
const M = {dist: 2.4, drop: 0.62, fov: 40}, S = (a, b, side) => single(a, b, side, M);

module.exports = {
  id: 'ep6', file: 'Hostile Terms - Ep 6 - Happy Birthday Pip',
  voiceDir: 'voices_ep6/lines',
  speakers: {p1: 'Pip', f1: 'Fitz', p2: 'Pip', f2: 'Fitz', p3: 'Pip', r1: 'Ryze', f3: 'Fitz', r2: 'Ryze', p4: 'Pip', r3: 'Ryze', z1: 'Zane', j1: 'Jett',
    b1: 'Brick', z2: 'Zane', j2: 'Jett', f4: 'Fitz', p5: 'Pip', f5: 'Fitz', p6: 'Pip', b2: 'Brick', p7: 'Pip', f6: 'Fitz', p8: 'Pip', r4: 'Ryze', z3: 'Zane', r5: 'Ryze'},
  title: {sub: 'Episode 6 - Happy Birthday Pip'},
  stages: {
    knack,
    walk: {...knackEast, ...walkers},
    party: {...knackEast, ...bolt, props: {cake: CAKE}},
    after: {...knackEast, ...bolt},
  },
  cams: {
    est: {pos: [-4, 4.5, 12], pos2: [-6, 3.8, 10], look: [-15, 1.0, 1.5], fov: 44},
    knack_wide: {pos: [-12.4, 2.2, 10.6], look: [-15.6, 1.0, 1.4], fov: 50},
    pip_fitz: S(PP, FF, 1), fitz_pip: S(FF, PP, -1), ryze_pip: S(RR, PP, 1), pip_ryze: S(PP, RR, -1), fitz_ryze: S(FF, RR, -1),
    bolt_walk: {pos: [-5.2, 1.7, 12.6], look: [-7.0, 1.1, 4.0], fov: 52},
    party_wide: {pos: [-13.6, 4.8, 15.6], look: [-13.3, 0.4, 2.0], fov: 54},
    cake_cu: {pos: [-11.2, 1.1, 3.4], look: [-11.9, 0.3, 1.8], fov: 40},
    zane_pip: S(ZZ, PP, 1), jett_pip: S(JJ, PP, -1), brick_pip: S(BB, PP, -1), zane_jett: S(ZZ, JJ, 1), jett_zane: S(JJ, ZZ, -1), zane_ryze: S(ZZ, RR, 1),
    pip_e: S(PP, BB, -1), fitz_e: S(FF, ZZ, 1), ryze_e: S(RR, ZZ, -1), fitz_pe: S(FF, PP, -1),
    end_wide: {pos: [-10, 5, 13], pos2: [-9, 7, 17], look: [-13.6, 0.8, 2], fov: 46},
  },
  vcams: null,
  beats: [
    {shot: 'est', stage: 'knack', dur: 3.0},
    {shot: 'knack_wide', stage: 'knack', line: 'p1', pre: 0.3},
    {shot: 'fitz_pip', stage: 'knack', line: 'f1', pre: 0.4},
    {shot: 'pip_fitz', stage: 'knack', line: 'p2', pre: 0.3},
    {shot: 'fitz_pip', stage: 'knack', line: 'f2', pre: 0.3},
    {shot: 'pip_fitz', stage: 'knack', line: 'p3'},
    {shot: 'knack_wide', stage: 'knack', line: 'r1', pre: 0.5, acts: {Pip: {look: 'Ryze'}, Fitz: {look: 'Ryze'}}},
    {shot: 'fitz_ryze', stage: 'knack', line: 'f3', acts: {Fitz: {look: 'Ryze'}}},
    {shot: 'ryze_pip', stage: 'knack', line: 'r2', acts: {Ryze: {look: 'Pip', arm: lt => lt > 3.2 ? 0.8 : 0}}},
    {shot: 'pip_ryze', stage: 'knack', line: 'p4', pre: 0.5, acts: {Pip: {look: 'Ryze'}}},
    {shot: 'ryze_pip', stage: 'knack', line: 'r3', pre: 0.4, post: 0.6, acts: {Ryze: {look: 'Pip'}}},
    {shot: 'bolt_walk', stage: 'walk', dur: 6.4},
    {shot: 'party_wide', stage: 'party', line: 'z1', pre: 0.3, acts: {Zane: {arm: lt => lt > 1.6 ? 0.7 : 0}}},
    {shot: 'cake_cu', stage: 'party', dur: 1.3},
    {shot: 'jett_pip', stage: 'party', line: 'j1', pre: 0.2, acts: {Jett: {look: [-11.9, 0.3, 1.8]}}},
    {shot: 'brick_pip', stage: 'party', line: 'b1', pre: 0.4, acts: {Brick: {look: [-11.9, 0.3, 1.8]}}},
    {shot: 'zane_jett', stage: 'party', line: 'z2', acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett_zane', stage: 'party', line: 'j2', acts: {Jett: {look: 'Zane'}}},
    {shot: 'fitz_e', stage: 'party', line: 'f4', pre: 0.4, acts: {Fitz: {look: [[0, 'Zane'], [2.0, 'Pip']]}}},
    {shot: 'pip_e', stage: 'party', line: 'p5', pre: 0.5, acts: {Pip: {look: [-11.9, 0.3, 1.8]}}},
    {shot: 'fitz_pe', stage: 'party', line: 'f5', pre: 0.2, acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_e', stage: 'after', line: 'p6', pre: 0.8, post: 1.0, acts: {Pip: {look: [-12, 1.7, 7]}}},
    {shot: 'brick_pip', stage: 'after', line: 'b2', pre: 0.3, post: 0.4, acts: {Brick: {look: 'Pip'}}},
    {shot: 'pip_e', stage: 'after', line: 'p7', pre: 0.4, acts: {Pip: {look: [[0, 'Fitz'], [2.0, 'Ryze']]}}},
    {shot: 'fitz_pe', stage: 'after', line: 'f6', acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_e', stage: 'after', line: 'p8', post: 0.6, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'ryze_e', stage: 'after', line: 'r4', pre: 0.4, acts: {Ryze: {look: 'Zane'}}},
    {shot: 'zane_ryze', stage: 'after', line: 'z3', acts: {Zane: {look: 'Ryze'}}},
    {shot: 'ryze_e', stage: 'after', line: 'r5', post: 0.5, acts: {Ryze: {look: 'Zane', arm: lt => lt > 0.5 ? 0.9 : 0}}},
    {shot: 'end_wide', stage: 'after', dur: 2.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

// phone cut: every close-up kept where it is, re-lensed for the tall frame; wides and two-shots use the wide framing
module.exports.vcams = module.exports.cams;

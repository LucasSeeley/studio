// HOSTILE TERMS — Episode 3 "Mail Call"
const PI = Math.PI, ROOF = 3.52;
const {axis, single, two} = require('../shots');
const clamp = k => Math.max(0, Math.min(1, k));
const CRATE = [-6.4, null, 7.0];
// a close-up that would look across the crate (or past someone's shoulder) swings round until its line of sight is clear
const clear = (pos, look, fov) => {
  const obs = [[CRATE[0], CRATE[2], 1.3], ...Object.values(atCrate).filter(a => a && a.pos).map(a => [a.pos[0], a.pos[2], 0.7]).filter(([x, z]) => Math.hypot(x - look[0], z - look[2]) > 0.3)];
  const ok = (p) => obs.every(([ox, oz, r]) => { const dx = look[0] - p[0], dz = look[2] - p[2], L = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((ox - p[0]) * dx + (oz - p[2]) * dz) / L / L));
    return Math.hypot(p[0] + dx * t - ox, p[2] + dz * t - oz) > r; });
  for (const a of [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6, 0.75, -0.75, 0.9, -0.9, 1.05, -1.05]) {
    const vx = pos[0] - look[0], vz = pos[2] - look[2], c = Math.cos(a), s = Math.sin(a), p = [look[0] + vx * c - vz * s, pos[1], look[2] + vx * s + vz * c];
    if (ok(p)) return {pos: p, look, fov};
  }
  return {pos, look, fov};
};
const crateFall = (at, dur = 1.0) => ({pos: lt => { const k = clamp((lt - at) / dur); return [CRATE[0], k < 1 ? 26 * (1 - k * k) + 0.01 : null, CRATE[2]]; }, rot: 0.4, tilt: 0.08});
const crate = {pos: CRATE, rot: 0.4, tilt: 0.08};
const crateOpen = {...crate, open: 1};
const knack = {
  Ryze: {pos: [-20.7, ROOF, 0], yaw: PI / 2, idleLook: [-6, 1, 7]},
  Pip: {pos: [-16, null, -1.3], yaw: -PI / 2, idleLook: 'Ryze'},
  Fitz: {pos: [-16, null, 1.3], yaw: -PI / 2, idleLook: 'Ryze'},
};
const boltRoof = {
  Zane: {pos: [21, ROOF, -1.8], yaw: -PI / 2, idleLook: [-6, 1, 7]},
  Brick: {pos: [21, ROOF, 0], yaw: -PI / 2, idleLook: [-6, 1, 7]},
  Jett: {pos: [21, ROOF, 1.8], yaw: -PI / 2, idleLook: [-6, 1, 7]},
};
const atCrate = {
  Ryze: {pos: [-8.9, null, 6.6], yaw: PI / 2, idleLook: 'Zane'},
  Fitz: {pos: [-9.1, null, 9.3], yaw: PI / 2 + 0.4, idleLook: 'speaker'},
  Pip: {pos: [-7.5, null, 8.4], yaw: 2.4, idleLook: [-6.4, 0.9, 7.0]},
  Zane: {pos: [-4.0, null, 6.5], yaw: -PI / 2, idleLook: 'Ryze'},
  Brick: {pos: [-3.8, null, 8.5], yaw: -PI / 2 - 0.3, idleLook: 'speaker'},
  Jett: {pos: [-4.4, null, 4.7], yaw: -PI / 2 + 0.4, idleLook: 'speaker'},
  props: {crate},
};
const down = [-6.4, 0, 7.0];
const allDown = Object.fromEntries(['Ryze', 'Fitz', 'Pip', 'Zane', 'Brick', 'Jett'].map(n => [n, {look: down, slowLook: true}]));

module.exports = {
  id: 'ep3', file: 'Hostile Terms - Ep 3 - Mail Call',
  voiceDir: 'voices_ep3/lines',
  speakers: {r1: 'Ryze', f1: 'Fitz', r2: 'Ryze', p1: 'Pip', f2: 'Fitz', p2: 'Pip', z1: 'Zane', j1: 'Jett', b1: 'Brick', r3: 'Ryze', z2: 'Zane', r4: 'Ryze',
    f3: 'Fitz', p3: 'Pip', j2: 'Jett', p4: 'Pip', z3: 'Zane', b2: 'Brick', r5: 'Ryze', f4: 'Fitz', j3: 'Jett', z4: 'Zane', j4: 'Jett', p5: 'Pip', f5: 'Fitz',
    p6: 'Pip', r6: 'Ryze'},
  title: {sub: 'Episode 3 - Mail Call'},
  stages: {
    drop: {...knack, ...boltRoof},
    knack: {...knack, ...boltRoof, props: {crate}},
    bolt: {...knack, ...boltRoof, props: {crate}},
    crate: atCrate,
    opened: {...atCrate, props: {crate: crateOpen}},
  },
  cams: {
    drop: {pos: [2, 3.0, 24], pos2: [1, 2.6, 21], look: [-5, 3.5, 6], look2: [-5.5, 1.0, 7], fov: 44},
    knack_wide: {pos: [-11.8, 1.7, 7.2], pos2: [-12.3, 1.7, 6.6], look: [-19, 2.6, 0], fov: 46},
    ryze_low: {pos: [-17.4, 1.6, -1.7], look: [-20.7, 4.5, 0], fov: 24},
    pipfitz: {pos: [-19.6, 4.0, 0.4], look: [-16, 1.3, 0], fov: 40},
    bolt_roof: {pos: [16.4, 4.6, 1.4], look: [21, 4.7, 0], fov: 42},
    crate_wide: {pos: [-6.3, 2.3, 15.5], pos2: [-6.3, 2.2, 14.6], look: [-6.3, 0.9, 6.8], fov: 40},
    ryze_c: clear([-3.0, 1.95, 5.6], [-8.9, 1.5, 6.6], 32),
    zane_c: clear([-10.2, 1.95, 7.4], [-4.0, 1.5, 6.5], 32),
    pip_c: clear([-5.5, 1.7, 9.9], [-7.5, 1.25, 8.3], 34),
    fitz_c: clear([-6.6, 1.8, 12.0], [-9.1, 1.5, 9.3], 34),
    jett_c: clear([-7.6, 1.8, 2.6], [-4.4, 1.5, 4.7], 34),
    brick_c: clear([-7.2, 1.8, 11.6], [-3.8, 1.5, 8.5], 34),
    end_wide: {pos: [-6.3, 5.5, 19], pos2: [-6.3, 7.0, 22], look: [-6.3, 0.8, 6.8], fov: 40},
  },
  // phone cut: hand-picked framings (long-lens singles across the crate circle, kept clear of the crate and shoulders)
  vcams: (() => {
    const tele = c => ({pos: c.pos, look: [c.look[0], c.look[1] - 0.2, c.look[2]], fov: 2 * Math.atan(0.9 / Math.hypot(c.pos[0] - c.look[0], c.pos[2] - c.look[2])) * 180 / PI}); // ~1.8 m of frame height whatever the distance
    const P = knack.Pip.pos, F = knack.Fitz.pos, Z = boltRoof.Zane.pos, B = boltRoof.Brick.pos, J = boltRoof.Jett.pos, W = p => [p[0] - 10, p[1], p[2]];
    const pf = axis(P, F, 1);
    return {
      v_knack: {pos: [-13.6, 1.2, 3.0], look: [-19.4, 3.3, -0.3], fov: 62},
      v_pipfitz: two(P, F, 1, {fov: 50}), v_pip: pf.on(P), v_fitz: pf.on(F),
      v_zane: single(Z, W(Z), -1), v_jett: single(J, W(J), 1), v_brick: single(B, J, 1),
      v_ryze_c: tele(module.exports.cams.ryze_c), v_zane_c: tele(module.exports.cams.zane_c), v_pip_c: tele(module.exports.cams.pip_c),
      v_fitz_c: tele(module.exports.cams.fitz_c), v_jett_c: tele(module.exports.cams.jett_c), v_brick_c: tele(module.exports.cams.brick_c),
    };
  }),
  beats: [
    {shot: 'knack_wide', stage: 'drop', v: 'v_knack', line: 'r1', pre: 0.6, post: 0.3, acts: {Ryze: {arm: 1, look: [-6, 20, 7]}, Pip: {look: [-6, 20, 7]}, Fitz: {look: [-6, 20, 7]}}},
    {shot: 'drop', stage: 'drop', dur: 2.6, thuds: [1.0], props: {crate: crateFall(0.0)}},
    {shot: 'pipfitz', stage: 'knack', v: 'v_pipfitz', line: 'f1', pre: 0.3, acts: {Fitz: {look: 'Ryze'}, Pip: {look: [-6, 1, 7]}}},
    {shot: 'ryze_low', stage: 'knack', line: 'r2'},
    {shot: 'pipfitz', stage: 'knack', v: 'v_pip', line: 'p1', pre: 0.5, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'pipfitz', stage: 'knack', v: 'v_fitz', line: 'f2', acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pipfitz', stage: 'knack', v: 'v_pipfitz', line: 'p2', post: 0.5, acts: {Pip: {look: 'Fitz'}, Fitz: {look: 'Pip', shake: lt => lt > 1 ? 0.5 : 0}}},
    {shot: 'bolt_roof', stage: 'bolt', v: 'v_zane', line: 'z1', pre: 0.4, acts: {Zane: {arm: lt => lt > 0.6 ? 1 : 0}}},
    {shot: 'bolt_roof', stage: 'bolt', v: 'v_jett', line: 'j1', pre: 0.3, acts: {Jett: {arm: 1}}},
    {shot: 'bolt_roof', stage: 'bolt', v: 'v_brick', line: 'b1', pre: 0.4, post: 0.4, acts: {Brick: {look: 'Jett'}}},
    {shot: 'crate_wide', stage: 'crate', line: 'r3', pre: 0.8, acts: {Ryze: {arm: lt => lt > 1.2 ? 1 : 0}}},
    {shot: 'zane_c', stage: 'crate', v: 'v_zane_c', line: 'z2'},
    {shot: 'ryze_c', stage: 'crate', v: 'v_ryze_c', line: 'r4'},
    {shot: 'fitz_c', stage: 'crate', v: 'v_fitz_c', line: 'f3', acts: {Fitz: {look: [[0, 'Ryze'], [0.8, 'Pip']]}}},
    {shot: 'crate_wide', stage: 'crate', dur: 1.4, props: {crate: {...crate, open: lt => lt > 0.6 ? 1 : 0}}, acts: {Pip: {look: down}}},
    {shot: 'pip_c', stage: 'opened', v: 'v_pip_c', line: 'p3', pre: 0.5, acts: {Pip: {look: down}}},
    {shot: 'crate_wide', stage: 'opened', dur: 1.2, acts: {Pip: {look: down}}},
    {shot: 'jett_c', stage: 'opened', v: 'v_jett_c', line: 'j2', acts: {Jett: {look: 'Pip'}}},
    {shot: 'pip_c', stage: 'opened', v: 'v_pip_c', line: 'p4', acts: {Pip: {look: [[0, 'Jett'], [0.8, down]]}}},
    {shot: 'zane_c', stage: 'opened', v: 'v_zane_c', line: 'z3', pre: 0.6, acts: {Zane: {look: [[0, 'Pip'], [1.4, 'Brick']]}}},
    {shot: 'brick_c', stage: 'opened', v: 'v_brick_c', line: 'b2', pre: 0.3, acts: {Brick: {look: 'Zane'}}},
    {shot: 'ryze_c', stage: 'opened', v: 'v_ryze_c', line: 'r5', acts: {Ryze: {arm: lt => 0.6 + 0.4 * Math.sin(lt * 4)}}},
    {shot: 'fitz_c', stage: 'opened', v: 'v_fitz_c', line: 'f4', pre: 0.5, acts: {Fitz: {look: down}}},
    {shot: 'jett_c', stage: 'opened', v: 'v_jett_c', line: 'j3', pre: 0.6, acts: {Jett: {look: [[0, down], [1.0, 'Zane']]}}},
    {shot: 'zane_c', stage: 'opened', v: 'v_zane_c', line: 'z4', acts: {Zane: {look: 'Jett'}}},
    {shot: 'jett_c', stage: 'opened', v: 'v_jett_c', line: 'j4', acts: {Jett: {look: 'Zane'}}},
    {shot: 'pip_c', stage: 'opened', v: 'v_pip_c', line: 'p5', pre: 0.5, acts: {Pip: {look: [[0, 'Fitz'], [1.5, 'Ryze']]}}},
    {shot: 'fitz_c', stage: 'opened', v: 'v_fitz_c', line: 'f5', acts: {Fitz: {look: 'Pip'}}},
    {shot: 'pip_c', stage: 'opened', v: 'v_pip_c', line: 'p6', pre: 0.4, post: 0.3, acts: {Pip: {look: 'Fitz'}}},
    {shot: 'crate_wide', stage: 'opened', dur: 3.0, acts: allDown},
    {shot: 'ryze_c', stage: 'opened', v: 'v_ryze_c', line: 'r6', pre: 0.3, post: 0.4, acts: {Ryze: {look: [[0, down], [0.8, 'Zane']]}}},
    {shot: 'end_wide', stage: 'opened', dur: 2.6, acts: allDown},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

module.exports.vcams = module.exports.vcams();

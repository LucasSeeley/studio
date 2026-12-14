// HOSTILE TERMS — Episode 1 "Reenactment Day"
const PI = Math.PI, ROOF = 3.52;
const fallE = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k;
const ledgeFall = (at, dur = 0.65) => lt => { const k = Math.min(1, Math.max(0, (lt - at) / dur)); return [-3.6, 2.4 - 2.4 * fallE(k), 2.5 + 0.9 * k]; };
const knack = {
  Ryze: {pos: [-20.7, ROOF, 0], yaw: PI / 2, idleLook: [-16, 1.6, 0]},
  Pip: {pos: [-16, null, -1.3], yaw: -PI / 2, idleLook: 'Ryze'},
  Fitz: {pos: [-16, null, 1.3], yaw: -PI / 2, idleLook: 'Ryze'},
};
const bolt = {
  Zane: {pos: [21, ROOF, -1.8], yaw: -PI / 2, idleLook: [-2, 1, 5]},
  Brick: {pos: [21, ROOF, 0], yaw: -PI / 2, idleLook: [-2, 1, 5]},
  Jett: {pos: [21, ROOF, 1.8], yaw: -PI / 2, idleLook: [-2, 1, 5]},
};
const watchers = {Ryze: {pos: [-7.5, null, 6.5], yaw: 1.9, idleLook: 'Pip'}, Fitz: {pos: [-8.8, null, 4.8], yaw: 1.7, idleLook: 'Pip'}};
const deadPip = {Pip: {pos: [-2.8, null, 6.6], yaw: PI / 2, pose: 'dead', poseT: 1, idleLook: [0, 4, 6.6]}};
const rockTrio = {Ryze: {pos: [-4.0, null, 4.9], yaw: 0.6, idleLook: 'Pip'}, Fitz: {pos: [-0.9, null, 4.7], yaw: -0.76, idleLook: 'Pip'}};

module.exports = {
  id: 'ep1', file: 'Hostile Terms - Ep 1 - Reenactment Day',
  voiceDir: 'voices_ep1/lines',
  speakers: {r1: 'Ryze', f1: 'Fitz', r2: 'Ryze', f2: 'Fitz', r3: 'Ryze', f3: 'Fitz', r4: 'Ryze', p1: 'Pip', f4: 'Fitz', p2: 'Pip', z1: 'Zane', b1: 'Brick',
    j1: 'Jett', z2: 'Zane', r5: 'Ryze', f5: 'Fitz', r6: 'Ryze', f6: 'Fitz', r7: 'Ryze', p3: 'Pip', f7: 'Fitz', p4: 'Pip'},
  title: {sub: 'Episode 1 - Reenactment Day'},
  stages: {
    bunker: {...knack, ...bolt},
    ledge: {...watchers, ...bolt, Pip: {pos: [-3.6, 2.4, 2.5], yaw: 0.25, idleLook: [0, 1.6, 10]}},
    field: {...watchers, ...bolt, Pip: {pos: [-1.5, null, 5.5], yaw: 0.4, idleLook: [0, 1.6, 10]}},
    rock: {...rockTrio, ...bolt, ...deadPip},
  },
  cams: {
    est: {pos: [-4, 7.5, 36], pos2: [-3, 6.2, 31], look: [-2, 1.5, 0], fov: 50},
    knack_wide: {pos: [-11.8, 1.7, 7.2], pos2: [-12.3, 1.7, 6.6], look: [-19, 2.6, 0], fov: 46},
    ryze_low: {pos: [-17.4, 1.6, -1.7], look: [-20.7, 4.5, 0], fov: 24},
    knack_ground: {pos: [-19.6, 4.4, 0.7], look: [-16, 1.2, 0], fov: 38},
    pip_close: {pos: [-18.3, 1.75, -2.6], pos2: [-18.0, 1.72, -2.4], look: [-16, 1.5, -1.3], fov: 36},
    fitz_close: {pos: [-18.3, 1.75, 2.7], look: [-16, 1.5, 1.3], fov: 36},
    pipfitz: {pos: [-19.6, 1.8, 0.2], look: [-16, 1.3, 0], fov: 42},
    bolt_roof: {pos: [16.4, 4.6, 1.4], look: [21, 4.7, 0], fov: 42},
    rock_fall1: {pos: [-0.2, 2.0, 9.8], look: [-3.4, 2.3, 3.6], fov: 40},
    rock_fall2: {pos: [1.2, 1.4, 9.4], look: [-1.5, 0.9, 5.3], fov: 32},
    rock_spin: {pos: [-4.8, 1.4, 9.4], look: [-1.5, 0.9, 5.5], fov: 32},
    twitch: {pos: [-0.3, 0.55, 9.6], pos2: [-0.6, 0.5, 9.0], look: [-2.0, 0.3, 6.6], fov: 34},
    rock_trio: {pos: [-1.6, 1.9, 11.8], look: [-2.4, 0.9, 5.6], fov: 34},
    ryze_over: {pos: [0.2, 0.28, 6.0], look: [-4.0, 1.9, 4.9], fov: 50},
    tank: {pos: [-0.4, 1.7, 6.2], pos2: [0.8, 1.65, 6.0], look: [12, 1.2, 5], fov: 32},
    trio_tank: {pos: [5.2, 1.6, 7.6], look: [-2.4, 1.0, 5.6], fov: 40},
    pip_ground: {pos: [0.5, 0.5, 8.6], pos2: [0.1, 0.45, 8.2], look: [-1.4, 0.4, 6.4], fov: 38},
  },
  beats: [
    {shot: 'est', stage: 'bunker', dur: 3.2},
    {shot: 'knack_wide', stage: 'bunker', line: 'r1', pre: 0.3},
    {shot: 'knack_wide', stage: 'bunker', line: 'f1'},
    {shot: 'ryze_low', stage: 'bunker', line: 'r2', acts: {Ryze: {arm: lt => lt > 4 && lt < 8 ? 0.8 : 0}}},
    {shot: 'knack_ground', stage: 'bunker', line: 'f2'},
    {shot: 'ryze_low', stage: 'bunker', line: 'r3', pre: 0.35},
    {shot: 'knack_ground', stage: 'bunker', line: 'f3', pre: 0.9, acts: {Fitz: {look: [[0, 'Pip'], [0.75, 'Ryze']]}, Pip: {look: [[0, 'Ryze'], [0.3, 'Fitz'], [0.9, 'Ryze']]}}},
    {shot: 'knack_wide', stage: 'bunker', line: 'r4', acts: {Ryze: {look: 'Pip', arm: lt => lt > 1.2 ? 1 : 0}, Fitz: {look: [[0, 'Ryze'], [2.5, 'Pip']]}}},
    {shot: 'pip_close', stage: 'bunker', line: 'p1', acts: {Pip: {look: [-18.3, 1.9, -2.6]}}}, // says it to camera, proudly
    {shot: 'fitz_close', stage: 'bunker', line: 'f4', pre: 0.45, acts: {Fitz: {shake: 1, look: [-17.6, 0.4, 1.9]}}}, // head down toward the camera side, not turned away
    {shot: 'pipfitz', stage: 'bunker', line: 'p2', pre: 0.2, post: 0.6, acts: {Pip: {look: 'Fitz'}, Fitz: {look: 'Pip'}}},
    {shot: 'bolt_roof', stage: 'bunker', line: 'z1', pre: 0.5, acts: {Zane: {look: [[0, [-12, 1, 3]], [1.4, 'Brick']]}}},
    {shot: 'rock_fall1', stage: 'ledge', dur: 2.6, thuds: [0.6 + 0.65], acts: {Pip: {pos: ledgeFall(0.6), pose: 'topple', poseAt: 0.6, poseDur: 0.85}}},
    {shot: 'bolt_roof', stage: 'ledge', line: 'b1', pre: 0.3, post: 0.4, acts: {Brick: {look: [-3, 1, 4]}}},
    {shot: 'rock_spin', stage: 'field', dur: 2.4, thuds: [0.3 + 1.1], acts: {Pip: {pose: 'spin', poseAt: 0.3, poseDur: 1.0}}},
    {shot: 'bolt_roof', stage: 'field', line: 'j1', acts: {Jett: {look: [[0, 'Brick'], [1.6, [-2, 1, 5]]]}}},
    {shot: 'rock_fall2', stage: 'field', dur: 2.0, thuds: [0.45 + 0.75], acts: {Pip: {pose: 'toppleBack', poseAt: 0.45, poseDur: 0.75}}},
    {shot: 'twitch', stage: 'rock', line: 'z2', pre: 0.3, post: 0.5, acts: {Pip: {pose: 'twitch'}}},
    {shot: 'black', dur: 1.8, text: 'SIX HOURS LATER'},
    {shot: 'rock_trio', stage: 'rock', dur: 1.6, thuds: [0.75], acts: {Pip: {pos: [-2.8, null, 6.6], yaw: PI / 2, pose: 'topple', poseAt: 0.1, poseDur: 0.7}}},
    {shot: 'rock_trio', stage: 'rock', line: 'r5', pre: 0.2, acts: {Ryze: {arm: lt => 0.6 + 0.4 * Math.sin(lt * 5)}}},
    {shot: 'rock_trio', stage: 'rock', line: 'f5'},
    {shot: 'ryze_over', stage: 'rock', line: 'r6', acts: {Ryze: {look: [-2.2, 0.3, 6.9]}}},
    {shot: 'rock_trio', stage: 'rock', line: 'f6'},
    {shot: 'rock_trio', stage: 'rock', dur: 2.0, acts: {Ryze: {look: [12, 1.4, 5], slowLook: true}, Fitz: {look: [12, 1.4, 5], slowLook: true}, Pip: {look: [12, 1.4, 5], slowLook: true}}},
    {shot: 'tank', stage: 'rock', dur: 1.7},
    {shot: 'trio_tank', stage: 'rock', line: 'r7', pre: 0.5, acts: {Ryze: {look: [[0, [12, 1.4, 5]], [0.6, 'Fitz']], arm: lt => lt > 1.6 ? 1 : 0, yaw: lt => lt > 1.3 ? 1.3 : 0.6}, Fitz: {look: [[0, [12, 1.4, 5]], [1.2, 'Ryze']]}, Pip: {look: [12, 1.4, 5]}}},
    {shot: 'pip_ground', stage: 'rock', line: 'p3', pre: 0.9},
    {shot: 'rock_trio', stage: 'rock', line: 'f7', acts: {Ryze: {look: 'Pip'}}},
    {shot: 'pip_ground', stage: 'rock', line: 'p4', pre: 0.6, post: 1.6},
    {shot: 'black', dur: 0.6},
    {shot: 'title', dur: 3.2},
  ],
};

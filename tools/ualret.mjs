// Retarget a clip from the free (CC0) Quaternius Universal Animation Library onto a soldier's skeleton, bone by bone:
// the mannequin is first posed to match the soldier's own rest (arms down), and every bone then copies the mannequin's world
// rotation relative to that matched rest, so limb directions, twist and timing carry over exactly. Hip travel is scaled by height.
// Usage: node ualret.mjs Dance_Loop out.json [loops] [fps]
import fs from 'fs'; import * as THREE from 'three'; import { load } from './load.mjs'; import { build } from './rig2view.mjs';
const V = THREE.Vector3, Qt = THREE.Quaternion;
const clipName = process.argv[2], outF = process.argv[3], LOOPS = +(process.argv[4] || 1), FPS = +(process.argv[5] || 30);
const ual = await load('/home/user/studio/web/chars/UAL.glb'); const clip = ual.animations.find(a => a.name === clipName); if (!clip) throw new Error('no clip ' + clipName);
let mm; ual.scene.traverse(x => { if (x.isSkinnedMesh && !mm) mm = x; }); const MB = {}; mm.skeleton.bones.forEach(b => MB[b.name.replace(/^DEF-/, '')] = b);
const Z = await build('zane', {});
const MAP = {Hips: 'hips', Spine: 'spine001', Spine1: 'spine002', Spine2: 'spine003', Neck: 'neck', Head: 'head'};
for (const [S, s] of [['Left', 'L'], ['Right', 'R']]) Object.assign(MAP, {[S + 'Shoulder']: 'shoulder' + s, [S + 'Arm']: 'upper_arm' + s, [S + 'ForeArm']: 'forearm' + s, [S + 'Hand']: 'hand' + s, [S + 'UpLeg']: 'thigh' + s, [S + 'Leg']: 'shin' + s, [S + 'Foot']: 'foot' + s, [S + 'ToeBase']: 'toe' + s});
const ORDER = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const CH = {Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', LeftShoulder: 'LeftArm', LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', LeftHand: 'LeftHandMiddle1', RightShoulder: 'RightArm', RightArm: 'RightForeArm', RightForeArm: 'RightHand', RightHand: 'RightHandMiddle1', LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', LeftFoot: 'LeftToeBase', RightUpLeg: 'RightLeg', RightLeg: 'RightFoot', RightFoot: 'RightToeBase'};
const MCH = {hips: 'spine001', spine001: 'spine002', spine002: 'spine003', spine003: 'neck', neck: 'head', handL: 'f_middle01L', handR: 'f_middle01R'};
for (const s of ['L', 'R']) Object.assign(MCH, {['shoulder' + s]: 'upper_arm' + s, ['upper_arm' + s]: 'forearm' + s, ['forearm' + s]: 'hand' + s, ['thigh' + s]: 'shin' + s, ['shin' + s]: 'foot' + s, ['foot' + s]: 'toe' + s});
// the mannequin faces +z, the soldier -z: turn the mannequin's root half round
const root = ual.scene; root.rotation.y = Math.PI; root.updateMatrixWorld(true);
const mixer = new THREE.AnimationMixer(ual.scene); const act = mixer.clipAction(clip); act.play();
const wq = o => o.getWorldQuaternion(new Qt()), wp = o => o.getWorldPosition(new V());
// 1) the mannequin's world rotations in a pose matched to the soldier's rest: start from its T-pose and turn each bone so it points
//    where the soldier's matching bone points (parents first)
Z.reset(); const zRestQ = {}, zDir = {}; for (const n of ORDER) { zRestQ[n] = wq(Z.bones[n]); if (CH[n]) zDir[n] = wp(Z.bones[CH[n]]).sub(wp(Z.bones[n])).normalize(); }
mixer.stopAllAction(); const tpose = ual.animations.find(a => a.name === 'A_TPose'); const ta = mixer.clipAction(tpose); ta.play(); mixer.setTime(0); root.updateMatrixWorld(true);
const mRestQ = {};
for (const n of ORDER) { const mb = MB[MAP[n]]; if (CH[n] && MCH[MAP[n]]) { const c = MB[MCH[MAP[n]]]; const cur = wp(c).sub(wp(mb)).normalize(); const dq = new Qt().setFromUnitVectors(cur, zDir[n]); const nw = dq.multiply(wq(mb)); const pq = wq(mb.parent); mb.quaternion.copy(pq.invert().multiply(nw)); root.updateMatrixWorld(true); } mRestQ[n] = wq(mb); }
// offsets: soldier rest world = mannequin matched world * C
const C = {}; for (const n of ORDER) C[n] = mRestQ[n].clone().invert().multiply(zRestQ[n]);
const mHip0 = wp(MB.hips).y, zHip0 = wp(Z.bones.Hips).y, sc = zHip0 / mHip0;
// 2) sample the clip
ta.stop(); mixer.stopAllAction(); const a2 = mixer.clipAction(clip); a2.play(); const frames = []; const N = Math.round(clip.duration * FPS * LOOPS);
mixer.setTime(0); root.updateMatrixWorld(true); const h0 = wp(MB.hips);
for (let f = 0; f <= N; f++) { mixer.setTime(f / FPS); root.updateMatrixWorld(true); Z.reset();
  for (const n of ORDER) { const w = wq(MB[MAP[n]]).multiply(C[n]); const b = Z.bones[n]; const pq = wq(b.parent); b.quaternion.copy(pq.invert().multiply(w)); b.updateMatrixWorld(true); }
  // hips: the mannequin's travel from its start, scaled, added to the soldier's rest hip (world), then back into the hip's parent space
  const hw = wp(MB.hips), d = hw.sub(h0).multiplyScalar(sc); const zh = wp(Z.bones.Hips); Z.reset(); const target = wp(Z.bones.Hips).add(d); const par = Z.bones.Hips.parent; par.updateMatrixWorld(true);
  const lp = par.worldToLocal(target.clone());
  for (const n of ORDER) { const w = wq(MB[MAP[n]]).multiply(C[n]); const b = Z.bones[n]; const pq = wq(b.parent); b.quaternion.copy(pq.invert().multiply(w)); b.updateMatrixWorld(true); }
  const q = {}; for (const n of ORDER) q[n] = Z.bones[n].quaternion.toArray().map(x => +x.toFixed(5)); frames.push({hp: lp.toArray().map(x => +x.toFixed(4)), q}); }
fs.writeFileSync(outF, JSON.stringify({src: 'UAL ' + clipName + ' (Quaternius, CC0)', fps: FPS, frames}));
console.log(clipName, 'frames', frames.length, 'hip scale', sc.toFixed(3));

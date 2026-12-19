// poses for the armour test, written as a held "mocap" clip on the soldier skeleton: one frame per pose
import fs from 'fs'; import * as THREE from 'three'; import { build, aim } from './rig2view.mjs'; const V = THREE.Vector3;
const R = await build('zane', {});
const NAMES = ['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
const shrug = (R, sd, deg) => { const S = R.bones[sd + 'Shoulder'], A = R.bones[sd + 'Arm']; R.scene.updateMatrixWorld(true); const sp = S.getWorldPosition(new V()), ap = A.getWorldPosition(new V()); const d = ap.sub(sp); const ax = new V().crossVectors(d, new V(0, 1, 0)).normalize(); aim(R, sd + 'Shoulder', sd + 'Arm', d.applyAxisAngle(ax, -deg * Math.PI / 180)); };
const arm = (R, sd, a, fa = a, fwd = 0) => { const s = sd === 'Right' ? 1 : -1; const dir = (x) => new V(s * Math.sin(x) * Math.cos(fwd), -Math.cos(x), -Math.sin(x) * Math.sin(fwd)); aim(R, sd + 'Arm', sd + 'ForeArm', dir(a)); aim(R, sd + 'ForeArm', sd + 'Hand', dir(fa)); };
const relax = R => { arm(R, 'Left', 0.12); arm(R, 'Right', 0.12); };
const P = [R => relax(R), R => { relax(R); arm(R, 'Right', Math.PI * 0.5); }, R => { relax(R); shrug(R, 'Right', 12); arm(R, 'Right', Math.PI * 0.72, Math.PI * 0.95); },
  R => { relax(R); shrug(R, 'Right', 22); arm(R, 'Right', Math.PI * 0.92); }, R => { shrug(R, 'Right', 15); shrug(R, 'Left', 15); arm(R, 'Right', Math.PI * 0.75); arm(R, 'Left', Math.PI * 0.75); },
  R => { relax(R); arm(R, 'Right', Math.PI * 0.55, Math.PI * 0.6, 1.2); }];
const frames = P.map(fn => { R.reset(); fn(R); const q = {}; for (const n of NAMES) q[n] = R.bones[n].quaternion.toArray().map(x => +x.toFixed(5)); return {hp: R.bones.Hips.position.toArray().map(x => +x.toFixed(4)), q}; });
fs.writeFileSync('/home/user/studio/web/mocap/armtest.json', JSON.stringify({src: 'hand-set test poses', fps: 1, frames}));
console.log('poses', frames.length, frames[0].hp);

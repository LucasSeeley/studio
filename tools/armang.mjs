import fs from 'fs'; import * as THREE from 'three'; import { a } from './run.mjs';
const C = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), B = a.bones, V = THREE.Vector3; let mx = 0;
for (const fr of C.frames) { a.idle.setEffectiveWeight(1); a.walk.setEffectiveWeight(0); a.mixer.setTime(0.2); a.root.position.set(0,0,0); a.root.rotation.set(0, Math.PI, 0); B.Hips.position.fromArray(fr.hp); for (const [n, q] of Object.entries(fr.q)) B[n].quaternion.fromArray(q); a.root.updateMatrixWorld(true);
  for (const s of ['Left', 'Right']) { const u = B[s + 'ForeArm'].getWorldPosition(new V()).sub(B[s + 'Arm'].getWorldPosition(new V())).normalize(); mx = Math.max(mx, u.angleTo(new V(0, -1, 0)) * 180 / Math.PI); } }
console.log(process.argv[2], 'max upper-arm angle from down', mx.toFixed(0));

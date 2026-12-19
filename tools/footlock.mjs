// Foot lock for a mocap clip: while a sole is planted (within 3.5 cm of the lowest point, as tools/mcfoot.mjs judges it), the hips are
// shifted so that sole stays exactly where it landed; the shift carries on (eased) while both feet are up. Usage: node footlock.mjs in.json out.json
import fs from 'fs'; import * as THREE from 'three'; import { a } from './run.mjs';
const V = THREE.Vector3, C = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), B = a.bones;
const pose = fr => { a.idle.setEffectiveWeight(1); a.walk.setEffectiveWeight(0); a.mixer.setTime(0.2); a.root.position.set(0, 0, 0); a.root.rotation.set(0, Math.PI, 0); a.body.rotation.set(0, 0, 0); a.body.position.set(0, 0, 0);
  B.Hips.position.fromArray(fr.hp); for (const [n, q] of Object.entries(fr.q)) B[n].quaternion.fromArray(q); a.root.updateMatrixWorld(true); };
const feet = () => ['Left', 'Right'].map(s => [B[s + 'ToeBase'].getWorldPosition(new V()), B[s + 'Foot'].getWorldPosition(new V())]);
let ymin = Infinity; for (const fr of C.frames) { pose(fr); for (const [t, h] of feet()) ymin = Math.min(ymin, t.y, h.y - 0.118); }
// hips position is in the Hips bone's parent space: find how a world shift maps into it
pose(C.frames[0]); const par = B.Hips.parent, inv = new THREE.Matrix4().copy(par.matrixWorld).invert(), o0 = new V(0, 0, 0).applyMatrix4(inv), ex = new V(1, 0, 0).applyMatrix4(inv).sub(o0), ez = new V(0, 0, 1).applyMatrix4(inv).sub(o0);
const off = new V(), prev = [[null, null], [null, null]]; let locked = 0;
for (let i = 0; i < C.frames.length; i++) { const fr = C.frames[i], hp0 = fr.hp.slice();
  const apply = () => { fr.hp = [hp0[0] + ex.x * off.x + ez.x * off.z, hp0[1] + ex.y * off.x + ez.y * off.z, hp0[2] + ex.z * off.x + ez.z * off.z]; pose(fr); };
  apply(); const F = feet(); const corr = new V(); let k = 0;
  for (let s = 0; s < 2; s++) for (let j = 0; j < 2; j++) { const p = F[s][j], low = p.y - (j ? 0.118 : 0) < ymin + 0.035;
    if (low && prev[s][j]) { corr.x += prev[s][j].x - p.x; corr.z += prev[s][j].z - p.z; k++; } }
  if (k) { corr.multiplyScalar(1 / k); off.x += corr.x; off.z += corr.z; apply(); locked++; }
  const F2 = feet(); for (let s = 0; s < 2; s++) for (let j = 0; j < 2; j++) { const p = F2[s][j]; prev[s][j] = p.y - (j ? 0.118 : 0) < ymin + 0.035 ? p.clone() : null; } }
fs.writeFileSync(process.argv[3], JSON.stringify(C)); console.log('frames', C.frames.length, 'locked', locked, 'final shift', off.x.toFixed(3), off.z.toFixed(3));

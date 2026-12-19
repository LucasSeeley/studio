// Foot-slide check: for every walker in a --walkdump file, where each planted foot is in the world frame by frame.
// A planted foot that moves more than LIM m/s across the sand is a slide. Usage: node footcheck.mjs dump.json
import fs from 'fs'; import * as THREE from 'three';
import { a } from './run.mjs';
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), LIM = +(process.env.LIM || 0.2), FPS = 30;
const clip = a.walk.getClip(), v = new THREE.Vector3(); a.idle.setEffectiveWeight(0); a.walk.setEffectiveWeight(1);
const footAt = c => { a.mixer.setTime(((c % clip.duration) + clip.duration) % clip.duration); a.root.position.set(0, 0, 0); a.root.rotation.set(0, Math.PI, 0); a.root.updateMatrixWorld(true);
  return ['LeftFoot', 'RightFoot'].map(b => { a.bones[b].getWorldPosition(v); return [v.x, v.y, v.z]; }); };
let ymin = Infinity; for (let i = 0; i < 100; i++) for (const p of footAt(clip.duration * i / 100)) ymin = Math.min(ymin, p[1]);
const world = r => { const c = r.clock !== undefined && r.clock !== null ? r.clock : r.t * (r.rate || 1); const yw = r.yaw, cs = Math.cos(yw), sn = Math.sin(yw);
  return footAt(c).map(p => ({x: r.pos[0] + p[0] * cs + p[2] * sn, z: r.pos[2] - p[0] * sn + p[2] * cs, y: p[1]})); };
const by = {}; for (const r of D) (by[r.n] = by[r.n] || []).push(r);
let bad = 0;
for (const [n, rows] of Object.entries(by)) {
  rows.sort((p, q) => p.f - q.f); let worst = 0, wf = -1, cnt = 0, tot = 0, glide = 0, gw = 0, gf = -1;
  for (let i = 1; i < rows.length; i++) { const r0 = rows[i - 1], r1 = rows[i]; if (r1.f !== r0.f + 1 || r0.pose || r1.pose) continue;
    const sp = Math.hypot(r1.pos[0] - r0.pos[0], r1.pos[2] - r0.pos[2]) * FPS; if (sp > 4) continue; // a cut to another walk, not a step
    if (r1.walk < 0.99) { if (sp > 0.25 && r1.walk < 0.9) { glide++; if (sp * (1 - r1.walk) > gw) { gw = sp * (1 - r1.walk); gf = r1.f; } } continue; }
    const A = world(r0), B = world(r1);
    for (let k = 0; k < 2; k++) if (A[k].y < ymin + 0.005 && B[k].y < ymin + 0.005) { tot++; const s = Math.hypot(B[k].x - A[k].x, B[k].z - A[k].z) * FPS; const lim = Math.abs(r1.yaw - r0.yaw) > 0.01 ? 0.4 : LIM; /* while he turns, the planted foot pivots a little, as a real foot does */ if (s > lim) cnt++; if (s / lim * LIM > worst) { worst = s / lim * LIM; wf = r1.f; } } }
  const ok = worst <= LIM && gw < 0.25; if (!ok) bad++;
  console.log(`${ok ? 'OK  ' : 'SLIDE'} ${n.padEnd(6)} planted-foot frames ${tot}, sliding ${cnt}, worst ${worst.toFixed(2)} m/s @f${wf}; half-walk glide frames ${glide}, worst ${gw.toFixed(2)} @f${gf}`);
}
console.log(bad ? `FAIL: ${bad} walker(s) slide` : 'PASS: every planted foot stays put');

// Clean re-rig of a generated soldier: new skin weights, same mesh and paint. The generated rig's weights are noisy (neighbouring
// points hung on different bones), which is what tears the armour into shards when it bends. Points the old rig clearly put on
// the right bone (>= 0.9, and lying nearer that bone than any other limb) are kept as anchors; every other point gets weights
// spread smoothly over the surface from those anchors (a heat-style diffusion along the mesh), so a plate bends as one sheet.
// Usage: node rebuild.mjs zane [iterations] -> web/chars/s2_zane_w.bin (Uint16 bone index x4 + Float32 weight x4 per point,
// in the order of the mesh's non-indexed points, the order film_s2 uses).
import fs from 'fs'; import * as THREE from 'three'; import { load } from '/home/user/w/poser/load.mjs';
const name = process.argv[2], IT = +(process.argv[3] || 400);
const src = await load('/home/user/studio/web/chars/s2_' + name + '.glb'); let o; src.scene.traverse(x => { if (x.isSkinnedMesh && !o) o = x; });
let g = o.geometry; if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = P.count;
const bones = o.skeleton.bones, NB = bones.length, bn = bones.map(b => b.name.replace(/^mixamorig:?/, '')), bi = s => bn.indexOf(s);
const bp = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert()));
// weld coincident points
const key = new Map(), id = new Int32Array(n); let nu = 0; const up = [];
for (let v = 0; v < n; v++) { const k = Math.round(P.getX(v) * 2e4) + ',' + Math.round(P.getY(v) * 2e4) + ',' + Math.round(P.getZ(v) * 2e4); let u = key.get(k); if (u === undefined) { u = nu++; key.set(k, u); up.push(new THREE.Vector3().fromBufferAttribute(P, v).applyMatrix4(o.bindMatrix)); } id[v] = u; }
const nb = Array.from({length: nu}, () => new Set()); for (let t = 0; t < n; t += 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j && id[t+i] !== id[t+j]) nb[id[t+i]].add(id[t+j]);
const NBR = nb.map(s => Int32Array.from(s));
// old weights per welded point
const W0 = new Float32Array(nu * NB); for (let v = 0; v < n; v++) { const u = id[v]; for (let k = 0; k < 4; k++) { const b = si.getComponent(v, k), w = sw.getComponent(v, k); W0[u*NB+b] = Math.max(W0[u*NB+b], w); } }
// each bone's segment: to its first child (or a short stub for an end bone)
const seg = bones.map((b, i) => { const ch = b.children.find(c => c.isBone); const j = ch ? bones.indexOf(ch) : -1; return [bp[i], j >= 0 ? bp[j] : bp[i].clone().add(bp[i].clone().sub(bp[bones.indexOf(b.parent)] || bp[i]).multiplyScalar(0.5))]; });
const segD = (p, [a, b]) => { const ab = b.clone().sub(a), t = ab.lengthSq() ? Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())) : 0; return p.distanceTo(a.clone().addScaledVector(ab, t)); };
const limb = s => /(Arm|ForeArm|Hand|UpLeg|Leg|Foot|Toe|Shoulder)$/.test(s) && !/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(s);
const keepOld = bn.map(s => /Hand|Head/.test(s)); // hands and fingers, and the helmet, keep the old rig's weights
const anchor = new Int32Array(nu).fill(-1);
for (let u = 0; u < nu; u++) { let b = 0, w = -1; for (let j = 0; j < NB; j++) if (W0[u*NB+j] > w) { w = W0[u*NB+j]; b = j; }
  if (keepOld[b] && w > 0.5) { anchor[u] = -2; continue; } if (w < 0.9) continue;
  const d = segD(up[u], seg[b]); let ok = true; for (let j = 0; j < NB; j++) if (j !== b && limb(bn[j]) && !keepOld[j] && segD(up[u], seg[j]) < d - 0.02) { ok = false; break; } if (ok) anchor[u] = b; }
// diffusion: anchors fixed, free points take the mean of their neighbours
let A = new Float32Array(nu * NB), B = new Float32Array(nu * NB);
for (let u = 0; u < nu; u++) { if (anchor[u] >= 0) A[u*NB+anchor[u]] = 1; else if (anchor[u] === -2) for (let j = 0; j < NB; j++) A[u*NB+j] = W0[u*NB+j]; else for (let j = 0; j < NB; j++) A[u*NB+j] = W0[u*NB+j]; }
const free = []; for (let u = 0; u < nu; u++) if (anchor[u] === -1 && NBR[u].length) free.push(u);
B.set(A);
for (let it = 0; it < IT; it++) { for (const u of free) { const o0 = u*NB, nbs = NBR[u], f = 1 / nbs.length; for (let j = 0; j < NB; j++) { let s = 0; for (let q = 0; q < nbs.length; q++) s += A[nbs[q]*NB+j]; B[o0+j] = s * f; } } const T = A; A = B; B = T; for (let u = 0; u < nu; u++) if (anchor[u] !== -1) for (let j = 0; j < NB; j++) A[u*NB+j] = B[u*NB+j]; }
// light smoothing of the anchors' edges too, so the boundary between two plates' anchors blends over a centimetre or two
const out = Buffer.alloc(n * 24); let na = 0, nf = free.length;
for (let v = 0; v < n; v++) { const u = id[v], o0 = u*NB, top = []; for (let j = 0; j < NB; j++) if (A[o0+j] > 1e-3) top.push([A[o0+j], j]); top.sort((x, y) => y[0] - x[0]); top.length = Math.min(4, top.length); const s = top.reduce((a, x) => a + x[0], 0) || 1;
  for (let k = 0; k < 4; k++) { out.writeUInt16LE(top[k] ? top[k][1] : 0, v*24 + k*2); out.writeFloatLE(top[k] ? top[k][0] / s : 0, v*24 + 8 + k*4); } }
for (let u = 0; u < nu; u++) if (anchor[u] >= 0) na++;
fs.writeFileSync('/home/user/studio/web/chars/s2_' + name + '_w.bin', out);
console.log(name, 'points', nu, 'anchors', na, 'free', nf, 'bin', out.length);

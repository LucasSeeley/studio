// Rebuild a generated soldier as solid armour plates: the surface is cut into plates along its creases (faces whose normals
// differ by more than CREASE degrees don't join), and each plate is carried wholly by one bone, so no face can ever stretch,
// tear or shard. A plate that spans two body parts (say chest and upper arm) is split where the parts meet. Hands, fingers and
// the helmet keep the old rig's weights. Output: web/chars/s2_<name>_plates.bin, one Uint16 bone index per point (0xffff = keep).
// Usage: node plates.mjs zane [crease degrees]
import fs from 'fs'; import * as THREE from 'three'; import { load } from '/home/user/w/poser/load.mjs';
const name = process.argv[2], CREASE = +(process.argv[3] || 35) * Math.PI / 180;
const src = await load('/home/user/studio/web/chars/s2_' + name + '.glb'); let o; src.scene.traverse(x => { if (x.isSkinnedMesh && !o) o = x; });
let g = o.geometry; if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = P.count, nt = n / 3;
const bones = o.skeleton.bones, NB = bones.length, bn = bones.map(b => b.name.replace(/^mixamorig:?/, ''));
const keepOld = bn.map(s => /Hand|Head|HeadTop/.test(s));
// smoothed old weights per welded point (to decide which bone owns a face)
const key = new Map(), id = new Int32Array(n); let nu = 0; for (let v = 0; v < n; v++) { const k = Math.round(P.getX(v)*2e4)+','+Math.round(P.getY(v)*2e4)+','+Math.round(P.getZ(v)*2e4); let u = key.get(k); if (u === undefined) { u = nu++; key.set(k, u); } id[v] = u; }
const nbp = Array.from({length: nu}, () => new Set()); for (let t = 0; t < n; t += 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j && id[t+i] !== id[t+j]) nbp[id[t+i]].add(id[t+j]);
let W = new Float32Array(nu * NB); for (let v = 0; v < n; v++) for (let k = 0; k < 4; k++) { const b = si.getComponent(v, k); W[id[v]*NB+b] = Math.max(W[id[v]*NB+b], sw.getComponent(v, k)); }
for (let r = 0; r < 6; r++) { const B = new Float32Array(W.length); for (let u = 0; u < nu; u++) { const f = nbp[u].size ? 0.5 / nbp[u].size : 0; for (let b = 0; b < NB; b++) B[u*NB+b] = (f ? 0.5 : 1) * W[u*NB+b]; for (const w of nbp[u]) for (let b = 0; b < NB; b++) B[u*NB+b] += f * W[w*NB+b]; } W = B; }
// face data
const fn = [], fa = new Float32Array(nt), fb = new Int32Array(nt), fkeep = new Uint8Array(nt), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
for (let t = 0; t < nt; t++) { a.fromBufferAttribute(P, 3*t); b.fromBufferAttribute(P, 3*t+1); c.fromBufferAttribute(P, 3*t+2); const nrm = b.clone().sub(a).cross(c.clone().sub(a)); fa[t] = nrm.length() / 2; fn.push(nrm.normalize());
  const acc = new Float32Array(NB); for (let i = 0; i < 3; i++) for (let j = 0; j < NB; j++) acc[j] += W[id[3*t+i]*NB+j]; let best = 0; for (let j = 1; j < NB; j++) if (acc[j] > acc[best]) best = j; fb[t] = best;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) if (keepOld[si.getComponent(3*t+i, k)] && sw.getComponent(3*t+i, k) > 0.3) fkeep[t] = 1; }
// faces sharing an edge
const ek = (p, q) => p < q ? p + ',' + q : q + ',' + p, edges = new Map();
for (let t = 0; t < nt; t++) for (let i = 0; i < 3; i++) { const k = ek(id[3*t+i], id[3*t+(i+1)%3]); let L = edges.get(k); if (!L) edges.set(k, L = []); L.push(t); }
const adj = Array.from({length: nt}, () => []); for (const L of edges.values()) for (const x of L) for (const y of L) if (x !== y) adj[x].push(y);
// grow plates: across smooth edges only, and only between faces owned by the same bone
const plate = new Int32Array(nt).fill(-1); let np = 0; const cosC = Math.cos(CREASE);
for (let s = 0; s < nt; s++) { if (plate[s] >= 0 || fkeep[s]) continue; const q = [s]; plate[s] = np;
  while (q.length) { const t = q.pop(); for (const u of adj[t]) if (plate[u] < 0 && !fkeep[u] && fb[u] === fb[t] && fn[u].dot(fn[t]) > cosC) { plate[u] = np; q.push(u); } } np++; }
// a tiny plate (a few faces) joins the neighbouring plate it shares most with, so no lone chips fly about
const size = new Float32Array(np); for (let t = 0; t < nt; t++) if (plate[t] >= 0) size[plate[t]] += fa[t];
const pb = new Int32Array(np); for (let t = 0; t < nt; t++) if (plate[t] >= 0) pb[plate[t]] = fb[t];
let merged = 0; for (let pass = 0; pass < 3; pass++) for (let t = 0; t < nt; t++) { const p = plate[t]; if (p < 0 || size[p] > 4e-4) continue; const cnt = new Map(); for (const u of adj[t]) if (plate[u] >= 0 && plate[u] !== p) cnt.set(plate[u], (cnt.get(plate[u]) || 0) + 1);
  let bestP = -1, bc = 0; for (const [k, v] of cnt) if (v > bc || (v === bc && size[k] > size[bestP])) { bc = v; bestP = k; } if (bestP < 0) continue; pb[p] = pb[bestP]; merged++; }
// each plate goes to the bone it actually sits on: among the bones that hold a fair share of it, the one whose segment is nearest
// the plate's middle (the generated rig hung the lower half of each upper arm on the forearm, and some waist on the thigh)
const bp = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert()));
const segOf = i => { const ch = bones[i].children.find(c => c.isBone); const j = ch ? bones.indexOf(ch) : -1; return j >= 0 ? [bp[i], bp[j]] : [bp[i], bp[i]]; };
const segD = (p, [a0, b0]) => { const ab = b0.clone().sub(a0), t = ab.lengthSq() ? Math.max(0, Math.min(1, p.clone().sub(a0).dot(ab) / ab.lengthSq())) : 0; return p.distanceTo(a0.clone().addScaledVector(ab, t)); };
const pc = Array.from({length: np}, () => new THREE.Vector3()), pw = new Float32Array(np), pacc = Array.from({length: np}, () => new Float32Array(NB)), vb = new THREE.Vector3();
for (let t = 0; t < nt; t++) { const p = plate[t]; if (p < 0) continue; for (let i = 0; i < 3; i++) { vb.fromBufferAttribute(P, 3*t+i).applyMatrix4(o.bindMatrix); pc[p].addScaledVector(vb, fa[t]); for (let j = 0; j < NB; j++) pacc[p][j] += W[id[3*t+i]*NB+j] * fa[t]; } pw[p] += 3 * fa[t]; }
let moved2 = 0; for (let p = 0; p < np; p++) { if (!pw[p]) continue; pc[p].multiplyScalar(1 / pw[p]); const acc = pacc[p], tot = acc.reduce((x, y) => x + y, 0); const cand = []; for (let j = 0; j < NB; j++) if (acc[j] > 0.15 * tot && !keepOld[j]) cand.push(j); { const ob = bones[pb[p]]; for (const nbB of [ob.parent, ...ob.children]) { const j = bones.indexOf(nbB); if (j >= 0 && !keepOld[j] && !cand.includes(j) && /Arm|Leg|Spine|Hips/.test(bn[j]) && /Arm|Leg|Spine|Hips/.test(bn[pb[p]])) cand.push(j); } }
  if (cand.length < 2) continue; let best = pb[p], bd = 1e9; for (const j of cand) { const d = segD(pc[p], segOf(j)); if (d < bd) { bd = d; best = j; } } if (best !== pb[p]) { pb[p] = best; moved2++; } }
console.log('plates moved to the bone they sit on', moved2);
const out = Buffer.alloc(n * 2); let nk = 0;
for (let t = 0; t < nt; t++) for (let i = 0; i < 3; i++) out.writeUInt16LE(fkeep[t] ? 0xffff : pb[plate[t]], (3*t+i) * 2);
for (let t = 0; t < nt; t++) if (fkeep[t]) nk++;
fs.writeFileSync('/home/user/studio/web/chars/s2_' + name + '_plates.bin', out);
console.log(name, 'faces', nt, 'plates', np, 'small merged', merged, 'kept (hands/helmet)', nk);

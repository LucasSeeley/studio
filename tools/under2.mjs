// Build a soldier's undersuit from the free (CC0) Quaternius UAL mannequin: a properly modelled and professionally skinned body,
// fitted bone by bone onto the soldier's own skeleton, kept just inside his armour, and re-weighted onto his bones.
// Output: web/chars/s2_<name>_under.bin  [nv u32, nt u32, pos f32*3nv, nrm f32*3nv, si u16*4nv, sw f32*4nv, idx u32*3nt]
// Usage: node under2.mjs zane [radial scale] [margin m]
import fs from 'fs'; import * as THREE from 'three'; import { load } from './load.mjs';
const V = THREE.Vector3, name = process.argv[2] || 'zane', RS = +(process.argv[3] || 0.9), MARGIN = +(process.argv[4] || 0.012);
const ual = await load('/home/user/studio/web/chars/UAL.glb'), sol = await load('/home/user/studio/web/chars/s2_' + name + '.glb');
let zm; sol.scene.traverse(x => { if (x.isSkinnedMesh && !zm) zm = x; });
const ms = []; ual.scene.traverse(x => { if (x.isSkinnedMesh) ms.push(x); });
const mk = ms[0].skeleton; const mb = mk.bones.map(b => b.name.replace(/^DEF-/, '')), zb = zm.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, ''));
const mpos = mk.boneInverses.map(m => new V().setFromMatrixPosition(m.clone().invert())), zpos = zm.skeleton.boneInverses.map(m => new V().setFromMatrixPosition(m.clone().invert()));
const MAP = {root: 'Hips', hips: 'Hips', spine001: 'Spine', spine002: 'Spine1', spine003: 'Spine2', neck: 'Neck', head: 'Head'};
for (const [s, S] of [['L', 'Left'], ['R', 'Right']]) { Object.assign(MAP, {['shoulder' + s]: S + 'Shoulder', ['upper_arm' + s]: S + 'Arm', ['forearm' + s]: S + 'ForeArm', ['hand' + s]: S + 'Hand', ['thigh' + s]: S + 'UpLeg', ['shin' + s]: S + 'Leg', ['foot' + s]: S + 'Foot', ['toe' + s]: S + 'ToeBase'});
  for (const f of ['index', 'middle', 'ring', 'pinky']) for (const k of [1, 2, 3]) MAP['f_' + f + '0' + k + s] = S + 'Hand' + f[0].toUpperCase() + f.slice(1) + k;
  for (const k of [1, 2, 3]) MAP['thumb0' + k + s] = S + 'HandThumb' + k; }
const zi = n => zb.indexOf(n), mi = n => mb.indexOf(n);
const target = mb.map(n => { let t = MAP[n]; while (t && zi(t) < 0) t = t.replace(/(Index|Middle|Ring|Pinky|Thumb)\d$/, '').replace(/Hand(Index|Middle|Ring|Pinky|Thumb)$/, 'Hand'); return t ? zi(t) : zi('Hips'); });
// each bone's head, axis and length, in both rigs (the mannequin turned to face the same way as the soldier)
const R0 = new THREE.Quaternion(); { const mf = mpos[mi('toeL')].z - mpos[mi('footL')].z, zf = zpos[zi('LeftToeBase')].z - zpos[zi('LeftFoot')].z; if (Math.sign(mf) !== Math.sign(zf)) R0.setFromAxisAngle(new V(0, 1, 0), Math.PI); }
const CH = {hips: 'spine001', spine001: 'spine002', spine002: 'spine003', spine003: 'neck', neck: 'head'};
for (const s of ['L', 'R']) Object.assign(CH, {['shoulder' + s]: 'upper_arm' + s, ['upper_arm' + s]: 'forearm' + s, ['forearm' + s]: 'hand' + s, ['hand' + s]: 'f_middle01' + s, ['thigh' + s]: 'shin' + s, ['shin' + s]: 'foot' + s, ['foot' + s]: 'toe' + s});
const ZCH = {Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head'};
for (const S of ['Left', 'Right']) Object.assign(ZCH, {[S + 'Shoulder']: S + 'Arm', [S + 'Arm']: S + 'ForeArm', [S + 'ForeArm']: S + 'Hand', [S + 'Hand']: S + 'HandMiddle1', [S + 'UpLeg']: S + 'Leg', [S + 'Leg']: S + 'Foot', [S + 'Foot']: S + 'ToeBase'});
const hM = i => mpos[i].clone().applyQuaternion(R0);
const height = (zpos[zi('Head')].y - zpos[zi('LeftFoot')].y) / (mpos[mi('head')].y - mpos[mi('footL')].y);
const frames = mb.map((n, i) => { const c = CH[n], zn = zb[target[i]], zc = ZCH[zn];
  if (!c || !zc || MAP[n] !== zn) return null; // only the main bones carry their own frame; the rest follow their parent's
  const ma = hM(mi(c)).sub(hM(i)), za = zpos[zi(zc)].clone().sub(zpos[target[i]]); const Lm = ma.length(), Lz = za.length(); ma.normalize(); za.normalize();
  return {hm: hM(i), am: ma, Lm, hz: zpos[target[i]].clone(), az: za, Lz, q: new THREE.Quaternion().setFromUnitVectors(ma, za)}; });
// a bone with no frame of its own uses its nearest framed ancestor
const frameOf = i => { let b = mk.bones[i]; while (b) { const j = mk.bones.indexOf(b); if (frames[j]) return frames[j]; b = b.parent; } return frames[mi('hips')]; };
const mapPoint = (p, f) => { const d = p.clone().sub(f.hm), al = d.dot(f.am), perp = d.addScaledVector(f.am, -al); return f.hz.clone().addScaledVector(f.az, al * f.Lz / f.Lm).add(perp.applyQuaternion(f.q).multiplyScalar(height * RS)); };
// merge the mannequin's meshes (body + ball joints) into one
const pos = [], nrm = [], si = [], sw = [], idx = []; let base = 0;
for (const m of ms) { let g = m.geometry; const P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, Wt = g.attributes.skinWeight, v = new V(), nv = new V();
  for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(m.bindMatrix).applyQuaternion(R0); nv.fromBufferAttribute(N, k).applyQuaternion(R0);
    const out = new V(), on = new V(), acc = new Map(); let wsum = 0;
    for (let j = 0; j < 4; j++) { const w = Wt.getComponent(k, j); if (w <= 0) continue; const b = I.getComponent(k, j), f = frameOf(b); out.addScaledVector(mapPoint(v.clone().applyQuaternion(R0.clone().invert()).applyQuaternion(R0), f), w); on.addScaledVector(nv.clone().applyQuaternion(f.q), w); wsum += w; const t = target[b]; acc.set(t, (acc.get(t) || 0) + w); }
    out.multiplyScalar(1 / wsum); on.normalize(); pos.push(out.x, out.y, out.z); nrm.push(on.x, on.y, on.z);
    const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, x) => a + x[1], 0); for (let j = 0; j < 4; j++) { si.push(top[j] ? top[j][0] : 0); sw.push(top[j] ? top[j][1] / s : 0); } }
  const ix = g.index; for (let t = 0; t < ix.count; t++) idx.push(base + ix.getX(t)); base += P.count; }
// fill the armour: each point moves along its own bone's axis outward until it sits just inside the armour shell (marching out from
// the bone until an armour point is within 1 cm), the change smoothed over the body so it stays as clean as the mannequin
{ const ZP0 = zm.geometry.attributes.position, c2 = 0.03, H2 = new Map(), k2 = (x, y, z) => Math.floor(x / c2) + ',' + Math.floor(y / c2) + ',' + Math.floor(z / c2);
  for (let k = 0; k < ZP0.count; k++) { const kk = k2(ZP0.getX(k), ZP0.getY(k), ZP0.getZ(k)); (H2.get(kk) || H2.set(kk, []).get(kk)).push(k); }
  const near = (p, R) => { const cx = Math.floor(p.x / c2), cy = Math.floor(p.y / c2), cz = Math.floor(p.z / c2); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const L = H2.get((cx + i) + ',' + (cy + j) + ',' + (cz + k)); if (L) for (const u of L) if ((ZP0.getX(u) - p.x) ** 2 + (ZP0.getY(u) - p.y) ** 2 + (ZP0.getZ(u) - p.z) ** 2 < R * R) return true; } return false; };
  const nv0 = pos.length / 3, fac = new Float32Array(nv0).fill(1), ctr = [], dir = [], r0 = new Float32Array(nv0);
  for (let k = 0; k < nv0; k++) { const p = new V().fromArray(pos, k * 3); let b = si[k * 4], f = null; for (let j = 0; j < 4 && !f; j++) { const zn = zb[si[k * 4 + j]]; const ch = ZCH[zn]; if (ch && zi(ch) >= 0) b = si[k * 4 + j], f = [zpos[b], zpos[zi(ch)]]; } if (!f) f = [zpos[b], zpos[b].clone().add(new V(0, 0.01, 0))];
    const ab = f[1].clone().sub(f[0]), t = Math.max(0, Math.min(1, p.clone().sub(f[0]).dot(ab) / ab.lengthSq())), c = f[0].clone().addScaledVector(ab, t), d = p.clone().sub(c); r0[k] = d.length(); ctr.push(c); dir.push(d.normalize());
    if (r0[k] < 1e-4) continue; let hit = -1; for (let s = 0.01; s < 0.35; s += 0.004) if (near(c.clone().addScaledVector(d, s), 0.012)) { hit = s; break; }
    if (hit > 0) fac[k] = Math.max(0.6, Math.min(3, (hit - MARGIN) / r0[k])); }
  const nb = Array.from({length: nv0}, () => new Set()); for (let t = 0; t < idx.length; t += 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j) nb[idx[t + i]].add(idx[t + j]);
  // points at the same place (the mannequin's seams) are one point
  const wk = new Map(); for (let k = 0; k < nv0; k++) { const kk = pos.slice(k * 3, k * 3 + 3).map(x => Math.round(x * 2e4)).join(','); if (wk.has(kk)) { const o2 = wk.get(kk); nb[k].add(o2); nb[o2].add(k); } else wk.set(kk, k); }
  let A = fac; for (let r = 0; r < 12; r++) { const B = new Float32Array(nv0); for (let k = 0; k < nv0; k++) { let s = A[k], c = 1; for (const w of nb[k]) { s += A[w]; c++; } B[k] = s / c; } A = B; }
  for (let k = 0; k < nv0; k++) ctr[k].clone().addScaledVector(dir[k], r0[k] * A[k]).toArray(pos, k * 3);
  console.log('fill factor range', Math.min(...A).toFixed(2), Math.max(...A).toFixed(2)); }
// keep it inside the armour: a point closer than MARGIN to the armour's outer surface (or outside it) is pulled in along the armour's normal
let zg = zm.geometry; const ZP = zg.attributes.position, ZN = zg.attributes.normal, cell = 0.04, H = new Map(), key = (x, y, z) => Math.floor(x / cell) + ',' + Math.floor(y / cell) + ',' + Math.floor(z / cell);
for (let k = 0; k < ZP.count; k++) { const kk = key(ZP.getX(k), ZP.getY(k), ZP.getZ(k)); (H.get(kk) || H.set(kk, []).get(kk)).push(k); }
const nearest = p => { const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell); let best = -1, bd = 1e9; for (let r = 1; r <= 3 && best < 0; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const L = H.get((cx + i) + ',' + (cy + j) + ',' + (cz + k)); if (L) for (const u of L) { const d = (ZP.getX(u) - p.x) ** 2 + (ZP.getY(u) - p.y) ** 2 + (ZP.getZ(u) - p.z) ** 2; if (d < bd) { bd = d; best = u; } } } return best; };
let pushed = 0; const p = new V(), q = new V(), n = new V();
for (let pass = 0; pass < 3; pass++) for (let k = 0; k < pos.length / 3; k++) { p.fromArray(pos, k * 3); const u = nearest(p); if (u < 0) continue; q.fromBufferAttribute(ZP, u); n.fromBufferAttribute(ZN, u); const s = p.clone().sub(q).dot(n); if (s > -MARGIN) { p.addScaledVector(n, -MARGIN - s); p.toArray(pos, k * 3); pushed++; } }
// no undersuit inside the gauntlets or the helmet (both are solid armour; the mannequin's fingers would only poke through)
{ const drop = mb.map(nm => /hand|f_|thumb|head/.test(nm)); const dv = new Uint8Array(pos.length / 3); for (const m of ms) {} let off = 0; for (const m of ms) { const I = m.geometry.attributes.skinIndex, Wt = m.geometry.attributes.skinWeight; for (let k = 0; k < I.count; k++) { let dw = 0; for (let j = 0; j < 4; j++) if (drop[I.getComponent(k, j)]) dw += Wt.getComponent(k, j); dv[off + k] = dw > 0.5 ? 1 : 0; } off += I.count; }
  const keep = []; for (let t = 0; t < idx.length; t += 3) if (!dv[idx[t]] && !dv[idx[t + 1]] && !dv[idx[t + 2]]) keep.push(idx[t], idx[t + 1], idx[t + 2]); console.log('undersuit faces dropped (hands, head)', (idx.length - keep.length) / 3); idx.length = 0; idx.push(...keep); }
const nv = pos.length / 3, nt = idx.length / 3, buf = Buffer.alloc(8 + nv * (12 + 12 + 8 + 16) + nt * 12); let o = 0;
buf.writeUInt32LE(nv, 0); buf.writeUInt32LE(nt, 4); o = 8; for (const x of pos) { buf.writeFloatLE(x, o); o += 4; } for (const x of nrm) { buf.writeFloatLE(x, o); o += 4; } for (const x of si) { buf.writeUInt16LE(x, o); o += 2; } for (const x of sw) { buf.writeFloatLE(x, o); o += 4; } for (const x of idx) { buf.writeUInt32LE(x, o); o += 4; }
fs.writeFileSync('/home/user/studio/web/chars/s2_' + name + '_under.bin', buf);
console.log(name, 'undersuit points', nv, 'faces', nt, 'height ratio', height.toFixed(3), 'pulled inside', pushed);

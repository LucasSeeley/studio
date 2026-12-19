// Offline check of the rebuilt soldier: armour (rigid pieces) + fitted undersuit, posed, drawn from a few angles.
import fs from 'fs'; import * as THREE from 'three'; import { execSync } from 'child_process'; import { load } from './load.mjs'; import { view, newImg, ppm } from './raster.mjs';
const V = THREE.Vector3;
export async function build(name, opt = {}) {
  const g0 = await load('/home/user/studio/web/chars/s2_' + name + '.glb'); let m; g0.scene.traverse(x => { if (x.isSkinnedMesh && !m) m = x; });
  let g = m.geometry; if (g.index) g = g.toNonIndexed(); m.geometry = g; const P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (opt.rig) { const b = fs.readFileSync(opt.rig); const nA = b.readUInt32LE(0); if (nA !== P.count) throw new Error('rig size ' + nA + ' vs ' + P.count); let o = 4;
    const keep = new Uint8Array(P.count); for (let v = 0; v < P.count; v++) { const k = b.readUInt8(o); o += 1; keep[v] = k; }
    for (let v = 0; v < P.count; v++) { for (let k = 0; k < 4; k++) { si.setComponent(v, k, b.readUInt16LE(o)); o += 2; } for (let k = 0; k < 4; k++) { sw.setComponent(v, k, b.readFloatLE(o)); o += 4; } }
    for (let t = 0; t < P.count; t += 3) if (!keep[t]) for (const v of [t + 1, t + 2]) P.setXYZ(v, P.getX(t), P.getY(t), P.getZ(t)); }
  let sk = m.skeleton; const bones = {}; let pads = null;
  if (opt.rig) { // pad bones: children of each collarbone at the shoulder joint, turned half as far as the upper arm each frame
    g0.scene.updateMatrixWorld(true); const nb = sk.bones.slice(), inv = sk.boneInverses.slice(); pads = [];
    for (const sd of ['Left', 'Right']) { const S = nb.find(b => b.name.replace(/^mixamorig:?/, '') === sd + 'Shoulder'), A = nb.find(b => b.name.replace(/^mixamorig:?/, '') === sd + 'Arm');
      const iA = nb.indexOf(A), wA = inv[iA].clone().invert(), iS = nb.indexOf(S), wS = inv[iS].clone().invert(); const pb = new THREE.Bone(); pb.name = sd + 'Pad'; S.add(pb);
      const l = wS.clone().invert().multiply(wA); l.decompose(pb.position, pb.quaternion, pb.scale); nb.push(pb); inv.push(inv[iA].clone()); pads.push([pb, A, pb.quaternion.clone(), S]); }
    sk = new THREE.Skeleton(nb, inv); m.bind(sk, m.bindMatrix); } sk.bones.forEach(b => bones[b.name.replace(/^mixamorig:?/, '')] = b);
  let hm = null; if (opt.hands) { const b = fs.readFileSync(opt.hands), nv = b.readUInt32LE(0), nt = b.readUInt32LE(4); let o = 8; const f = n => { const a = new Float32Array(n); for (let i = 0; i < n; i++) { a[i] = b.readFloatLE(o); o += 4; } return a; }; const pos = f(nv * 3), nrm = f(nv * 3), ui = new Uint16Array(nv * 4); for (let i = 0; i < nv * 4; i++) { ui[i] = b.readUInt16LE(o); o += 2; } const uw = f(nv * 4), ix = new Uint32Array(nt * 3); for (let i = 0; i < nt * 3; i++) { ix[i] = b.readUInt32LE(o); o += 4; } const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); hg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ui, 4)); hg.setAttribute('skinWeight', new THREE.BufferAttribute(uw, 4)); hg.setIndex(new THREE.BufferAttribute(ix, 1)); hm = new THREE.SkinnedMesh(hg, m.material); m.parent.add(hm); hm.bind(sk, m.bindMatrix); }
  if (opt.liner && fs.existsSync(opt.liner)) { const b = fs.readFileSync(opt.liner); let o = 4; const np2 = b.readUInt32LE(0); const P2 = [], SI2 = [], SW2 = []; for (let q = 0; q < np2; q++) { o += 12; const bb = b.readUInt16LE(o); o += 4; const nv = b.readUInt32LE(o); o += 4; for (let i = 0; i < nv; i++) { P2.push(b.readFloatLE(o), b.readFloatLE(o + 4), b.readFloatLE(o + 8)); o += 12; SI2.push(bb, 0, 0, 0); SW2.push(1, 0, 0, 0); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); lg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI2, 4)); lg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW2, 4)); lg.setIndex([...Array(P2.length / 3).keys()]); var lm = new THREE.SkinnedMesh(lg, m.material); m.parent.add(lm); lm.bind(sk, m.bindMatrix); }
  let u = null; if (opt.under) { const b = fs.readFileSync(opt.under), nv = b.readUInt32LE(0), nt = b.readUInt32LE(4); let o = 8; const f = n => { const a = new Float32Array(n); for (let i = 0; i < n; i++) { a[i] = b.readFloatLE(o); o += 4; } return a; };
    const pos = f(nv * 3), nrm = f(nv * 3), ui = new Uint16Array(nv * 4); for (let i = 0; i < nv * 4; i++) { ui[i] = b.readUInt16LE(o); o += 2; } const uw = f(nv * 4), ix = new Uint32Array(nt * 3); for (let i = 0; i < nt * 3; i++) { ix[i] = b.readUInt32LE(o); o += 4; }
    const ug = new THREE.BufferGeometry(); ug.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ug.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); ug.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ui, 4)); ug.setAttribute('skinWeight', new THREE.BufferAttribute(uw, 4)); ug.setIndex(new THREE.BufferAttribute(ix, 1));
    u = new THREE.SkinnedMesh(ug, m.material); m.parent.add(u); u.bind(sk, m.bindMatrix); }
  const PADK = +(process.env.PADK || 0.5);
  const depth = b => { let d = 0; while (b.parent) { d++; b = b.parent; } return d; };
  const rest = {}; for (const [n, b] of Object.entries(bones)) rest[n] = [b.position.clone(), b.quaternion.clone()];
  g0.scene.updateMatrixWorld(true);
  return {scene: g0.scene, m, u, hm, lm: typeof lm === 'undefined' ? null : lm, sk, bones, rest, pads, drive() { if (!pads) return; for (const [pb, A, q0] of pads) { pb.position.copy(A.position); pb.quaternion.copy(q0).slerp(A.quaternion, PADK); } g0.scene.updateMatrixWorld(true); }, reset() { g0.scene.updateMatrixWorld(true); const order = sk.bones.slice().sort((a, b) => depth(a) - depth(b)); for (const b of order) { const i = sk.bones.indexOf(b); b.parent.updateMatrixWorld(true); const w = sk.boneInverses[i].clone().invert(); const l = b.parent.matrixWorld.clone().invert().multiply(w); l.decompose(b.position, b.quaternion, b.scale); b.updateMatrixWorld(true); } g0.scene.updateMatrixWorld(true); }};
}
export function skin(mesh) { mesh.updateMatrixWorld(true); mesh.skeleton.update(); const n = mesh.geometry.attributes.position.count, out = new Float32Array(n * 3), v = new V(); for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, v); v.applyMatrix4(mesh.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; } return out; }
// turn bone b so its direction to child c points along world dir d (blended by k)
export function aim(R, b, c, d, k = 1) { R.scene.updateMatrixWorld(true); const B = R.bones[b], C = R.bones[c]; const bp = B.getWorldPosition(new V()), cp = C.getWorldPosition(new V()); const cur = cp.sub(bp).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(cur, d.clone().normalize()); const wq = B.getWorldQuaternion(new THREE.Quaternion()); const pq = B.parent.getWorldQuaternion(new THREE.Quaternion());
  const nw = q.multiply(wq); const loc = pq.invert().multiply(nw); B.quaternion.slerp(loc, k); R.scene.updateMatrixWorld(true); }
export function draw(R, file, poses, views, W = 220, H = 300) {
  const img = newImg(poses.length * W, views.length * H);
  poses.forEach((fn, i) => { R.reset(); fn(R); R.drive(); const a = skin(R.m); let pos = a, tris, NA = a.length / 3; const ta = new Uint32Array(R.onlyU ? 0 : NA); for (let k = 0; k < ta.length; k++) ta[k] = k;
    if (R.u) { const b = skin(R.u), all = new Float32Array(a.length + b.length); all.set(a); all.set(b, a.length); pos = all; const ix = R.u.geometry.index.array; tris = new Uint32Array(ta.length + ix.length); tris.set(ta); for (let k = 0; k < ix.length; k++) tris[ta.length + k] = ix[k] + NA; } else tris = ta;
    if (R.lm) { const NL = pos.length / 3, c = skin(R.lm), all = new Float32Array(pos.length + c.length); all.set(pos); all.set(c, pos.length); const ix = R.lm.geometry.index.array, t2 = new Uint32Array(tris.length + ix.length); t2.set(tris); for (let k = 0; k < ix.length; k++) t2[tris.length + k] = ix[k] + NL; pos = all; tris = t2; R._NL = NL; }
    let NH = pos.length / 3; if (R.hm) { const c = skin(R.hm), all = new Float32Array(pos.length + c.length); all.set(pos); all.set(c, pos.length); const ix = R.hm.geometry.index.array, t2 = new Uint32Array(tris.length + ix.length); t2.set(tris); for (let k = 0; k < ix.length; k++) t2[tris.length + k] = ix[k] + NH; pos = all; tris = t2; }
    const hp = R.bones.Hips.getWorldPosition(new V());
    views.forEach(([az, h, d, fov, ly], j) => { const r = az * Math.PI / 180; view(pos, tris, [hp.x + Math.sin(r) * d, h, hp.z + Math.cos(r) * d], [hp.x, ly ?? 1.1, hp.z], fov, W, H, img, i * W, j * H, {gy: 0, color: k => k >= NH ? [200, 170, 105] : (R.lm && k >= R._NL) ? [190, 160, 100] : k >= NA ? [55, 55, 62] : (R.col ? R.col(k) : [220, 190, 120])}); }); });
  fs.writeFileSync('/tmp/_r2.ppm', ppm(img)); execSync(`ffmpeg -y -loglevel error -i /tmp/_r2.ppm ${file}`);
}

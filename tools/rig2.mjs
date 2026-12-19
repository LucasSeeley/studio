// Rebuild a soldier's armour as separate rigid pieces, the way armoured game characters are built:
//  - the shell is cut into plates along its creases and each plate rides one bone wholly (nothing stretches or tears);
//  - each shoulder pad is its own piece on a pad bone that turns half as far as the upper arm, so it bridges chest and arm;
//  - the webbing the image-to-3D generator fused between arm and chest (it has no real armour under it) is cut away;
//  - hands and the helmet keep their smooth weights.
// The fitted undersuit (under2.mjs) shows in the gaps between pieces, like the black suit under real armour.
// Output web/chars/s2_<name>_rig.bin: [n u32][keep u8*n][(si u16*4, sw f32*4)*n]; bone index NB = left pad, NB+1 = right pad.
// Usage: node rig2.mjs zane
import fs from 'fs'; import * as THREE from 'three'; import { load } from './load.mjs'; import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'; import { execSync } from 'child_process';
const V = THREE.Vector3, name = process.argv[2] || 'zane', CREASE = +(process.env.CREASE || 35) * Math.PI / 180;
const src = await load('/home/user/studio/web/chars/s2_' + name + '.glb'); let o; src.scene.traverse(x => { if (x.isSkinnedMesh && !o) o = x; });
let g = o.geometry; if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = P.count, nt = n / 3;
const bones = o.skeleton.bones, NB = bones.length, bn = bones.map(b => b.name.replace(/^mixamorig:?/, '')), bi = s => bn.indexOf(s);
const bp = o.skeleton.boneInverses.map(m => new V().setFromMatrixPosition(m.clone().invert()));
const keepOld = bn.map(s => /Hand|Head/.test(s));
const key = new Map(), id = new Int32Array(n); let nu = 0; for (let v = 0; v < n; v++) { const k = Math.round(P.getX(v) * 2e4) + ',' + Math.round(P.getY(v) * 2e4) + ',' + Math.round(P.getZ(v) * 2e4); let u = key.get(k); if (u === undefined) { u = nu++; key.set(k, u); } id[v] = u; }
const nbp = Array.from({length: nu}, () => new Set()); for (let t = 0; t < n; t += 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j && id[t + i] !== id[t + j]) nbp[id[t + i]].add(id[t + j]);
let W = new Float32Array(nu * NB); for (let v = 0; v < n; v++) for (let k = 0; k < 4; k++) { const b = si.getComponent(v, k); W[id[v] * NB + b] = Math.max(W[id[v] * NB + b], sw.getComponent(v, k)); }
for (let r = 0; r < 6; r++) { const B = new Float32Array(W.length); for (let u = 0; u < nu; u++) { const f = nbp[u].size ? 0.5 / nbp[u].size : 0; for (let b = 0; b < NB; b++) B[u * NB + b] = (f ? 0.5 : 1) * W[u * NB + b]; for (const w of nbp[u]) for (let b = 0; b < NB; b++) B[u * NB + b] += f * W[w * NB + b]; } W = B; }
const segOf = i => { const ch = bones[i].children.find(c => c.isBone && !/Shoulder/.test(c.name)); const j = ch ? bones.indexOf(ch) : -1; return j >= 0 ? [bp[i], bp[j]] : [bp[i], bp[i]]; };
const segD = (p, [a0, b0]) => { const ab = b0.clone().sub(a0), t = ab.lengthSq() ? Math.max(0, Math.min(1, p.clone().sub(a0).dot(ab) / ab.lengthSq())) : 0; return p.distanceTo(a0.clone().addScaledVector(ab, t)); };
// faces
const fn = [], fc = [], fa = new Float32Array(nt), fb = new Int32Array(nt), fkeep = new Uint8Array(nt), a = new V(), b = new V(), c = new V();
for (let t = 0; t < nt; t++) { a.fromBufferAttribute(P, 3 * t); b.fromBufferAttribute(P, 3 * t + 1); c.fromBufferAttribute(P, 3 * t + 2); const nrm = b.clone().sub(a).cross(c.clone().sub(a)); fa[t] = nrm.length() / 2; fn.push(nrm.normalize()); fc.push(a.clone().add(b).add(c).multiplyScalar(1 / 3));
  const acc = new Float32Array(NB); for (let i = 0; i < 3; i++) for (let j = 0; j < NB; j++) acc[j] += W[id[3 * t + i] * NB + j]; let best = 0; for (let j = 1; j < NB; j++) if (acc[j] > acc[best]) best = j; fb[t] = best;
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) if (keepOld[si.getComponent(3 * t + i, k)] && sw.getComponent(3 * t + i, k) > 0.3) fkeep[t] = 1; }
const ek = (p, q) => p < q ? p + ',' + q : q + ',' + p, edges = new Map();
for (let t = 0; t < nt; t++) for (let i = 0; i < 3; i++) { const k = ek(id[3 * t + i], id[3 * t + (i + 1) % 3]); let L = edges.get(k); if (!L) edges.set(k, L = []); L.push(t); }
const adj = Array.from({length: nt}, () => []); for (const L of edges.values()) for (const x of L) for (const y of L) if (x !== y) adj[x].push(y);
// region of each face = the bone whose segment it sits nearest, among the bones that hold real weight there (so a plate is never
// split by the generator's blurry weights, only by where it actually is)
const region = new Int32Array(nt); const CANDB = bn.map((s, i) => !keepOld[i] && /Hips|Spine|Arm|ForeArm|UpLeg|Leg|Foot|Toe|Neck|Shoulder/.test(s));
for (let t = 0; t < nt; t++) { if (fkeep[t]) { region[t] = fb[t]; continue; } const acc = new Float32Array(NB); for (let i = 0; i < 3; i++) for (let j = 0; j < NB; j++) acc[j] += W[id[3 * t + i] * NB + j]; const tot = acc.reduce((x, y) => x + y, 0);
  let best = fb[t], bd = 1e9; for (let j = 0; j < NB; j++) { if (!CANDB[j] || acc[j] < 0.12 * tot) continue; const d = segD(fc[t], segOf(j)); if (d < bd) { bd = d; best = j; } } region[t] = best; }
// the armpit gap: in the generator's pose the arm hangs against the chest and the two surfaces were welded, so faces there were
// given to the nearest bone at random. A face in the gap that looks in toward the body is the inside of the arm; one that looks
// out is the side of the chest
let ngap = 0; for (const [sd, sg] of [['Left', Math.sign(bp[bi('LeftArm')].x)], ['Right', Math.sign(bp[bi('RightArm')].x)]]) { const iA = bi(sd + 'Arm'), iF = bi(sd + 'ForeArm'), J = bp[iA], Hd = bp[bi(sd + 'Hand')];
  for (let t = 0; t < nt; t++) { if (fkeep[t]) continue; const p = fc[t], lat = sg * p.x; if (p.y > J.y + 0.03 || p.y < Hd.y - 0.05 || lat < 0.04) continue;
    const dA = Math.min(segD(p, [bp[iA], bp[iF]]), segD(p, [bp[iF], Hd])); if (dA > 0.13) continue; const nl = sg * fn[t].x;
    const isArm = /(Arm|ForeArm)$/.test(bn[region[t]]) && bn[region[t]].startsWith(sd);
    if (nl < -0.25 && !isArm) { region[t] = segD(p, [bp[iA], bp[iF]]) < segD(p, [bp[iF], Hd]) ? iA : iF; ngap++; }
    else if (nl > 0.25 && isArm && lat < sg * J.x - 0.03 && dA > 0.06) { region[t] = bi('Spine1'); ngap++; } } }
console.log('armpit gap faces resolved', ngap);
// plates: grown across smooth edges within one region
const plate = new Int32Array(nt).fill(-1); let np = 0; const cosC = Math.cos(CREASE);
for (let s = 0; s < nt; s++) { if (plate[s] >= 0 || fkeep[s]) continue; const q = [s]; plate[s] = np; while (q.length) { const t = q.pop(); for (const u of adj[t]) if (plate[u] < 0 && !fkeep[u] && region[u] === region[t] && fn[u].dot(fn[t]) > cosC) { plate[u] = np; q.push(u); } } np++; }
const size = new Float32Array(np), pb = new Int32Array(np); for (let t = 0; t < nt; t++) if (plate[t] >= 0) { size[plate[t]] += fa[t]; pb[plate[t]] = region[t]; }
// tiny chips join the neighbouring plate they share the most edge with
for (let pass = 0; pass < 3; pass++) for (let t = 0; t < nt; t++) { const p = plate[t]; if (p < 0 || size[p] > 4e-4) continue; const cnt = new Map(); for (const u of adj[t]) if (plate[u] >= 0 && plate[u] !== p) cnt.set(plate[u], (cnt.get(plate[u]) || 0) + 1); let bP = -1, bc = 0; for (const [k, v] of cnt) if (v > bc) { bc = v; bP = k; } if (bP >= 0) pb[p] = pb[bP]; }
fs.writeFileSync('/tmp/plate_'+name+'.bin', Buffer.from(plate.buffer));
const owner = new Int32Array(nt); for (let t = 0; t < nt; t++) owner[t] = fkeep[t] ? -1 : pb[plate[t]];
// shoulder pads: the armour over the top of each shoulder joint (above a cut across the arm just below the joint, within reach of
// it, on the outer side) is the pad; it goes to a pad bone (NB = left, NB+1 = right) that turns half as far as the upper arm
const PADR = +(process.env.PADR || 0.17), PADCUT = +(process.env.PADCUT || 0.05); let npad = 0;
for (const [sd, pbI] of [['Left', NB], ['Right', NB + 1]]) { const iS = bi(sd + 'Shoulder'), iA = bi(sd + 'Arm'), iF = bi(sd + 'ForeArm'), J = bp[iA], ax = bp[iF].clone().sub(J).normalize(), out = J.clone().sub(bp[bi('Spine2')]); out.y = 0; out.normalize();
  for (let t = 0; t < nt; t++) { if (owner[t] !== iS && owner[t] !== iA && owner[t] !== bi('Spine2')) continue; const d = fc[t].clone().sub(J), along = d.dot(ax), side = d.dot(out);
    if (d.length() < PADR && along < PADCUT && side > -0.03 && d.y > -0.08) { owner[t] = pbI; npad++; } } }
// webbing: a face whose corners belong (by the generator's weights) half to an arm and half to the trunk, lying in the armpit
// below the shoulder joint, is the fused skin between arm and chest; it is cut away (the undersuit is there instead)
let nweb = 0; const isArmB = bn.map(s => /(Left|Right)(Arm|ForeArm)$/.test(s)), isTrunkB = bn.map(s => /Spine|Hips/.test(s));
for (let t = 0; t < nt; t++) { if (fkeep[t]) continue; let wa = 0, wt = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < NB; j++) { const w = W[id[3 * t + i] * NB + j]; if (isArmB[j]) wa += w; if (isTrunkB[j]) wt += w; } const f = wa / (wa + wt + 1e-9);
  if (f > 0.3 && f < 0.7) { for (const sd of ['Left', 'Right']) { const J = bp[bi(sd + 'Arm')]; if (fc[t].y < J.y - 0.02 && fc[t].y > J.y - 0.3 && Math.abs(fc[t].x) < Math.abs(J.x) + 0.02 && Math.abs(fc[t].x) > Math.abs(J.x) - 0.12) { owner[t] = -2; nweb++; break; } } } }
// kept faces (hands, helmet): their weights are limited to that limb's own bones, so no hand or helmet point hangs on a far bone
const famOf = b => { const s = bn[b]; if (/Head|Neck/.test(s)) return 'H'; const m = s.match(/^(Left|Right)(Hand|ForeArm)/); return m ? m[1] : null; };
const KS = new Float32Array(n * 4), KI = new Uint16Array(n * 4);
for (let t = 0; t < nt; t++) { if (owner[t] !== -1) continue; let fam = null, fw = -1; const acc = {}; for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const f = famOf(si.getComponent(3 * t + i, k)); if (f) acc[f] = (acc[f] || 0) + sw.getComponent(3 * t + i, k); } for (const [f, w] of Object.entries(acc)) if (w > fw) { fw = w; fam = f; }
  for (let i = 0; i < 3; i++) { const v = 3 * t + i; let s = 0; const L = []; for (let k = 0; k < 4; k++) { const b = si.getComponent(v, k), w = sw.getComponent(v, k); if (famOf(b) === fam && w > 0) { L.push([b, w]); s += w; } }
    if (!L.length) { const anchor = fam === 'H' ? bi('Head') : bi(fam + 'Hand'); L.push([anchor, 1]); s = 1; } for (let k = 0; k < 4; k++) { KI[v * 4 + k] = L[k] ? L[k][0] : 0; KS[v * 4 + k] = L[k] ? L[k][1] / s : 0; } } }
// SPLIT mode (the one in use): the armour is cut in two along each armhole only. The trunk (chest, back, belt, legs) keeps smooth
// weights, limited to trunk and leg bones, so it bends as one shell with no seams; each arm (pad, upper arm, forearm) becomes its own
// shell with clean weights by position along the arm, blending only across the elbow, and no pull from the chest at all. The cut
// edge sits in the armpit under the pad, where the undersuit fills it.
const SPLIT = process.env.MODE !== 'pieces'; const SW = new Float32Array(n * 4), SI = new Uint16Array(n * 4);
if (SPLIT) { const side = b => { const m = bn[b].match(/^(Left|Right)(Arm|ForeArm|Hand)/); return m ? m[1] : null; };
  const trunkOK = bn.map(x => !/(Arm|ForeArm|Hand)/.test(x)); const EB = +(process.env.EB || 0.035);
  const armW = (sd, p) => { const A = bp[bi(sd + 'Arm')], F = bp[bi(sd + 'ForeArm')], Hd = bp[bi(sd + 'Hand')]; const u = F.clone().sub(A), L = u.length(); u.normalize(); const x = p.clone().sub(F).dot(u); // signed distance past the elbow
    const kf = Math.max(0, Math.min(1, 0.5 + x / (2 * EB))); const ws = [[bi(sd + 'Arm'), 1 - kf], [bi(sd + 'ForeArm'), kf]];
    const v2 = Hd.clone().sub(F).normalize(), y = p.clone().sub(Hd).dot(v2), kh = Math.max(0, Math.min(1, 0.5 + y / (2 * 0.02))); if (kh > 0) { ws[1][1] *= 1 - kh; ws.push([bi(sd + 'Hand'), kf * kh]); } return ws.filter(x => x[1] > 1e-3); };
  let na = 0; const pv = new V();
  for (let t = 0; t < nt; t++) { const reg = region[t], sd = side(reg) || (owner[t] >= NB ? (owner[t] === NB ? 'Left' : 'Right') : null);
    for (let i = 0; i < 3; i++) { const v = 3 * t + i; let L = [];
      if (fkeep[t]) { for (let k = 0; k < 4; k++) L.push([KI[v * 4 + k], KS[v * 4 + k]]); }
      else if (sd) { pv.fromBufferAttribute(P, v); L = armW(sd, pv); if (owner[t] >= NB) L = [[owner[t], 1]]; na++; }
      else { for (let j = 0; j < NB; j++) if (trunkOK[j] && W[id[v] * NB + j] > 1e-3) L.push([j, W[id[v] * NB + j]]); L.sort((a, b) => b[1] - a[1]); L = L.slice(0, 4); if (!L.length) L = [[bi('Spine2'), 1]]; }
      const sum = L.reduce((a, x) => a + x[1], 0); for (let k = 0; k < 4; k++) { SI[v * 4 + k] = L[k] ? L[k][0] : 0; SW[v * 4 + k] = L[k] ? L[k][1] / sum : 0; } } }
  console.log('split: arm points', na); }
// the generator sculpted each hand as a closed mitten that can't open: past the wrist it is removed, and the new jointed hands
// (under2.mjs) take its place
const mitt = new Uint8Array(nt); let nm = 0; if (!process.env.KEEPMITT) for (const sd of ['Left', 'Right']) { const F = bp[bi(sd + 'ForeArm')], Hd = bp[bi(sd + 'Hand')], u = Hd.clone().sub(F).normalize();
  for (let t = 0; t < nt; t++) { if (!fkeep[t]) continue; let hw = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < NB; j++) if (bn[j].startsWith(sd + 'Hand')) hw += W[id[3 * t + i] * NB + j]; if (hw < 1.2) continue; if (fc[t].clone().sub(Hd).dot(u) > -0.01) { mitt[t] = 1; nm++; } } }
console.log('mitten faces removed', nm);
const out = Buffer.alloc(4 + n + n * 24); out.writeUInt32LE(n, 0); let off = 4;
for (let v = 0; v < n; v++) out.writeUInt8((owner[Math.floor(v / 3)] === -2 && !SPLIT) || mitt[Math.floor(v / 3)] ? 0 : 1, off++);
for (let v = 0; v < n; v++) { const ow = owner[Math.floor(v / 3)]; const s4 = [], w4 = []; if (SPLIT) { for (let k = 0; k < 4; k++) { out.writeUInt16LE(SI[v * 4 + k], off); off += 2; } for (let k = 0; k < 4; k++) { out.writeFloatLE(SW[v * 4 + k], off); off += 4; } continue; } if (ow < 0) { for (let k = 0; k < 4; k++) { s4.push(KI[v * 4 + k]); w4.push(KS[v * 4 + k]); } } else { s4.push(ow, 0, 0, 0); w4.push(1, 0, 0, 0); }
  for (const x of s4) { out.writeUInt16LE(x, off); off += 2; } for (const x of w4) { out.writeFloatLE(x, off); off += 4; } }
fs.writeFileSync('/home/user/studio/web/chars/s2_' + name + '_rig.bin', out);
console.log(name, 'faces', nt, 'plates', np, 'pad plates', npad, 'webbing faces cut', nweb);

// liners: the generator never modelled the inside of each arm (it was welded to the chest), so each arm shell is open on its inner
// side. Each upper-arm and forearm shell gets a closed liner: the convex hull of that shell, pulled in 4 mm so the shell's own
// outer face stays on top, riding the same bone, in the shell's own average paint colour. Output web/chars/s2_<name>_liner.bin:
// [nparts u32] then per part [r,g,b f32][bone u16][pad u16][nv u32][pos f32*3nv]   (non-indexed triangles)
if (SPLIT) { const uv = g.attributes.uv; const raw = execSync(`ffmpeg -loglevel error -i /home/user/studio/web/chars/s2_${name}_paint.png -f rawvideo -pix_fmt rgb24 -`, {maxBuffer: 1 << 28}); const dim = execSync(`ffprobe -v error -show_entries stream=width,height -of csv=p=0 /home/user/studio/web/chars/s2_${name}_paint.png`).toString().trim().split(',').map(Number);
  const texAt = (u, v) => { const x = Math.min(dim[0] - 1, Math.max(0, Math.floor(((u % 1) + 1) % 1 * dim[0]))), y = Math.min(dim[1] - 1, Math.max(0, Math.floor(((v % 1) + 1) % 1 * dim[1]))), o2 = (y * dim[0] + x) * 3; return [raw[o2], raw[o2 + 1], raw[o2 + 2]]; };
  const parts = []; const ISH = +(process.env.LINER || 0.004);
  { // the chest: its sides were the arms' inner walls, so it is open at each armhole; a liner from the chest's own hull, on the upper spine
    const b = bi('Spine2'), pts = [], col = [0, 0, 0]; let nc = 0; const lo = bp[bi('Spine1')].y; for (let t = 0; t < nt; t++) { if (fkeep[t] || owner[t] >= NB) continue; const v = 3 * t; let dom = SI[v * 4], dw = SW[v * 4]; for (let k = 1; k < 4; k++) if (SW[v * 4 + k] > dw) { dw = SW[v * 4 + k]; dom = SI[v * 4 + k]; } if (!/Spine1|Spine2/.test(bn[dom]) || fc[t].y < lo) continue;
      for (let i = 0; i < 3; i++) pts.push(new V().fromBufferAttribute(P, v + i)); const c3 = texAt(uv.getX(v), uv.getY(v)); col[0] += c3[0]; col[1] += c3[1]; col[2] += c3[2]; nc++; }
    const hull = new ConvexGeometry(pts), hp = hull.attributes.position, C2 = bp[b].clone(); C2.y = (C2.y + lo) / 2; const IN = +(process.env.CHESTIN || 0.012);
    for (let k = 0; k < hp.count; k++) { const p = new V().fromBufferAttribute(hp, k), d = p.clone().sub(C2), L = d.length(); p.addScaledVector(d, -IN / L); hp.setXYZ(k, p.x, p.y, p.z); } parts.push({col: col.map(x => x / nc / 255 * 0.55), b, pos: Array.from(hp.array)}); }
  for (const [sd, pbI] of [['Left', NB], ['Right', NB + 1]]) { const pts = [], col = [0, 0, 0]; let nc = 0; for (let t = 0; t < nt; t++) { if (owner[t] !== pbI || mitt[t]) continue; const v = 3 * t; for (let i = 0; i < 3; i++) pts.push(new V().fromBufferAttribute(P, v + i)); const c3 = texAt(uv.getX(v), uv.getY(v)); col[0] += c3[0]; col[1] += c3[1]; col[2] += c3[2]; nc++; }
    if (pts.length < 12) continue; const hull = new ConvexGeometry(pts), hp = hull.attributes.position, C2 = bp[bi(sd + 'Arm')]; for (let k = 0; k < hp.count; k++) { const p = new V().fromBufferAttribute(hp, k), d = p.clone().sub(C2), L = d.length(); if (L > 0.01) p.addScaledVector(d, -0.004 / L); hp.setXYZ(k, p.x, p.y, p.z); }
    parts.push({col: col.map(x => x / nc / 255), b: pbI, pos: Array.from(hp.array)}); }
  for (const sd of ['Left', 'Right']) for (const seg of ['Arm', 'ForeArm']) { const b = bi(sd + seg), nx = bi(sd + (seg === 'Arm' ? 'ForeArm' : 'Hand')); const pts = [], col = [0, 0, 0]; let nc = 0;
    for (let t = 0; t < nt; t++) { if (mitt[t] || fkeep[t] || owner[t] >= NB) continue; const v = 3 * t; let dom = SI[v * 4], dw = SW[v * 4]; for (let k = 1; k < 4; k++) if (SW[v * 4 + k] > dw) { dw = SW[v * 4 + k]; dom = SI[v * 4 + k]; } if (dom !== b) continue;
      for (let i = 0; i < 3; i++) pts.push(new V().fromBufferAttribute(P, v + i)); const c3 = texAt(uv.getX(v), uv.getY(v)); col[0] += c3[0]; col[1] += c3[1]; col[2] += c3[2]; nc++; }
    if (pts.length < 12) continue; const A = bp[b], B2 = bp[nx], ab = B2.clone().sub(A); const hull = new ConvexGeometry(pts); const hp = hull.attributes.position;
    for (let k = 0; k < hp.count; k++) { const p = new V().fromBufferAttribute(hp, k), tt = Math.max(0, Math.min(1, p.clone().sub(A).dot(ab) / ab.lengthSq())), c = A.clone().addScaledVector(ab, tt), d = p.clone().sub(c), L = d.length(); if (L > ISH * 2) p.addScaledVector(d, -ISH / L); hp.setXYZ(k, p.x, p.y, p.z); }
    parts.push({col: col.map(x => x / nc / 255), b, pos: Array.from(hp.array)}); }
  let sz = 4; for (const q of parts) sz += 12 + 4 + 4 + q.pos.length * 4; const lb = Buffer.alloc(sz); lb.writeUInt32LE(parts.length, 0); let o3 = 4;
  for (const q of parts) { for (const c of q.col) { lb.writeFloatLE(c, o3); o3 += 4; } lb.writeUInt16LE(q.b, o3); o3 += 4; lb.writeUInt32LE(q.pos.length / 3, o3); o3 += 4; for (const x of q.pos) { lb.writeFloatLE(x, o3); o3 += 4; } }
  fs.writeFileSync('/home/user/studio/web/chars/s2_' + name + '_liner.bin', lb); console.log('liners', parts.map(q => (bn[q.b] || 'pad') + ':' + q.pos.length / 9 + ' rgb ' + q.col.map(x => x.toFixed(2)).join(',')).join(' | ')); }

// Retarget a CMU BVH onto the soldier: every bone is turned so it points where the actor's bone pointed (limbs as hinges, so elbows
// and knees bend the way they bend), the hips carry the actor's travel scaled to the soldier's leg. Output: per-frame local bone
// rotations + hips position (JSON), for film_s2.html's mocap player. Usage: node retarget.mjs in.bvh out.json [t0] [t1] [fps]
import fs from 'fs'; import * as THREE from 'three'; import { BVHLoader } from 'three/examples/jsm/loaders/BVHLoader.js';
import { a } from './run.mjs';
const V = THREE.Vector3, Q = THREE.Quaternion;
const [inF, outF] = process.argv.slice(2), T0 = +(process.argv[4] || 0.05), T1v = process.argv[5], FPS = +(process.argv[6] || 30);
const r = new BVHLoader().parse(fs.readFileSync(inF, 'utf8')); const holder = new THREE.Object3D(); holder.add(r.skeleton.bones[0]);
const mx = new THREE.AnimationMixer(holder); mx.clipAction(r.clip).play(); const J = Object.fromEntries(r.skeleton.bones.map(b => [b.name, b]));
const HS = +(process.env.HS || 1);
const MAXEL = +(process.env.MAXEL || 180) * Math.PI / 180; // the upper arm is kept within this angle of straight down: past it the generated armour's shoulder pad crumples (Dec 19 stills)
const armCap = v => { const dn = new THREE.Vector3(0, -1, 0), u = v.clone().normalize(), ang = u.angleTo(dn); if (ang <= MAXEL) return v; const ax = new THREE.Vector3().crossVectors(dn, u); if (ax.lengthSq() < 1e-9) return v; ax.normalize(); return dn.clone().applyAxisAngle(ax, MAXEL).multiplyScalar(v.length()); };
const DROP = +(process.env.DROP || 0.08);
const T1 = T1v ? +T1v : r.clip.duration - 0.02;
const jp = n => J[n].getWorldPosition(new V());
const B = a.bones;
// the soldier standing, facing +z like the capture
const rest = () => { a.idle.setEffectiveWeight(1); a.walk.setEffectiveWeight(0); a.mixer.setTime(0.2); a.root.position.set(0, 0, 0); a.root.rotation.set(0, Math.PI, 0); a.body.rotation.set(0, 0, 0); a.body.position.set(0, 0, 0); a.root.updateMatrixWorld(true); };
rest();
const hipH = B.Hips.getWorldPosition(new V()).y, legL = B.LeftUpLeg.getWorldPosition(new V()).distanceTo(B.LeftLeg.getWorldPosition(new V())) + B.LeftLeg.getWorldPosition(new V()).distanceTo(B.LeftFoot.getWorldPosition(new V()));
mx.setTime(0); holder.updateMatrixWorld(true);
const bLeg = jp('LeftUpLeg').distanceTo(jp('LeftLeg')) + jp('LeftLeg').distanceTo(jp('LeftFoot')), S = legL / bLeg * +(process.env.SMUL || 1), bAnk = jp('LeftFoot').y, bHip = jp('Hips').y;
rest(); const oAnk = B.LeftFoot.getWorldPosition(new V()).y, oHipStraight = oAnk + legL + (B.Hips.getWorldPosition(new V()).y - B.LeftUpLeg.getWorldPosition(new V()).y);
// hinge axes of elbows and knees, in the upper bone's own frame, from the soldier's own slightly bent rest pose
const hingeOf = (u, l, e) => { const p0 = B[u].getWorldPosition(new V()), p1 = B[l].getWorldPosition(new V()), p2 = B[e].getWorldPosition(new V()); const n = p1.clone().sub(p0).cross(p2.clone().sub(p1)); if (n.lengthSq() < 1e-8) return null; return n.normalize().applyQuaternion(B[u].getWorldQuaternion(new Q()).invert()); };
const HINGE = {}; for (const s of ['Left', 'Right']) { HINGE[s + 'Arm'] = hingeOf(s + 'Arm', s + 'ForeArm', s + 'Hand'); HINGE[s + 'UpLeg'] = hingeOf(s + 'UpLeg', s + 'Leg', s + 'Foot'); }
const upd = () => a.root.updateMatrixWorld(true);
const swing = (bone, child, dirW) => { const o = bone.getWorldPosition(new V()), cur = child.getWorldPosition(new V()).sub(o).normalize(); const qw = new Q().setFromUnitVectors(cur, dirW.clone().normalize());
  const pq = bone.parent.getWorldQuaternion(new Q()), bq = bone.getWorldQuaternion(new Q()); bone.quaternion.copy(pq.invert().multiply(qw.multiply(bq))); upd(); };
const frame2 = (bone, child, aimW, sideRef, sideW) => { swing(bone, child, aimW); // then turn about the aim so a side reference matches
  const ax = aimW.clone().normalize(), cur = sideRef().sub(bone.getWorldPosition(new V())); cur.addScaledVector(ax, -cur.dot(ax)); const want = sideW.clone().addScaledVector(ax, -sideW.dot(ax)); if (cur.lengthSq() < 1e-8 || want.lengthSq() < 1e-8) return;
  cur.normalize(); want.normalize(); const ang = Math.atan2(cur.clone().cross(want).dot(ax), cur.dot(want)); const qw = new Q().setFromAxisAngle(ax, ang), pq = bone.parent.getWorldQuaternion(new Q()), bq = bone.getWorldQuaternion(new Q()); bone.quaternion.copy(pq.invert().multiply(qw.multiply(bq))); upd(); };
const limb = (u, l, e, Uw, Fw) => { swing(B[u], B[l], Uw); const h = HINGE[u];
  const n = Uw.clone().normalize().cross(Fw.clone().normalize()); if (h && n.length() > 0.08) { n.normalize(); const ax = Uw.clone().normalize(), hw = h.clone().applyQuaternion(B[u].getWorldQuaternion(new Q())); hw.addScaledVector(ax, -hw.dot(ax)).normalize();
    const ang = Math.atan2(hw.clone().cross(n).dot(ax), hw.dot(n)); const qw = new Q().setFromAxisAngle(ax, ang), pq = B[u].parent.getWorldQuaternion(new Q()), bq = B[u].getWorldQuaternion(new Q()); B[u].quaternion.copy(pq.invert().multiply(qw.multiply(bq))); upd(); }
  swing(B[l], B[e], Fw); };
const d = (p, q) => jp(q).sub(jp(p));
const NAMES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
mx.setTime(T0); holder.updateMatrixWorld(true); const h0 = jp('Hips');
let frames = [], NEED = [], DYN = null;
for (const pass of [0, 1]) { frames = []; let fi = -1; globalThis.clamps = 0; globalThis.over = 0;
for (let t = T0; t <= T1 + 1e-6; t += 1 / FPS) { fi++;
  mx.setTime(t); holder.updateMatrixWorld(true); rest();
  // hips: their travel (scaled) and their frame (up the spine, across the hips)
  const hp = jp('Hips'); const want = new V((hp.x - h0.x) * S * HS, oHipStraight + (hp.y - bHip) * S - DROP - (DYN ? DYN[fi] : 0), (hp.z - h0.z) * S * HS); // the hips rise and fall with the actor's, from the soldier's own straight-legged height
  const hw = B.Hips.parent.worldToLocal(want.clone()); B.Hips.position.copy(hw); upd();
  frame2(B.Hips, B.Spine1, d('Hips', 'Spine1'), () => B.LeftUpLeg.getWorldPosition(new V()).sub(B.RightUpLeg.getWorldPosition(new V())).add(B.Hips.getWorldPosition(new V())), d('RightUpLeg', 'LeftUpLeg'));
  swing(B.Spine, B.Spine1, d('LowerBack', 'Spine')); swing(B.Spine1, B.Spine2, d('Spine', 'Spine1'));
  frame2(B.Spine2, B.Neck, d('Spine1', 'Neck'), () => B.LeftArm.getWorldPosition(new V()).sub(B.RightArm.getWorldPosition(new V())).add(B.Spine2.getWorldPosition(new V())), d('RightArm', 'LeftArm'));
  swing(B.Neck, B.Head, d('Neck', 'Neck1')); { const hd = new V(); B.Head.getWorldPosition(hd); }
  if (!DYN) { let need = 0; for (const s of ['Left', 'Right']) { const P0 = B[s + 'UpLeg'].getWorldPosition(new V()), fb = jp(s + 'Foot'), T = new V((fb.x - h0.x) * S * HS, oAnk + (fb.y - bAnk) * S, (fb.z - h0.z) * S * HS);
      const L = (B[s + 'UpLeg'].getWorldPosition(new V()).distanceTo(B[s + 'Leg'].getWorldPosition(new V())) + B[s + 'Leg'].getWorldPosition(new V()).distanceTo(B[s + 'Foot'].getWorldPosition(new V()))) * 0.985, h = Math.hypot(T.x - P0.x, T.z - P0.z), v = P0.y - T.y;
      if (h < L) need = Math.max(need, v - Math.sqrt(L * L - h * h)); } NEED[fi] = Math.max(0, need); } // how far the hips must sink this frame for both feet to reach their marks with the knees still a touch bent
  for (const s of ['Left', 'Right']) { swing(B[s + 'Shoulder'], B[s + 'Arm'], d(s + 'Shoulder', s + 'Arm')); limb(s + 'Arm', s + 'ForeArm', s + 'Hand', armCap(d(s + 'Arm', s + 'ForeArm')), d(s + 'ForeArm', s + 'Hand'));
    swing(B[s + 'Hand'], B[s + 'HandMiddle1'] || B[s + 'HandIndex1'], d(s + 'Hand', s + 'FingerBase'));
    { // legs by IK: the ankle goes exactly where the actor's ankle went (scaled), so a planted foot stays planted; the knee bends toward where the actor's knee pointed
      const P0 = B[s + 'UpLeg'].getWorldPosition(new V()), fb = jp(s + 'Foot'), T = new V((fb.x - h0.x) * S * HS, oAnk + (fb.y - bAnk) * S, (fb.z - h0.z) * S * HS);
      const la = B[s + 'UpLeg'].getWorldPosition(new V()).distanceTo(B[s + 'Leg'].getWorldPosition(new V())), lb = B[s + 'Leg'].getWorldPosition(new V()).distanceTo(B[s + 'Foot'].getWorldPosition(new V()));
      const dv = T.clone().sub(P0); let dd = dv.length(); const dmax = (la + lb) * 0.999; if (dd > dmax) { globalThis.clamps = (globalThis.clamps || 0) + 1; globalThis.over = Math.max(globalThis.over || 0, dd - dmax); dv.setLength(dmax); dd = dmax; } const dn = dv.clone().normalize();
      const kb = d(s + 'UpLeg', s + 'Leg'); const perp = kb.clone().addScaledVector(dn, -kb.dot(dn)); if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1); perp.normalize();
      const x = (la * la - lb * lb + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, la * la - x * x)), knee = P0.clone().addScaledVector(dn, x).addScaledVector(perp, hh);
      limb(s + 'UpLeg', s + 'Leg', s + 'Foot', knee.clone().sub(P0), P0.clone().add(dv).sub(knee)); } swing(B[s + 'Foot'], B[s + 'ToeBase'], d(s + 'Foot', s + 'ToeBase')); }
  const fr = {hp: B.Hips.position.toArray().map(x => +x.toFixed(4)), q: {}}; for (const n of NAMES) fr.q[n] = B[n].quaternion.toArray().map(x => +x.toFixed(5)); frames.push(fr);
}
if (!DYN) { const n = NEED.length, M = NEED.map((_, i) => Math.max(...NEED.slice(Math.max(0, i - 4), i + 5))); DYN = M.map((_, i) => { let a = 0, w = 0; for (let k = -4; k <= 4; k++) { const j = Math.min(n - 1, Math.max(0, i + k)), g = Math.exp(-k * k / 8); a += M[j] * g; w += g; } return a / w; });
  console.log('hip sink: max', Math.max(...DYN).toFixed(3), 'mean', (DYN.reduce((x, y) => x + y, 0) / n).toFixed(3)); } }
// sit the clip on the sand: the soles' lowest point over the clip (its 10th percentile, so a raised foot or a hop doesn't count) goes to the ground
{ const lows = []; for (const fr of frames) { rest(); B.Hips.position.fromArray(fr.hp); for (const [n, q] of Object.entries(fr.q)) B[n].quaternion.fromArray(q); upd();
    const y = Math.min(...['Left', 'Right'].flatMap(s => [B[s + 'ToeBase'].getWorldPosition(new V()).y, B[s + 'Foot'].getWorldPosition(new V()).y - 0.118])); lows.push(y); }
  lows.sort((x, y) => x - y); const floor = lows[Math.floor(lows.length * 0.1)], dy = 0.015 - floor; rest();
  const p0 = B.Hips.parent.worldToLocal(new V(0, 0, 0)), p1 = B.Hips.parent.worldToLocal(new V(0, dy, 0)), dl = p1.sub(p0);
  for (const fr of frames) fr.hp = [fr.hp[0] + dl.x, fr.hp[1] + dl.y, fr.hp[2] + dl.z].map(x => +x.toFixed(4)); console.log('grounded by', dy.toFixed(3)); }
fs.writeFileSync(outF, JSON.stringify({src: inF.split('/').pop(), fps: FPS, scale: +S.toFixed(4), frames}));
console.log('clamps', globalThis.clamps || 0, 'over', (globalThis.over || 0).toFixed(3)); console.log('frames', frames.length, 'scale', S.toFixed(4), 'dur', ((T1 - T0)).toFixed(2));

// A hand-keyed wave on the soldier, layered over the pro-animated UAL idle (breathing, weight): the shoulder lifts, the upper arm
// rises out to the side and a little forward (115 degrees), the forearm stands up with the palm turned to the front, and the hand
// waves from the elbow in three easy beats, the wrist trailing the forearm (overlap). The body leans a touch away to balance and the
// head tips toward the hand. Then the arm settles back down with a small overshoot.
// Usage: node wavekey.mjs idle.json out.json [side Right|Left]
import fs from 'fs'; import * as THREE from 'three'; import { build, aim } from './rig2view.mjs';
const V = THREE.Vector3, Qt = THREE.Quaternion, IDLE = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), outF = process.argv[3], SD = process.argv[4] || 'Right', sg = SD === 'Right' ? 1 : -1;
const R = await build('zane', {}); const B = R.bones, FPS = IDLE.fps, DUR = 2.6, N = Math.round(DUR * FPS);
const wp = o => o.getWorldPosition(new V());
const rotW = (b, ax, ang) => { R.scene.updateMatrixWorld(true); const w = b.getWorldQuaternion(new Qt()), pq = b.parent.getWorldQuaternion(new Qt()); const nw = new Qt().setFromAxisAngle(ax.clone().normalize(), ang).multiply(w); b.quaternion.copy(pq.invert().multiply(nw)); R.scene.updateMatrixWorld(true); };
const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const easeOutBack = x => { if (x <= 0) return 0; if (x >= 1) return 1; const c = 1.35; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
// arm-up amount: up over 0.12..0.5 s (overshooting a hair), held, down over 1.85..2.35 s
const up = t => t < 1.2 ? easeOutBack((t - 0.12) / 0.38) : 1 - ss((t - 1.85) / 0.5);
const FWD = new V(0, 0, -1); // the soldier's forward in his own model space
const dirSide = (a, f) => new V(sg * Math.sin(a) * Math.cos(f), -Math.cos(a), -Math.sin(a) * Math.sin(f));
const palm = () => { R.scene.updateMatrixWorld(true); const n = wp(B[SD + 'HandIndex1']).sub(wp(B[SD + 'HandPinky1'])).cross(wp(B[SD + 'HandMiddle1']).sub(wp(B[SD + 'Hand']))); return n.normalize(); };
// at rest the palm faces his thigh: fix the normal's sign once from that
R.reset(); const restN = palm(), toIn = new V(-sg, 0, 0), PS = restN.dot(toIn) >= 0 ? 1 : -1;
const NAMES = Object.keys(IDLE.frames[0].q).concat(Object.keys(B).filter(n => n.startsWith(SD) && /Hand(Index|Middle|Ring|Pinky|Thumb)/.test(n))); const frames = [];
let FBASE = null; const apply = fr => { R.reset(); if (!FBASE) { FBASE = {}; for (const n of Object.keys(B)) FBASE[n] = B[n].quaternion.clone(); } B.Hips.position.fromArray(fr.hp); for (const n of NAMES) if (fr.q[n]) B[n].quaternion.fromArray(fr.q[n]); R.scene.updateMatrixWorld(true); };
for (let f = 0; f <= N; f++) { const t = f / FPS, fr = IDLE.frames[f % IDLE.frames.length]; apply(fr); const base = {}; for (const n of NAMES) base[n] = B[n].quaternion.clone();
  const k = Math.max(0, up(t)); if (k <= 0) { const q0 = JSON.parse(JSON.stringify(fr.q)); for (const n of NAMES) if (!q0[n]) q0[n] = FBASE[n].toArray().map(x => +x.toFixed(5)); frames.push({hp: fr.hp, q: q0}); continue; }
  // the waving pose on top of this idle frame
  const w = t < 0.5 ? 0 : t < 1.85 ? Math.min(1, (t - 0.5) / 0.15) * (1 - ss((t - 1.6) / 0.25)) : 0; // wave strength (fades in after the arm arrives, out before it drops)
  const ph = (t - 0.5) * 2.3 * 2 * Math.PI, sw = Math.sin(ph) * 26 * w, swH = Math.sin(ph - 0.9) * 16 * w; // forearm swing (deg) and the wrist trailing it
  // balance: chest leans away from the hand, head tips toward it
  rotW(B.Spine1, FWD, sg * 3 * Math.PI / 180); rotW(B.Neck, FWD, -sg * 5 * Math.PI / 180);
  { const S = B[SD + 'Shoulder'], d = wp(B[SD + 'Arm']).sub(wp(S)), ax = new V().crossVectors(d, new V(0, 1, 0)).normalize(); aim(R, SD + 'Shoulder', SD + 'Arm', d.applyAxisAngle(ax, -14 * Math.PI / 180)); }
  aim(R, SD + 'Arm', SD + 'ForeArm', dirSide(115 * Math.PI / 180 + sw * 0.08 * Math.PI / 180, 20 * Math.PI / 180));
  const fa = new V(-sg * 0.18, 1, -0.12).normalize().applyAxisAngle(FWD, -sg * sw * Math.PI / 180); aim(R, SD + 'ForeArm', SD + 'Hand', fa);
  aim(R, SD + 'Hand', SD + 'HandMiddle1', fa.clone().applyAxisAngle(FWD, -sg * swH * Math.PI / 180));
  // turn the forearm about its own length so the palm faces front
  { R.scene.updateMatrixWorld(true); const ax = wp(B[SD + 'Hand']).sub(wp(B[SD + 'ForeArm'])).normalize(), n = palm().multiplyScalar(PS), tgt = FWD.clone().addScaledVector(ax, -FWD.dot(ax)).normalize(), nn = n.clone().addScaledVector(ax, -n.dot(ax)).normalize();
    const ang = Math.atan2(new V().crossVectors(nn, tgt).dot(ax), nn.dot(tgt)); rotW(B[SD + 'ForeArm'], ax, ang); }
  // open hand: each finger straightened out along the palm, the thumb eased out from it
  { R.scene.updateMatrixWorld(true); const pd = wp(B[SD + 'HandMiddle1']).sub(wp(B[SD + 'Hand'])).normalize();
    for (const fg of ['Index', 'Middle', 'Ring', 'Pinky']) for (const [a2, b2] of [[1, 2], [2, 3]]) if (B[SD + 'Hand' + fg + a2] && B[SD + 'Hand' + fg + b2]) aim(R, SD + 'Hand' + fg + a2, SD + 'Hand' + fg + b2, pd);
    if (B[SD + 'HandThumb1'] && B[SD + 'HandThumb2']) { const td = wp(B[SD + 'HandThumb2']).sub(wp(B[SD + 'HandThumb1'])).normalize().lerp(pd, 0.35).normalize(); aim(R, SD + 'HandThumb1', SD + 'HandThumb2', td); } }
  const q = {}; for (const n of NAMES) q[n] = (base[n] || FBASE[n]).clone().slerp(B[n].quaternion, Math.min(1, k)).toArray().map(x => +x.toFixed(5)); // past 1 (overshoot) holds the pose
  if (k > 1) for (const n of [SD + 'Arm']) q[n] = base[n].clone().slerp(B[n].quaternion, k).toArray().map(x => +x.toFixed(5));
  frames.push({hp: fr.hp, q}); }
fs.writeFileSync(outF, JSON.stringify({src: 'hand-keyed wave over UAL idle', fps: FPS, frames}));
console.log('wave frames', frames.length);

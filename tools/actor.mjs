import fs from 'fs';
import * as THREE from 'three';
import { load } from './load.mjs';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const W = '/home/user/studio/web/';
export const SRC = () => fs.readFileSync(W + 'film_s2.html', 'utf8');
export async function makeActor(name = 'pip', WELD_SP = 0.5, WELD_Y = 0.92) {
  const sol = await load(W + 'Soldier.glb'); const clips = Object.fromEntries(sol.animations.map(a => [a.name, a]));
  for (const c of Object.values(clips)) c.tracks = c.tracks.filter(t => !/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(t.name));
  const src = await load(W + 'chars/s2_' + name + '.glb');
  const root = new THREE.Group(), body = SkeletonUtils.clone(src.scene); root.add(body);
  let mesh;
  body.traverse(o => { if (!o.isMesh) return; mesh = o; o.geometry = toCreasedNormals(o.geometry, 40 * Math.PI / 180); const g = o.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, isArm = o.skeleton.bones.map(b => /Arm|Hand/.test(b.name)), aw = new Float32Array(P.count); let ymax = 0;
    if (process.env.REW) { const buf = fs.readFileSync('/home/user/studio/web/chars/s2_' + name + '_w.bin'); for (let v = 0; v < P.count; v++) for (let k = 0; k < 4; k++) { si.setComponent(v, k, buf.readUInt16LE(v*24 + k*2)); sw.setComponent(v, k, buf.readFloatLE(v*24 + 8 + k*4)); } }
    for (let v = 0; v < P.count; v++) { ymax = Math.max(ymax, P.getY(v)); for (let k = 0; k < 4; k++) if (isArm[si.getComponent(v, k)]) aw[v] += sw.getComponent(v, k); }
    if (process.env.RIGID) { // armour plates move as rigid pieces: a vertex shared between the chest, an upper arm and a forearm goes wholly to whichever holds most of it
      const grp = o.skeleton.bones.map(b => /Spine|Hips|Neck/.test(b.name) ? 1 : /UpLeg$/.test(b.name) ? (/Left/.test(b.name) ? 6 : 7) : /(Left|Right)ForeArm$/.test(b.name) ? (/Left/.test(b.name) ? 4 : 5) : /(Left|Right)Arm$/.test(b.name) || (process.env.RIGID2 && /(Left|Right)Shoulder$/.test(b.name)) ? (/Left/.test(b.name) ? 2 : 3) : 0); let nb = 0;
      for (let v = 0; v < P.count; v++) { const tot = {}, best = {}; for (let k = 0; k < 4; k++) { const b = si.getComponent(v, k), w = sw.getComponent(v, k), gg = grp[b]; if (!gg || w <= 0) continue; tot[gg] = (tot[gg] || 0) + w; if (!best[gg] || w > best[gg][1]) best[gg] = [b, w]; }
        const gs = Object.keys(tot); if (gs.length < 2 || !gs.some(x => x >= 2 && x <= 5)) continue; /* only where an arm is involved */ nb++; const win = gs.reduce((x, y) => tot[x] >= tot[y] ? x : y), to = best[win][0]; let mv = 0;
        for (let k = 0; k < 4; k++) { const gg = grp[si.getComponent(v, k)]; if (gg && String(gg) !== win) { mv += sw.getComponent(v, k); sw.setComponent(v, k, 0); } }
        for (let k = 0; k < 4; k++) if (si.getComponent(v, k) === to) { sw.setComponent(v, k, sw.getComponent(v, k) + mv); break; } }
      { // then each arm vertex goes to the segment it actually sits on (the generated rig weighted parts of the upper arm to the forearm, so they swung out as a fan whenever the elbow bent)
        const bp = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), idx = n => o.skeleton.bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n), v3 = new THREE.Vector3();
        const segD = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
        let nr = 0; for (const sd of ['Left', 'Right']) { const iA = idx(sd + 'Arm'), iF = idx(sd + 'ForeArm'), iH = idx(sd + 'Hand'); if (iA < 0 || iF < 0 || iH < 0) continue;
          for (let v = 0; v < P.count; v++) { let wa = 0, wf = 0, ka = -1, kf = -1; for (let k = 0; k < 4; k++) { const b = si.getComponent(v, k); if (b === iA) { wa += sw.getComponent(v, k); ka = k; } if (b === iF) { wf += sw.getComponent(v, k); kf = k; } }
            if (wa + wf < 0.01) continue; v3.set(P.getX(v), P.getY(v), P.getZ(v)).applyMatrix4(o.bindMatrix); const toF = segD(v3, bp[iF], bp[iH]) < segD(v3, bp[iA], bp[iF]); const tot = wa + wf;
            if (toF) { if (kf >= 0) { sw.setComponent(v, kf, tot); if (ka >= 0) sw.setComponent(v, ka, 0); } else { si.setComponent(v, ka, iF); sw.setComponent(v, ka, tot); } }
            else { if (ka >= 0) { sw.setComponent(v, ka, tot); if (kf >= 0) sw.setComponent(v, kf, 0); } else { si.setComponent(v, kf, iA); sw.setComponent(v, kf, tot); } }
            nr++; } }
        console.error('arm vertices by segment', nr); }
      { // a face that ties an arm to a leg, or an arm to the lower chest, tears into a long sliver once the arm moves: the whole face follows the part most of it belongs to
        const low = o.skeleton.bones.map(b => /(Spine|Spine1|Hips)$/.test(b.name)), dom = v => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (sw.getComponent(v, k) > w) { w = sw.getComponent(v, k); b = si.getComponent(v, k); } return b; }; let nf = 0;
        if (!g.index) for (let t = 0; t + 2 < P.count; t += 3) { const d = [t, t + 1, t + 2].map(dom), gr = d.map(b => grp[b]), arm = gr.map(x => x >= 2 && x <= 5);
          if (!arm.some(x => x) || arm.every(x => x)) continue; if (!process.env.RIGID2 && !gr.some((x, i) => x >= 6 || (x === 1 && low[d[i]]))) continue;
          const na = arm.filter(x => x).length, keep = [0, 1, 2].find(i => na >= 2 ? arm[i] : !arm[i]);
          for (let i = 0; i < 3; i++) if (i !== keep) for (let k = 0; k < 4; k++) { si.setComponent(t + i, k, si.getComponent(t + keep, k)); sw.setComponent(t + i, k, sw.getComponent(t + keep, k)); } nf++; }
        console.error('torn faces held together', nf); }
      if (process.env.LEGRIGID) { // a plate hanging off the belt over the thigh (two corners wholly on the thigh, one shared with the waist) tears into a sheet when the hip folds right up, as in a roll: the whole face follows the thigh
        let nl = 0; const pure = (v, b) => { for (let k = 0; k < 4; k++) if (si.getComponent(v, k) === b && sw.getComponent(v, k) > 0.97) return true; return false; };
        if (!g.index) for (let t = 0; t + 2 < P.count; t += 3) for (const lb of o.skeleton.bones.map((b, i) => /UpLeg$/.test(b.name) ? i : -1).filter(i => i >= 0)) {
          const pv = [0, 1, 2].filter(i => pure(t + i, lb)); if (pv.length !== 2) continue; const odd = [0, 1, 2].find(i => !pv.includes(i)); let hasTrunk = false; for (let k = 0; k < 4; k++) if (grp[si.getComponent(t + odd, k)] === 1 && sw.getComponent(t + odd, k) > 0.2) hasTrunk = true; if (!hasTrunk) continue;
          for (let k = 0; k < 4; k++) { si.setComponent(t + odd, k, si.getComponent(t + pv[0], k)); sw.setComponent(t + odd, k, sw.getComponent(t + pv[0], k)); } nl++; }
        console.error('thigh plates held together', nl);
        { // a face that runs from a point wholly on the thigh to a point wholly on the trunk (the generated rig put a few waist points on the thigh) becomes a sheet when the hip folds: above the hip joint it follows the trunk, below it the thigh
          const bpos = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), dom = v => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (sw.getComponent(v, k) > w) { w = sw.getComponent(v, k); b = si.getComponent(v, k); } return [b, w]; }, v3 = new THREE.Vector3(); let nw = 0;
          if (!g.index) for (let t = 0; t + 2 < P.count; t += 3) { const d = [0, 1, 2].map(i => dom(t + i)), leg = d.map(([b, w]) => /UpLeg$/.test(o.skeleton.bones[b].name) && w > 0.97), trunk = d.map(([b, w]) => grp[b] === 1 && w > 0.97);
            if (!leg.some(x => x) || !trunk.some(x => x)) continue; const lb = d[leg.indexOf(true)][0]; let cy = 0; for (let i = 0; i < 3; i++) { v3.set(P.getX(t + i), P.getY(t + i), P.getZ(t + i)).applyMatrix4(o.bindMatrix); cy += v3.y / 3; }
            const src = cy > bpos[lb].y ? trunk.indexOf(true) : leg.indexOf(true); for (let i = 0; i < 3; i++) if (i !== src) for (let k = 0; k < 4; k++) { si.setComponent(t + i, k, si.getComponent(t + src, k)); sw.setComponent(t + i, k, sw.getComponent(t + src, k)); } nw++; }
          console.error('waist faces held together', nw); } }

      if (process.env.PAD) { // shoulder pads: every pad vertex shares one blend, half the collarbone and half the upper arm, so the pad turns as one solid piece by half the arm's swing (as a real pad hanging off the shoulder) and never tears
        const bp = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), idx = n => o.skeleton.bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n), v3 = new THREE.Vector3(); let np = 0; const R = +(process.env.PADR || 0.2), F = +(process.env.PADF || 0.5);
        for (const sd of ['Left', 'Right']) { const iS = idx(sd + 'Shoulder'), iA = idx(sd + 'Arm'), iF = idx(sd + 'ForeArm'); if (iS < 0 || iA < 0) continue; const h = bp[iA], ax = bp[iF].clone().sub(h).normalize();
          for (let v = 0; v < P.count; v++) { let w = 0; for (let k = 0; k < 4; k++) { const b = si.getComponent(v, k); if (b === iS || b === iA) w += sw.getComponent(v, k); } if (w < 0.5) continue;
            v3.set(P.getX(v), P.getY(v), P.getZ(v)).applyMatrix4(o.bindMatrix); const d = v3.clone().sub(h), along = d.dot(ax); if (d.length() > R || along > R * 0.75) continue;
            si.setXYZW(v, iS, iA, 0, 0); sw.setXYZW(v, 1 - F, F, 0, 0); np++; } }
        console.error('pad vertices', np); }
      console.error('rigid arms: vertices', nb); }
        if (process.env.ARMBITS) { // ?armbits=1: the generated rig hung a strip of the inner forearm (beside the waist in the modelled pose) on the thigh bone, so when the arm moved it stayed behind as a loose gold shard by his elbow. Height band by height band, any thigh-held point lying beyond a clear gap outside the waist goes to the forearm or hand it sits on
          const bpos = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), bi = n => o.skeleton.bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n), v3 = new THREE.Vector3(), n = P.count, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), db = new Int32Array(n);
          const segD = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
          for (let v = 0; v < n; v++) { v3.set(P.getX(v), P.getY(v), P.getZ(v)).applyMatrix4(o.bindMatrix); X[v] = v3.x; Y[v] = v3.y; Z[v] = v3.z; let b = 0, w = -1; for (let k = 0; k < 4; k++) if (sw.getComponent(v, k) > w) { w = sw.getComponent(v, k); b = si.getComponent(v, k); } db[v] = b; }
          const armish = o.skeleton.bones.map(b => /(Arm|Hand|Shoulder)/.test(b.name)); let moved = 0;
          for (const [sd, sg] of [['Right', 1], ['Left', -1]]) { const iL = bi(sd + 'UpLeg'), iF = bi(sd + 'ForeArm'), iH = bi(sd + 'Hand'); if (iL < 0 || iF < 0 || iH < 0) continue; const tip = bpos[iH].clone().addScaledVector(bpos[iH].clone().sub(bpos[iF]), 0.4);
            for (let lo = bpos[iH].y - 0.08; lo < bpos[iF].y; lo += 0.04) { const h = new Int32Array(35); for (let v = 0; v < n; v++) { const x = sg * X[v]; if (Y[v] < lo || Y[v] >= lo + 0.04 || x <= 0.05 || armish[db[v]]) continue; const i = Math.floor((x - 0.05) / 0.01); if (i < 35) h[i]++; }
              let gap = -1; for (let i = 7; i < 33; i++) { let rest = 0; for (let j = i + 2; j < 35; j++) rest += h[j]; if (!h[i] && !h[i + 1] && rest) { gap = 0.05 + i * 0.01; break; } } if (gap < 0) continue;
              for (let v = 0; v < n; v++) { if (Y[v] < lo || Y[v] >= lo + 0.04 || sg * X[v] <= gap || db[v] !== iL) continue; v3.set(X[v], Y[v], Z[v]); const to = segD(v3, bpos[iF], bpos[iH]) <= segD(v3, bpos[iH], tip) ? iF : iH;
                si.setXYZW(v, to, 0, 0, 0); sw.setXYZW(v, 1, 0, 0, 0); moved++; } } }
          console.error('armbits', name, moved); }
        if (process.env.HIPFIX) { // ?hipfix=1: the generated rig hung the side and back of the waist armour, up to 18 cm above the hip joint, on the thigh bone, so a step or a shift of weight swung a plate out from his side (Zane's loose gold shard by his elbow). Above the joint the thigh's hold fades to the hips: none 2 cm above it, all of it 8 cm above (a smooth fade, by height, so no seam opens)
          const bpos = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), hip = o.skeleton.bones.findIndex(b => /Hips$/.test(b.name)), legs = o.skeleton.bones.map((b, i) => /UpLeg$/.test(b.name) ? i : -1).filter(i => i >= 0), v3 = new THREE.Vector3();
          if (hip >= 0) for (let v = 0; v < P.count; v++) { v3.set(P.getX(v), P.getY(v), P.getZ(v)).applyMatrix4(o.bindMatrix);
            for (let k = 0; k < 4; k++) { const b = si.getComponent(v, k), w = sw.getComponent(v, k); if (!legs.includes(b) || w <= 0) continue; const f = Math.min(1, Math.max(0, (v3.y - bpos[b].y - 0.02) / 0.06)); if (!f) continue;
              let kh = -1; for (let j = 0; j < 4; j++) if (si.getComponent(v, j) === hip) kh = j;
              if (kh < 0 && f === 1) { si.setComponent(v, k, hip); continue; }
              if (kh < 0) for (let j = 0; j < 4; j++) if (j !== k && sw.getComponent(v, j) <= 0) { kh = j; si.setComponent(v, j, hip); break; }
              if (kh < 0) { let jm = -1; for (let j = 0; j < 4; j++) if (j !== k && (jm < 0 || sw.getComponent(v, j) < sw.getComponent(v, jm))) jm = j; sw.setComponent(v, k, sw.getComponent(v, k) + sw.getComponent(v, jm)); sw.setComponent(v, jm, 0); si.setComponent(v, jm, hip); kh = jm; }
              const mv = f * sw.getComponent(v, k); sw.setComponent(v, k, sw.getComponent(v, k) - mv); sw.setComponent(v, kh, sw.getComponent(v, kh) + mv); } } }
    if (process.env.FIN) { // the fins: strips of body armour left hanging in the gap under each arm, where the generated mesh had welded the arm to the chest. In the bind pose they sit pressed against the arm's inner side; any body face whose corners all lie that close to the arm is collapsed away
      const R = +process.env.FIN, isTrunk = o.skeleton.bones.map(b => /(Spine|Hips)/.test(b.name)), armB = o.skeleton.bones.map(b => /(Arm|ForeArm|Hand)$/.test(b.name) || /Hand/.test(b.name)), v3 = new THREE.Vector3(), n = P.count, X = new Float32Array(n * 3), dm = new Int32Array(n);
      for (let v = 0; v < n; v++) { v3.set(P.getX(v), P.getY(v), P.getZ(v)).applyMatrix4(o.bindMatrix); X[v * 3] = v3.x; X[v * 3 + 1] = v3.y; X[v * 3 + 2] = v3.z; let b = 0, w = -1; for (let k = 0; k < 4; k++) if (sw.getComponent(v, k) > w) { w = sw.getComponent(v, k); b = si.getComponent(v, k); } dm[v] = b; }
      const cell = R, key = (x, y, z) => Math.floor(x / cell) + ',' + Math.floor(y / cell) + ',' + Math.floor(z / cell), H = new Map(); for (let v = 0; v < n; v++) if (armB[dm[v]]) { const k = key(X[v * 3], X[v * 3 + 1], X[v * 3 + 2]); (H.get(k) || H.set(k, []).get(k)).push(v); }
      const near = v => { const x = X[v * 3], y = X[v * 3 + 1], z = X[v * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const L = H.get((cx + i) + ',' + (cy + j) + ',' + (cz + k)); if (L) for (const u of L) if (Math.hypot(X[u * 3] - x, X[u * 3 + 1] - y, X[u * 3 + 2] - z) < R) return true; } return false; };
      let nf = 0; if (!g.index) for (let t = 0; t + 2 < n; t += 3) { if (!isTrunk[dm[t]] && !isTrunk[dm[t + 1]] && !isTrunk[dm[t + 2]]) continue; if ([t, t + 1, t + 2].some(v => armB[dm[v]])) continue; if (!near(t) || !near(t + 1) || !near(t + 2)) continue;
        for (const v of [t + 1, t + 2]) { P.setXYZ(v, P.getX(t), P.getY(t), P.getZ(t)); for (let k = 0; k < 4; k++) { si.setComponent(v, k, si.getComponent(t, k)); sw.setComponent(v, k, sw.getComponent(t, k)); } } nf++; }
      console.error('fins removed', nf); }
    if (process.env.STRAY) { // strays: points the rig hung on an arm though they sit on the chest (nearer the spine than the arm's own bones), which swung out as a dark fin whenever the arm moved: they go back to the spine bone they sit on
      const K = +process.env.STRAY, bp = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), bi = n => o.skeleton.bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n), v3 = new THREE.Vector3(), n = P.count;
      const segD = (p, A, B) => { const ab = B.clone().sub(A), t = Math.max(0, Math.min(1, p.clone().sub(A).dot(ab) / ab.lengthSq())); return p.distanceTo(A.clone().addScaledVector(ab, t)); };
      const TS = [['Hips', 'Spine'], ['Spine', 'Spine1'], ['Spine1', 'Spine2'], ['Spine2', 'Neck']].map(([x, y]) => [bi(x), bp[bi(x)], bp[bi(y)]]), AS = ['Left', 'Right'].flatMap(sd => [[sd + 'Arm', sd + 'ForeArm'], [sd + 'ForeArm', sd + 'Hand'], [sd + 'Hand', sd + 'HandMiddle1']]).map(([x, y]) => [bp[bi(x)], bp[bi(y)]]);
      const isArm = o.skeleton.bones.map(b => /(Arm|Hand)/.test(b.name)); let ns = 0;
      for (let v = 0; v < n; v++) { let wa = 0; for (let k = 0; k < 4; k++) if (isArm[si.getComponent(v, k)]) wa += sw.getComponent(v, k); if (wa < 0.5) continue; v3.set(P.getX(v), P.getY(v), P.getZ(v)).applyMatrix4(o.bindMatrix);
        let bt = null, dt = 1e9; for (const [b, A, B] of TS) { const d = segD(v3, A, B); if (d < dt) { dt = d; bt = b; } } const da = Math.min(...AS.filter(s => s[1]).map(s => segD(v3, ...s))); if (dt >= da * K) continue;
        si.setXYZW(v, bt, 0, 0, 0); sw.setXYZW(v, 1, 0, 0, 0); ns++; }
      console.error('strays back on the body', ns); }
    if (process.env.FIN2) { // fins: body-armour faces left reaching out toward an arm (webbing from the generated mesh's welded armpit). Any face on the body whose corners all sit nearer an arm's bone than the spine's is cut away
      const K = +process.env.FIN2, bp = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), bi = n => o.skeleton.bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n), v3 = new THREE.Vector3(), n = P.count;
      const segD = (p, A, B) => { const ab = B.clone().sub(A), t = Math.max(0, Math.min(1, p.clone().sub(A).dot(ab) / ab.lengthSq())); return p.distanceTo(A.clone().addScaledVector(ab, t)); };
      const trunkSegs = [['Hips', 'Spine'], ['Spine', 'Spine1'], ['Spine1', 'Spine2'], ['Spine2', 'Neck']].map(([x, y]) => [bp[bi(x)], bp[bi(y)]]), armSegs = ['Left', 'Right'].flatMap(sd => [[sd + 'Arm', sd + 'ForeArm'], [sd + 'ForeArm', sd + 'Hand']]).map(([x, y]) => [bp[bi(x)], bp[bi(y)]]);
      const isTrunk = o.skeleton.bones.map(b => /(Spine|Hips)/.test(b.name)), dm = v => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (sw.getComponent(v, k) > w) { w = sw.getComponent(v, k); b = si.getComponent(v, k); } return b; };
      const armish = v => { v3.set(P.getX(v), P.getY(v), P.getZ(v)).applyMatrix4(o.bindMatrix); const dt = Math.min(...trunkSegs.map(s => segD(v3, ...s))), da = Math.min(...armSegs.map(s => segD(v3, ...s))); return da < dt * K; };
      let nf = 0; if (!g.index) for (let t = 0; t + 2 < n; t += 3) { if (![t, t + 1, t + 2].every(v => isTrunk[dm(v)])) continue; if (![t, t + 1, t + 2].every(armish)) continue;
        for (const v of [t + 1, t + 2]) { P.setXYZ(v, P.getX(t), P.getY(t), P.getZ(t)); for (let k = 0; k < 4; k++) { si.setComponent(v, k, si.getComponent(t, k)); sw.setComponent(v, k, sw.getComponent(t, k)); } } nf++; }
      console.error('fins cut', nf); }
    if (process.env.SLIV) { // slivers: long needle-thin faces the generated mesh left sticking out of the armour (a fin under Pip's arm); they carry no surface, so they are cut away
      const [L0, ASP] = process.env.SLIV.split(',').map(Number), v3 = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3(); let nc = 0;
      if (!g.index) for (let t = 0; t + 2 < P.count; t += 3) { v3.fromBufferAttribute(P, t).applyMatrix4(o.bindMatrix); q.fromBufferAttribute(P, t + 1).applyMatrix4(o.bindMatrix); r.fromBufferAttribute(P, t + 2).applyMatrix4(o.bindMatrix);
        const e = [v3.distanceTo(q), q.distanceTo(r), r.distanceTo(v3)], L = Math.max(...e), area = q.clone().sub(v3).cross(r.clone().sub(v3)).length() / 2; if (L < L0 || 2 * area / L > L / ASP) continue;
        for (const v of [t + 1, t + 2]) { P.setXYZ(v, P.getX(t), P.getY(t), P.getZ(t)); for (let k = 0; k < 4; k++) { si.setComponent(v, k, si.getComponent(t, k)); sw.setComponent(v, k, sw.getComponent(t, k)); } } nc++; }
      console.error('slivers cut', nc); }
    if (process.env.FIX) { const F = JSON.parse(fs.readFileSync(process.env.FIX, 'utf8')); for (const [tri, c] of F.tris) { const t = tri * 3; for (let i = 0; i < 3; i++) if (i !== c) for (let k = 0; k < 4; k++) { si.setComponent(t + i, k, si.getComponent(t + c, k)); sw.setComponent(t + i, k, sw.getComponent(t + c, k)); } } console.error('shard fix', F.tris.length); } // every triangle that stretched into a shard in any motion moves as one piece
    { const NOFAN = !!process.env.NOFAN;
        if (NOFAN && !g.index) { const key = new Map(), id = new Int32Array(P.count); let nu = 0; for (let v = 0; v < P.count; v++) { const k = Math.round(P.getX(v) * 2e4) + ',' + Math.round(P.getY(v) * 2e4) + ',' + Math.round(P.getZ(v) * 2e4); let u = key.get(k); if (u === undefined) { u = nu++; key.set(k, u); } id[v] = u; }
          const val = new Int32Array(nu); for (let v = 0; v < P.count; v++) val[id[v]]++; const nk = o.skeleton.bones.findIndex(b => /Neck$/.test(b.name)), np = new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[nk].clone().invert()), v3 = new THREE.Vector3(); let nf = 0;
          for (let t = 0; t + 2 < P.count; t += 3) { let hub = -1; for (let i = 0; i < 3; i++) { if (val[id[t + i]] < 40) continue; v3.set(P.getX(t + i), P.getY(t + i), P.getZ(t + i)).applyMatrix4(o.bindMatrix); if (v3.distanceTo(np) < 0.1) hub = t + i; } if (hub < 0) continue;
            for (let i = 0; i < 3; i++) P.setXYZ(t + i, P.getX(hub), P.getY(hub), P.getZ(hub)); nf++; }
          console.log('nofan', name, nf); } }
    { const WSMOOTH = +(process.env.WSMOOTH || 0);
        if (WSMOOTH && !g.index) { // ?wsmooth=N: each point's bone weights become a blend with its neighbours', N rounds (points at the same place count as one). The helmet stays wholly on the head.
          const key = new Map(), id = new Int32Array(P.count); let nu = 0; for (let v = 0; v < P.count; v++) { const k = Math.round(P.getX(v) * 2e4) + ',' + Math.round(P.getY(v) * 2e4) + ',' + Math.round(P.getZ(v) * 2e4); let u = key.get(k); if (u === undefined) { u = nu++; key.set(k, u); } id[v] = u; }
          const NB = o.skeleton.bones.length, W = new Float32Array(nu * NB), nb = Array.from({length: nu}, () => new Set()), hb = o.skeleton.bones.findIndex(b => /Head$/.test(b.name)), lock = new Uint8Array(nu);
          for (let v = 0; v < P.count; v++) { const u = id[v]; for (let k = 0; k < 4; k++) W[u * NB + si.getComponent(v, k)] = Math.max(W[u * NB + si.getComponent(v, k)], sw.getComponent(v, k)); if (hb >= 0 && si.getComponent(v, 0) === hb && sw.getComponent(v, 0) > 0.99) lock[u] = 1; }
          for (let t = 0; t + 2 < P.count; t += 3) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== j && id[t + i] !== id[t + j]) nb[id[t + i]].add(id[t + j]);
          let A = W, B = new Float32Array(W.length);
          for (let r = 0; r < WSMOOTH; r++) { for (let u = 0; u < nu; u++) { const o0 = u * NB; if (lock[u] || !nb[u].size) { for (let b = 0; b < NB; b++) B[o0 + b] = A[o0 + b]; continue; } const f = 0.5 / nb[u].size;
              for (let b = 0; b < NB; b++) B[o0 + b] = 0.5 * A[o0 + b]; for (const w of nb[u]) { const o1 = w * NB; for (let b = 0; b < NB; b++) B[o0 + b] += f * A[o1 + b]; } } [A, B] = [B, A]; }
          for (let v = 0; v < P.count; v++) { const o0 = id[v] * NB, top = []; for (let b = 0; b < NB; b++) if (A[o0 + b] > 1e-4) top.push([A[o0 + b], b]); top.sort((x, y) => y[0] - x[0]); top.length = Math.min(4, top.length); const s = top.reduce((a, x) => a + x[0], 0) || 1;
            for (let k = 0; k < 4; k++) { si.setComponent(v, k, top[k] ? top[k][1] : 0); sw.setComponent(v, k, top[k] ? top[k][0] / s : 0); } }
           } }
    if (process.env.PLATES) { // rebuilt soldier: an inset dark undersuit (the old smooth skin) is kept aside, then every armour face rides one bone
      const buf0 = fs.readFileSync('/home/user/studio/web/chars/s2_' + name + '_plates.bin'), bpz = o.skeleton.boneInverses.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())), bns = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, ''));
      const capB = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'];
      const caps = []; const vv = new THREE.Vector3();
      for (const cb of capB) { const i = bns.indexOf(cb); if (i < 0) continue; const ch = o.skeleton.bones[i].children.find(c => c.isBone && !/Shoulder|Neck|Head/.test(c.name.replace(/^mixamorig:?/, '')) || (c.isBone && /Spine|Neck|Head/.test(cb))); const j = ch ? o.skeleton.bones.indexOf(ch) : -1; if (j < 0) continue;
        const A0 = bpz[i], B0 = bpz[j], ab = B0.clone().sub(A0), ds = []; for (let v = 0; v < P.count; v++) { if (buf0.readUInt16LE(v * 2) !== i) continue; vv.fromBufferAttribute(P, v).applyMatrix4(o.bindMatrix); const t = Math.max(0, Math.min(1, vv.clone().sub(A0).dot(ab) / ab.lengthSq())); ds.push(vv.distanceTo(A0.clone().addScaledVector(ab, t))); }
        ds.sort((x, y) => x - y); const r = ds.length ? ds[Math.floor(ds.length * 0.03)] * 0.85 : 0.05; caps.push([i, A0, B0, Math.max(0.03, r)]); }
      const geos = []; for (const [i, A0, B0, r] of caps) { const L = A0.distanceTo(B0); const cg = new THREE.CapsuleGeometry(r, L, 6, 14); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B0.clone().sub(A0).normalize());
        cg.applyQuaternion(q); cg.translate(...A0.clone().add(B0).multiplyScalar(0.5).toArray()); cg.applyMatrix4(o.bindMatrix.clone().invert()); const nv = cg.attributes.position.count;
        cg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(nv * 4).map((_, k) => k % 4 ? 0 : i), 4)); cg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(nv * 4).map((_, k) => k % 4 ? 0 : 1), 4)); geos.push(cg.index ? cg.toNonIndexed() : cg); }
      const tot = geos.reduce((s, x) => s + x.attributes.position.count, 0), ug = new THREE.BufferGeometry(); for (const [att, sz] of [['position', 3], ['skinIndex', 4], ['skinWeight', 4]]) { const T = att === 'skinIndex' ? Uint16Array : Float32Array, arr = new T(tot * sz); let off = 0; for (const x of geos) { arr.set(x.attributes[att].array, off); off += x.attributes[att].array.length; } ug.setAttribute(att, new THREE.BufferAttribute(arr, sz)); }
      globalThis.UNDERG = ug; console.log('undersuit capsules', caps.map(c => o.skeleton.bones[c[0]].name.replace(/^mixamorig:?/, '') + ':' + c[3].toFixed(3)).join(' '));
      const buf = fs.readFileSync('/home/user/studio/web/chars/s2_' + name + '_plates.bin'); for (let v = 0; v < P.count; v++) { const b = buf.readUInt16LE(v * 2); if (b === 0xffff) continue; si.setXYZW(v, b, 0, 0, 0); sw.setXYZW(v, 1, 0, 0, 0); } }
    if (process.env.REAW) for (let v = 0; v < P.count; v++) { aw[v] = 0; for (let k = 0; k < 4; k++) if (isArm[si.getComponent(v, k)]) aw[v] += sw.getComponent(v, k); } // the arm share after every fix above, so faces that the fixes tied to an arm are seen by the weld
    if (!g.index) for (let t = 0; t + 2 < P.count; t += 3) { const a = [aw[t], aw[t + 1], aw[t + 2]]; if (Math.max(...a) - Math.min(...a) > WELD_SP && (P.getY(t) + P.getY(t + 1) + P.getY(t + 2)) / 3 < WELD_Y * ymax)
      for (const v of [t + 1, t + 2]) { P.setXYZ(v, P.getX(t), P.getY(t), P.getZ(t)); for (let k = 0; k < 4; k++) { si.setComponent(v, k, si.getComponent(t, k)); sw.setComponent(v, k, sw.getComponent(t, k)); } } }
  });
  const mixer = new THREE.AnimationMixer(body); const idle = mixer.clipAction(clips.Idle); idle.play(); const walk = mixer.clipAction(clips.Walk); walk.play();
  const bones = {}; body.traverse(o => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  let umesh = null; if (globalThis.UNDERG) { umesh = new THREE.SkinnedMesh(globalThis.UNDERG, mesh.material); mesh.parent.add(umesh); umesh.position.copy(mesh.position); umesh.quaternion.copy(mesh.quaternion); umesh.scale.copy(mesh.scale); umesh.updateMatrixWorld(true); umesh.bind(mesh.skeleton, mesh.bindMatrix); globalThis.UNDERG = null; }
  const a = {name, fresh: true, root, body, mixer, idle, walk, bones, mesh, umesh, phase: 1.37, clips};
  const hipYaw = () => { body.updateMatrixWorld(true); const l = bones.LeftUpLeg.getWorldPosition(new THREE.Vector3()), r = bones.RightUpLeg.getWorldPosition(new THREE.Vector3()); return Math.atan2(r.z - l.z, r.x - l.x); };
  idle.setEffectiveWeight(1); walk.setEffectiveWeight(0); mixer.setTime(0); idle.stop(); walk.stop(); const rest = hipYaw(); idle.play(); walk.play(); idle.setEffectiveWeight(1); walk.setEffectiveWeight(0);
  let sx = 0, sy = 0; for (let t = 0; t < clips.Idle.duration; t += clips.Idle.duration / 24) { mixer.setTime(t); const d = hipYaw() - rest; sx += Math.cos(d); sy += Math.sin(d); }
  a.IDLE_TURN = Math.atan2(sy, sx);
  return a;
}
export function skinned(a, step = 1, which = 'mesh') { // world positions of every vertex
  a.root.updateMatrixWorld(true); const m = a[which], n = m.geometry.attributes.position.count, out = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i += step) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
  return out;
}
// dark undersuit inside the chest shell: ellipsoids riding the spine bones, so a gap in the armour shows cloth, not daylight
export const UNDER = [['Spine2', [0.0, 1.385, 0.0], [0.17, 0.115, 0.15]], ['Spine1', [0.01, 1.27, 0.0], [0.17, 0.12, 0.16]]];
export function under(a, defs = UNDER) {
  const o = a.mesh, bones = o.skeleton.bones, pos = [], tris = []; a.root.updateMatrixWorld(true);
  const sph = new THREE.SphereGeometry(1, 20, 14).toNonIndexed(), sp = sph.attributes.position;
  for (const [bn, c, r] of defs) { const i = bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === bn), M = new THREE.Matrix4().multiplyMatrices(bones[i].matrixWorld, o.skeleton.boneInverses[i]).multiply(o.bindMatrix), v = new THREE.Vector3();
    for (let k = 0; k < sp.count; k++) { v.set(sp.getX(k) * r[0] + c[0], sp.getY(k) * r[1] + c[1], sp.getZ(k) * r[2] + c[2]).applyMatrix4(new THREE.Matrix4().copy(o.bindMatrix).invert()).applyMatrix4(M); pos.push(v.x, v.y, v.z); } }
  return new Float32Array(pos);
}

// Fortnite-style armored soldiers: the Quaternius mannequin (CC0, Universal Animation Library) painted as a clean under-suit,
// with chunky rounded armor plates and a full-face helmet bolted to its bones. Each character gets his team's colours and his own kit.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const CAST = {
  // Knack: warm earth colours, round helmets with gold visors. Bolt: bright hazard colours, angular helmets with blue visors.
  Ryze: {team: 'knack', main: 0xb4532a, trim: 0xf0d9a6, suit: 0x3a3029, visor: 0xffb52e, kit: 'sergeant'},
  Pip: {team: 'knack', main: 0xd9c084, trim: 0x6f8a3a, suit: 0x4a4334, visor: 0xffb52e, kit: 'pack', bulk: 1.12},
  Fitz: {team: 'knack', main: 0x6f8a4a, trim: 0x2f2f2f, suit: 0x33362c, visor: 0xffb52e, kit: 'pouch'},
  Zane: {team: 'bolt', main: 0xffc21f, trim: 0x1d1d1f, suit: 0x2a2a30, visor: 0x39b4ff, kit: 'crest'},
  Brick: {team: 'bolt', main: 0x59616e, trim: 0xffc21f, suit: 0x24262b, visor: 0x39b4ff, kit: 'heavy', bulk: 1.22},
  Jett: {team: 'bolt', main: 0xf2f0ea, trim: 0xd8352a, suit: 0x2b2d33, visor: 0x39b4ff, kit: 'scope', bulk: 0.95},
};

const mat = (color, rough = 0.42, metal = 0.05, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, envMapIntensity: 0.9, ...extra});
const rb = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2));

// bone-local frames (Rigify DEF bones; three drops the dots from names, so DEF-upper_arm.L is upper_armL): y runs along the bone, z points out the front of the body for spine/head bones
export function buildSoldier(gltf, name, debug = false) {
  const c = CAST[name], body = SkeletonUtils.clone(gltf.scene), bones = {};
  body.traverse(o => { if (o.isBone) bones[o.name.replace(/^DEF-/, '')] = o; });
  // paint the mannequin by which bone moves each vertex most: gloves, boots and the under-suit
  body.traverse(o => {
    if (!o.isSkinnedMesh) return;
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const g = o.geometry = o.geometry.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, names = o.skeleton.bones.map(b => b.name.replace(/^DEF-/, ''));
    const col = new Float32Array(si.count * 3), tmp = new THREE.Color();
    for (let i = 0; i < si.count; i++) {
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > bw) { bw = sw.getComponent(i, k); best = si.getComponent(i, k); }
      const n = names[best] || '';
      tmp.set(/hand|f_|thumb/.test(n) ? 0x1e1e20 : /foot|toe|shin/.test(n) ? 0x26231f : c.suit);
      col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    o.material = mat(0xffffff, 0.6, 0.0, {vertexColors: true});
  });
  const main = mat(c.main), trim = mat(c.trim, 0.5), dark = mat(0x1c1c1f, 0.55, 0.2), visor = mat(0x101418, 0.08, 0.6, {emissive: new THREE.Color(c.visor), emissiveIntensity: 0.55});
  const add = (bone, geo, m, p, r = [0, 0, 0], s = [1, 1, 1]) => { const x = new THREE.Mesh(geo, m); x.position.set(...p); x.rotation.set(...r); x.scale.set(...s); x.castShadow = true; x.receiveShadow = true; bones[bone].add(x); return x; };
  const bk = c.bulk || 1, knack = c.team === 'knack';
  if (debug) { add('spine003', new THREE.SphereGeometry(0.04), mat(0xff0000), [0, 0, 0.15]); add('spine003', new THREE.SphereGeometry(0.04), mat(0x00ff00), [0.15, 0, 0]); add('head', new THREE.SphereGeometry(0.03), mat(0x0000ff), [0, 0.1, 0.12]); }
  // torso armor: chest plate, back plate, belt
  add('spine003', rb(0.4 * bk, 0.32, 0.14, 0.06), main, [0, 0.05, 0.1]);
  add('spine003', rb(0.38 * bk, 0.32, 0.12, 0.06), main, [0, 0.05, -0.1]);
  add('spine002', rb(0.34 * bk, 0.16, 0.26, 0.06), mat(c.suit, 0.6), [0, 0.04, 0.01]);  // padded under-vest
  add('spine002', rb(0.3 * bk, 0.12, 0.08, 0.04), main, [0, 0.03, 0.12]);        // ab plate
  add('spine003', rb(0.24, 0.045, 0.02, 0.01), trim, [0, 0.14, 0.175]);
  add('spine002', rb(0.26 * bk, 0.07, 0.05, 0.02), dark, [0, 0.07, 0.17]); // ammo pouch row
  add('spine001', rb(0.36 * bk, 0.07, 0.24, 0.03), dark, [0, 0.0, 0.0]);
  add('spine001', rb(0.07, 0.06, 0.03, 0.01), trim, [0, 0.0, 0.125]);
  // shoulders, forearm guards, knee pads
  for (const s of ['L', 'R']) {
    const suit = mat(c.suit, 0.6);
    add('upper_arm' + s, new THREE.CapsuleGeometry(0.068 * bk, 0.16, 6, 14), suit, [0, 0.14, 0]);   // sleeves and trouser legs: chunkier limbs
    add('forearm' + s, new THREE.CapsuleGeometry(0.058, 0.15, 6, 14), suit, [0, 0.12, 0]);
    add('thigh' + s, new THREE.CapsuleGeometry(0.09 * bk, 0.2, 6, 14), suit, [0, 0.2, 0]);
    add('shin' + s, new THREE.CapsuleGeometry(0.07, 0.2, 6, 14), suit, [0, 0.18, 0]);
    add('foot' + s, rb(0.13, 0.22, 0.12, 0.045), dark, [0, 0.07, 0.01]);                          // boots
    add('hand' + s, new THREE.SphereGeometry(0.055, 14, 10), dark, [0, 0.04, 0], [0, 0, 0], [1, 1.2, 0.8]); // gloves
    add('upper_arm' + s, rb(0.17, 0.14, 0.17, 0.055), main, [0, 0.04, 0]);
    add('forearm' + s, rb(0.13, 0.16, 0.13, 0.04), main, [0, 0.14, 0]);
    add('shin' + s, rb(0.15, 0.13, 0.1, 0.045), main, [0, 0.03, -0.065]);  // leg bones point their z backwards: pads go on -z
    add('thigh' + s, rb(0.16 * bk, 0.22, 0.08, 0.04), main, [0, 0.2, -0.07]);                     // thigh plates
    add('thigh' + s, rb(0.08, 0.12, 0.07, 0.02), dark, [0.1 * (s === 'L' ? 1 : -1), 0.25, 0.0]); // leg pouches
  }
  // helmet: never comes off
  if (knack) {
    add('head', new THREE.SphereGeometry(0.15, 32, 24), main, [0, 0.11, 0.0], [0, 0, 0], [1, 1.02, 1.08]);
    add('head', new THREE.SphereGeometry(0.153, 32, 16, Math.PI / 2 - 1.0, 2.0, 1.15, 0.7), visor, [0, 0.105, 0.006], [0, 0, 0], [1, 1, 1.08]); // wrap-around visor at eye level
    add('head', new THREE.TorusGeometry(0.152, 0.012, 8, 40, Math.PI), trim, [0, 0.11, 0], [0, 0, 0], [1.02, 1, 1]);
  } else {
    add('head', rb(0.27, 0.27, 0.3, 0.07), main, [0, 0.11, 0.0]);
    add('head', rb(0.24, 0.075, 0.04, 0.02), visor, [0, 0.105, 0.145]);
    add('head', rb(0.29, 0.03, 0.31, 0.012), trim, [0, 0.2, 0.0]);
  }
  // personal kit
  if (c.kit === 'sergeant') add('head', new THREE.CylinderGeometry(0.004, 0.006, 0.45, 6), dark, [-0.11, 0.35, -0.08], [0, 0, 0.12]);
  if (c.kit === 'pack') { add('spine003', rb(0.32, 0.36, 0.2, 0.06), trim, [0, 0.02, -0.25]); add('spine003', rb(0.34, 0.08, 0.12, 0.03), main, [0, 0.24, -0.22]); }
  if (c.kit === 'pouch') add('spine001', rb(0.12, 0.12, 0.08, 0.025), trim, [0.18, -0.02, 0.06]);
  if (c.kit === 'crest') add('head', rb(0.04, 0.08, 0.26, 0.02), trim, [0, 0.27, -0.01]);
  if (c.kit === 'heavy') for (const s of ['L', 'R']) add('upper_arm' + s, rb(0.2, 0.06, 0.2, 0.025), trim, [0, 0.12, 0]);
  if (c.kit === 'scope') { add('head', new THREE.CylinderGeometry(0.025, 0.025, 0.08, 16), dark, [0.15, 0.12, 0.1], [Math.PI / 2, 0, 0]); add('head', new THREE.CylinderGeometry(0.004, 0.006, 0.55, 6), dark, [0.12, 0.38, -0.1], [0, 0, -0.1]); }
  return {body, bones};
}

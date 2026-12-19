// Renders one Hostile Terms episode: node render_ep.js episodes/ep1.js [--stills]
// The episode file gives the voice lines, the edit (beats) and the staging; this turns it into frames + a mixed soundtrack.
const fs = require('fs'), path = require('path'), {spawn, execFileSync} = require('child_process');
const {chromium} = require('playwright');
const ep = require(path.resolve(process.argv[2]));
const STILLS = process.argv.includes('--stills');
const VERT = process.argv.includes('--vertical') && !process.argv.includes('--landscape'); // --landscape (in a matrix row's x) wins: the 16:9 cut for YouTube // tall 9:16 cut for TikTok/Shorts: same shots, framed tighter around the middle
const S2 = !!process.env.S2; // season 2 look: film_s2.html, full HD, a slow push and a breath of handheld on every shot, word-by-word captions
const [VW, VH] = VERT ? (S2 ? [1080, 1920] : [720, 1280]) : (S2 ? [1920, 1080] : [1280, 720]);
// the phone cut uses its own hand-picked framings: beat.v names a camera in ep.vcams (fov as given); beats without one keep their wide shot, untouched
const CAMS = {...ep.cams}, NATIVE = new Set();
if (VERT) { for (const [k, c] of Object.entries(ep.vcams || {})) { CAMS[k] = c; NATIVE.add(k); } for (const b of ep.beats) { b.v ??= CAMS['v_' + b.shot] && 'v_' + b.shot; if (b.v) b.shot = b.v; } } // v_<shot> is the tall version of a wide-cut shot
if (!VERT && ep.lcams) for (const [k, c] of Object.entries(ep.lcams)) CAMS[k] = c; // the 16:9 cut's own aim for shots the wider frame needs re-aimed
if (!VERT && ep.lpan) for (const [k, dx] of Object.entries(ep.lpan)) { const c = CAMS[k]; if (!c) continue; // the 16:9 cut: turn a shot sideways by dx of the half-frame, so nobody is cut by the wider frame's edge
  const a = Math.atan(dx * Math.tan((c.fov || 40) * Math.PI / 360) * 16 / 9), turn = (p, l) => { const vx = l[0] - p[0], vz = l[2] - p[2]; return [p[0] + vx * Math.cos(a) - vz * Math.sin(a), l[1], p[2] + vx * Math.sin(a) + vz * Math.cos(a)]; };
  CAMS[k] = {...c, look: turn(c.pos, c.look), ...(c.look2 ? {look2: turn(c.pos2 || c.pos, c.look2)} : {})}; }
const FPS = 30, OUT = path.resolve('out', (ep.out || ep.id) + (VERT ? '_v' : '')); fs.mkdirSync(OUT, {recursive: true});

// ---- voice lines: length + loudness envelope (drives the helmet bob) ----
function readWav(f) {
  const b = fs.readFileSync(f); let o = 12, fmt, data;
  while (o < b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'fmt ') fmt = b.slice(o + 8, o + 8 + n); if (id === 'data') data = b.slice(o + 8, o + 8 + n); o += 8 + n + (n & 1); }
  const rate = fmt.readUInt32LE(4), s = new Int16Array(data.buffer, data.byteOffset, data.length >> 1); return {rate, s};
}
const L = {};
for (const [id, spk] of Object.entries(ep.speakers)) {
  const f = path.join(process.env.VDIR || ep.voiceDir, id + '.wav') /* VDIR: old takes, for stills before new voices exist */, {rate, s} = readWav(f), hop = rate / FPS, env = [];
  for (let i = 0; i + hop <= s.length; i += hop) { let e = 0; for (let j = 0; j < hop; j++) e += s[Math.floor(i + j)] ** 2; env.push(Math.sqrt(e / hop)); }
  const peak = [...env].sort((a, b) => a - b)[Math.floor(env.length * 0.95)] || 1;
  let v = 0; const sm = env.map(x => { const t = Math.min(1, x / peak); v += (t - v) * (t > v ? 0.6 : 0.25); return v; });
  // Red vs Blue talking: the helmet dips with each stressed word and comes back up in the gaps, in time with the voice.
  // loudness minus its own slow average = the rhythm of the speech (a held-down head never comes out of it)
  let slow = 0, l1 = 0, l2 = 0; const rh = sm.map(x => { slow += (x - slow) * 0.1; const h = Math.max(0, x - slow * 0.9); l1 += (h - l1) * 0.5; l2 += (l1 - l2) * 0.5; return l2; });
  const rp = [...rh].sort((a, b) => a - b)[Math.floor(rh.length * 0.95)] || 1, nod = rh.map(x => Math.min(1, x / rp));
  L[id] = {file: f, spk, dur: s.length / rate, env: nod, loud: sm};
}

// ---- lay the beats out on the clock ----
// cold open: TikTok viewers left after ~8 s of silent establishing wide, so the episode opens straight on its first line
while (!ep.keepOpen && !ep.beats[0].line && ep.beats[0].shot !== 'title') ep.beats.shift();
ep.beats[0].pre = 0.15;
let clock = 0, prevB = null;
for (const b of ep.beats) {
  b.pre = b.pre ?? 0.12; b.start = clock;
  // natural talk: a line with cut: x starts x seconds before the line right before it ends (the cut lands as he jumps in);
  // trim: y also stops the line he talked over y seconds after he starts, like a real interruption
  if (b.line && b.cut && prevB && prevB.line) {
    b.pre = 0; b.start = Math.max(prevB.lineStart + 0.35, prevB.lineStart + L[prevB.line].dur - b.cut);
    prevB.len = b.start - prevB.start;
    if (b.trim != null) prevB.playDur = Math.min(L[prevB.line].dur, b.start + b.trim - prevB.lineStart);
  }
  b.lineStart = b.start + b.pre;
  b.len = b.line ? b.pre + L[b.line].dur + (b.post ?? 0.22) : b.dur;
  clock = b.start + b.len; prevB = b;
}
const pdur = b => b.playDur ?? L[b.line].dur;
const TOTAL = clock, N = Math.round(TOTAL * FPS);
if (process.argv.includes('--frames')) { console.log(N); process.exit(0); }
if (process.argv.includes('--timeline')) { for (const b of ep.beats) console.log(b.start.toFixed(1), b.shot, b.line || ''); process.exit(0); }
if (ep.title) ep.title.at = +(ep.beats.find(b => b.shot === 'title' || b.titleCard).start + (S2 ? 0.5 : 0)).toFixed(2); // season 2: the card slams in half a second into the final wide, on the outro hit
console.log('episode length', TOTAL.toFixed(1), 's,', N, 'frames');
// consecutive beats with the same shot are one continuous camera move
for (let i = 0; i < ep.beats.length; i++) {
  const b = ep.beats[i]; if (i && ep.beats[i - 1].shot === b.shot) { b.run = ep.beats[i - 1].run; continue; }
  let j = i, end = b.start + b.len; while (j + 1 < ep.beats.length && ep.beats[j + 1].shot === b.shot) end = ep.beats[++j].start + ep.beats[j].len;
  const pc = i && CAMS[ep.beats[i - 1].shot], nc = CAMS[b.shot]; // season 2: a shot that picks up exactly where the last one left off is not a cut (heads keep easing, no snap)
  b.run = {start: b.start, end, cont: !!(S2 && pc && nc && (pc.pos2 || pc.pos).every((x, k) => Math.abs(x - nc.pos[k]) < 1e-6))};
}

const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const ss = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const smooth = {}; // per-actor look/yaw carried frame to frame so heads turn instead of snapping
function headOf(name, st) { const s = st[name]; return s ? [s.pos[0], (s.pos[1] ?? 0) + (s.pose === 'dead' || s.pose === 'twitch' ? 0.3 : 1.62), s.pos[2]] : null; } // null = keep looking where they were

// the vertical cut keeps the middle ~60% of the wide shot's width: same horizontal lens, taller frame
const rad = Math.PI / 180, vertFov = f => 2 * Math.atan(Math.tan(2 * Math.atan(Math.tan(f * rad / 2) * 16 / 9) / 2) * 0.6 * 16 / 9) / rad;
function state(t, prevBeat) {
  const bi = ep.beats.findIndex(b => t >= b.start && t < b.start + b.len); const b = ep.beats[bi < 0 ? ep.beats.length - 1 : bi];
  const lt = t - b.start, actors = {};
  const stage = ep.stages[b.stage] || {};
  for (const [name, base] of Object.entries(stage)) if (name !== 'props' && name !== 'env' && name !== 'radio') actors[name] = {...base};
  for (const [name, a] of Object.entries(b.acts || {})) {
    const s = actors[name] = {...(actors[name] || {}), ...a};
    if (a.poseAt !== undefined) { s.poseT = (lt - a.poseAt) / (a.poseDur || 0.7); if (s.poseT < 0 && !a.poseBefore) delete s.pose; }
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  for (const s of Object.values(actors)) {
    // anyone moving faces the way he's going (feet first, never moonwalking or sidling)
    if (typeof s.pos === 'function' && !s.pose) { const p0 = s.pos(lt, b), p1 = s.pos(lt - 0.35, b), p2 = s.pos(lt + 0.35, b), q2 = s.pos(lt + 0.2, b); if (Math.hypot(q2[0] - p0[0], q2[2] - p0[2]) > 0.03) { const dx = p2[0] - p1[0], dz = p2[2] - p1[2]; s.moveYaw = Math.atan2(dx, dz); } } // facing follows the path over 0.7 s, so a corner is a turn over a few steps, not a spin on one foot (Dec 19)
    for (const k of Object.keys(s)) if (typeof s[k] === 'function') s[k] = s[k](lt, b); // stage or beat values that move over time
    if (s.moveYaw !== undefined) s.yaw = s.moveYaw;
  }
  // who is talking
  if (b.line) { const li = L[b.line], k = Math.floor((t - b.lineStart) * FPS); if (k >= 0 && k < Math.min(li.env.length, Math.round(pdur(b) * FPS)) && actors[li.spk]) { actors[li.spk].talk = li.env[k]; } } // lightly smoothed: the head bobs syllable by syllable, Red vs Blue style
  // look targets: actor names resolve to heads; default = current speaker
  const spk = b.line && L[b.line].spk;
  for (const [name, s] of Object.entries(actors)) {
    let target = s.look;
    if (Array.isArray(target) && Array.isArray(target[0])) { /* timed list: [[t, target], ...] */ target = [...target].reverse().find(x => lt >= x[0])?.[1] ?? target[0][1]; }
    if (target === undefined || target === 'speaker') target = spk && spk !== name && actors[spk] ? spk : s.idleLook;
    const v = typeof target === 'string' ? headOf(target, actors) : target;
    // turn the body toward whoever he's looking at once the head alone can't get there (no owl necks)
    // (no automatic body turns: people stay planted where they were staged and only turn their heads)
    if (!Number.isFinite(s.yaw)) { const sp0 = smooth[name]; s.yaw = sp0 && Number.isFinite(sp0.yaw) ? sp0.yaw : v && Array.isArray(s.pos) ? Math.atan2(v[0] - s.pos[0], v[2] - s.pos[2]) : 0; } // staged with no facing (a walk that ends): keep facing the way he was going, never a blank number that hides him
    const sm = smooth[name] ||= {look: v, yaw: s.yaw, beat: -1};
    if (sm.beat !== b.run.start) { sm.cut = !b.run.cont; sm.beat = b.run.start; }
    const rate = s.slowLook ? 0.04 : 0.09; // unhurried head turns
    if (v && S2) { // season 2: heads turn on a critically damped spring (~1 s), easing out and in instead of snapping
      if (sm.cut || !sm.look) { sm.look = v; sm.vel = [0, 0, 0]; }
      else { const kk = s.slowLook ? 3.5 : 6.5, cc = 2 * Math.sqrt(kk), dt = 1 / FPS; sm.vel = sm.vel || [0, 0, 0];
        for (let j = 0; j < 3; j++) { sm.vel[j] += (kk * (v[j] - sm.look[j]) - cc * sm.vel[j]) * dt; sm.look[j] += sm.vel[j] * dt; } sm.look = [...sm.look]; } }
    else if (v) sm.look = sm.cut || !sm.look ? v : lerp(sm.look, v, rate);
    sm.yaw = sm.cut ? s.yaw : sm.yaw + wrap(s.yaw - sm.yaw) * 0.16; sm.cut = false;
    s.look = sm.look; s.yaw = sm.yaw;
  }
  // camera
  const c = b.vcam || CAMS[b.shot];
  let cam = null;
  if (c) { const k = ss((t - b.run.start) / (b.run.end - b.run.start)); cam = {pos: lerp(c.pos, c.pos2 || c.pos, k), look: lerp(c.look, c.look2 || c.look, k), fov: c.fov || 40, focus: c.focus}; if (VERT && !NATIVE.has(b.shot)) cam.fov = vertFov(cam.fov); }
  if (cam && S2 && !c.locked) { // slow push toward the subject over the shot, plus a breath of handheld drift (never enough to read as shake)
    const k = ss((t - b.run.start) / (b.run.end - b.run.start)), d = cam.look.map((x, i) => x - cam.pos[i]), push = (c.push ?? 0.16) * k;
    cam.pos = cam.pos.map((x, i) => x + d[i] * push);
    const n = (f, ph) => Math.sin(t * f + ph) * 0.6 + Math.sin(t * f * 2.31 + ph * 1.7) * 0.4;
    cam.pos = [cam.pos[0] + n(0.53, 1) * 0.018, cam.pos[1] + n(0.61, 2) * 0.012, cam.pos[2] + n(0.47, 3) * 0.018];
    cam.look = [cam.look[0] + n(0.41, 4) * 0.025, cam.look[1] + n(0.37, 5) * 0.018, cam.look[2] + n(0.43, 6) * 0.025]; }
  if (cam && c.follow && actors[c.follow]) { const h = headOf(c.follow, actors); cam.look = [h[0], h[1] - 0.45, h[2]]; } // a hand-set pan that walks with one person
  const props = {};
  for (const [k, p] of Object.entries({...(stage.props || {}), ...(b.props || {})})) { props[k] = {...p}; for (const f of Object.keys(p)) if (typeof p[f] === 'function') props[k][f] = p[f](lt, b); }
  const rv = b.radio ?? stage.radio; const radio = ep.radioSet ? (typeof rv === 'function' ? rv(lt, b) : (rv ?? 0)) : undefined; // the tank radio's dial light
  const env = {}; for (const [k, v] of Object.entries({...(stage.env || {}), ...(b.env || {})})) env[k] = typeof v === 'function' ? v(lt, b) : v; // Christmas special: night, lights, the sock, snow, the hat
  return {t, cam, actors, props, radio, ...env};
}

// --walkdump file: every frame's walkers (position, facing, walk weight and stride clock), for the foot-slide check (tools/footcheck.mjs)
if (process.argv.includes('--walkdump')) { const out = [];
  for (let f = 0; f < N; f++) { const t = f / FPS, st = state(t); for (const [n, s] of Object.entries(st.actors)) if (s && s.walk > 0) out.push({f, t, n, pos: s.pos, yaw: s.yaw, walk: s.walk, clock: s.walkClock, rate: s.walkRate, pose: s.pose || null}); }
  fs.writeFileSync(process.argv[process.argv.indexOf('--walkdump') + 1], JSON.stringify(out)); console.log('walkers', out.length); process.exit(0); }
// --lcheck: for each shot, where everyone lands in the frame at the shot's middle (x: -1 left edge .. 1 right edge), to catch people cut by the frame edge
if (process.argv.includes('--lcheck')) { const asp = VW / VH, seen = new Set();
  for (const b of ep.beats) { const t = b.start + b.len / 2; if (b.len < 0.25) continue; const st = state(t); const c = st.cam; if (!c) continue;
    const f0 = c.look.map((x, i) => x - c.pos[i]), fn = Math.hypot(...f0), f = f0.map(x => x / fn), r0 = [-f[2], 0, f[0]], rn = Math.hypot(...r0), r = r0.map(x => x / rn);
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], th = Math.tan(c.fov * Math.PI / 360), tw = th * asp;
    const out = []; for (const [n, a] of Object.entries(st.actors)) { if (!a.pos) continue; const y0 = a.pos[1] ?? 0;
      const d = [a.pos[0] - c.pos[0], y0 + 0.9 - c.pos[1], a.pos[2] - c.pos[2]], df = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (df < 0.3) continue;
      const x = (d[0] * r[0] + d[2] * r[2]) / df / tw, w = 0.38 / df / tw, y = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / df / th; out.push([n, +x.toFixed(2), +w.toFixed(2), +df.toFixed(1)]); }
    console.log(JSON.stringify({start: +b.start.toFixed(2), shot: b.shot, line: b.line || '', cam: CAMS[b.shot] ? {pos: CAMS[b.shot].pos, look: CAMS[b.shot].look, fov: CAMS[b.shot].fov} : null, actors: out})); }
  process.exit(0); }
// ---- phone cut: a close-up must show the speaker's face, with nobody in the way. If the hand-set angle sees the back of
// his helmet or someone's body blocks him, swing the camera round him (same distance, same height) until both are fine.
const camFixes = [];
async function fixCams(p) { const CHECK = ep.lockCams && ep.checkCams && !process.env.REFINISH; if (ep.lockCams && !CHECK) return; // (the 16:9 cut gets the same check: a body in front of the speaker blocks the wide frame too) // lockCams: every shot was set by hand for the phone frame; never swing one (checkCams: only test each hand-set shot and log any that fail)
  const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)], norm = v => { const n = Math.hypot(...v) || 1; return [v[0] / n, v[1] / n]; };
  for (const [i, b] of ep.beats.entries()) {
    if (!CAMS[b.shot]) continue;
    if (ep.beats.some(o => o !== b && o.run && b.run && o.run.start === b.run.start)) continue; // part of one continuous shot: swinging the camera for just this line would jump away and back mid-shot
    const who = b.shot.split('_')[0], silent = !b.line && ep.speakers && Object.values(ep.speakers).some(n => n.toLowerCase() === who); // a reaction shot on one person
    if (!b.line && !silent) continue;
    const c = CAMS[b.shot], spk = b.line ? L[b.line].spk : who[0].toUpperCase() + who.slice(1), st = state(b.line ? b.lineStart + L[b.line].dur * 0.5 : b.start + b.len * 0.5), s = st.actors[spk];
    if (!s || s.pose) continue;
    const S = headOf(spk, st.actors);
    if (Math.hypot(c.look[0] - S[0], c.look[2] - S[2]) > 0.9) continue; // a group shot, not a shot of the speaker
    const body = [Math.sin(s.yaw), Math.cos(s.yaw)], face = s.look ? norm([s.look[0] - S[0], s.look[2] - S[2]]) : body;
    const facing = norm([face[0] + body[0], face[1] + body[1]]);          // the helmet points between body and gaze
    const v0 = [c.pos[0] - S[0], c.pos[2] - S[2]];
    const hf = Math.atan(Math.tan((!VERT || NATIVE.has(b.shot) ? (c.fov || 40) : vertFov(c.fov || 40)) * rad / 2) * VW / VH);
    // ok(v, O, LK): camera at O+v aimed at LK sees the speaker's face, nobody blocks him, nobody is sliced by the frame edge or fills the lens
    let maxTurn = 55;
    const ok = (v, O, LK) => { const P = [O[0] + v[0], c.pos[1], O[2] + v[1]], u = norm([P[0] - S[0], P[2] - S[2]]);
      if (Math.acos(Math.max(-1, Math.min(1, u[0] * facing[0] + u[1] * facing[1]))) > maxTurn * Math.PI / 180) return false;
      return Object.entries(st.actors).every(([n, a]) => { if (n === spk || n === c.fg || !a || !a.pos) return true; // fg: the listener whose shoulder an over-the-shoulder shot looks past
        const ax = a.pos[0] - P[0], az = a.pos[2] - P[2], dx = S[0] - P[0], dz = S[2] - P[2], L2 = dx * dx + dz * dz, t = (ax * dx + az * dz) / L2;
        if (t < 0.03 || t > 0.97) return true;
        const y = P[1] + (S[1] - P[1]) * t, base = a.pos[1] ?? 0;
        return Math.hypot(P[0] + dx * t - a.pos[0], P[2] + dz * t - a.pos[2]) > 0.65 || y > base + 2.0 || y < base; })
      && Object.entries(st.actors).every(([n, a]) => { if (n === c.fg || (n === spk && Math.hypot(LK[0] - S[0], LK[2] - S[2]) < 0.3) || !a || !a.pos) return true; // framing his row: he must not be sliced either
        const ax = a.pos[0] - P[0], az = a.pos[2] - P[2], d = Math.hypot(ax, az), vx = LK[0] - P[0], vz = LK[2] - P[2];
        const ang = Math.abs(Math.atan2(ax * vz - az * vx, ax * vx + az * vz)), w = Math.atan(0.6 / Math.max(d, 0.1));
        if (ax * vx + az * vz < 0) return true;                       // behind the camera
        if (d < 1.6) return ang > hf + w;                             // right in front of the lens: must be fully out of frame
        if (d < Math.hypot(S[0] - P[0], S[2] - P[2]) - 1.0) return ang > hf + w; // nobody stands between the lens and him: no shooting over the other team
        return ang < hf - w || ang > hf + w; }); };
    let best = null;
    for (const mt of CHECK ? [70] : [55, 70, 85]) { if (best) break; maxTurn = mt;
    const cand = [{v: v0, O: S, LK: c.look, deg: 0, sc: 1, orig: true}];  // the hand-set camera first, then the smallest swing, pulling back before swinging further
    const gen = (O, LK, base, tag) => { if (CHECK) return; for (let k = 0; k <= 12; k++) for (const sc of [1, 1.3, 1.6, 2.0, 2.4, 3.0]) for (const sg of k ? [1, -1] : [1]) { const v = rot(base, sg * k * 15 * Math.PI / 180).map(x => x * sc); if (ok(v, O, LK)) cand.push({v, O, LK, deg: sg * k * 15, sc, tag}); } };
    gen(S, c.look, v0, '');
    // standing in a row with his team: frame the whole row (Red vs Blue three-shot) instead of slicing his neighbours
    const mates = Object.entries(st.actors).filter(([, a]) => a && a.pos && Math.hypot(a.pos[0] - s.pos[0], a.pos[2] - s.pos[2]) < 2.0).map(([n]) => headOf(n, st.actors));
    if (mates.length > 1) { const M = [0, 1, 2].map(k => mates.reduce((t, h) => t + h[k], 0) / mates.length); gen(M, [M[0], c.look[1], M[2]], v0, ', framed with his row'); }
    cand.sort((x, y) => (x.orig ? -1 : 0) - (y.orig ? -1 : 0) || Math.abs(x.deg) - Math.abs(y.deg) || x.sc - y.sc); // smallest swing wins, his whole row counts as much as him alone
    const hit = new Set((await p.evaluate(q => film.hits(q), cand.map((o, j) => [String(j), o.O[0] + o.v[0], c.pos[1], o.O[2] + o.v[1], [0]]))).map(h => +h[0]));
    // sight lines from the lens to his head, chest and boots, and to either side of him: no rock, tank or bunker may sit in front of the shot
    const RAYS = 5, blk = await p.evaluate(q => film.blocked(q), cand.flatMap(o => { const P = [o.O[0] + o.v[0], c.pos[1], o.O[2] + o.v[1]], sd = norm([-(S[2] - P[2]), S[0] - P[0]]);
      return [[0, 0, 0], [0, -0.8, 0], [0, -1.45, 0], [1.3, -0.9, 0], [-1.3, -0.9, 0]].map(([k, dy]) => [...P, S[0] + sd[0] * k, S[1] + dy, S[2] + sd[1] * k]); }));
    const vf = NATIVE.has(b.shot) ? (c.fov || 40) : vertFov(c.fov || 40);
    const fg = await p.evaluate(q => film.foreground(q), cand.map(o => { const P = [o.O[0] + o.v[0], c.pos[1], o.O[2] + o.v[1]]; return [...P, o.LK[0], c.look[1], o.LK[2], vf, Math.max(0.5, Math.hypot(S[0] - P[0], S[2] - P[2]) - 1.2)]; }));
    best = cand.find((o, j) => !hit.has(j) && !fg[j] && !blk.slice(RAYS * j, RAYS * j + RAYS).some(x => x) && (!o.orig || ok(o.v, o.O, o.LK)));
    }
    if (!best) { camFixes.push(`${i} ${b.shot} ${b.line}: ${CHECK ? 'LOCKED SHOT FAILS CHECK' : 'NO CLEAN ANGLE, kept as set'}`); continue; }
    if (CHECK) continue;
    if (best.orig) continue;
    b.vcam = {...c, pos: [best.O[0] + best.v[0], c.pos[1], best.O[2] + best.v[1]], pos2: undefined, look: [best.LK[0], c.look[1], best.LK[2]], look2: undefined};
    camFixes.push(`${i} ${b.shot} ${b.line}: swung ${best.deg} deg${best.sc > 1 ? ', pulled back x' + best.sc : ''}${best.tag || ''}`);
  }
  for (const k of Object.keys(smooth)) delete smooth[k]; // the checks above ran the clock; start the real render fresh
  if (camFixes.length) console.log('camera fixes:\n  ' + camFixes.join('\n  '));
}

// ---- soundtrack: voices on the clock + desert wind + impact thuds ----
function soundtrack() {
  const thud = path.join(OUT, 'thud.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', "aevalsrc='0.9*sin(2*PI*52*t)*exp(-t*11)+0.5*sin(2*PI*90*t)*exp(-t*20)+0.35*(random(0)*2-1)*exp(-t*28)':s=48000:d=0.6", '-ac', '1', thud]);
  const ins = [], f = [];
  ins.push('-f', 'lavfi', '-i', `anoisesrc=c=brown:a=0.5:d=${TOTAL + 1}:r=48000`);
  if (S2) { // season 2: wind that breathes in slow gusts, plus a faint high sand hiss riding the gusts
    ins.push('-f', 'lavfi', '-i', `anoisesrc=c=pink:a=0.5:d=${TOTAL + 1}:r=48000:seed=7`);
    f.push(`[0]lowpass=f=520,highpass=f=50,volume='0.085+0.045*sin(2*PI*0.11*t)+0.02*sin(2*PI*0.29*t+1.3)':eval=frame,afade=t=in:d=1.2,afade=t=out:st=${(TOTAL - 1.2).toFixed(2)}:d=1.2[w1]`);
    f.push(`[1]highpass=f=3500,lowpass=f=9000,volume='0.006+0.006*sin(2*PI*0.11*t)':eval=frame,afade=t=in:d=1.2,afade=t=out:st=${(TOTAL - 1.2).toFixed(2)}:d=1.2[w2]`);
    f.push('[w1][w2]amix=inputs=2:normalize=0[wind]');
  } else
  f.push(`[0]lowpass=f=420,highpass=f=60,volume=0.10,afade=t=in:d=1.5,afade=t=out:st=${(TOTAL - 1.5).toFixed(2)}:d=1.5[wind]`);
  const mix = ['[wind]'];
  let n = S2 ? 2 : 1;
  if (!ep.noTheme) { // intro theme, ducked out as the first line starts (a short can open quiet)
    const first = ep.beats.find(b => b.line).lineStart;
    if (S2) { // season 2 sting (theme_s2.py): its final chord stab, 2.4 s in, lands on the cut out of the opening shot; the tail ducks under the first line
      const cut = ep.beats[1] ? ep.beats[1].start : 2.4; ins.push('-i', path.resolve('web/theme_s2.wav'));
      f.push(`[${n}]volume=0.7,adelay=${Math.round(Math.max(0, cut - 2.4) * 1000)}:all=1,afade=t=out:st=${first.toFixed(2)}:d=0.8[v${n}]`);
    } else { ins.push('-i', path.resolve('web/theme.wav'));
      f.push(`[${n}]volume=0.75,afade=t=out:st=${Math.max(0, first - 0.3).toFixed(2)}:d=1.2[v${n}]`); }
    mix.push(`[v${n}]`); n++;
  }
  for (const b of ep.beats) {
    if (b.line) {
      ins.push('-i', L[b.line].file);
      const tr = b.playDur != null ? `atrim=0:${b.playDur.toFixed(3)},afade=t=out:st=${Math.max(0, b.playDur - 0.06).toFixed(3)}:d=0.06,` : '';
      if (S2 && ep.radioLines && ep.radioLines.includes(b.line)) { // a voice out of the old tank radio: thin AM band, crackle under it, a little quieter than the helmets
        f.push(`[${n}]${tr}aresample=48000,highpass=f=420,lowpass=f=2900,equalizer=f=1300:t=q:w=0.9:g=6,acompressor=threshold=-26dB:ratio=4:attack=3:release=60,volume=2.2,asoftclip=type=tanh,loudnorm=I=-20:TP=-3:LRA=6,aresample=48000[r${n}]`);
        f.push(`anoisesrc=c=white:r=48000:a=0.018:s=${n}:d=${(L[b.line].dur + 0.3).toFixed(3)},highpass=f=900,lowpass=f=4200,volume='0.6+0.4*sin(2*PI*7*t)*sin(2*PI*2.3*t)':eval=frame[z${n}]`);
        f.push(`[r${n}][z${n}]amix=inputs=2:normalize=0:duration=longest,adelay=${Math.round(b.lineStart * 1000)}:all=1[v${n}]`);
      } else if (S2) { // season 2: every line goes out over helmet comms: band-limited, mid-forward, squeezed, a touch of grit, a whisper of static under it
        f.push(`[${n}]${tr}aresample=48000,highpass=f=230,lowpass=f=5200,equalizer=f=1800:t=q:w=1.0:g=4.5,equalizer=f=250:t=q:w=1.0:g=-3,acompressor=threshold=-24dB:ratio=3.5:attack=4:release=80,volume=1.8,asoftclip=type=tanh,loudnorm=I=-17:TP=-2:LRA=7,aresample=48000[r${n}]`);
        f.push(`anoisesrc=c=pink:r=48000:a=0.0035:s=${n}:d=${pdur(b).toFixed(3)},highpass=f=1400,lowpass=f=4800[z${n}]`);
        f.push(`[r${n}][z${n}]amix=inputs=2:normalize=0:duration=longest,adelay=${Math.round(b.lineStart * 1000)}:all=1[v${n}]`);
      } else f.push(`[${n}]${tr}aresample=48000,loudnorm=I=-17:TP=-2:LRA=7,adelay=${Math.round(b.lineStart * 1000)}:all=1[v${n}]`);
      mix.push(`[v${n}]`); n++;
    }
    for (const x of b.sfx || []) { // sound effects: {at: seconds into the beat, f: file, vol}
      ins.push('-i', path.resolve(x.f)); f.push(`[${n}]aresample=48000,volume=${x.vol ?? 1},adelay=${Math.round((b.start + x.at) * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++;
    }
    for (const at of b.thuds || []) {
      ins.push('-i', thud); f.push(`[${n}]volume=0.9,adelay=${Math.round((b.start + at) * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++;
    }
  }
  if (ep.title && S2 && !ep.quietTitle) { // season 2 title sting (theme_s2.py): a short roll, then impact + ringing brass exactly as the card appears
    ins.push('-i', path.resolve('web/outro_s2.wav')); f.push(`[${n}]volume=0.75,adelay=${Math.round((ep.title.at - 0.8) * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++;
  } else if (ep.title) { // title sting: a snare roll into a low boom
    const snare = path.join(OUT, 'snare.wav');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', "aevalsrc='(random(0)*2-1)*exp(-t*38)*0.7+0.3*sin(2*PI*190*t)*exp(-t*45)':s=48000:d=0.25", '-af', 'highpass=f=900', '-ac', '1', snare]);
    [0, 0.14, 0.26, 0.36, 0.44, 0.5, 0.55, 0.59, 0.62].forEach((o, i) => { ins.push('-i', snare); f.push(`[${n}]volume=${(0.35 + i * 0.06).toFixed(2)},adelay=${Math.round((ep.title.at + o) * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++; });
    ins.push('-i', thud); f.push(`[${n}]volume=1.6,adelay=${Math.round((ep.title.at + 0.72) * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++;
  }
  f.push(`${mix.join('')}amix=inputs=${mix.length}:normalize=0:duration=longest,atrim=0:${TOTAL.toFixed(3)},${S2 && !ep.cutEnd ? `afade=t=out:st=${(TOTAL - 0.7).toFixed(2)}:d=0.7,` : `afade=t=out:st=${(TOTAL - 0.05).toFixed(2)}:d=0.05,`}alimiter=limit=0.9[a]`);
  const wav = path.join(OUT, 'mix.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...ins, '-filter_complex', f.join(';'), '-map', '[a]', '-ac', '2', wav]);
  return wav;
}

// ---- season 2 captions: 1-3 words at a time, the word being said pops gold, timed to where the voice actually has sound ----
function wordCaptions(ts, esc, TX) {
  const fs0 = Math.round(VW * 0.074), lab = Math.round(VW * 0.042);
  let out = `[Script Info]\nScriptType: v4.00+\nPlayResX: ${VW}\nPlayResY: ${VH}\nWrapStyle: 1\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n` +
    `Style: W,DejaVu Sans,${fs0},&H00FFFFFF,&H00FFFFFF,&H00000000,&H78000000,1,0,0,0,100,100,0,0,1,${Math.round(fs0 * 0.11)},${Math.round(fs0 * 0.05)},2,70,70,${Math.round(VH * 0.27)},1\n` +
    `Style: N,DejaVu Sans,${lab},&H001CA9D9,&H001CA9D9,&H00000000,&H78000000,1,0,0,0,100,100,2,0,1,${Math.round(lab * 0.12)},0,2,70,70,${Math.round(VH * 0.27 + fs0 * 1.35)},1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  for (const b of ep.beats) {
    if (!b.line || !TX[b.line]) continue;
    const li = L[b.line], words = TX[b.line].split(/\s+/).filter(Boolean), loud = li.loud;
    // speech-active frames, and the time at which each word starts (by letters spoken so far)
    const act = loud.map(v => v > 0.12), T = act.reduce((n, a) => n + a, 0) || 1, chars = words.map(w => w.replace(/[^\w']/g, '').length + 1), C = chars.reduce((a, c) => a + c, 0);
    const startOf = frac => { let need = frac * T, k = 0; for (let i = 0; i < act.length; i++) { if (act[i]) { if (k >= need) return i / FPS; k++; } } return li.dur; };
    let acc = 0; const ws = words.map((w, i) => { const t0 = startOf(acc / C); acc += chars[i]; return {w, t0}; });
    // chunks: up to 3 words, a new chunk after a sentence end or comma
    const chunks = []; let cur = [];
    ws.forEach((x, i) => { cur.push(x); if (cur.length === 3 || /[.!?,;]$/.test(x.w) || i === ws.length - 1) { chunks.push(cur); cur = []; } });
    const L0 = b.lineStart, end = b.lineStart + pdur(b) + 0.15;
    out += `Dialogue: 0,${ts(L0)},${ts(end)},N,,0,0,0,,${li.spk.toUpperCase()}\n`;
    chunks.forEach((ch, ci) => ch.forEach((x, wi) => {
      const a = L0 + x.t0, z = wi < ch.length - 1 ? L0 + ch[wi + 1].t0 : (ci < chunks.length - 1 ? L0 + chunks[ci + 1][0].t0 : end);
      if (z <= a) return;
      const txt = ch.map((y, k) => k === wi ? `{\\c&H1CC8FF&\\fscx112\\fscy112}${esc(y.w)}{\\c&HFFFFFF&\\fscx100\\fscy100}` : esc(y.w)).join(' ');
      out += `Dialogue: 1,${ts(a)},${ts(z)},W,,0,0,0,,${wi === 0 ? '{\\fad(60,0)}' : ''}${txt}\n`;
    }));
  }
  return out;
}

(async () => {
  const br = await chromium.launch({args: process.env.GLARGS ? [...process.env.GLARGS.split(' '), '--allow-file-access-from-files'] : ['--use-gl=angle', '--use-angle=swiftshader', '--allow-file-access-from-files', '--enable-unsafe-swiftshader']});
  const p = await br.newPage({viewport: {width: VW, height: VH}});
  p.on('pageerror', e => console.log('PAGE ERROR', e.message));
  p.on('console', m => { const t = m.text(); if (t.startsWith('hatfit')) console.log(t); });
  await p.goto((process.env.FILM_URL || 'file://' + path.resolve(S2 ? 'web/film_s2.html' : 'web/film.html')) + `?w=${VW}&h=${VH}${process.env.FILM_Q || ""}${ep.filmQ || ""}`); await p.waitForFunction('window.done', null, {timeout: 180000}); // FILM_URL: served over http where the browser blocks file:// loads
  await fixCams(p);
  if (process.argv.includes('--dump')) { const i = +process.argv[process.argv.indexOf('--dump') + 1], b = ep.beats[i]; fs.writeFileSync('/tmp/claude-0/s/979662946243/scratchpad/dump.json', JSON.stringify([state(b.start + b.len * 0.6)])); await br.close(); return; }
  if (STILLS || process.argv.includes('--check')) { // nobody may stand or walk inside the rock, a bunker, the tank...
    const seen = new Set();
    for (let i = 0; i < N; i += 3) {
      const st = state(i / FPS), b = ep.beats.find(x => i / FPS >= x.start && i / FPS < x.start + x.len);
      if (!st.cam) continue; // black and title cards show nobody
      const pts = Object.entries(st.actors).filter(([, s]) => s && s.pos && s.pos[1] == null).map(([n, s]) => [n, s.pos[0], s.pos[1], s.pos[2]]);
      pts.push(['camera', st.cam.pos[0], st.cam.pos[1], st.cam.pos[2], [0]]);
      for (const [n, what, x, z] of await p.evaluate(q => film.hits(q), pts)) {
        const k = `${b.shot}|${n}|${what}@${x},${z}`; if (!seen.has(k)) { seen.add(k); console.log(`CLIPPING t=${(i / FPS).toFixed(1)}s ${b.shot} ${b.line || ''}: ${n} inside ${what} at (${x}, ${z})`); }
      }
    }
    console.log(`${ep.id} clipping: ${seen.size ? seen.size + ' problems' : 'none'}`);
    if (!STILLS) { await br.close(); return; }
  }
  if (STILLS) { // one frame from the middle of every beat, to check staging
    fs.mkdirSync(OUT, {recursive: true}); for (const f of fs.readdirSync(OUT)) if (f.startsWith('still_')) fs.unlinkSync(path.join(OUT, f));
    const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null; // ONLY=0,5,9: just those beats
    for (const [i, b] of ep.beats.entries()) {
      if (ONLY && !ONLY.includes(i)) continue;
      const t = b.start + b.len * (b.stillAt ?? 0.6), d = await p.evaluate(s => film.render(s), state(t));
      const sd = process.env.PATCH ? path.join(OUT, 'patch') : OUT; fs.mkdirSync(sd, {recursive: true}); // on GitHub: stills go back with the patch frames
      fs.writeFileSync(path.join(sd, `still_${String(i).padStart(2, '0')}_${b.shot}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    }
    await br.close(); return;
  }
  const audio = soundtrack();
  const tsh = S2 ? ':shadowcolor=black@0.55:shadowx=3:shadowy=3' : '';
  // season 2 end card (Lucas, Dec 18): just HOSTILE TERMS, no season line, in Black Ops One (SIL OFL, web/fonts): HOSTILE slams in on the outro hit, TERMS in gold on the thud
  const BOF = path.resolve('web/fonts/BlackOpsOne-Regular.ttf'), BOS = `:borderw=${Math.round(VW / 270)}:bordercolor=black@0.55:shadowcolor=black@0.6:shadowx=${Math.round(VW / 216)}:shadowy=${Math.round(VW / 180)}`;
  const s2title = () => { const at = ep.title.at, at2 = at + 0.72, fs = VERT ? Math.round(VW * 0.185) : Math.round(VH * 0.15), gap = Math.round(fs * 0.06);
    return VERT ? [`drawtext=fontfile=${BOF}:text='HOSTILE':fontsize=${fs}${BOS}:fontcolor=white:x=(w-tw)/2:y=h*0.33-th-${gap}:enable='between(t,${at},${TOTAL})':alpha='min(1,(t-${at})/0.06)'`,
        `drawtext=fontfile=${BOF}:text='TERMS':fontsize=${fs}${BOS}:fontcolor=0xd9a91c:x=(w-tw)/2:y=h*0.33+${gap}:enable='between(t,${at2},${TOTAL})':alpha='min(1,(t-${at2})/0.06)'`]
      : [`drawtext=fontfile=${BOF}:text='HOSTILE':fontsize=${fs}${BOS}:fontcolor=white:x=(w-1.8008*tw-${Math.round(fs * 0.26)})/2:y=(h-th)/2:enable='between(t,${at},${TOTAL})':alpha='min(1,(t-${at})/0.06)'`,
        `drawtext=fontfile=${BOF}:text='TERMS':fontsize=${fs}${BOS}:fontcolor=0xd9a91c:x=(w+0.2488*tw+${Math.round(fs * 0.26)})/2:y=(h-th)/2:enable='between(t,${at2},${TOTAL})':alpha='min(1,(t-${at2})/0.06)'`]; };
  const title = ep.title && S2 ? s2title() : ep.title ? [`drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='HOSTILE TERMS':fontsize=${Math.round((VERT ? 62 : 92) * VW / (VERT ? 720 : 1280))}${tsh}:fontcolor=white:x=(w-tw)/2:y=(h-th)/2-40:enable='between(t,${ep.title.at},${TOTAL})'${S2 ? `:alpha='min(1,(t-${ep.title.at})/0.08)'` : ''}`,
    `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans${S2 ? '-Bold' : ''}.ttf:text='${S2 ? ep.title.sub.toUpperCase() : ep.title.sub}':fontsize=${Math.round((VERT ? 30 : 40) * VW / (VERT ? 720 : 1280) * (S2 ? 1.35 : 1))}${tsh}:fontcolor=0xd9a91c:x=(w-tw)/2:y=(h-th)/2+${S2 ? Math.round(VH * 0.045) : 60}:enable='between(t,${ep.title.at + 0.4},${TOTAL})'${S2 ? `:alpha='min(1,(t-${ep.title.at + 0.4})/0.1)'` : ''}`] : [];
  const cards = ep.beats.filter(b => b.text).map(b => `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${b.text}':fontsize=54:fontcolor=white:x=(w-tw)/2:y=(h-th)/2:enable='between(t,${b.start.toFixed(2)},${(b.start + b.len).toFixed(2)})'`);
  // burned-in captions (most TikTok viewers watch muted): speaker name in gold, the line in white, above the app's buttons
  let TX = {}; try { TX = Object.fromEntries(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../studio/hostile_terms', ep.id + '.json'))).lines.map(([id, , tx]) => [id, tx])); } catch (e) { if (!process.env.PATCH) throw e; } // a GitHub chunk render has no script file and burns no captions
  const ts = x => { const cs = Math.round(x * 100); return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, '0')}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`; };
  const assEsc = t => t.replace(/[{}\\]/g, '');
  const ass = path.join(OUT, 'captions.ass');
  fs.writeFileSync(ass, `[Script Info]\nScriptType: v4.00+\nPlayResX: ${VW}\nPlayResY: ${VH}\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: C,DejaVu Sans,${VERT ? 40 : 44},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,4,1,2,60,60,${VERT ? 300 : 60},1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n` +
    ep.beats.filter(b => b.line && TX[b.line]).map(b => `Dialogue: 0,${ts(b.lineStart)},${ts(b.lineStart + pdur(b) + 0.15)},C,,0,0,0,,{\\c&H1CA9D9&}${L[b.line].spk.toUpperCase()}{\\c&HFFFFFF&}  ${assEsc(TX[b.line])}`).join('\n') + '\n');
  if (S2) fs.writeFileSync(ass, wordCaptions(ts, assEsc, TX)); // season 2: big word-by-word captions
  const gAt = ep.evening && (ep.beats.find(b => b.tag === ep.evening) || {}).start; // an evening scene: warmer, lower light from its first beat on, under the captions
  const grade = gAt == null ? [] : [`colorbalance=rs=0.12:gs=-0.02:bs=-0.15:rm=0.10:gm=-0.02:bm=-0.12:rh=0.06:bh=-0.12:enable='gte(t,${gAt.toFixed(2)})'`, `eq=brightness=-0.07:saturation=1.12:gamma=0.9:enable='gte(t,${gAt.toFixed(2)})'`];
  const vf = [...grade, `subtitles=${ass}`, ...title, ...cards, ...(S2 && !ep.cutEnd ? [`fade=t=out:st=${(TOTAL - 0.6).toFixed(2)}:d=0.6`] : [])].join(','); // no vignette or film grain: the plain frames match re-rendered patches exactly

  const FINAL = path.join(OUT, `${ep.file}${VERT ? ' - Vertical' : ''}.mp4`), CLEAN = path.join(OUT, 'clean.mp4');
  if (S2 && process.env.REFINISH && fs.existsSync(CLEAN)) { // redo captions/titles/sound on the saved clean picture, no re-render
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', CLEAN, '-i', audio, '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', FINAL]);
    await br.close(); console.log('refinished', FINAL); return; }
  const ffc = S2 && !process.env.PATCH ? spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', CLEAN], {stdio: ['pipe', 'inherit', 'inherit']}) : null; // season 2 keeps a clean copy of the picture
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
    '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
    process.env.PATCH ? path.join(OUT, 'patch_scratch.mp4') : path.join(OUT, `${ep.file}${VERT ? ' - Vertical' : ''}.mp4`)], {stdio: ['pipe', 'inherit', 'inherit']}); // a patch run must never touch the finished episode
  const PATCH = process.env.PATCH && process.env.PATCH.split(',').map(Number); // PATCH=a,b: re-render just frames a..b-1 as JPEGs into out/<id>/patch (spliced in afterwards)
  if (PATCH) { ff.kill(); const pd = path.join(OUT, 'patch'); fs.rmSync(pd, {recursive: true, force: true}); fs.mkdirSync(pd);
    const list = process.env.PATCHF ? process.env.PATCHF.split(',').map(Number) : Array.from({length: PATCH[1] - PATCH[0]}, (_, k) => PATCH[0] + k); // PATCHF=i,j,k: just those frames
    if (process.env.DBG === '6') { // walk the whole clock warm and list every frame where someone's bones go bad, plus every guard that fired
      const bad = {}; for (let i = 0; i < N; i++) { await p.evaluate(s => film.render(s), {...state(i / FPS), warm: true}); const b = await p.evaluate(() => film._bad()); if (b.length) bad[i] = b; }
      fs.writeFileSync(path.join(pd, 'f00000_dump.jpg'), JSON.stringify({bad, hits: await p.evaluate(() => film.nanHits || [])})); await br.close(); return; }
    if (process.env.DBG === '5') { // bones after walking the clock from 0 vs after a cold jump to the frame
      const want = new Set(list), last = Math.max(...list), seqD = {};
      for (let i = 0; i <= last; i++) { const st = state(i / FPS); await p.evaluate(s => film.render(s), {...st, warm: true}); if (want.has(i)) seqD[i] = await p.evaluate(() => film._dump()); }
      for (const i of list) { const p2 = await br.newPage({viewport: {width: VW, height: VH}}); await p2.goto((process.env.FILM_URL || 'file://' + path.resolve('web/film_s2.html')) + `?w=${VW}&h=${VH}`); await p2.waitForFunction('window.done', null, {timeout: 180000});
        for (const k of Object.keys(smooth)) delete smooth[k]; const st = state(i / FPS); await p2.evaluate(s => film.render(s), {...st, warm: true}); const cold = await p2.evaluate(() => film._dump()); await p2.close();
        fs.writeFileSync(path.join(pd, `f${String(i).padStart(5, '0')}_dump.jpg`), JSON.stringify({seq: seqD[i], cold})); }
      await br.close(); return; }
    if (process.env.DBG === '4') { for (const i of list) { const st = state(i / FPS); console.log('frame', i, await p.evaluate(st => { const out = [], c = film._comp; film.render(st); out.push('base holed=' + film._holed());
        c.passes.forEach((ps, k) => { if (k === 0) return; const was = ps.enabled; ps.enabled = false; film.render(st); out.push('without ' + ps.constructor.name + k + ' holed=' + film._holed()); ps.enabled = was; }); return out.join(' | '); }, st)); }
      for (const i of list) fs.writeFileSync(path.join(pd, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from((await p.evaluate(s => film.render(s), state(i / FPS))).split(',')[1], 'base64')); await br.close(); return; }
    if (process.env.DBG === '3') { for (const i of list) { const st = state(i / FPS); console.log('frame', i, await p.evaluate(st => { const out = [], t = (name) => { film.render(st); out.push(name + ' holed=' + film._holed()); };
        t('base'); const pts = film._scene.children.filter(c => c.isPoints); pts.forEach(c => c.visible = false); t('no dust'); pts.forEach(c => c.visible = true);
        film._nc = true; t('no post (plain render)'); film._nc = false; film._r.shadowMap.enabled = false; t('no shadows'); film._r.shadowMap.enabled = true;
        const big = film._scene.children.filter(c => !c.isLight && !c.isPoints); out.push('top children ' + big.length); return out.join(' | '); }, st)); } await br.close(); return; }
    if (process.env.DBG === '2') { for (const i of list) { const st = state(i / FPS); console.log('frame', i, await p.evaluate(st => { const sc = film._scene, out = []; film.render(st); out.push('base holed=' + film._holed());
        const walk = (o, depth) => { for (const c of o.children) { if (!c.visible) continue; c.visible = false; film.render(st); const h = film._holed(); c.visible = true; if (!h) out.push('HIDING FIXES: ' + (c.name || c.type) + ' ' + (c.isMesh ? c.geometry.type + ' ' + (c.material && (c.material.name || c.material.type)) : '') + ' pos ' + c.position.toArray().map(v => v.toFixed(1)).join(',')); if (!h && depth < 3 && c.children.length) walk(c, depth + 1); } };
        walk(sc, 0); return out.join('\n'); }, st)); } await br.close(); return; }
    if (process.env.DBG) { for (const i of list) { const st = state(i / FPS); for (const n of ['all', ...Object.keys(st.actors)]) { const s2 = JSON.parse(JSON.stringify(st)); if (n !== 'all') delete s2.actors[n]; fs.writeFileSync(path.join(pd, `f${String(i).padStart(5, '0')}_${n === 'all' ? 'all' : 'no' + n}.jpg`), Buffer.from((await p.evaluate(s => film.render(s), s2)).split(',')[1], 'base64')); } } await br.close(); return; } // which actor makes GitHub's black box
    // heads, chests and talk bobs ease on springs that carry from frame to frame (here and in the page), so walk the whole clock from frame 0
    // and update the actors on every frame before each one we keep: a redrawn frame or a piece then matches a straight-through render exactly
    const want = new Set(list), last = Math.max(...list);
    for (let i = 0; i <= last; i++) { const st = state(i / FPS);
      if (want.has(i)) fs.writeFileSync(path.join(pd, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from((await p.evaluate(s => film.render(s), st)).split(',')[1], 'base64'));
      else await p.evaluate(s => film.render(s), {...st, warm: true}); }
    console.log('patch done', pd, 'redraws:', await p.evaluate(() => film.retries)); await br.close(); return; }
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const d = await p.evaluate(s => film.render(s), state(i / FPS));
    const jb = Buffer.from(d.split(',')[1], 'base64');
    if (ffc && !ffc.stdin.write(jb)) await new Promise(r => ffc.stdin.once('drain', r));
    if (!ff.stdin.write(jb)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  if (ffc) { ffc.stdin.end(); await new Promise(r => ffc.on('close', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close();
  console.log('done', path.join(OUT, `${ep.file}${VERT ? ' - Vertical' : ''}.mp4`));
})();

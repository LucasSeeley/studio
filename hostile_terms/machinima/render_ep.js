// Renders one Hostile Terms episode: node render_ep.js episodes/ep1.js [--stills]
// The episode file gives the voice lines, the edit (beats) and the staging; this turns it into frames + a mixed soundtrack.
const fs = require('fs'), path = require('path'), {spawn, execFileSync} = require('child_process');
const {chromium} = require('playwright');
const ep = require(path.resolve(process.argv[2]));
const STILLS = process.argv.includes('--stills');
const VERT = process.argv.includes('--vertical'); // tall 9:16 cut for TikTok/Shorts: same shots, framed tighter around the middle
const [VW, VH] = VERT ? [720, 1280] : [1280, 720];
// the phone cut uses its own hand-picked framings: beat.v names a camera in ep.vcams (fov as given); beats without one keep their wide shot, untouched
const CAMS = {...ep.cams}, NATIVE = new Set();
if (VERT) { for (const [k, c] of Object.entries(ep.vcams || {})) { CAMS[k] = c; NATIVE.add(k); } for (const b of ep.beats) { b.v ??= CAMS['v_' + b.shot] && 'v_' + b.shot; if (b.v) b.shot = b.v; } } // v_<shot> is the tall version of a wide-cut shot
const FPS = 30, OUT = path.resolve('out', ep.id + (VERT ? '_v' : '')); fs.mkdirSync(OUT, {recursive: true});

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
  L[id] = {file: f, spk, dur: s.length / rate, env: nod};
}

// ---- lay the beats out on the clock ----
// cold open: TikTok viewers left after ~8 s of silent establishing wide, so the episode opens straight on its first line
while (!ep.beats[0].line && ep.beats[0].shot !== 'title') ep.beats.shift();
ep.beats[0].pre = 0.15;
let clock = 0;
for (const b of ep.beats) {
  b.pre = b.pre ?? 0.12; b.start = clock;
  b.lineStart = b.start + b.pre;
  b.len = b.line ? b.pre + L[b.line].dur + (b.post ?? 0.22) : b.dur;
  clock += b.len;
}
const TOTAL = clock, N = Math.round(TOTAL * FPS);
if (process.argv.includes('--timeline')) { for (const b of ep.beats) console.log(b.start.toFixed(1), b.shot, b.line || ''); process.exit(0); }
if (ep.title) ep.title.at = +ep.beats.find(b => b.shot === 'title').start.toFixed(2);
console.log('episode length', TOTAL.toFixed(1), 's,', N, 'frames');
// consecutive beats with the same shot are one continuous camera move
for (let i = 0; i < ep.beats.length; i++) {
  const b = ep.beats[i]; if (i && ep.beats[i - 1].shot === b.shot) { b.run = ep.beats[i - 1].run; continue; }
  let j = i, end = b.start + b.len; while (j + 1 < ep.beats.length && ep.beats[j + 1].shot === b.shot) end = ep.beats[++j].start + ep.beats[j].len;
  b.run = {start: b.start, end};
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
  for (const [name, base] of Object.entries(stage)) if (name !== 'props') actors[name] = {...base};
  for (const [name, a] of Object.entries(b.acts || {})) {
    const s = actors[name] = {...(actors[name] || {}), ...a};
    if (a.poseAt !== undefined) { s.poseT = (lt - a.poseAt) / (a.poseDur || 0.7); if (s.poseT < 0 && !a.poseBefore) delete s.pose; }
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  for (const s of Object.values(actors)) {
    // anyone moving faces the way he's going (feet first, never moonwalking or sidling)
    if (typeof s.pos === 'function' && !s.pose) { const p1 = s.pos(lt, b), p2 = s.pos(lt + 0.2, b), dx = p2[0] - p1[0], dz = p2[2] - p1[2]; if (Math.hypot(dx, dz) > 0.03) s.moveYaw = Math.atan2(dx, dz); }
    for (const k of Object.keys(s)) if (typeof s[k] === 'function') s[k] = s[k](lt, b); // stage or beat values that move over time
    if (s.moveYaw !== undefined) s.yaw = s.moveYaw;
  }
  // who is talking
  if (b.line) { const li = L[b.line], k = Math.floor((t - b.lineStart) * FPS); if (k >= 0 && k < li.env.length && actors[li.spk]) { actors[li.spk].talk = li.env[k]; } } // lightly smoothed: the head bobs syllable by syllable, Red vs Blue style
  // look targets: actor names resolve to heads; default = current speaker
  const spk = b.line && L[b.line].spk;
  for (const [name, s] of Object.entries(actors)) {
    let target = s.look;
    if (Array.isArray(target) && Array.isArray(target[0])) { /* timed list: [[t, target], ...] */ target = [...target].reverse().find(x => lt >= x[0])?.[1] ?? target[0][1]; }
    if (target === undefined || target === 'speaker') target = spk && spk !== name && actors[spk] ? spk : s.idleLook;
    const v = typeof target === 'string' ? headOf(target, actors) : target;
    // turn the body toward whoever he's looking at once the head alone can't get there (no owl necks)
    // (no automatic body turns: people stay planted where they were staged and only turn their heads)
    const sm = smooth[name] ||= {look: v, yaw: s.yaw, beat: -1};
    if (sm.beat !== b.run.start) { sm.cut = true; sm.beat = b.run.start; }
    const rate = s.slowLook ? 0.04 : 0.09; // unhurried head turns
    if (v) sm.look = sm.cut || !sm.look ? v : lerp(sm.look, v, rate);
    sm.yaw = sm.cut ? s.yaw : sm.yaw + wrap(s.yaw - sm.yaw) * 0.16; sm.cut = false;
    s.look = sm.look; s.yaw = sm.yaw;
  }
  // camera
  const c = b.vcam || CAMS[b.shot];
  let cam = null;
  if (c) { const k = ss((t - b.run.start) / (b.run.end - b.run.start)); cam = {pos: lerp(c.pos, c.pos2 || c.pos, k), look: lerp(c.look, c.look2 || c.look, k), fov: c.fov || 40}; if (VERT && !NATIVE.has(b.shot)) cam.fov = vertFov(cam.fov); }
  if (cam && c.follow && actors[c.follow]) { const h = headOf(c.follow, actors); cam.look = [h[0], h[1] - 0.45, h[2]]; } // a hand-set pan that walks with one person
  const props = {};
  for (const [k, p] of Object.entries({...(stage.props || {}), ...(b.props || {})})) { props[k] = {...p}; for (const f of Object.keys(p)) if (typeof p[f] === 'function') props[k][f] = p[f](lt, b); }
  return {t, cam, actors, props};
}

// ---- phone cut: a close-up must show the speaker's face, with nobody in the way. If the hand-set angle sees the back of
// his helmet or someone's body blocks him, swing the camera round him (same distance, same height) until both are fine.
const camFixes = [];
async function fixCams(p) { if (!VERT) return;
  const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)], norm = v => { const n = Math.hypot(...v) || 1; return [v[0] / n, v[1] / n]; };
  for (const [i, b] of ep.beats.entries()) {
    if (!CAMS[b.shot]) continue;
    const who = b.shot.split('_')[0], silent = !b.line && ep.speakers && Object.values(ep.speakers).some(n => n.toLowerCase() === who); // a reaction shot on one person
    if (!b.line && !silent) continue;
    const c = CAMS[b.shot], spk = b.line ? L[b.line].spk : who[0].toUpperCase() + who.slice(1), st = state(b.line ? b.lineStart + L[b.line].dur * 0.5 : b.start + b.len * 0.5), s = st.actors[spk];
    if (!s || s.pose) continue;
    const S = headOf(spk, st.actors);
    if (Math.hypot(c.look[0] - S[0], c.look[2] - S[2]) > 0.9) continue; // a group shot, not a shot of the speaker
    const body = [Math.sin(s.yaw), Math.cos(s.yaw)], face = s.look ? norm([s.look[0] - S[0], s.look[2] - S[2]]) : body;
    const facing = norm([face[0] + body[0], face[1] + body[1]]);          // the helmet points between body and gaze
    const v0 = [c.pos[0] - S[0], c.pos[2] - S[2]];
    const hf = Math.atan(Math.tan((NATIVE.has(b.shot) ? (c.fov || 40) : vertFov(c.fov || 40)) * rad / 2) * 9 / 16);
    // ok(v, O, LK): camera at O+v aimed at LK sees the speaker's face, nobody blocks him, nobody is sliced by the frame edge or fills the lens
    let maxTurn = 55;
    const ok = (v, O, LK) => { const P = [O[0] + v[0], c.pos[1], O[2] + v[1]], u = norm([P[0] - S[0], P[2] - S[2]]);
      if (Math.acos(Math.max(-1, Math.min(1, u[0] * facing[0] + u[1] * facing[1]))) > maxTurn * Math.PI / 180) return false;
      return Object.entries(st.actors).every(([n, a]) => { if (n === spk || !a || !a.pos) return true;
        const ax = a.pos[0] - P[0], az = a.pos[2] - P[2], dx = S[0] - P[0], dz = S[2] - P[2], L2 = dx * dx + dz * dz, t = (ax * dx + az * dz) / L2;
        if (t < 0.03 || t > 0.97) return true;
        const y = P[1] + (S[1] - P[1]) * t, base = a.pos[1] ?? 0;
        return Math.hypot(P[0] + dx * t - a.pos[0], P[2] + dz * t - a.pos[2]) > 0.65 || y > base + 2.0 || y < base; })
      && Object.entries(st.actors).every(([n, a]) => { if ((n === spk && Math.hypot(LK[0] - S[0], LK[2] - S[2]) < 0.3) || !a || !a.pos) return true; // framing his row: he must not be sliced either
        const ax = a.pos[0] - P[0], az = a.pos[2] - P[2], d = Math.hypot(ax, az), vx = LK[0] - P[0], vz = LK[2] - P[2];
        const ang = Math.abs(Math.atan2(ax * vz - az * vx, ax * vx + az * vz)), w = Math.atan(0.6 / Math.max(d, 0.1));
        if (ax * vx + az * vz < 0) return true;                       // behind the camera
        if (d < 1.6) return ang > hf + w;                             // right in front of the lens: must be fully out of frame
        if (d < Math.hypot(S[0] - P[0], S[2] - P[2]) - 1.0) return ang > hf + w; // nobody stands between the lens and him: no shooting over the other team
        return ang < hf - w || ang > hf + w; }); };
    let best = null;
    for (const mt of [55, 70, 85]) { if (best) break; maxTurn = mt;
    const cand = [{v: v0, O: S, LK: c.look, deg: 0, sc: 1, orig: true}];  // the hand-set camera first, then the smallest swing, pulling back before swinging further
    const gen = (O, LK, base, tag) => { for (let k = 0; k <= 12; k++) for (const sc of [1, 1.3, 1.6, 2.0, 2.4, 3.0]) for (const sg of k ? [1, -1] : [1]) { const v = rot(base, sg * k * 15 * Math.PI / 180).map(x => x * sc); if (ok(v, O, LK)) cand.push({v, O, LK, deg: sg * k * 15, sc, tag}); } };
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
    if (!best) { camFixes.push(`${i} ${b.shot} ${b.line}: NO CLEAN ANGLE, kept as set`); continue; }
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
  f.push(`[0]lowpass=f=420,highpass=f=60,volume=0.10,afade=t=in:d=1.5,afade=t=out:st=${(TOTAL - 1.5).toFixed(2)}:d=1.5[wind]`);
  const mix = ['[wind]'];
  let n = 1;
  { // intro theme, ducked out as the first line starts
    const first = ep.beats.find(b => b.line).lineStart;
    ins.push('-i', path.resolve('web/theme.wav'));
    f.push(`[${n}]volume=0.75,afade=t=out:st=${Math.max(0, first - 0.3).toFixed(2)}:d=1.2[v${n}]`); mix.push(`[v${n}]`); n++;
  }
  for (const b of ep.beats) {
    if (b.line) {
      ins.push('-i', L[b.line].file);
      f.push(`[${n}]aresample=48000,loudnorm=I=-17:TP=-2:LRA=7,adelay=${Math.round(b.lineStart * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++;
    }
    for (const at of b.thuds || []) {
      ins.push('-i', thud); f.push(`[${n}]volume=0.9,adelay=${Math.round((b.start + at) * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++;
    }
  }
  if (ep.title) { // title sting: a snare roll into a low boom
    const snare = path.join(OUT, 'snare.wav');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', "aevalsrc='(random(0)*2-1)*exp(-t*38)*0.7+0.3*sin(2*PI*190*t)*exp(-t*45)':s=48000:d=0.25", '-af', 'highpass=f=900', '-ac', '1', snare]);
    [0, 0.14, 0.26, 0.36, 0.44, 0.5, 0.55, 0.59, 0.62].forEach((o, i) => { ins.push('-i', snare); f.push(`[${n}]volume=${(0.35 + i * 0.06).toFixed(2)},adelay=${Math.round((ep.title.at + o) * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++; });
    ins.push('-i', thud); f.push(`[${n}]volume=1.6,adelay=${Math.round((ep.title.at + 0.72) * 1000)}:all=1[v${n}]`); mix.push(`[v${n}]`); n++;
  }
  f.push(`${mix.join('')}amix=inputs=${mix.length}:normalize=0:duration=longest,atrim=0:${TOTAL.toFixed(3)},alimiter=limit=0.9[a]`);
  const wav = path.join(OUT, 'mix.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...ins, '-filter_complex', f.join(';'), '-map', '[a]', '-ac', '2', wav]);
  return wav;
}

(async () => {
  const br = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--allow-file-access-from-files', '--enable-unsafe-swiftshader']});
  const p = await br.newPage({viewport: {width: VW, height: VH}});
  p.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await p.goto((process.env.FILM_URL || 'file://' + path.resolve('web/film.html')) + `?w=${VW}&h=${VH}${process.env.FILM_Q || ""}`); await p.waitForFunction('window.done', null, {timeout: 180000}); // FILM_URL: served over http where the browser blocks file:// loads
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
    for (const f of fs.readdirSync(OUT)) if (f.startsWith('still_')) fs.unlinkSync(path.join(OUT, f));
    const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null; // ONLY=0,5,9: just those beats
    for (const [i, b] of ep.beats.entries()) {
      if (ONLY && !ONLY.includes(i)) continue;
      const t = b.start + b.len * (b.stillAt ?? 0.6), d = await p.evaluate(s => film.render(s), state(t));
      fs.writeFileSync(path.join(OUT, `still_${String(i).padStart(2, '0')}_${b.shot}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    }
    await br.close(); return;
  }
  const audio = soundtrack();
  const title = ep.title ? [`drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='HOSTILE TERMS':fontsize=${VERT ? 62 : 92}:fontcolor=white:x=(w-tw)/2:y=(h-th)/2-40:enable='between(t,${ep.title.at},${TOTAL})'`,
    `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='${ep.title.sub}':fontsize=${VERT ? 30 : 40}:fontcolor=0xd9a91c:x=(w-tw)/2:y=(h-th)/2+60:enable='between(t,${ep.title.at + 0.4},${TOTAL})'`] : [];
  const cards = ep.beats.filter(b => b.text).map(b => `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${b.text}':fontsize=54:fontcolor=white:x=(w-tw)/2:y=(h-th)/2:enable='between(t,${b.start.toFixed(2)},${(b.start + b.len).toFixed(2)})'`);
  // burned-in captions (most TikTok viewers watch muted): speaker name in gold, the line in white, above the app's buttons
  const TX = Object.fromEntries(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../studio/hostile_terms', ep.id + '.json'))).lines.map(([id, , tx]) => [id, tx]));
  const ts = x => { const cs = Math.round(x * 100); return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, '0')}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`; };
  const assEsc = t => t.replace(/[{}\\]/g, '');
  const ass = path.join(OUT, 'captions.ass');
  fs.writeFileSync(ass, `[Script Info]\nScriptType: v4.00+\nPlayResX: ${VW}\nPlayResY: ${VH}\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: C,DejaVu Sans,${VERT ? 40 : 44},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,4,1,2,60,60,${VERT ? 300 : 60},1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n` +
    ep.beats.filter(b => b.line && TX[b.line]).map(b => `Dialogue: 0,${ts(b.lineStart)},${ts(b.lineStart + L[b.line].dur + 0.15)},C,,0,0,0,,{\\c&H1CA9D9&}${L[b.line].spk.toUpperCase()}{\\c&HFFFFFF&}  ${assEsc(TX[b.line])}`).join('\n') + '\n');
  const vf = [`subtitles=${ass}`, ...title, ...cards].join(','); // no vignette or film grain: the plain frames match re-rendered patches exactly

  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
    '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
    process.env.PATCH ? path.join(OUT, 'patch_scratch.mp4') : path.join(OUT, `${ep.file}${VERT ? ' - Vertical' : ''}.mp4`)], {stdio: ['pipe', 'inherit', 'inherit']}); // a patch run must never touch the finished episode
  const PATCH = process.env.PATCH && process.env.PATCH.split(',').map(Number); // PATCH=a,b: re-render just frames a..b-1 as JPEGs into out/<id>/patch (spliced in afterwards)
  if (PATCH) { ff.kill(); const pd = path.join(OUT, 'patch'); fs.rmSync(pd, {recursive: true, force: true}); fs.mkdirSync(pd);
    for (let i = PATCH[0]; i < PATCH[1]; i++) fs.writeFileSync(path.join(pd, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from((await p.evaluate(s => film.render(s), state(i / FPS))).split(',')[1], 'base64'));
    await br.close(); console.log('patch done', pd); return; }
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const d = await p.evaluate(s => film.render(s), state(i / FPS));
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close();
  console.log('done', path.join(OUT, `${ep.file}${VERT ? ' - Vertical' : ''}.mp4`));
})();

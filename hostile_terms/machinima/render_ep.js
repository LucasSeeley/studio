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
  L[id] = {file: f, spk, dur: s.length / rate, env: sm};
}

// ---- lay the beats out on the clock ----
if (ep.beats[0].dur && ep.beats[0].dur < 5.2) ep.beats[0].dur = 5.2; // room for the intro theme to land before anyone talks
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
  for (const s of Object.values(actors)) for (const k of Object.keys(s)) if (typeof s[k] === 'function') s[k] = s[k](lt, b); // stage or beat values that move over time
  // who is talking
  if (b.line) { const li = L[b.line], k = Math.floor((t - b.lineStart) * FPS); if (k >= 0 && k < li.env.length && actors[li.spk]) actors[li.spk].talk = li.env[k]; }
  // look targets: actor names resolve to heads; default = current speaker
  const spk = b.line && L[b.line].spk;
  for (const [name, s] of Object.entries(actors)) {
    let target = s.look;
    if (Array.isArray(target) && Array.isArray(target[0])) { /* timed list: [[t, target], ...] */ target = [...target].reverse().find(x => lt >= x[0])?.[1] ?? target[0][1]; }
    if (target === undefined || target === 'speaker') target = spk && spk !== name && actors[spk] ? spk : s.idleLook;
    const v = typeof target === 'string' ? headOf(target, actors) : target;
    const sm = smooth[name] ||= {look: v, yaw: s.yaw, beat: -1};
    if (sm.beat !== b.run.start) { sm.cut = true; sm.beat = b.run.start; }
    const rate = s.slowLook ? 0.05 : 0.22;
    if (v) sm.look = sm.cut || !sm.look ? v : lerp(sm.look, v, rate);
    sm.yaw = sm.cut ? s.yaw : sm.yaw + (s.yaw - sm.yaw) * 0.18; sm.cut = false;
    s.look = sm.look; s.yaw = sm.yaw;
  }
  // camera
  const c = CAMS[b.shot];
  let cam = null;
  if (c) { const k = ss((t - b.run.start) / (b.run.end - b.run.start)); cam = {pos: lerp(c.pos, c.pos2 || c.pos, k), look: lerp(c.look, c.look2 || c.look, k), fov: c.fov || 40}; if (VERT && !NATIVE.has(b.shot)) cam.fov = vertFov(cam.fov); }
  if (cam && c.follow && actors[c.follow]) { const h = headOf(c.follow, actors); cam.look = [h[0], h[1] - 0.45, h[2]]; } // a hand-set pan that walks with one person
  const props = {};
  for (const [k, p] of Object.entries({...(stage.props || {}), ...(b.props || {})})) { props[k] = {...p}; for (const f of Object.keys(p)) if (typeof p[f] === 'function') props[k][f] = p[f](lt, b); }
  return {t, cam, actors, props};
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
  await p.goto((process.env.FILM_URL || 'file://' + path.resolve('web/film.html')) + `?w=${VW}&h=${VH}`); await p.waitForFunction('window.done', null, {timeout: 180000}); // FILM_URL: served over http where the browser blocks file:// loads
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
    for (const [i, b] of ep.beats.entries()) {
      const t = b.start + b.len * (b.stillAt ?? 0.6), d = await p.evaluate(s => film.render(s), state(t));
      fs.writeFileSync(path.join(OUT, `still_${String(i).padStart(2, '0')}_${b.shot}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    }
    await br.close(); return;
  }
  const audio = soundtrack();
  const title = ep.title ? [`drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='HOSTILE TERMS':fontsize=${VERT ? 62 : 92}:fontcolor=white:x=(w-tw)/2:y=(h-th)/2-40:enable='between(t,${ep.title.at},${TOTAL})'`,
    `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='${ep.title.sub}':fontsize=${VERT ? 30 : 40}:fontcolor=0xd9a91c:x=(w-tw)/2:y=(h-th)/2+60:enable='between(t,${ep.title.at + 0.4},${TOTAL})'`] : [];
  const cards = ep.beats.filter(b => b.text).map(b => `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${b.text}':fontsize=54:fontcolor=white:x=(w-tw)/2:y=(h-th)/2:enable='between(t,${b.start.toFixed(2)},${(b.start + b.len).toFixed(2)})'`);
  const vf = ['vignette=PI/5', 'noise=alls=3:allf=t', ...title, ...cards].join(',');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
    '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
    path.join(OUT, `${ep.file}${VERT ? ' - Vertical' : ''}.mp4`)], {stdio: ['pipe', 'inherit', 'inherit']});
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const d = await p.evaluate(s => film.render(s), state(i / FPS));
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close();
  console.log('done', path.join(OUT, `${ep.file}${VERT ? ' - Vertical' : ''}.mp4`));
})();

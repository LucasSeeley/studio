// Hand-picked framings for the tall 9:16 phone cut (fov = vertical degrees, used as is).
// Characters are given by where they stand ([x, y|null, z], null = ground); heads sit 1.62 m up.
// axis(A, B, side) keeps every shot of a two-person exchange on one side of the line between them (the 180-degree rule).
const head = p => [p[0], (p[1] ?? 0) + 1.62, p[2]];
const flat = (a, b) => { const d = [b[0] - a[0], b[2] - a[2]], n = Math.hypot(...d); return [d[0] / n, d[1] / n, n]; };
const at = (p, dx, dz, y) => [p[0] + dx, y, p[2] + dz];

// medium close-up on `a` (looking toward `b`), camera swung `ang` degrees off their eyeline toward `side`
function single(a, b, side, {dist = 2.1, ang = 28, fov = 40, drop = 0.42, up = -0.05} = {}) {
  dist = Math.max(dist, 4.7); drop = Math.max(drop, 0.72); // Lucas: no close-ups, ever. Red vs Blue singles show the whole soldier, head to boots, with ground around them
  const A = head(a), [dx, dz] = flat(a, b), [px, pz] = [-dz * side, dx * side], r = ang * Math.PI / 180;
  const cx = dx * Math.cos(r) + px * Math.sin(r), cz = dz * Math.cos(r) + pz * Math.sin(r);
  return {pos: at(A, cx * dist, cz * dist, A[1] + up), look: [A[0], A[1] - drop, A[2]], fov};
}
// over b's shoulder onto a
function ots(a, b, side, {back = 1.15, wide = 0.34, fov = 40, drop = 0.32} = {}) {
  const A = head(a), B = head(b), [dx, dz] = flat(a, b), [px, pz] = [-dz * side, dx * side];
  return {pos: at(B, dx * back + px * wide, dz * back + pz * wide, B[1] + 0.02), look: [A[0], A[1] - drop, A[2]], fov};
}
// both in frame: camera off the line at `ang` degrees from it so they stagger in depth and fit the narrow frame
function two(a, b, side, {ang = 38, fov = 50, pad = 0.7, drop = 0.35, y = 0} = {}) {
  const A = head(a), B = head(b), [dx, dz, s] = flat(a, b), [px, pz] = [-dz * side, dx * side], r = ang * Math.PI / 180;
  const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
  const hf = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16), d = (s * Math.sin(r) / 2 + pad) / Math.tan(hf);
  const cx = -dx * Math.cos(r) + px * Math.sin(r), cz = -dz * Math.cos(r) + pz * Math.sin(r); // looking from a's end of the line
  return {pos: at(m, cx * d, cz * d, m[1] + y), look: [m[0], m[1] - drop, m[2]], fov};
}
// everyone in `ps` in one tall frame, seen from direction `from` (a point the camera sits toward); knees-up for 2-3 people, full body for more
function group(ps, from, {fov = 52, pad = 0.6, y = 0.2, drop = 0.55} = {}) {
  const H = ps.map(head), m = [0, 1, 2].map(i => H.reduce((a, h) => a + h[i], 0) / H.length);
  const [dx, dz] = flat(m, from), half = Math.max(...H.map(h => Math.abs((h[0] - m[0]) * -dz + (h[2] - m[2]) * dx))) + pad;
  const hf = Math.atan(Math.tan(fov * Math.PI / 360) * 9 / 16), d = Math.max(half / Math.tan(hf), 3.2);
  return {pos: [m[0] + dx * d, m[1] + y, m[2] + dz * d], look: [m[0], m[1] - drop, m[2]], fov};
}
const axis = (A, B, side) => ({
  on: (who, o) => who === A ? single(A, B, side, o) : single(B, A, -side, o),
  ots: (who, o) => who === A ? ots(A, B, side, o) : ots(B, A, -side, o),
  two: (who = A, o) => who === A ? two(A, B, side, o) : two(B, A, -side, o), // camera at `who`'s end of the line
});
// an episode's existing close-up kept where it is, re-lensed for the tall frame: ~1.8 m of frame height at the subject
const tall = (c, h = 1.8) => ({pos: c.pos, look: [c.look[0], c.look[1] - 0.2, c.look[2]], fov: 2 * Math.atan(h / 2 / Math.hypot(c.pos[0] - c.look[0], c.pos[2] - c.look[2])) * 180 / Math.PI});
module.exports = {single, ots, two, group, axis, head, tall};

if (require.main === module) { // self-check: a single sits off the eyeline on the asked side, and both axis singles share a side of the line
  const A = [0, null, 0], B = [4, null, 0], x = axis(A, B, 1), s1 = x.on(A), s2 = x.on(B);
  console.assert(s1.pos[0] > 0 && s1.pos[2] > 0 && s2.pos[0] < 4 && s2.pos[2] > 0, 'same side', s1.pos, s2.pos);
  console.assert(Math.abs(Math.hypot(s1.pos[0], s1.pos[2]) - 2.1) < 1e-9, 'dist');
  const t = two(A, B, 1); console.assert(t.pos[2] > 0 && t.pos[0] < 2, 'two-shot from A end, on the side', t.pos);
  console.log('shots ok');
}

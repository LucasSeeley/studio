// Season 2 demo short "Shadow" (~33 s): Knack is standing in the long late-afternoon shadow of Bolt's bunker, which Bolt says is theirs. Fully deadpan.
// Staging (worked out from the sun): the bunker's shadow runs off its side across the sand; Knack stands inside it, Bolt a few metres on, in the sun.
// Coordinates: at(U, V) = Bolt's bunker centre + U along the line between the teams + V straight down the shadow (away from the bunker).
const PI = Math.PI, u = [-Math.cos(2.3), Math.sin(2.3)], n = [-u[1], u[0]], C = [24, 0];
const at = (a, b, y = null) => [C[0] + u[0] * a + n[0] * b, y, C[1] + u[1] * a + n[1] * b];
const FACE_U = Math.atan2(u[0], u[1]), FACE_BACK = FACE_U - PI;
const KA = 3.2, BA = 8.0, V = 6.6; // Knack's line (well inside the shadow), Bolt's (2 m clear of its edge, in the sun), distance down the shadow
const SPOT = {Pip: [KA, V - 1.05], Ryze: [KA, V], Fitz: [KA, V + 1.05], Brick: [BA, V - 1.05], Zane: [BA, V], Jett: [BA, V + 1.05]};
const stand = (name, yaw) => ({pos: at(...SPOT[name]), yaw, idleLook: 'speaker'});
const all = {Ryze: stand('Ryze', FACE_U), Pip: stand('Pip', FACE_U - 0.2), Fitz: stand('Fitz', FACE_U + 0.2),
  Zane: stand('Zane', FACE_BACK), Brick: stand('Brick', FACE_BACK - 0.2), Jett: stand('Jett', FACE_BACK + 0.2)};
// every camera stays on the +n side of the line between the teams (180-degree rule): Knack always screen-left, Bolt screen-right
// the two group angles creep forward a little more every time we come back to them, so the intercutting reads as two slow push-ins
const bolt = k => ({pos: at(KA + 0.35 + k * 0.07, V + 0.5, 1.55), pos2: at(KA + 0.42 + k * 0.07, V + 0.5, 1.55), look: at(BA + 3.4, V - 0.1, 0.92), fov: 64, push: 0, focus: BA - KA + 0.2});
const knack = k => ({pos: at(BA - 0.35 - k * 0.07, V + 0.5, 1.55), pos2: at(BA - 0.42 - k * 0.07, V + 0.5, 1.55), look: at(KA - 3.4, V - 0.1, 0.92), fov: 64, push: 0, focus: BA - KA + 0.2});
const ep = module.exports = {
  id: 's2demo3', file: 'Hostile Terms - Season 2 Demo', out: 's2demo', keepOpen: true, voiceDir: 'voices_s2demo3/lines',
  speakers: {z1: 'Zane', f1: 'Fitz', z2: 'Zane', b1: 'Brick', f2: 'Fitz', z3: 'Zane', p1: 'Pip', z4: 'Zane', p2: 'Pip', b2: 'Brick', f3: 'Fitz', z5: 'Zane', j1: 'Jett', f4: 'Fitz', j2: 'Jett'},
  title: {sub: 'Season 2'},
  stages: {all},
  cams: {
    // open high over Knack's shoulder and crane down, drifting round: Bolt's bunker, its long shadow with Knack standing in it, Bolt in the sun, the canyon
    open_wide: {pos: at(-3.5, 17, 8.5), pos2: at(-1.6, 14.5, 5.6), look: at(5.6, 5.0, 0.6), look2: at(5.6, 5.6, 0.9), fov: 55, push: 0},
    ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(k => [['b' + k], bolt(k)])), ...Object.fromEntries([0, 1, 2, 3, 4].map(k => [['k' + k], knack(k)])),
    // side-on two-shot with a slow orbit, both teams in profile, the shadow line on the sand between them
    side: {pos: at(4.0, V + 14.5, 2.6), pos2: at(7.2, V + 14.2, 2.4), look: at((KA + BA) / 2, V - 0.3, 1.0), fov: 46, push: 0, focus: 14.8},
    // Jett's button: a slow push in on the Bolt line from off its shoulder, Jett nearest the lens, the others staggered behind him
    jett: {pos: at(KA + 1.2, V + 2.7, 1.6), pos2: at(KA + 1.8, V + 2.5, 1.55), look: at(BA, V + 0.2, 1.35), fov: 58, push: 0, focus: 4.6},
    // closing pull-back rises over the camp so the whole canyon opens up under the title
    end_hold: {pos: at(-1.6, 14.5, 5.6), pos2: at(-7, 20, 10), look: at(5.6, 5.6, 0.9), look2: at(5.6, 4.5, 1.2), fov: 55, push: 0},
  },
  beats: [
    {shot: 'open_wide', stage: 'all', dur: 2.9},
    {shot: 'b0', stage: 'all', line: 'z1', pre: 0.3, post: 0.1, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'k0', stage: 'all', line: 'f1', pre: 0.25, post: 0.1},
    {shot: 'b1', stage: 'all', line: 'z2', pre: 0.15, post: 0.1, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'b1', stage: 'all', line: 'b1', pre: 0.1, post: 0.1, acts: {Brick: {look: 'Fitz'}}},
    {shot: 'k1', stage: 'all', line: 'f2', pre: 0.2, post: 0.1, acts: {Fitz: {look: 'Brick'}}},
    {shot: 'b2', stage: 'all', line: 'z3', pre: 0.4, post: 0.2, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'side', stage: 'all', line: 'p1', pre: 0.35, post: 0.1, acts: {Pip: {look: 'Zane'}}},
    {shot: 'side', stage: 'all', line: 'z4', pre: 0.15, post: 0.25, acts: {Zane: {look: 'Pip'}, Pip: {look: 'Zane'}}},
    {shot: 'k2', stage: 'all', line: 'p2', pre: 0.15, post: 0.1, acts: {Pip: {look: 'Zane'}}},
    {shot: 'b3', stage: 'all', line: 'b2', pre: 0.2, post: 0.1, acts: {Brick: {look: 'Pip'}}},
    {shot: 'k3', stage: 'all', line: 'f3', pre: 0.15, post: 0.05, acts: {Fitz: {look: 'Brick'}}},
    {shot: 'b4', stage: 'all', line: 'z5', pre: 0.1, post: 0.25, acts: {Zane: {look: 'Fitz'}}},
    {shot: 'b4', stage: 'all', line: 'j1', pre: 0.15, post: 0.1, acts: {Jett: {look: 'Fitz'}}},
    {shot: 'k4', stage: 'all', line: 'f4', pre: 0.15, post: 0.1, acts: {Fitz: {look: 'Jett'}}},
    {shot: 'jett', stage: 'all', line: 'j2', pre: 0.45, post: 1.0, acts: {Jett: {look: 'Fitz'}}},
    {shot: 'end_hold', stage: 'all', dur: 3.3, titleCard: true},
  ],
};
ep.vcams = ep.cams;

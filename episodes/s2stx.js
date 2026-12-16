// Test only (not an episode): Brick holding his cookie from a few angles, to pick the cleanest
const base = require('./s2st.js');
const b = base.beats.find(x => x.line === 'b4');
const ep = module.exports = {...base, id: 's2stx', file: 'Hostile Terms - test - cookie angles', out: 's2stx', title: undefined, beats: ['brick1', 'brick1o', 'brick1w', 'brick1f'].map(shot => ({...b, shot}))};

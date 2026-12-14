// Season 2 look test: the opening of Ep 10 ("Arms Race") re-shot in the new look, ~15 s
const ep = {...require('./ep10')};
ep.beats = ep.beats.slice(6, 10).map(b => ({...b}));
delete ep.title;
ep.out = 's2test_a'; ep.file = 'Hostile Terms - Season 2 look test A';
module.exports = ep;

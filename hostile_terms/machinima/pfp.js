// square profile-picture renders from the show's own set and characters
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const at = (a, b, y = null) => [-a, y, -8.5 - b];               // same ground as episodes 8-11, in front of the big rock
const head = (a, b) => at(a, b, 1.62);
const stand = (a, b, yaw, look) => ({pos: at(a, b), yaw, look, talk: 0});
const TO_CAM = Math.PI;                                          // facing the camera side (-z)
const shots = {
  faceoff: {actors: {Ryze: stand(-0.3, 0, -Math.PI / 2, head(0.3, 0)), Zane: stand(0.3, 0, Math.PI / 2, head(-0.3, 0))},
    cam: {pos: at(0, 2.0, 1.72), look: at(0, 0, 1.6), fov: 24}},
  pip: {actors: {Pip: stand(0, 0, TO_CAM + 0.2, at(0.35, 1.7, 1.05))}, cam: {pos: at(0.35, 1.7, 1.05), look: at(0.05, 0, 1.42), fov: 31}},
  pip2: {actors: {Pip: stand(0, 0, TO_CAM - 0.35, at(0.8, 3, 1.75))}, cam: {pos: at(0.55, 1.6, 0.95), look: at(0, 0, 1.45), fov: 32}},
  squad: {actors: Object.fromEntries(['Brick', 'Zane', 'Jett', 'Pip', 'Ryze', 'Fitz'].map((n, i) => [n, stand(-1.5 + i * 0.6 + (i > 2 ? 0.3 : -0.3), Math.abs(i - 2.5) * 0.25, TO_CAM + (i - 2.5) * 0.08, at(0, 6, 1.4))])),
    cam: {pos: at(0, 6.4, 1.0), look: at(0, 0, 1.15), fov: 42}},
};
(async () => {
  const br = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--allow-file-access-from-files', '--enable-unsafe-swiftshader']});
  const p = await br.newPage({viewport: {width: 1080, height: 1080}});
  p.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await p.goto('file://' + path.resolve('web/film.html') + '?w=1080&h=1080'); await p.waitForFunction('window.done', null, {timeout: 180000});
  for (const [name, s] of Object.entries(shots).filter(([n]) => !process.argv[2] || process.argv.slice(2).includes(n))) {
    for (let k = 0; k < 3; k++) await p.evaluate(st => film.render(st), {t: 2 + k / 30, ...s}); // let poses settle
    const d = await p.evaluate(st => film.render(st), {t: 2.1, ...s});
    fs.writeFileSync(`out/pfp/${name}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log(name);
  }
  await br.close();
})();

// Pictures of a change of view at exact times: the only way to see a flash or overlapping
// text, which the first and last frame hide. The animations are paused and moved by hand.
//   node tools/browser/frames.mjs <folder> <WxH> <from> <to> [ms,ms,...]
//   node tools/browser/frames.mjs /tmp/turn 1440x780 home projects
import { mkdirSync } from 'node:fs';
import { launch, site, sleep } from './chrome.mjs';

const [folder, size, from, to, times = '0,80,160,240,320,400,480,560'] = process.argv.slice(2);
if (!to) throw new Error('Usage: frames.mjs <folder> <WxH> <from> <to> [ms,...]');
mkdirSync(folder, { recursive: true });
const server = await site();
const browser = await launch();
await browser.size(...size.split('x').map(Number));
await browser.navigate(`${server.url}/#${from}`);
await browser.live();
await browser.evaluate(`(() => {
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = (change) => {
    const turn = start(change);
    turn.ready.then(() => { window.held = document.getAnimations(); held.forEach((a) => a.pause()); });
    return turn;
  };
  location.hash = '${to}';
})()`);
await sleep(700);
for (const time of times.split(',')) {
  await browser.evaluate(`held.forEach((a) => (a.currentTime = ${time})); new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(1))))`);
  await browser.shot(`${folder}/${time.padStart(4, '0')}.png`);
}
console.log(`${times.split(',').length} pictures in ${folder}`);
await browser.close();
server.close();
process.exit(0);

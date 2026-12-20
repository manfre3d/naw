// Changes of view with real clicks: each ends on the right page with nothing left over,
// Back and Forward included, and four quick clicks in a row end on the last.
//   node tools/browser/turns.mjs
// The frame times depend on the machine: compare them with a run on master.
import { checks, launch, site, sleep } from './chrome.mjs';

const server = await site();
const browser = await launch();
const { check, finish } = checks(browser, server);
const { evaluate } = browser;
const link = (hash) => `[...document.querySelectorAll('a[href="#${hash}"]')].find((a) => a.checkVisibility())`;
const press = async (hash) => browser.click(...await evaluate(`(() => { const r = ${link(hash)}.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`));
const STATE = `({ hash: location.hash, open: [...document.querySelectorAll('.panel:not([hidden])')].map((p) => p.id.replace('panel-', '')).join(),
  focus: document.activeElement.id, y: scrollY, turn: document.documentElement.dataset.turn ?? '' })`;
const FRAMES = `new Promise((done) => {
  const times = []; const start = performance.now(); let last = start;
  const tick = (now) => { times.push(now - last); last = now; now - start < 1100 ? requestAnimationFrame(tick) : done(Math.round(Math.max(...times.slice(2)))); };
  requestAnimationFrame(tick);
})`;

// A busy machine draws a turn slowly: one still there after three seconds is stuck.
const settle = async () => {
  for (let i = 0; i < 30 && await evaluate(`!!document.documentElement.dataset.turn`); i++) await sleep(100);
};

for (const [width, height] of [[1440, 780], [390, 844]]) {
  await browser.size(width, height, width < 700 ? 3 : 2);
  await browser.navigate(`${server.url}/?${width}`);
  await browser.live();
  for (const topic of ['projects', 'experience', 'skills', 'contacts', 'home']) {
    const frames = evaluate(FRAMES);
    await press(topic);
    const slowest = await frames;
    await settle();
    const now = await evaluate(STATE);
    check(`${width} ${topic} (slowest frame ${slowest} ms)`, now.open === topic && now.focus === `${topic}-title` && now.y === 0 && !now.turn, JSON.stringify(now));
  }
  await press('projects');
  await sleep(1000);
  const project = await evaluate(`[...document.querySelectorAll('.pick')].at(-1).hash.slice(1)`);
  await press(project);
  await sleep(1000);
  await press('experience');
  await sleep(1000);
  await evaluate('history.back()');
  await sleep(1000);
  let now = await evaluate(STATE);
  check(`${width} Back returns to the same project`, now.hash === `#${project}` && now.open === 'projects' && !now.turn, JSON.stringify(now));
  await evaluate('history.forward()');
  await sleep(1000);
  now = await evaluate(STATE);
  check(`${width} Forward`, now.open === 'experience', JSON.stringify(now));
  await evaluate(['skills', 'contacts', 'projects', 'home'].map((t, i) => `setTimeout(() => ${link(t)}.click(), ${i * 100})`).join(';'));
  await sleep(1800);
  now = await evaluate(STATE);
  check(`${width} quick clicks end on the last`, now.hash === '#home' && now.open === 'home' && !now.turn, JSON.stringify(now));
}
await browser.reducedMotion(true);
await evaluate(`window.turns = 0; const start = document.startViewTransition; document.startViewTransition = function () { turns++; return start.apply(this, arguments); }; ${link('projects')}.click()`);
await sleep(400);
check('reduced motion: the change is instant', await evaluate(`turns === 0 && !document.getElementById('panel-projects').hidden`));
await finish();

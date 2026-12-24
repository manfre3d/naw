// Uses the whole site as a reader would, on a computer and on a phone: topics, items,
// links between pages, Back, find-in-page, night, reduced motion, no WebGL, legal pages.
//   node tools/browser/tour.mjs
import { checks, launch, site, sleep } from './chrome.mjs';

const SIZES = [[1440, 780], [390, 844]];
const server = await site();
const browser = await launch();
const { check, finish } = checks(browser, server);
const { evaluate } = browser;
const go = async (hash, ms = 1000) => {
  await evaluate(`location.hash = '${hash}'`);
  await sleep(ms);
};
const isOpen = (topic) => evaluate(`!document.getElementById('panel-${topic}').hidden && document.querySelectorAll('.panel.is-active').length === 1`);

// Projects wakes the demos: noted here, not sent, so that a check wakes nothing.
await browser.before(`{
  const real = window.fetch;
  window.demoCalls = [];
  window.fetch = (url, options) => /onrender\\.com/.test(url) ? (demoCalls.push(url), Promise.resolve(new Response())) : real(url, options);
}`);

let topics;
for (const [width, height] of SIZES) {
  const at = (name) => `${width} ${name}`;
  await browser.size(width, height);
  await browser.navigate(`${server.url}/?${width}`);
  check(at('the scene runs'), await browser.live());
  topics = await evaluate(`[...document.querySelectorAll('.panel')].map((p) => p.id.replace('panel-', '')).reverse()`);
  check(at('no third-party request'), await evaluate(`performance.getEntriesByType('resource').every((r) => r.name.startsWith(location.origin)) && !demoCalls.length`));
  const fps = await evaluate(`new Promise((done) => {
    let frames = 0;
    const start = performance.now();
    const tick = () => { frames++; performance.now() - start < 2000 ? requestAnimationFrame(tick) : done(Math.round(frames / 2)); };
    tick();
  })`);
  console.log('    ', fps, 'frames per second');

  for (const topic of topics) {
    await go(topic);
    check(at(`${topic}: open, focused, at the top`), await isOpen(topic) && await evaluate(`document.activeElement.id === '${topic}-title' && scrollY === 0`));
    check(at(`${topic}: not wider than the window`), await evaluate(`document.documentElement.scrollWidth <= innerWidth`));
    const small = await evaluate(`[...document.querySelectorAll('.panel.is-active :is(button, a), header :is(button, a), .tab')]
      .filter((e) => e.checkVisibility() && e.getBoundingClientRect().width)
      .map((e) => [e.textContent.trim().slice(0, 18), Math.round(e.getBoundingClientRect().height)])
      .filter(([, high]) => high < ${width < 700 ? 44 : 24})`);
    check(at(`${topic}: targets large enough`), !small.length, JSON.stringify(small));
  }
  check(at('projects: each demo woken once'), await evaluate(`(() => {
    const demos = [...document.querySelectorAll('.project-links .btn-primary')].map((a) => a.getAttribute('href'));
    return demos.length > 0 && demoCalls.length === demos.length && demos.every((d) => demoCalls.includes(d));
  })()`), await evaluate(`demoCalls.join(' ')`));
  check(at('one h1'), await evaluate(`document.querySelectorAll('h1').length === 1`));

  await go('experience');
  const client = await evaluate(`(() => { const t = document.querySelectorAll('.toggle')[3]; t.click(); return t.getAttribute('aria-controls').replace('client-', ''); })()`);
  await sleep(900);
  check(at('a client opens and takes the address'), await evaluate(`location.hash === '#experience/${client}' && document.querySelectorAll('.client.is-open').length === 1 && !document.getElementById('client-${client}').hidden`));

  await go('skills');
  check(at('skills: every work links to something'), await evaluate(`[...document.querySelectorAll('a.work')].every((a) => {
    const [topic, item] = a.getAttribute('href').slice(1).split('/');
    return document.getElementById((topic === 'projects' ? 'project-' : 'client-') + item);
  })`));
  await evaluate(`document.querySelector('a.work[href^="#projects/"]').click()`);
  await sleep(900);
  check(at('from a work to its project'), await isOpen('projects'));
  await evaluate(`history.back()`);
  await sleep(900);
  check(at('Back returns to Skills'), await evaluate(`location.hash === '#skills'`) && await isOpen('skills'));

  await evaluate(`[...document.querySelectorAll('.detail')].at(-1).dispatchEvent(new Event('beforematch', { bubbles: true }))`);
  await sleep(900);
  check(at('find-in-page opens a closed client'), await isOpen('experience') && await evaluate(`![...document.querySelectorAll('.detail')].at(-1).hidden`));

  await go('contacts');
  await evaluate(`document.querySelector('.time').click()`);
  await go('home');
  check(at('night stays from page to page'), await evaluate(`document.querySelector('.hero-actions a').getAttribute('href') === '#projects'`));
}

await browser.reducedMotion(true);
await browser.size(...SIZES[0]);
await browser.navigate(`${server.url}/?still`);
await browser.live();
check('reduced motion: starts paused', await evaluate(`/Riprendi|Avvia|Play|Resume/.test(document.querySelector('.pause').textContent)`), await evaluate(`document.querySelector('.pause')?.textContent`));
for (const topic of topics) {
  await go(topic, 250);
  check(`reduced motion: ${topic} is still`, await evaluate(`!document.getAnimations().some((a) => a.playState === 'running')`));
}
await browser.reducedMotion(false);

await browser.before(`HTMLCanvasElement.prototype.getContext = () => null`);
for (const [width, height] of SIZES) {
  await browser.size(width, height);
  for (const topic of ['home', 'projects', 'contacts']) {
    await browser.navigate(`${server.url}/?flat-${width}-${topic}#${topic}`);
    await sleep(2000);
    check(`no WebGL ${width} ${topic}: the poster stays, no controls`, await isOpen(topic) && await evaluate(`!document.querySelector('.pause, .is-live') && document.querySelector('.scene-poster').naturalWidth > 0`));
  }
}
for (const page of ['privacy/', 'terms/', 'it/privacy/', 'it/terms/']) {
  await browser.navigate(`${server.url}/${page}`);
  await sleep(500);
  check(page, await evaluate(`document.querySelector('h1').textContent.length > 3 && document.documentElement.scrollWidth <= innerWidth`));
}
for (const [address, lang] of [['no-such-page', 'en'], ['no/such/page/', 'en'], ['it/nessuna/pagina', 'it']]) {
  for (const [width, height] of SIZES) {
    await browser.size(width, height);
    await browser.navigate(`${server.url}/${address}`);
    await sleep(700);
    check(`${width} ${address}: the site's own 404, in its language, with a way back`, await evaluate(`(async () => {
      const { status } = await fetch(location.href);
      const back = document.querySelector('main .btn-primary');
      return status === 404 && document.documentElement.lang === '${lang}' && document.querySelector('.figure').naturalWidth > 0
        && new URL(back.href).pathname === '${lang === 'it' ? '/it/' : '/'}' && document.documentElement.scrollWidth <= innerWidth;
    })()`));
  }
}
await finish();

// The scene on a slow line, on a fast one, and with a missing file. The box must stand
// where the pause button comes, at the same size, fill past half on the way (the meshes come
// gzipped, as online), with its caption whole on the screen and the megabytes in it, and go
// away if the scene fails.
//   node tools/browser/loading.mjs [folder for pictures]
import { mkdirSync } from 'node:fs';
import { checks, launch, site, sleep } from './chrome.mjs';

const folder = process.argv[2];
if (folder) mkdirSync(folder, { recursive: true });
const server = await site();
const browser = await launch();
const { check, finish } = checks(browser, server);
const speed = (mbps) => browser.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: mbps * 125000, uploadThroughput: 625000 });
const STATE = `(() => {
  const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.width, r.height].map((v) => +v.toFixed(1)); };
  const loading = document.querySelector('.loading');
  const note = document.querySelector('.note')?.getBoundingClientRect();
  return {
    loading: box(loading), percent: +loading?.getAttribute('aria-valuenow'),
    note: !!note && note.left >= 0 && note.right <= innerWidth && /MB/.test(document.querySelector('.note-bytes')?.textContent),
    pause: box(document.querySelector('button.pause')),
    live: !!document.querySelector('.scene-canvas.is-live'), poster: document.querySelector('.scene-poster')?.naturalWidth ?? 0,
  };
})()`;
await browser.send('Network.setCacheDisabled', { cacheDisabled: true });

for (const [width, height, mbps, lang] of [[1440, 780, 8, 'it'], [1440, 780, 8, 'en'], [1000, 600, 8, 'it'], [390, 844, 4, 'it'], [320, 640, 4, 'en'], [844, 390, 8, 'it']]) {
  const name = `${width}x${height} ${lang}`;
  await browser.size(width, height);
  await speed(mbps);
  browser.send('Page.navigate', { url: `${server.url}/${lang === 'it' ? 'it/' : ''}?${Math.random()}` });
  let box, end, pictured = false, noted = true;
  const percents = [];
  for (const stop = Date.now() + 30000; Date.now() < stop && !end; await sleep(60)) {
    const now = await browser.evaluate(STATE).catch(() => null);
    if (now?.loading) {
      box = now.loading;
      noted &&= now.note;
      percents.push(now.percent);
      if (folder && now.percent >= 45 && !pictured) pictured = !(await browser.shot(`${folder}/${width}x${height}-${lang}.png`));
    }
    if (now?.live) end = now;
  }
  check(`${name}: the box fills and becomes the button`, box && end?.pause && box.every((v, i) => Math.abs(v - end.pause[i]) <= 1) && percents.every((p, i) => !i || p >= percents[i - 1]) && Math.max(...percents) >= 50, JSON.stringify({ box, pause: end?.pause, percents: [...new Set(percents)] }));
  check(`${name}: the caption tells the megabytes, on the screen`, box && noted);
}

await browser.size(1440, 780);
await speed(1000);
const unwatch = await browser.before(`window.seen = false; new MutationObserver(() => { seen ||= !!document.querySelector('.loading'); }).observe(document, { childList: true, subtree: true })`);
await browser.navigate(`${server.url}/?fast`);
await browser.live();
check('fast line: no box', !(await browser.evaluate('seen')));
await unwatch();

// Every size of the texture: which one is asked for depends on the window.
await browser.before(`{ const get = window.fetch; window.fetch = (url, o) => /scene.rome[^/]*webp/.test(String(url))
  ? new Promise((done) => setTimeout(() => done(new Response('', { status: 404 })), 2500)) : get(url, o); }`);
await browser.navigate(`${server.url}/?missing`);
await sleep(1500);
check('missing file: the box shows while it waits', !!(await browser.evaluate(STATE)).loading);
await sleep(3000);
const after = await browser.evaluate(STATE);
check('missing file: the box goes, the poster stays', !after.loading && !after.pause && !after.live && after.poster > 0, JSON.stringify(after));
await finish();

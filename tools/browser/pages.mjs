// Does each page fit its window? Nothing to scroll from 1000x600 up, no cut text, 15px at least.
// Also saves a picture of each, to be looked at: the numbers do not see a bad layout.
//   node tools/browser/pages.mjs <folder> [topic[/item],...] [it,en] [WxH,...]
// Without topics: all of them, and every project and client.
import { mkdirSync } from 'node:fs';
import { checks, launch, site, sleep } from './chrome.mjs';

const [folder, topics, langs = 'it,en', sizes = '1000x600,1180x746,1280x600,1280x665,1366x641,1440x780,1920x950,390x844'] = process.argv.slice(2);
if (!folder) throw new Error('Name the folder for the pictures');
mkdirSync(folder, { recursive: true });

const MEASURE = `(() => {
  const panel = document.querySelector('.panel.is-active');
  const root = document.documentElement;
  const texts = [...panel.querySelectorAll('p, h2, h3, h4, button, a, li, span, small')].filter((e) =>
    e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
    // The role of an employer's band leaves on purpose when it does not fit.
    !e.closest('.visually-hidden, .job-role') && e.textContent.trim());
  const cut = texts.filter((e) => {
    const range = document.createRange();
    range.selectNodeContents(e);
    const box = range.getBoundingClientRect();
    if (!box.width) return false;
    if (box.right > innerWidth + 1 || box.bottom > root.scrollHeight + 1) return true;
    for (let up = e.parentElement; up && up !== panel; up = up.parentElement) {
      const { overflow, display } = getComputedStyle(up);
      if (overflow === 'visible' || display === 'contents') continue;
      const clip = up.getBoundingClientRect();
      if (box.bottom > clip.bottom + 2 || box.right > clip.right + 2) return true;
    }
    return false;
  });
  const own = texts.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  return {
    down: root.scrollHeight - innerHeight,
    across: root.scrollWidth - innerWidth,
    smallest: Math.min(...own.map((e) => parseFloat(getComputedStyle(e).fontSize))),
    cut: [...new Set(cut.map((e) => e.textContent.trim().slice(0, 30)))],
  };
})()`;

const server = await site();
const browser = await launch();
const { check, finish } = checks(browser, server);

let list = topics?.split(',').filter(Boolean);
if (!list?.length) {
  await browser.navigate(`${server.url}/`);
  await browser.live();
  list = await browser.evaluate(`[...new Set([
    ...[...document.querySelectorAll('.panel')].map((p) => p.id.replace('panel-', '')),
    ...[...document.querySelectorAll('.detail')].map((d) => 'experience/' + d.id.replace('client-', '')),
    ...[...document.querySelectorAll('.project-name')].map((p) => 'projects/' + p.id.replace('project-', '')),
  ])]`);
}

for (const topic of list) {
  for (const size of sizes.split(',')) {
    const [width, height] = size.split('x').map(Number);
    await browser.size(width, height);
    await browser.navigate(`${server.url}/?${Math.random()}#${topic}`);
    await browser.live();
    for (const lang of langs.split(',')) {
      await browser.language(lang);
      await sleep(700);
      const { down, across, smallest, cut } = await browser.evaluate(MEASURE);
      const oneScreen = (width >= 1000 && height >= 600 && width / height > 0.85) || topic === 'contacts';
      const wrong = [
        oneScreen && down > 0 && `scrolls ${down}px`,
        across > 0 && `${across}px too wide`,
        smallest < 15 && oneScreen && width >= 1000 && `text at ${smallest}px`,
        cut.length && `cut: ${cut.join(' | ')}`,
      ].filter(Boolean);
      check(`${topic} ${size} ${lang}`, !wrong.length, wrong.join(', '));
      await browser.shot(`${folder}/${topic.replace('/', '_')}-${size}-${lang}.png`);
    }
  }
}
await finish();

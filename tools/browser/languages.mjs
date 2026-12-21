// English at the root, Italian under /it/: what each page says before any script runs, that
// its links stay in its language and lead somewhere, and that IT/EN keeps the open topic.
//   node tools/browser/languages.mjs
import { checks, launch, site, sleep } from './chrome.mjs';

const ORIGIN = 'https://manfredipiraino.com/';
const server = await site();
const browser = await launch();
const { check, finish } = checks(browser, server);
const { evaluate } = browser;

// The HTML as a crawler gets it, with no script run.
await browser.size(1440, 780);
await browser.send('Emulation.setScriptExecutionDisabled', { value: true });
const HEAD = `(() => {
  const at = (selector, name) => document.querySelector(selector)?.getAttribute(name);
  const graph = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
  return {
    lang: document.documentElement.lang, title: document.title, robots: at('meta[name=robots]', 'content'),
    canonical: at('link[rel=canonical]', 'href'), ogUrl: at('meta[property="og:url"]', 'content'), locale: at('meta[property="og:locale"]', 'content'),
    alternates: [...document.querySelectorAll('link[hreflang]')].map((l) => l.hreflang + ' ' + l.getAttribute('href')).join(),
    descriptions: new Set([at('meta[name=description]', 'content'), at('meta[property="og:description"]', 'content'), at('meta[name="twitter:description"]', 'content')]).size,
    profile: graph.find((n) => n['@type'] === 'ProfilePage'), person: graph.find((n) => n['@type'] === 'Person'),
    description: at('meta[name=description]', 'content'), heading: document.querySelector('h1').textContent, text: document.querySelector('main').textContent,
    links: [...document.querySelectorAll('a[href], link[href]:not([hreflang]):not([rel=canonical]), img[src], script[src], source[srcset]')].map((e) => e.srcset ? new URL(e.srcset, document.baseURI).href : e.href || e.src)
      .filter((u) => u.startsWith(location.origin)),
    switch: [...document.querySelectorAll('.lang-btn')].map((a) => a.pathname).join(' '),
  };
})()`;
const seen = new Map();
for (const page of ['', 'privacy/', 'terms/']) {
  for (const lang of ['en', 'it']) {
    const path = (lang === 'it' ? 'it/' : '') + page;
    const name = `/${path}`;
    await browser.navigate(`${server.url}${name}`);
    const raw = await evaluate(HEAD);
    const url = ORIGIN + path;
    check(`${name}: language, address and alternates`, raw.lang === lang && raw.canonical === url && raw.ogUrl === url && raw.locale === (lang === 'it' ? 'it_IT' : 'en_GB')
      && raw.alternates === `en ${ORIGIN}${page},it ${ORIGIN}it/${page},x-default ${ORIGIN}${page}`, JSON.stringify({ ...raw, text: '', links: [] }));
    check(`${name}: one description everywhere`, raw.descriptions === 1 && raw.description.length > 60);
    check(`${name}: ${page ? 'stays out of results' : 'open to results'}`, raw.robots.startsWith(page ? 'noindex' : 'index'));
    check(`${name}: the text is in its language`, / (the|and) /.test(raw.text) === (lang === 'en') && / (che|non) /.test(raw.text) === (lang === 'it'));
    if (!page) check(`${name}: JSON-LD`, raw.profile.url === url && raw.profile.inLanguage === lang && raw.person['@id'] === `${ORIGIN}#person` && raw.person.description === raw.description, JSON.stringify(raw.profile));
    check(`${name}: IT/EN without scripts`, raw.switch === `/it/${page} /${page}`, raw.switch);
    const strays = raw.links.filter((u) => /\/(it\/)?((privacy|terms)\/)?(#.*)?$/.test(new URL(u).pathname + new URL(u).hash) && new URL(u).pathname.startsWith('/it/') !== (lang === 'it'));
    // The other language's home or legal page is linked once, by the switch.
    check(`${name}: links stay in the language`, strays.length === 1, strays.join(' '));
    for (const link of raw.links) seen.set(link.split('#')[0], name);
  }
}
const broken = [];
for (const [link, from] of seen) if (!(await fetch(link)).ok) broken.push(`${link} from ${from}`);
check(`${seen.size} local addresses answer`, !broken.length, broken.join(' '));
await browser.send('Emulation.setScriptExecutionDisabled', { value: false });

const STATE = `({ path: location.pathname, hash: location.hash, query: location.search, lang: document.documentElement.lang,
  canonical: document.querySelector('link[rel=canonical]').getAttribute('href'),
  open: document.querySelector('.panel.is-active')?.id.replace('panel-', ''), nav: document.querySelector('.bar-link')?.textContent,
  same: window.mark === 1 && document.querySelector('canvas') === window.canvas, time: document.documentElement.dataset.time ?? '', turn: document.documentElement.dataset.turn ?? '' })`;
for (const [width, height] of [[1440, 780], [390, 844]]) {
  await browser.size(width, height);
  await browser.navigate(`${server.url}/?visit=${width}`);
  await browser.live();
  const topics = await evaluate(`[...document.querySelectorAll('.panel')].map((p) => p.id.replace('panel-', '')).concat('projects/viva-voce', 'experience/faber')`);
  await evaluate(`window.mark = 1; window.canvas = document.querySelector('canvas'); document.querySelector('.time').click()`);
  await sleep(600);
  let lang = 'en';
  for (const hash of topics) {
    await evaluate(`location.hash = '${hash}'`);
    await sleep(900);
    for (let i = 0; i < 2; i++) {
      lang = lang === 'en' ? 'it' : 'en';
      await browser.language(lang);
      const now = await evaluate(STATE);
      check(`${width} ${hash} to ${lang}: same topic, scene, hour and query`, now.path === (lang === 'it' ? '/it/' : '/') && now.lang === lang && now.hash === `#${hash}` && now.open === hash.split('/')[0]
        && now.nav === (lang === 'it' ? 'Profilo' : 'Profile') && now.canonical === ORIGIN + (lang === 'it' ? 'it/' : '') && now.same && now.time === 'night' && now.query === `?visit=${width}` && !now.turn, JSON.stringify(now));
    }
  }
  await browser.language('it');
  await evaluate(`[...document.querySelectorAll('a[href="it/#skills"]')].find((a) => a.checkVisibility()).click()`);
  await sleep(900);
  let now = await evaluate(STATE);
  check(`${width} a topic clicked in Italian stays in Italian`, now.path === '/it/' && now.open === 'skills' && now.same && now.query, JSON.stringify(now));
  await evaluate(`history.go(-2)`);
  await sleep(1200);
  now = await evaluate(STATE);
  check(`${width} Back returns to English, on the topic it had`, now.path === '/' && now.lang === 'en' && now.open === 'experience' && now.nav === 'Profile' && now.same && !now.turn, JSON.stringify(now));
  await evaluate(`history.forward()`);
  await sleep(1200);
  now = await evaluate(STATE);
  check(`${width} Forward returns to Italian`, now.path === '/it/' && now.lang === 'it' && now.nav === 'Profilo', JSON.stringify(now));
}

await browser.navigate(`${server.url}/it/#projects/viva-voce`);
await sleep(1000);
let now = await evaluate(STATE);
check('a shared Italian address opens its project and keeps its slash', now.path === '/it/' && now.open === 'projects' && now.lang === 'it', JSON.stringify(now));

await browser.navigate(`${server.url}/it/privacy/`);
await sleep(500);
await browser.language('en');
now = await evaluate(`({ path: location.pathname, lang: document.documentElement.lang, title: document.title, focus: document.activeElement.className, robots: document.querySelector('meta[name=robots]').content })`);
check('legal page: switches in place', now.path === '/privacy/' && now.lang === 'en' && /^Privacy policy/.test(now.title) && now.robots.startsWith('noindex'), JSON.stringify(now));

await browser.reducedMotion(true);
await browser.navigate(`${server.url}/?still`);
await browser.live();
await evaluate(`window.turns = 0; const start = document.startViewTransition; document.startViewTransition = function () { turns++; return start.apply(this, arguments); }`);
await browser.language('it');
check('reduced motion: the language changes at once', await evaluate(`turns === 0 && document.documentElement.lang === 'it'`));
check('nothing is saved in the browser', await evaluate(`localStorage.length + sessionStorage.length === 0 && !document.cookie`));
await finish();

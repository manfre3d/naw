// Headless Chrome over its debugging protocol, and the built site to open in it.
// Plain Node, nothing to install. CHROME names the browser when it is not the macOS one.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createGzip } from 'node:zlib';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DIST = fileURLToPath(new URL('../../dist/naw/browser', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain',
};

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Serves the last build on a free port, as GitHub Pages does: files and folder indexes, 404.html for the rest,
// and files of no known type gzipped on the way, with no length (the scene's meshes).
export async function serve(root = DIST, port = 0) {
  if (!existsSync(join(root, 'index.html'))) throw new Error(`No site in ${root}: run "npm run build" first`);
  const server = createServer((request, response) => {
    let file = join(root, normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) {
      response.writeHead(404, { 'content-type': TYPES['.html'] });
      return void createReadStream(join(root, '404.html')).pipe(response);
    }
    const type = TYPES[extname(file)];
    if (!type && /gzip/.test(request.headers['accept-encoding'] ?? '')) {
      response.writeHead(200, { 'content-type': 'application/octet-stream', 'content-encoding': 'gzip' });
      return void createReadStream(file).pipe(createGzip()).pipe(response);
    }
    response.writeHead(200, { 'content-type': type ?? 'application/octet-stream', 'content-length': statSync(file).size });
    createReadStream(file).pipe(response);
  });
  await new Promise((done) => server.listen(port, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

// The site a check opens: SITE=<url> for a running or online one, the last build otherwise.
export const site = async () =>
  process.env.SITE ? { url: process.env.SITE.replace(/\/$/, ''), close() {} } : serve();

export async function launch() {
  const profile = mkdtempSync(join(tmpdir(), 'naw-chrome-'));
  const chrome = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((done, fail) => {
    let text = '';
    chrome.stderr.on('data', (chunk) => {
      text += chunk;
      const found = text.match(/ws:\/\/127\.0\.0\.1:(\d+)/);
      if (found) done(found[1]);
    });
    chrome.on('error', fail);
    chrome.on('exit', () => fail(new Error(`Chrome closed: ${text}`)));
  });
  let target;
  while (!(target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'))) await sleep(100);
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done) => socket.addEventListener('open', done, { once: true }));

  let id = 0;
  const pending = new Map();
  const waiting = [];
  const logs = [];
  socket.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const { done, fail } = pending.get(m.id);
      pending.delete(m.id);
      return m.error ? fail(new Error(JSON.stringify(m.error))) : done(m.result);
    }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`);
    if (m.method === 'Page.loadEventFired') waiting.splice(0).forEach((done) => done());
  });
  const send = (method, params = {}) => new Promise((done, fail) => {
    pending.set(++id, { done, fail });
    socket.send(JSON.stringify({ id, method, params }));
  });
  for (const domain of ['Runtime', 'Log', 'Page', 'Network']) await send(`${domain}.enable`);

  // `expression` is page code as text; a promise is awaited, the value comes back as JSON.
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  return {
    send,
    evaluate,
    logs, // console errors and warnings, exceptions, failed requests
    size: (width, height, scale = 1, mobile = width < 700) =>
      send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }),
    reducedMotion: (on) =>
      send('Emulation.setEmulatedMedia', { features: on ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [] }),
    before: async (source) => {
      const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source });
      return () => send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    },
    // A change of hash alone loads nothing: give each address its own query.
    navigate: async (url) => {
      const loaded = new Promise((done) => waiting.push(done));
      await send('Page.navigate', { url });
      await loaded;
    },
    // Waits for the live scene, which the bars' controls depend on; false when it does not come.
    // On a page that covers the scene there is nothing to wait for: it starts only in sight.
    live: async (ms = 8000) => {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
        if (await evaluate(`!!document.querySelector('.scene-canvas.is-live, .panel.is-active:not(.is-over-scene)')`)) return true;
      }
      return false;
    },
    language: async (lang) => {
      await evaluate(`[...document.querySelectorAll('.lang-btn')].find((b) => b.textContent.trim() === '${lang.toUpperCase()}')?.click()`);
      await sleep(700);
    },
    click: async (x, y) => {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    shot: async (file) => writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64')),
    close: async () => {
      socket.close();
      const gone = new Promise((done) => chrome.once('exit', done));
      chrome.removeAllListeners('exit');
      chrome.once('exit', () => rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
      chrome.kill();
      await Promise.race([gone, sleep(3000)]);
    },
  };
}

// One line per check; `finish` closes everything and exits with 1 if any failed.
export function checks(browser, server) {
  let failed = 0;
  return {
    check(name, passed, detail = '') {
      if (!passed) failed++;
      console.log(passed ? 'ok  ' : 'FAIL', name, passed ? '' : detail);
    },
    async finish() {
      if (browser.logs.length) console.log('console:', [...new Set(browser.logs)].slice(0, 5));
      console.log(failed ? `${failed} failed` : 'all passed');
      await browser.close();
      server.close();
      process.exit(failed ? 1 : 0);
    },
  };
}

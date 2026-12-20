// Makes the site's icons from their drawings: src/favicon.svg and, beside this file,
// apple-touch-icon.svg. Writes in a folder: look at the 16px one before copying them in src.
// Needs ImageMagick.   node tools/icons/render.mjs <folder>
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { launch } from '../browser/chrome.mjs';

const folder = process.argv[2];
if (!folder) throw new Error('Name the folder for the icons');
mkdirSync(folder, { recursive: true });
const browser = await launch();
async function render(svg, size, name) {
  await browser.size(size, size, 1, false);
  const url = `data:image/svg+xml;base64,${readFileSync(new URL(svg, import.meta.url)).toString('base64')}`;
  await browser.evaluate(`document.body.style.margin = 0; document.body.innerHTML = '<img style="display:block;width:${size}px;height:${size}px" src="${url}">'; document.images[0].decode()`);
  await browser.shot(`${folder}/${name}`);
  return `${folder}/${name}`;
}
const favicon = '../../src/favicon.svg';
const small = [];
for (const size of [48, 32, 16]) small.push(await render(favicon, size, `favicon-${size}.png`));
execFileSync('magick', [...small, `${folder}/favicon.ico`]);
await render(favicon, 192, 'favicon-192.png');
const apple = await render('apple-touch-icon.svg', 180, 'apple-touch-icon.png');
execFileSync('magick', [apple, '-strip', '-colors', '64', `PNG8:${apple}`]);
await browser.close();
process.exit(0);

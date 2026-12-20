// Renders the scene's still pictures again: the eight posters, the seated subject of
// Education and the picture for shared links. Writes them in a folder, never in the
// site: look at them beside the old ones, then copy them in src/assets.
// Needs a fresh `npm run build` (it opens the built site), cwebp and ImageMagick.
//   node tools/scene/stills.mjs <folder>
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { launch, site } from '../browser/chrome.mjs';

const folder = process.argv[2];
if (!folder) throw new Error('Name the folder for the pictures');
mkdirSync(folder, { recursive: true });
const at = (name) => `${folder}/${name}`;
const LIMIT = 200 * 1024;
const PHONE = [411, 730];

const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('stills-page.js', import.meta.url))],
  bundle: true, format: 'iife', write: false,
});
const server = await site();
const browser = await launch();
// A page without the scene of its own.
await browser.navigate(`${server.url}/privacy/`);
await browser.evaluate(`${outputFiles[0].text};1`);

async function save(name, call, options, quality, limit = Infinity) {
  writeFileSync(at(`${name}.png`), Buffer.from(await browser.evaluate(`${call}(${JSON.stringify(options)})`), 'base64'));
  if (call === 'cutout') execFileSync('magick', [at(`${name}.png`), '-trim', '+repage', at(`${name}.png`)]);
  const encode = () => execFileSync('cwebp', ['-quiet', '-m', '6', '-sharp_yuv', '-q', quality, at(`${name}.png`), '-o', at(`${name}.webp`)]);
  for (encode(); statSync(at(`${name}.webp`)).size > limit; encode()) quality -= 3;
  console.log(`${name}.webp`, `${Math.round(statSync(at(`${name}.webp`)).size / 1024)} kB`, `quality ${quality}`);
}

for (const night of [0, 1]) {
  const time = night ? 'night' : 'day';
  await save(`poster-${time}-wide`, 'still', { width: 1600, height: 900, view: 'home', window: [1600, 900], night, sign: 1, looseness: 1 }, 86, LIMIT);
  await save(`poster-${time}-tall`, 'still', { width: 900, height: 1600, view: 'home', window: PHONE, night, sign: 1, looseness: 1 }, 86, LIMIT);
  // Wider than any window, so that the crop follows the height; the shift keeps the face where
  // scene.component.scss centres the crop, beside the balloon.
  await save(`poster-contacts-${time}-wide`, 'still', { width: 2000, height: 900, view: 'contacts', window: [2000, 900], shiftX: -0.408, night }, 75);
  // Just under 0.85, where the portrait layout ends.
  await save(`poster-contacts-${time}-tall`, 'still', { width: 1223, height: 1440, view: 'contacts', window: PHONE, night }, 75);
}
await save('seated', 'cutout', { width: 900, height: 1200, camera: [0.05, 0.06, 2.1, 0, 0.02, 0, 0, 0, 0.8] }, 90);
execFileSync('magick', [at('poster-day-wide.png'), '-resize', '1200x675', '-crop', '1200x630+0+10', '+repage', '-strip', '-interlace', 'JPEG', '-quality', '86', at('og_image_mp.jpg')]);
console.log('og_image_mp.jpg');
if (browser.logs.length) console.log('console:', browser.logs.slice(0, 5));
await browser.close();
server.close();
process.exit(0);

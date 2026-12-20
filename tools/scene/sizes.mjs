// Writes the size of every file the scene downloads into the app, run before each build.
// GitHub Pages sends the meshes gzipped, and then the browser learns no size of its own.
import { readdirSync, statSync, writeFileSync } from 'node:fs';

const folder = new URL('../../src/assets/scene/', import.meta.url);
const sizes = readdirSync(folder)
  .filter((name) => /^(?!poster|seated).*\.(bin|webp)$/.test(name))
  .sort()
  .map((name) => `  '${name}': ${statSync(new URL(name, folder)).size},`);
writeFileSync(new URL('../../src/app/scene/scene-sizes.ts', import.meta.url),
  `// Written by tools/scene/sizes.mjs before each build: do not edit.\nexport const SCENE_SIZES: Readonly<Record<string, number>> = {\n${sizes.join('\n')}\n};\n`);

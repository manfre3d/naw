// Packs a mesh exported as JSON into the scene's binary format, without loss.
// Used for the figure and the cloud; Rome and the scaffold go through lighten.mjs.
// Usage, from a scratch folder with meshoptimizer installed (see mesh-codec.mjs):
//   node <repo>/tools/scene/mesh-to-bin.mjs in.json out.bin
import { writeFileSync } from 'node:fs';
import { encode, readJson } from './mesh-codec.mjs';

const [, , source, out] = process.argv;
writeFileSync(out, encode(readJson(source)));

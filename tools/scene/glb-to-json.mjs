// Turns a model generated as GLB (Meshy) into the source files of build.sh: a lighter mesh
// as JSON (format in mesh-codec.mjs) centred on its box, and its colour texture as WebP.
// Reads the first mesh only. Usage, from a scratch folder (the models need a lot of memory):
//   npm i @gltf-transform/core @gltf-transform/extensions draco3dgltf meshoptimizer sharp
//   node --max-old-space-size=14000 <repo>/tools/scene/glb-to-json.mjs in.glb <out, no extension> \
//     <triangles> <largest error> <texture size, 0 for none> [weight of the UV seams, 1]
// The site's: Rome 130000 .02 3072, scaffold 60000 .02 2048, cloud 9000 .05 0, figure 60000 .01 3072.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const local = createRequire(process.cwd() + '/');
const load = async (name) => import(pathToFileURL(local.resolve(name)).href);
const { NodeIO } = await load('@gltf-transform/core');
const { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { MeshoptDecoder, MeshoptSimplifier } = await load('meshoptimizer');
const { default: draco } = await load('draco3dgltf');
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);

const [, , file, out, target, largestError, textureSize, seams = '1'] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'draco3d.decoder': await draco.createDecoderModule() });
const root = (await io.read(file)).getRoot();
const part = root.listMeshes()[0].listPrimitives()[0];
const position = part.getAttribute('POSITION').getArray();
const uv = part.getAttribute('TEXCOORD_0')?.getArray();
const count = position.length / 3;
const index = part.getIndices() ? new Uint32Array(part.getIndices().getArray()) : Uint32Array.from({ length: count }, (_, i) => i);

// Vertices split by a seam count as one for the normals, which would show the seam.
const firstAt = new Map();
const shared = new Uint32Array(count);
for (let v = 0; v < count; v++) {
  const key = position.subarray(v * 3, v * 3 + 3).join();
  if (!firstAt.has(key)) firstAt.set(key, v);
  shared[v] = firstAt.get(key);
}
const whole = index.map((v) => shared[v]);
const normal = new Float32Array(count * 3);
for (let t = 0; t < whole.length; t += 3) {
  const [a, b, c] = [whole[t] * 3, whole[t + 1] * 3, whole[t + 2] * 3];
  const u = [0, 1, 2].map((k) => position[b + k] - position[a + k]);
  const v = [0, 1, 2].map((k) => position[c + k] - position[a + k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (const corner of [a, b, c]) for (let k = 0; k < 3; k++) normal[corner + k] += n[k];
}

const [simple, error] = uv
  ? MeshoptSimplifier.simplifyWithAttributes(index, position, 3, uv, 2, [+seams, +seams], null, target * 3, +largestError, ['Prune'])
  : MeshoptSimplifier.simplify(whole, position, 3, target * 3, +largestError, ['Prune']);
const kept = [...new Set(simple)];
const place = new Map(kept.map((v, i) => [v, i]));

const low = [Infinity, Infinity, Infinity];
const high = [-Infinity, -Infinity, -Infinity];
position.forEach((value, i) => {
  low[i % 3] = Math.min(low[i % 3], value);
  high[i % 3] = Math.max(high[i % 3], value);
});
const centre = low.map((v, k) => (v + high[k]) / 2);
const half = Math.max(...low.map((v, k) => (high[k] - v) / 2));

const p = new Int16Array(kept.length * 3);
const q = new Int8Array(kept.length * 3);
const u = uv && new Uint16Array(kept.length * 2);
kept.forEach((v, i) => {
  const n = normal.subarray(shared[v] * 3, shared[v] * 3 + 3);
  const length = Math.hypot(...n) || 1;
  for (let k = 0; k < 3; k++) {
    p[i * 3 + k] = Math.round(((position[v * 3 + k] - centre[k]) / half) * 32000);
    q[i * 3 + k] = Math.round((n[k] / length) * 127);
  }
  if (u) for (let k = 0; k < 2; k++) u[i * 2 + k] = Math.round(Math.min(1, Math.max(0, uv[v * 2 + k])) * 65535);
});
const corners = Array.from(simple, (v) => place.get(v));
const i = kept.length < 65536 ? Uint16Array.from(corners) : Uint32Array.from(corners);
const text = (a) => a && Buffer.from(a.buffer).toString('base64');
writeFileSync(`${out}.json`, JSON.stringify({
  n: kept.length, t: corners.length, w: i.BYTES_PER_ELEMENT, half: low.map((v, k) => (high[k] - v) / 2 / half), p: text(p), q: text(q), u: text(u), i: text(i),
}));
console.log(`${out}.json: ${corners.length / 3} triangles of ${index.length / 3}, ${kept.length} vertices, error ${error.toFixed(4)}`);

if (u && +textureSize) {
  const { default: sharp } = await load('sharp');
  const image = Buffer.from(root.listMaterials()[0].getBaseColorTexture().getImage());
  await sharp(image, { limitInputPixels: false }).resize(+textureSize, +textureSize).webp({ quality: 82 }).toFile(`${out}.webp`);
  console.log(`${out}.webp: ${textureSize}px`);
}

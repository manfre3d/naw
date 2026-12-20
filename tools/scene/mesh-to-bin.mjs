// Packs a mesh exported as JSON (base64 typed arrays: p, q, u, i; w = index
// bytes) into the scene's binary format, gzipped. Read by src/app/scene/mesh.ts.
// Usage: node tools/scene/mesh-to-bin.mjs in.json out.bin
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const [, , src, out] = process.argv;
const m = JSON.parse(readFileSync(src, 'utf8'));
const position = Buffer.from(m.p, 'base64');
const normal = Buffer.from(m.q, 'base64');
const uv = m.u ? Buffer.from(m.u, 'base64') : Buffer.alloc(0);
const index = Buffer.from(m.i, 'base64');
const indexBytes = m.w === 2 ? 2 : 4;

const header = Buffer.alloc(20);
header.write('NAWM', 0, 'latin1');
header.writeUInt32LE(position.length / 6, 4);
header.writeUInt32LE(index.length / indexBytes, 8);
header.writeUInt32LE(indexBytes, 12);
header.writeUInt32LE(uv.length ? 1 : 0, 16);

const pad = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const raw = Buffer.concat([header, ...[position, normal, uv, index].map(pad)]);
const packed = gzipSync(raw, { level: 9 });
writeFileSync(out, packed);
console.log(out, 'vertices', position.length / 6, 'triangles', index.length / indexBytes / 3, 'bytes', packed.length);

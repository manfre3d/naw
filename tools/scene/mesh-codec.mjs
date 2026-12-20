// Reads a mesh exported as JSON and writes the scene's binary format, decoded by
// src/app/scene/mesh.ts (the layout is described there).
// meshoptimizer is a build-time tool, not a dependency of the site: run the
// scripts from a scratch folder where `npm i meshoptimizer` has been done.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const local = createRequire(process.cwd() + '/');
export const { MeshoptEncoder, MeshoptSimplifier } = await import(pathToFileURL(local.resolve('meshoptimizer')).href);
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);

// p = int16 positions, q = int8 normals, u = uint16 UVs, i = indices of w bytes, all base64.
export function readJson(file) {
  const m = JSON.parse(readFileSync(file, 'utf8'));
  const array = (text, Type) => new Type(new Uint8Array(Buffer.from(text, 'base64')).buffer);
  return {
    position: array(m.p, Int16Array),
    normal: array(m.q, Int8Array),
    uv: m.u ? array(m.u, Uint16Array) : null,
    index: Uint32Array.from(array(m.i, m.w === 2 ? Uint16Array : Uint32Array)),
  };
}

// Drops unused vertices and orders the rest by first use, for the cache and for small deltas.
function reorder({ position, normal, uv, index }) {
  index = index.slice();
  const [remap, count] = MeshoptEncoder.reorderMesh(index, true, true);
  const move = (source, size) => {
    const out = new source.constructor(count * size);
    remap.forEach((to, from) => {
      if (to !== 0xffffffff) out.set(source.subarray(from * size, from * size + size), to * size);
    });
    return out;
  };
  return { position: move(position, 3), normal: move(normal, 3), uv: uv && move(uv, 2), index };
}

const zigzag = (value, bits) => {
  const wrapped = (value << (32 - bits)) >> (32 - bits);
  return ((wrapped << 1) ^ (wrapped >> 31)) & ((1 << bits) - 1);
};

export function encode(mesh) {
  const { position, normal, uv, index } = reorder(mesh);
  const vertices = position.length / 3;
  if (vertices > 65535) throw new Error(`${vertices} vertices: the format holds 65535`);

  // Triangles: one byte each, recalling a recent edge and a recent vertex when possible.
  const codes = [];
  const extra = [];
  const edges = [];
  const recent = [];
  let next = 0;
  const far = (v) => {
    extra.push(next - v);
    if (v === next) next++;
  };
  for (let t = 0; t < index.length; t += 3) {
    const tri = [index[t], index[t + 1], index[t + 2]];
    let slot = 15;
    let turn = 0;
    for (let s = 0; s < Math.min(15, edges.length) && slot === 15; s++) {
      const [a, b] = edges[edges.length - 1 - s];
      const k = tri.findIndex((v, i) => v === a && tri[(i + 1) % 3] === b);
      if (k >= 0) [slot, turn] = [s, k];
    }
    const [a, b, c] = [tri[turn], tri[(turn + 1) % 3], tri[(turn + 2) % 3]];
    if (slot === 15) {
      codes.push(15);
      [a, b, c].forEach(far);
      recent.push(a, b, c);
      edges.push([b, a]);
    } else {
      const back = recent.slice(-14).reverse().indexOf(c);
      if (c === next) {
        codes.push(slot);
        next++;
      } else if (back >= 0) {
        codes.push(slot | ((back + 1) << 4));
      } else {
        codes.push(slot | (15 << 4));
        far(c);
      }
      recent.push(c);
    }
    edges.push([c, b], [a, c]);
  }

  // Vertices split by a UV seam share one point (position and normal).
  const points = new Map();
  const first = [];
  const refs = new Uint16Array(vertices);
  for (let v = 0; v < vertices; v++) {
    const key = [...position.subarray(v * 3, v * 3 + 3), ...normal.subarray(v * 3, v * 3 + 3)].join();
    if (!points.has(key)) {
      points.set(key, points.size);
      first.push(v);
      refs[v] = 0;
    } else {
      refs[v] = points.size - points.get(key);
    }
  }

  const streams = [Uint8Array.from(codes)];
  const planes = (values, bytes) => {
    for (let b = 0; b < bytes; b++) streams.push(Uint8Array.from(values, (v) => v >> (8 * b)));
  };
  const deltas = (source, size, rows, bits) => {
    for (let j = 0; j < size; j++) {
      planes(rows.map((v, i) => zigzag(source[v * size + j] - (i ? source[rows[i - 1] * size + j] : 0), bits)), bits / 8);
    }
  };
  planes(extra, 2);
  planes(refs, 2);
  deltas(position, 3, first, 16);
  deltas(normal, 3, first, 8);
  if (uv) deltas(uv, 2, Array.from(refs.keys()), 16);

  const header = Uint32Array.of(0x324d574e, vertices, points.size, codes.length, extra.length, uv ? 1 : 0);
  const packed = gzipSync(Buffer.concat([Buffer.from(header.buffer), ...streams]), { level: 9 });
  console.log(`vertices ${vertices}, points ${points.size}, triangles ${codes.length}, ${packed.length} bytes`);
  return packed;
}

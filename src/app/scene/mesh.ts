// A scene model: positions as int16 (divide by 32000), normals as int8, UVs as uint16.
export interface Mesh {
  position: Int16Array;
  normal: Int8Array;
  uv: Uint16Array | null;
  index: Uint16Array | Uint32Array;
}

const MAGIC = 0x324d574e; // 'NWM2'

// Written by tools/scene/mesh-codec.mjs. Header (uint32 each): magic, vertices,
// points, triangles, far indices, has UVs. Then bytes, split in planes (all the
// low bytes, then all the high ones) because that is what gzip packs best:
// - triangles, one byte each: low 4 bits, which recent edge it shares (15: none,
//   three far indices); high 4 bits, its third vertex (0: the next new one, 1-14:
//   a recent one, 15: a far index);
// - far indices, counted back from the next new vertex;
// - the point of each vertex, counted back in the same way (a UV seam gives
//   several vertices to one point);
// - position and normal of each point, then UV of each vertex: zigzag deltas.
export function parseMesh(buffer: ArrayBuffer): Mesh {
  if (buffer.byteLength < 24) throw new Error('not a scene mesh');
  const [magic, vertices, points, triangles, farCount, hasUv] = new Uint32Array(buffer, 0, 6);
  if (magic !== MAGIC) throw new Error('not a scene mesh');
  const bytes = new Uint8Array(buffer);
  let at = 24;
  const take = (count: number) => bytes.subarray(at, (at += count));
  const codes = take(triangles);
  const words = (count: number) => {
    const low = take(count);
    const high = take(count);
    return (i: number) => low[i] | (high[i] << 8);
  };

  const index = readIndex(codes, words(farCount));
  const back = words(vertices);
  const pointOf = new Uint16Array(vertices);
  for (let v = 0, next = 0; v < vertices; v++) pointOf[v] = back(v) ? next - back(v) : next++;

  const deltas = (out: Int16Array | Int8Array | Uint16Array, size: number, count: number) => {
    for (let j = 0; j < size; j++) {
      const low = take(count);
      const high = out.BYTES_PER_ELEMENT === 2 ? take(count) : null;
      for (let i = 0, value = 0; i < count; i++) {
        const z = high ? low[i] | (high[i] << 8) : low[i];
        value += (z >> 1) ^ -(z & 1);
        out[i * size + j] = value;
      }
    }
    return out;
  };
  const spread = <T extends Int16Array | Int8Array>(from: T, out: T) => {
    for (let v = 0; v < vertices; v++) {
      for (let j = 0; j < 3; j++) out[v * 3 + j] = from[pointOf[v] * 3 + j];
    }
    return out;
  };
  const position = new Int16Array(points * 3);
  deltas(position, 3, points);
  const normal = new Int8Array(points * 3);
  deltas(normal, 3, points);
  const uv = hasUv ? new Uint16Array(vertices * 2) : null;
  if (uv) deltas(uv, 2, vertices);
  return {
    position: spread(position, new Int16Array(vertices * 3)),
    normal: spread(normal, new Int8Array(vertices * 3)),
    uv,
    index,
  };
}

function readIndex(codes: Uint8Array, farAt: (i: number) => number): Uint16Array {
  const index = new Uint16Array(codes.length * 3);
  const recent = new Uint16Array(16);
  const edges = new Uint16Array(64); // ring of 32 edges, two vertices each
  let recentEnd = 0;
  let edgeEnd = 0;
  let farEnd = 0;
  let next = 0;
  const far = () => {
    const distance = farAt(farEnd++);
    return distance ? next - distance : next++;
  };
  const remember = (v: number) => (recent[recentEnd++ & 15] = v);
  const edge = (from: number, to: number) => {
    edges[(edgeEnd & 31) * 2] = from;
    edges[(edgeEnd++ & 31) * 2 + 1] = to;
  };
  for (let t = 0; t < codes.length; t++) {
    const slot = codes[t] & 15;
    const third = codes[t] >> 4;
    let a: number;
    let b: number;
    let c: number;
    if (slot === 15) {
      a = remember(far());
      b = remember(far());
      c = remember(far());
      edge(b, a);
    } else {
      const shared = ((edgeEnd - 1 - slot) & 31) * 2;
      a = edges[shared];
      b = edges[shared + 1];
      c = remember(third === 0 ? next++ : third === 15 ? far() : recent[(recentEnd - third) & 15]);
    }
    edge(c, b);
    edge(a, c);
    index[t * 3] = a;
    index[t * 3 + 1] = b;
    index[t * 3 + 2] = c;
  }
  return index;
}

// The files are gzipped inside (GitHub Pages sends .bin uncompressed).
export async function loadMesh(url: string, get: (url: string) => Promise<Response> = (u) => fetch(u)): Promise<Mesh> {
  const response = await get(url);
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return parseMesh(await new Response(stream).arrayBuffer());
}

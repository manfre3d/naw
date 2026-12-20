// A scene model: positions as int16 (divide by 32000), normals as int8, UVs as uint16.
export interface Mesh {
  position: Int16Array;
  normal: Int8Array;
  uv: Uint16Array | null;
  index: Uint16Array | Uint32Array;
}

const MAGIC = 0x4d57414e; // 'NAWM'

// Header: magic, vertex count, index count, bytes per index, has UVs (uint32
// each). Then position, normal, uv, index, each padded to 4 bytes.
// Written by tools/scene/mesh-to-bin.mjs.
export function parseMesh(buffer: ArrayBuffer): Mesh {
  const [magic, vertices, indices, indexBytes, hasUv] = new Uint32Array(buffer, 0, 5);
  if (magic !== MAGIC) throw new Error('not a scene mesh');
  let at = 20;
  const take = (bytes: number) => {
    const start = at;
    at += Math.ceil(bytes / 4) * 4;
    return start;
  };
  return {
    position: new Int16Array(buffer, take(vertices * 6), vertices * 3),
    normal: new Int8Array(buffer, take(vertices * 3), vertices * 3),
    uv: hasUv ? new Uint16Array(buffer, take(vertices * 4), vertices * 2) : null,
    index: indexBytes === 2
      ? new Uint16Array(buffer, take(indices * 2), indices)
      : new Uint32Array(buffer, take(indices * 4), indices),
  };
}

// The files are gzipped inside (GitHub Pages sends .bin uncompressed).
export async function loadMesh(url: string, signal?: AbortSignal): Promise<Mesh> {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return parseMesh(await new Response(stream).arrayBuffer());
}

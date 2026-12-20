import { loadMesh, parseMesh } from './mesh';

// Three triangles: the first lists its vertices, the second shares an edge and adds
// one, the third shares an edge and recalls vertex 1. Vertex 3 sits on vertex 1's
// point with other UVs.
function sample(): Uint8Array<ArrayBuffer> {
  const header = new Uint32Array([0x324d574e, 4, 3, 3, 3, 1]);
  const body = [
    15, 0x00, 0x30, // triangles
    0, 0, 0, 0, 0, 0, // far indices: all new
    0, 0, 0, 2, 0, 0, 0, 0, // points
    ...[0, 208, 207, 0, 7, 7], // x: 0, 1000, 0 (low bytes, then high)
    ...[0, 7, 0, 0, 0, 0], // y: 0, -4, -4
    ...[2, 0, 0, 0, 0, 0], // z: 1, 1, 1
    ...[254, 0, 0, 0, 0, 0, 0, 0, 0], // normals: 127, 0, 0
    ...[0, 1, 2, 0, 0, 0, 0, 0], // u: 0, -1 (65535), 0, 0
    ...[4, 0, 0, 1, 0, 0, 0, 0], // v: 2, 2, 2, 1
  ];
  return new Uint8Array([...new Uint8Array(header.buffer), ...body]);
}

describe('parseMesh', () => {
  it('rebuilds triangles, seam vertices, normals and UVs', () => {
    const mesh = parseMesh(sample().buffer);
    expect(Array.from(mesh.index)).toEqual([0, 1, 2, 0, 2, 3, 0, 3, 1]);
    expect(Array.from(mesh.position)).toEqual([0, 0, 1, 1000, -4, 1, 0, -4, 1, 1000, -4, 1]);
    expect(Array.from(mesh.normal)).toEqual([127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0]);
    expect(Array.from(mesh.uv!)).toEqual([0, 2, 65535, 2, 0, 2, 0, 1]);
  });

  it('rejects anything else', () => {
    expect(() => parseMesh(new ArrayBuffer(24))).toThrowError('not a scene mesh');
    expect(() => parseMesh(new ArrayBuffer(3))).toThrowError('not a scene mesh');
  });
});

describe('loadMesh', () => {
  it('unzips the file', async () => {
    const zipped = new Blob([sample()]).stream().pipeThrough(new CompressionStream('gzip'));
    spyOn(window, 'fetch').and.resolveTo(new Response(zipped));
    expect((await loadMesh('mesh.bin')).index.length).toBe(9);
  });

  it('reports a missing file', async () => {
    spyOn(window, 'fetch').and.resolveTo(new Response('', { status: 404 }));
    await expectAsync(loadMesh('mesh.bin')).toBeRejectedWithError('mesh.bin: 404');
  });
});

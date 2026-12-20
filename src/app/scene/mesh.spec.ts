import { parseMesh } from './mesh';

describe('parseMesh', () => {
  it('reads a padded mesh with UVs and 16-bit indices', () => {
    const buffer = new ArrayBuffer(20 + 20 + 12 + 12 + 8);
    new Uint32Array(buffer, 0, 5).set([0x4d57414e, 3, 3, 2, 1]);
    new Int16Array(buffer, 20, 9).set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    new Int8Array(buffer, 40, 9).set([0, 127, 0, 0, 127, 0, 0, 127, 0]);
    new Uint16Array(buffer, 52, 6).set([0, 0, 65535, 0, 0, 65535]);
    new Uint16Array(buffer, 64, 3).set([0, 1, 2]);
    const mesh = parseMesh(buffer);
    expect(Array.from(mesh.position)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(Array.from(mesh.normal.slice(0, 3))).toEqual([0, 127, 0]);
    expect(Array.from(mesh.uv!)).toEqual([0, 0, 65535, 0, 0, 65535]);
    expect(Array.from(mesh.index)).toEqual([0, 1, 2]);
  });

  it('rejects anything else', () => {
    expect(() => parseMesh(new ArrayBuffer(20))).toThrowError('not a scene mesh');
  });
});

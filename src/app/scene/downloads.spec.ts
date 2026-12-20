import { Downloads } from './downloads';

describe('Downloads', () => {
  let told: [number, number][];
  const signal = new AbortController().signal;
  const answer = (bytes: number, headers: Record<string, string> = {}) => new Response(new Uint8Array(bytes), { headers });
  const downloads = (files: string[]) => new Downloads(files, signal, (loaded, total) => told.push([loaded, total]), { 'mesh.bin': 100, 'skin.webp': 300 });

  beforeEach(() => (told = []));

  it('counts the bytes of all the files out of their sizes, from the start, and passes them on whole', async () => {
    spyOn(window, 'fetch').and.returnValues(Promise.resolve(answer(100)), Promise.resolve(answer(300)));
    const get = downloads(['mesh.bin', 'skin.webp']).get;
    expect((await (await get('assets/scene/mesh.bin')).arrayBuffer()).byteLength).toBe(100);
    expect(told[0]).toEqual([0, 400]);
    expect(told[told.length - 1]).toEqual([100, 400]);
    await (await get('assets/scene/skin.webp')).arrayBuffer();
    expect(told[told.length - 1]).toEqual([400, 400]);
    expect(told.map(([loaded]) => loaded)).toEqual(told.map(([loaded]) => loaded).sort((a, b) => a - b));
  });

  it('takes the size written at build time, whatever the answer says', async () => {
    spyOn(window, 'fetch').and.resolveTo(answer(100, { 'Content-Length': '60', 'Content-Encoding': 'gzip' }));
    await (await downloads(['mesh.bin']).get('assets/scene/mesh.bin')).arrayBuffer();
    expect(told[told.length - 1]).toEqual([100, 100]);
  });

  it('says nothing when a size is unknown', async () => {
    spyOn(window, 'fetch').and.resolveTo(answer(100, { 'Content-Length': '100' }));
    await (await downloads(['mesh.bin', 'other.bin']).get('assets/scene/mesh.bin')).arrayBuffer();
    expect(told).toEqual([]);
  });

  it('refuses a missing file', async () => {
    spyOn(window, 'fetch').and.resolveTo(new Response('', { status: 404 }));
    await expectAsync(downloads(['mesh.bin']).get('a')).toBeRejectedWithError('a: 404');
  });
});

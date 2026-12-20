import { Downloads } from './downloads';

describe('Downloads', () => {
  let told: number[];
  let downloads: Downloads;
  const answer = (bytes: number, headers: Record<string, string> = { 'Content-Length': `${bytes}` }) =>
    new Response(new Uint8Array(bytes), { headers });

  beforeEach(() => {
    told = [];
    downloads = new Downloads(2, new AbortController().signal, (done) => told.push(done), { 'mesh.bin': 200 });
  });

  it('counts the files together, never backwards, and passes them on whole', async () => {
    spyOn(window, 'fetch').and.returnValues(Promise.resolve(answer(100)), Promise.resolve(answer(300)));
    expect((await (await downloads.get('a')).arrayBuffer()).byteLength).toBe(100);
    expect(told).toEqual([0.5]);
    await (await downloads.get('b')).arrayBuffer();
    expect(told[told.length - 1]).toBe(1);
    expect([...told].sort((a, b) => a - b)).toEqual(told);
  });

  it('says nothing when a size is unknown', async () => {
    spyOn(window, 'fetch').and.resolveTo(answer(100, {}));
    expect((await (await downloads.get('a')).arrayBuffer()).byteLength).toBe(100);
    expect(told).toEqual([]);
  });

  it('takes the size written at build time when the file comes compressed', async () => {
    spyOn(window, 'fetch').and.resolveTo(answer(200, { 'Content-Length': '120', 'Content-Encoding': 'gzip' }));
    await (await downloads.get('assets/scene/mesh.bin')).arrayBuffer();
    expect(told[told.length - 1]).toBe(0.5);
  });

  it('says nothing about a compressed file of no known size', async () => {
    spyOn(window, 'fetch').and.resolveTo(answer(100, { 'Content-Length': '60', 'Content-Encoding': 'gzip' }));
    await (await downloads.get('other.bin')).arrayBuffer();
    expect(told).toEqual([]);
  });

  it('refuses a missing file', async () => {
    spyOn(window, 'fetch').and.resolveTo(new Response('', { status: 404 }));
    await expectAsync(downloads.get('a')).toBeRejectedWithError('a: 404');
  });
});

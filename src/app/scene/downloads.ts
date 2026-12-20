import { SCENE_SIZES } from './scene-sizes';

// The files of the scene, counted together: how far they are, 0 to 1, as they come in.
export class Downloads {
  private arrived = 0;
  private loaded = 0;
  private total = 0;
  private told = 0;
  private known = true;

  constructor(
    private readonly files: number,
    private readonly signal: AbortSignal,
    private readonly tell: (done: number) => void,
    private readonly sizes: Readonly<Record<string, number>> = SCENE_SIZES,
  ) {}

  readonly get = async (url: string): Promise<Response> => {
    const response = await fetch(url, { signal: this.signal });
    if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
    // The size written at build time: a file sent compressed has a length that is not its own.
    const sent = response.headers.has('Content-Encoding') ? 0 : Number(response.headers.get('Content-Length'));
    const length = this.sizes[url.slice(url.lastIndexOf('/') + 1)] ?? sent;
    if (!length) this.known = false;
    this.arrived++;
    this.total += length;
    const counted = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform: (chunk, controller) => {
        this.loaded += chunk.byteLength;
        this.report();
        controller.enqueue(chunk);
      },
    });
    return new Response(response.body.pipeThrough(counted), { headers: response.headers });
  };

  private report(): void {
    if (!this.known) return;
    // Files still to answer have no size yet: they count as their share of the number.
    const done = Math.min(1, (this.loaded / this.total) * (this.arrived / this.files));
    if (done <= this.told) return;
    this.told = done;
    this.tell(done);
  }
}

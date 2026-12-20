import { SCENE_SIZES } from './scene-sizes';

// The files of the scene, counted together: the bytes received out of all of them, as they
// come in. The sizes are the ones written at build time: a file sent compressed has a length
// that is not its own, and the files still to answer have none yet.
export class Downloads {
  private readonly total: number;
  private loaded = 0;
  private started = false;

  constructor(
    files: readonly string[],
    private readonly signal: AbortSignal,
    private readonly tell: (loaded: number, total: number) => void,
    sizes: Readonly<Record<string, number>> = SCENE_SIZES,
  ) {
    // One file of no known size would make every number wrong: then nothing is told.
    const known = files.map((file) => sizes[file] ?? 0);
    this.total = known.every(Boolean) ? known.reduce((sum, size) => sum + size, 0) : 0;
  }

  readonly get = async (url: string): Promise<Response> => {
    if (!this.started) {
      this.started = true;
      this.report();
    }
    const response = await fetch(url, { signal: this.signal });
    if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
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
    if (this.total) this.tell(Math.min(this.loaded, this.total), this.total);
  }
}

import { Downloads } from '../downloads';
import { loadMesh } from '../mesh';
import type { SceneView } from '../scene-state.service';
import { Framing, framing, isPortrait } from './framings';
import { RadioMark, SceneRenderer, Surface } from './scene-renderer';
import { drawSign } from './sign-texture';

export interface SceneInput {
  view: SceneView;
  night: boolean;
  paused: boolean;
  // A page hides the scene. It comes back on its new framing, with no camera move.
  covered: boolean;
  // prefers-reduced-motion: changes of view and time are instant, nothing follows the pointer.
  reduced: boolean;
  // The notes that rise from the radio: 0 none, 1 at full size, as when it plays.
  music: number;
}

// The radio on the page, in CSS pixels from the canvas's corner.
export interface RadioBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneOptions {
  name: string;
  input: SceneInput;
  signal: AbortSignal;
  // The bytes of the scene's files received so far, out of all of them.
  onProgress: (loaded: number, total: number) => void;
  // The context is gone for good: the scene has stopped by itself.
  onLost: () => void;
  // After each frame: where the radio is, null where it is out of sight.
  onRadio: (box: RadioBox | null) => void;
}

export interface SceneHandle {
  update(input: SceneInput): void;
  // The pointer over the page, -1..1, y upwards.
  point(x: number, y: number): void;
  kick(): void;
  destroy(): void;
}

const ASSETS = 'assets/scene/';
// The posters show this moment, so the first frame takes over without a jump.
const START_TIME = 12;
const MAX_PIXEL_RATIO = 1.5;
// Below ~38 fps for a while, draw fewer pixels.
const SLOW_FRAME = 26;

async function loadTexture(url: string, get: Downloads['get']): Promise<ImageBitmap> {
  return createImageBitmap(await (await get(url)).blob());
}

async function loadSurface(mesh: string, texture: string, get: Downloads['get']): Promise<Surface> {
  const [m, t] = await Promise.all([loadMesh(`${ASSETS}${mesh}.bin`, get), loadTexture(`${ASSETS}${texture}.webp`, get)]);
  return { mesh: m, texture: t };
}

// Resolves once the first frame is drawn; rejects, with nothing left running,
// when the scene cannot be shown.
export async function startScene(canvas: HTMLCanvasElement, options: SceneOptions): Promise<SceneHandle> {
  if (!('DecompressionStream' in window)) throw new Error('no DecompressionStream');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2');
  const engine = new SceneEngine(canvas, gl, options);
  try {
    await engine.start();
    return engine;
  } catch (error) {
    engine.destroy();
    throw error;
  }
}

class SceneEngine implements SceneHandle {
  private readonly controller = new AbortController();
  private readonly resize = new ResizeObserver(() => this.wake());
  private renderer!: SceneRenderer;
  private scaffold: Promise<void> | null = null;

  private input: SceneInput;
  private time = START_TIME;
  private kicked = 0;
  private pointer: [number, number] = [0, 0];
  private pointed: [number, number] = [0, 0];
  private night: number;
  private music = 0;
  private sign = 1;
  private camera: Framing | null = null;
  private portrait = false;

  private request = 0;
  private lastFrame = 0;
  private quality = 1;
  private frameTime = 16;
  private framesSinceChange = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly gl: WebGL2RenderingContext, private readonly options: SceneOptions) {
    this.input = options.input;
    this.night = options.input.night ? 1 : 0;
    if (options.signal.aborted) this.controller.abort();
    options.signal.addEventListener('abort', this.abort);
  }

  async start(): Promise<void> {
    const { signal } = this.controller;
    const size = Math.min(screen.width, screen.height) < 700 ? '-s' : '';
    const portrait = isPortrait(this.viewport());
    const files = ['figure.bin', `figure${size}.webp`, 'radio.bin', 'radio.webp', 'note.bin', 'note.webp', 'rome.bin', `rome${size}.webp`, 'cloud.bin'];
    if (!portrait) files.push('scaffold.bin', 'scaffold.webp');
    const { get } = new Downloads(files, signal, this.options.onProgress);
    try {
      const [figure, radio, note, rome, cloud, sign, scaffold] = await Promise.all([
        loadSurface('figure', `figure${size}`, get),
        loadSurface('radio', 'radio', get),
        loadSurface('note', 'note', get),
        loadSurface('rome', `rome${size}`, get),
        loadMesh(`${ASSETS}cloud.bin`, get),
        drawSign(this.options.name),
        portrait ? null : loadSurface('scaffold', 'scaffold', get),
      ]);
      signal.throwIfAborted();
      this.renderer = new SceneRenderer(this.gl, { figure, radio, note, rome, cloud, sign });
      if (scaffold) {
        this.renderer.addScaffold(scaffold);
        this.scaffold = Promise.resolve();
      }
    } catch (error) {
      this.controller.abort();
      throw error;
    }
    if (this.gl.isContextLost()) throw new Error('WebGL context lost');
    this.canvas.addEventListener('webglcontextlost', this.lost);
    document.addEventListener('visibilitychange', this.visibility);
    this.render(0);
    this.resize.observe(this.canvas);
    this.wake();
  }

  update(input: SceneInput): void {
    if (this.input.covered && !input.covered) this.camera = null;
    this.input = input;
    this.wake();
  }

  point(x: number, y: number): void {
    if (this.still) return;
    this.pointed = [x, y];
  }

  kick(): void {
    if (!this.still) this.kicked = 1;
  }

  destroy(): void {
    this.options.signal.removeEventListener('abort', this.abort);
    this.stop();
    // Frees every buffer, texture and program at once.
    if (!this.gl.isContextLost()) this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private readonly abort = () => this.controller.abort();

  private readonly lost = () => {
    this.stop();
    this.options.onLost();
  };

  private readonly visibility = () => {
    if (document.hidden) this.sleep();
    else this.wake();
  };

  private get still(): boolean {
    return this.input.paused || this.input.reduced;
  }

  private viewport(): { width: number; height: number } {
    return { width: Math.max(1, this.canvas.clientWidth), height: Math.max(1, this.canvas.clientHeight) };
  }

  private stop(): void {
    this.controller.abort();
    this.sleep();
    this.resize.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    document.removeEventListener('visibilitychange', this.visibility);
  }

  private sleep(): void {
    cancelAnimationFrame(this.request);
    this.request = 0;
  }

  // Draws from the next frame on, for as long as something moves.
  private wake(): void {
    if (this.request || document.hidden || this.controller.signal.aborted) return;
    this.lastFrame = 0;
    this.request = requestAnimationFrame(this.frame);
  }

  private readonly frame = (now: number) => {
    const elapsed = this.lastFrame ? now - this.lastFrame : 0;
    this.lastFrame = now;
    if (elapsed) this.adapt(elapsed);
    const moving = this.render(Math.min(0.05, elapsed / 1000));
    this.request = moving || !this.input.paused ? requestAnimationFrame(this.frame) : 0;
  };

  private adapt(elapsed: number): void {
    if (elapsed >= 200) return;
    this.frameTime += (elapsed - this.frameTime) * 0.05;
    if (++this.framesSinceChange > 50 && this.frameTime > SLOW_FRAME && this.quality > 0.5) {
      this.quality *= 0.8;
      this.framesSinceChange = 0;
    }
  }

  // Moves everything on by `seconds` and draws; true while something has yet to settle.
  private render(seconds: number): boolean {
    const { view, night, paused, reduced } = this.input;
    const viewport = this.viewport();
    const ratio = Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO) * this.quality;
    const width = Math.max(2, Math.round(viewport.width * ratio));
    const height = Math.max(2, Math.round(viewport.height * ratio));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    const portrait = isPortrait(viewport);
    if (!portrait && !this.scaffold) this.scaffold = this.loadScaffold();

    let moving = false;
    const ease = (from: number, to: number, speed: number, near: number) => {
      const next = reduced ? to : from + (to - from) * (1 - Math.exp(-speed * seconds));
      if (Math.abs(next - to) < near) return to;
      moving = true;
      return next;
    };
    if (!paused) {
      this.time += seconds;
      this.kicked = ease(this.kicked, 0, 1.25, 0.001);
      this.pointer = [ease(this.pointer[0], this.pointed[0], 5.7, 0.001), ease(this.pointer[1], this.pointed[1], 5.7, 0.001)];
    }
    this.night = ease(this.night, night ? 1 : 0, 4, 0.004);
    this.music = ease(this.music, this.input.music, 3, 0.004);
    const sign = view === 'home' ? 1 : 0;
    const goal = framing(view, viewport);
    if (this.camera && this.portrait === portrait) {
      this.sign = ease(this.sign, sign, 9, 0.01);
      this.camera = this.camera.map((v, i) => ease(v, goal[i], 4.2, 0.0008)) as unknown as Framing;
    } else {
      this.sign = sign;
      this.camera = goal;
      this.portrait = portrait;
    }

    const radio = this.renderer.draw({
      width,
      height,
      camera: this.camera,
      time: this.time,
      night: this.night,
      sign: this.sign,
      kick: this.kicked,
      pointer: this.pointer,
      looseness: view === 'home' ? 1 : 0.55,
      music: this.music,
    });
    this.options.onRadio(view === 'home' && !this.input.covered && radio ? box(radio, viewport) : null);
    return moving;
  }

  // A window that turns wide after the start. Without it the scene is still whole.
  private async loadScaffold(): Promise<void> {
    try {
      const { get } = new Downloads(['scaffold.bin', 'scaffold.webp'], this.controller.signal, () => {});
      const surface = await loadSurface('scaffold', 'scaffold', get);
      if (this.controller.signal.aborted) return;
      this.renderer.addScaffold(surface);
      this.wake();
    } catch {
      // The subject and the name stand on their own.
    }
  }
}

function box({ x, y, half }: RadioMark, { width, height }: { width: number; height: number }): RadioBox {
  const tall = 2 * Math.hypot((half[0] * width) / 2, (half[1] * height) / 2);
  const wide = tall * 0.8;
  return { x: ((x + 1) / 2) * width - wide / 2, y: ((1 - y) / 2) * height - tall / 2, width: wide, height: tall };
}

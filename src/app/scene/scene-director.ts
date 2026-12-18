import { WritableSignal, signal } from '@angular/core';
import { Outfit } from './scene-state.service';

// What the director needs of a <video>; HTMLVideoElement fits, and so do the
// fakes in the specs.
export interface SceneVideo {
  currentTime: number;
  readonly readyState: number;
  muted: boolean;
  play(): Promise<void>;
  pause(): void;
  requestVideoFrameCallback?(cb: () => void): number;
  addEventListener(type: 'playing', fn: () => void, opts?: AddEventListenerOptions): void;
}

export interface SceneVideos {
  loop: Record<Outfit, SceneVideo>;   // the subject breathing, in each outfit
  into: Record<Outfit, SceneVideo>;   // the glow transition that ends in that outfit
  trail: Record<Outfit, SceneVideo>;  // its light trail across the sky
  sky: SceneVideo;
}

type Layer = Outfit | 'sky';

const HAVE_CURRENT_DATA = 2;
// A layer shows when its first frame is on screen, or after this long anyway.
const FRAME_TIMEOUT_MS = 250;

const other = (o: Outfit): Outfit => (o === 'work' ? 'off' : 'work');
const ignore = () => undefined;

// The scene's playback, kept apart from Angular so the specs can drive it with
// fake videos. The asked-for outfit lives in `target` (SceneState); `shown` is
// the one on screen, which catches up when a transition ends.
export class SceneDirector {
  readonly shown: WritableSignal<Outfit>;
  readonly clip = signal<Outfit | null>(null);
  readonly paused = signal(false);
  readonly ready = signal<Record<Layer, boolean>>({ work: false, off: false, sky: false });

  private v?: SceneVideos;
  private busy = false;
  private arriving: Outfit | null = null;
  private active = true;
  private reduced = false;
  // Bumped when pending callbacks must be dropped (reduced motion, destroy).
  private gen = 0;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(private readonly target: WritableSignal<Outfit>) {
    this.shown = signal(target());
  }

  attach(videos: SceneVideos, active: boolean, reduced: boolean): void {
    this.v = videos;
    this.active = active;
    this.reduced = reduced;
    for (const el of this.all()) el.muted = true;
    this.hold();
  }

  // Last click wins: during a transition only the target moves; the running
  // clip, when it ends, plays the way back if the target changed.
  go(o: Outfit): void {
    if (o === this.target()) return;
    this.target.set(o);
    if (this.busy) return;
    if (!this.v || this.reduced || this.paused() || !this.active) return this.cut(o);
    this.busy = true;
    this.startClip(o);
  }

  clipEnded(o: Outfit): void {
    if (!this.v || !this.busy || this.arriving !== o) return;
    const want = this.target();
    if (want !== o) return this.startClip(want);
    const on = this.v.loop[o];
    const off = this.v.loop[other(o)];
    on.currentTime = 0;
    on.play().catch(ignore);
    this.frame(on, () => {
      off.pause();
      off.currentTime = 0;
      this.busy = false;
      this.arriving = null;
      this.shown.set(o);
      this.clip.set(null);
      this.markReady(o);
      this.hold();
    });
  }

  togglePause(): void {
    this.paused.update((p) => !p);
    this.apply();
  }

  // Off Profile the scene holds still; a running transition finishes first.
  setActive(active: boolean): void {
    this.active = active;
    this.hold();
  }

  setReduced(reduced: boolean): void {
    if (reduced === this.reduced) return;
    this.reduced = reduced;
    if (!reduced) return this.hold();
    this.drop();
    this.busy = false;
    this.arriving = null;
    this.clip.set(null);
    this.shown.set(this.target());
  }

  destroy(): void {
    this.drop();
    this.v = undefined;
  }

  private startClip(o: Outfit): void {
    const v = this.v!;
    const gen = this.gen;
    this.arriving = o;
    v.trail[o].currentTime = 0;
    v.trail[o].play().catch(ignore);
    v.into[o].currentTime = 0;
    v.into[o].play().catch(() => gen === this.gen && this.clipEnded(o));
    this.frame(v.into[o], () => this.clip.set(o));
  }

  // Instant change: reduced motion, paused, or off Profile.
  private cut(o: Outfit): void {
    this.shown.set(o);
    if (!this.v) return;
    this.v.loop[other(o)].pause();
    if (this.v.loop[o].readyState >= HAVE_CURRENT_DATA) this.markReady(o);
    this.hold();
  }

  private hold(): void {
    if (!this.busy) this.apply();
  }

  // Plays or pauses what loops: the shown outfit's breathing and the sky.
  private apply(): void {
    if (!this.v) return;
    const run = this.active && !this.reduced && !this.paused();
    const layers: [Layer, SceneVideo][] = [[this.shown(), this.v.loop[this.shown()]], ['sky', this.v.sky]];
    for (const [layer, el] of layers) {
      if (!run) {
        el.pause();
        continue;
      }
      el.play().catch(ignore);
      if (!this.ready()[layer]) this.frame(el, () => this.markReady(layer));
    }
  }

  private markReady(layer: Layer): void {
    if (!this.ready()[layer]) this.ready.update((r) => ({ ...r, [layer]: true }));
  }

  // Calls back once the video's first frame is on screen (or the timeout passes).
  private frame(el: SceneVideo, cb: () => void): void {
    const gen = this.gen;
    let fired = false;
    const fire = () => {
      if (fired || gen !== this.gen) return;
      fired = true;
      cb();
    };
    if (el.requestVideoFrameCallback) el.requestVideoFrameCallback(fire);
    else el.addEventListener('playing', () => requestAnimationFrame(fire), { once: true });
    const t = setTimeout(() => {
      this.timers.delete(t);
      fire();
    }, FRAME_TIMEOUT_MS);
    this.timers.add(t);
  }

  private drop(): void {
    this.gen++;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    for (const el of this.all()) el.pause();
  }

  private all(): SceneVideo[] {
    const v = this.v;
    return v ? [v.loop.work, v.loop.off, v.into.work, v.into.off, v.trail.work, v.trail.off, v.sky] : [];
  }
}

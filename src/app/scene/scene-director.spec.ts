import { signal } from '@angular/core';
import { SceneDirector, SceneVideo, SceneVideos } from './scene-director';
import { Outfit } from './scene-state.service';

// A <video> stand-in: play() and pause() flip `paused`, frames are presented
// on demand, and `end()` plays the part of the 'ended' event.
class FakeVideo implements SceneVideo {
  currentTime = 0;
  readyState = 4;
  muted = false;
  paused = true;
  rejectPlay = false;
  private frames: (() => void)[] = [];

  play(): Promise<void> {
    if (this.rejectPlay) return Promise.reject(new Error('NotAllowedError'));
    this.paused = false;
    return Promise.resolve();
  }
  pause(): void { this.paused = true; }
  requestVideoFrameCallback(cb: () => void): number { this.frames.push(cb); return this.frames.length; }
  addEventListener(): void { /* rVFC is used */ }
  present(): void { const f = this.frames; this.frames = []; f.forEach((cb) => cb()); }
}

describe('SceneDirector', () => {
  let target: ReturnType<typeof signal<Outfit>>;
  let director: SceneDirector;
  let v: { loop: Record<Outfit, FakeVideo>; into: Record<Outfit, FakeVideo>; trail: Record<Outfit, FakeVideo>; sky: FakeVideo };

  const attach = (active = true, reduced = false) => director.attach(v as unknown as SceneVideos, active, reduced);
  // Lets a transition run: its first frame shows, then it ends, then the loop's first frame shows.
  const finish = (o: Outfit) => {
    v.into[o].present();
    director.clipEnded(o);
    v.loop[o].present();
  };

  beforeEach(() => {
    jasmine.clock().install();
    target = signal<Outfit>('work');
    director = new SceneDirector(target);
    const pair = () => ({ work: new FakeVideo(), off: new FakeVideo() });
    v = { loop: pair(), into: pair(), trail: pair(), sky: new FakeVideo() };
  });

  afterEach(() => jasmine.clock().uninstall());

  it('plays the shown loop and the sky on Profile, muted, and shows each once its first frame is up', () => {
    attach();
    expect(v.loop.work.paused).toBeFalse();
    expect(v.sky.paused).toBeFalse();
    expect(v.loop.off.paused).toBeTrue();
    expect(v.sky.muted && v.loop.off.muted && v.trail.work.muted).toBeTrue();
    expect(director.ready().work).toBeFalse();
    v.loop.work.present();
    expect(director.ready().work).toBeTrue();
  });

  it('shows a layer after 250ms even if no frame is reported', () => {
    attach();
    jasmine.clock().tick(249);
    expect(director.ready().sky).toBeFalse();
    jasmine.clock().tick(1);
    expect(director.ready().sky).toBeTrue();
  });

  it('plays the transition with its trail, then the new loop, and stops the old one', () => {
    attach();
    director.go('off');
    expect(target()).toBe('off');
    expect(v.into.off.paused).toBeFalse();
    expect(v.trail.off.paused).toBeFalse();
    expect(director.clip()).toBeNull();
    v.into.off.present();
    expect(director.clip()).toBe('off');
    expect(director.shown()).toBe('work');

    director.clipEnded('off');
    expect(v.loop.off.paused).toBeFalse();
    expect(director.shown()).toBe('work');
    v.loop.off.present();
    expect(director.shown()).toBe('off');
    expect(director.clip()).toBeNull();
    expect(v.loop.work.paused).toBeTrue();
  });

  it('lets the last click win during a transition', () => {
    attach();
    director.go('off');
    v.into.off.present();
    director.go('work');
    director.go('off');
    director.go('work');
    expect(target()).toBe('work');
    expect(v.into.work.paused).toBeTrue();

    director.clipEnded('off');
    expect(v.into.work.paused).toBeFalse();
    expect(director.clip()).toBe('off');
    finish('work');
    expect(director.shown()).toBe('work');
    expect(v.loop.work.paused).toBeFalse();
    expect(v.loop.off.paused).toBeTrue();
  });

  it('ends on the clip already running when the last click asks for it', () => {
    attach();
    director.go('off');
    director.go('work');
    director.go('off');
    finish('off');
    expect(director.shown()).toBe('off');
    expect(v.into.work.paused).toBeTrue();
  });

  it('pauses the loop and the sky off Profile and resumes them on return', () => {
    attach();
    director.setActive(false);
    expect(v.loop.work.paused).toBeTrue();
    expect(v.sky.paused).toBeTrue();
    director.setActive(true);
    expect(v.loop.work.paused).toBeFalse();
    expect(v.sky.paused).toBeFalse();
  });

  it('finishes a transition started on Profile, then holds still on the new outfit', () => {
    attach();
    director.go('off');
    director.setActive(false);
    expect(v.into.off.paused).toBeFalse();
    finish('off');
    expect(director.shown()).toBe('off');
    expect(v.loop.off.paused).toBeTrue();
    expect(v.sky.paused).toBeTrue();
  });

  it('does not resume on return to Profile when the visitor paused', () => {
    attach();
    director.togglePause();
    expect(director.paused()).toBeTrue();
    expect(v.loop.work.paused).toBeTrue();
    director.setActive(false);
    director.setActive(true);
    expect(v.loop.work.paused).toBeTrue();
    director.togglePause();
    expect(v.loop.work.paused).toBeFalse();
  });

  it('changes outfit at once, without a transition, while paused', () => {
    attach();
    director.togglePause();
    director.go('off');
    expect(director.shown()).toBe('off');
    expect(v.into.off.paused).toBeTrue();
    expect(v.loop.off.paused).toBeTrue();
  });

  it('under reduced motion plays nothing and changes outfit at once', () => {
    attach(true, true);
    expect(v.loop.work.paused).toBeTrue();
    expect(v.sky.paused).toBeTrue();
    director.go('off');
    expect(director.shown()).toBe('off');
    expect(director.clip()).toBeNull();
    expect(v.into.off.paused).toBeTrue();
  });

  it('stops a running transition when reduced motion turns on, and resumes the loop when it turns off', () => {
    attach();
    director.go('off');
    v.into.off.present();
    director.setReduced(true);
    expect(director.shown()).toBe('off');
    expect(director.clip()).toBeNull();
    expect(v.into.off.paused).toBeTrue();
    expect(v.trail.off.paused).toBeTrue();
    expect(v.sky.paused).toBeTrue();

    director.clipEnded('off');
    expect(v.loop.off.paused).toBeTrue();

    director.setReduced(false);
    expect(v.loop.off.paused).toBeFalse();
    expect(v.sky.paused).toBeFalse();
  });

  it('moves on when a transition cannot play', async () => {
    attach();
    v.into.off.rejectPlay = true;
    director.go('off');
    await Promise.resolve();
    await Promise.resolve();
    v.loop.off.present();
    expect(director.shown()).toBe('off');
  });

  it('pauses everything and drops pending callbacks on destroy', () => {
    attach();
    director.go('off');
    director.destroy();
    jasmine.clock().tick(300);
    v.into.off.present();
    expect(director.clip()).toBeNull();
    expect(v.into.off.paused).toBeTrue();
    expect(v.loop.work.paused).toBeTrue();
  });
});

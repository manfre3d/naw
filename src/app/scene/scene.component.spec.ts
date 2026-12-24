import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { SceneHandle, SceneOptions } from './engine/scene-engine';
import { HERO } from './hero.fixture';
import { LOAD_SCENE_ENGINE } from './scene-engine.token';
import { SceneComponent } from './scene.component';
import { SceneState, type SceneView } from './scene-state.service';

describe('SceneComponent', () => {
  let fixture: ComponentFixture<SceneComponent>;
  let el: HTMLElement;
  let state: SceneState;
  let scene: jasmine.SpyObj<SceneHandle>;
  let startScene: jasmine.Spy;
  let motion: { matches: boolean; change: () => void };
  let decode: jasmine.Spy;

  const options = () => startScene.calls.mostRecent().args[1] as SceneOptions;

  // The scene starts on the change detection after the first render.
  async function settle(): Promise<void> {
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
  }

  async function create(view: SceneView | null = 'home'): Promise<void> {
    fixture = TestBed.createComponent(SceneComponent);
    fixture.componentRef.setInput('hero', HERO);
    fixture.componentRef.setInput('view', view);
    fixture.detectChanges();
    await settle();
    el = fixture.nativeElement;
  }

  beforeEach(() => {
    scene = jasmine.createSpyObj<SceneHandle>('scene', ['update', 'point', 'kick', 'destroy']);
    startScene = jasmine.createSpy('startScene').and.resolveTo(scene);
    decode = spyOn(HTMLImageElement.prototype, 'decode').and.resolveTo();
    motion = { matches: false, change: () => {} };
    spyOn(window, 'matchMedia').and.returnValue({
      get matches() { return motion.matches; },
      addEventListener: (_: string, listener: () => void) => (motion.change = listener),
    } as unknown as MediaQueryList);
    TestBed.configureTestingModule({
      imports: [SceneComponent],
      providers: [{ provide: LOAD_SCENE_ENGINE, useValue: () => Promise.resolve(startScene) }],
    });
    state = TestBed.inject(SceneState);
  });

  it('paints the poster of the time of day, and describes it', async () => {
    await create();
    const poster = el.querySelector<HTMLImageElement>('.scene-poster')!;
    const tall = el.querySelector('source')!;
    expect(poster.getAttribute('src')).toBe('assets/scene/poster-day-wide.webp');
    expect(tall.getAttribute('srcset')).toBe('assets/scene/poster-day-tall.webp');
    expect(poster.alt).toBe('Above Rome by day');
    state.night.set(true);
    fixture.detectChanges();
    expect(poster.getAttribute('src')).toBe('assets/scene/poster-night-wide.webp');
    expect(tall.getAttribute('srcset')).toBe('assets/scene/poster-night-tall.webp');
    expect(poster.alt).toBe('Above Rome at night');
  });

  it('goes live once the engine has drawn, and stops with the component', async () => {
    let drawn!: (s: SceneHandle) => void;
    startScene.and.returnValue(new Promise((r) => (drawn = r)));
    await create();
    expect(state.live()).toBeFalse();
    drawn(scene);
    await Promise.resolve();
    fixture.detectChanges();
    expect(state.live()).toBeTrue();
    expect(el.querySelector('canvas')!.classList).toContain('is-live');
    fixture.destroy();
    expect(scene.destroy).toHaveBeenCalledTimes(1);
    expect(state.live()).toBeFalse();
  });

  it('tells how far it is only when the wait is long', async () => {
    let drawn!: (s: SceneHandle) => void;
    startScene.and.returnValue(new Promise((r) => (drawn = r)));
    await create();
    options().onProgress(100, 400);
    expect(state.loading()).toBeNull();
    await new Promise((r) => setTimeout(r, 550));
    expect(state.loading()).toEqual({ loaded: 100, total: 400 });
    options().onProgress(360, 400);
    expect(state.loading()).toEqual({ loaded: 360, total: 400 });
    drawn(scene);
    await new Promise((r) => setTimeout(r));
    expect(state.loading()).toBeNull();
    expect(state.live()).toBeTrue();
  });

  it('downloads the scene once the poster shows, or has failed', async () => {
    let shown!: () => void;
    decode.and.returnValue(new Promise<void>((r) => (shown = r)));
    await create();
    expect(startScene).not.toHaveBeenCalled();
    shown();
    await new Promise((r) => setTimeout(r));
    expect(startScene).toHaveBeenCalledTimes(1);

    fixture.destroy();
    startScene.calls.reset();
    decode.and.rejectWith(new DOMException('broken', 'EncodingError'));
    await create();
    expect(startScene).toHaveBeenCalledTimes(1);
  });

  it('downloads nothing while a page covers it, and starts once, on the view it opens to', async () => {
    await create(null);
    expect(startScene).not.toHaveBeenCalled();
    expect(state.live()).toBeFalse();
    for (const view of ['contacts', null, 'home']) {
      fixture.componentRef.setInput('view', view);
      await settle();
      expect(startScene).toHaveBeenCalledTimes(1);
    }
    expect(startScene.calls.first().args[1].input.view).toBe('contacts');
    expect(state.live()).toBeTrue();
  });

  it('stops telling when the scene fails or leaves', async () => {
    spyOn(console, 'warn');
    let fail!: (e: Error) => void;
    startScene.and.returnValue(new Promise((_, r) => (fail = r)));
    await create();
    await new Promise((r) => setTimeout(r, 550));
    expect(state.loading()).toEqual({ loaded: 0, total: 0 });
    fail(new Error('offline'));
    await new Promise((r) => setTimeout(r));
    expect(state.loading()).toBeNull();
    fixture.destroy();
    await create();
    fixture.destroy();
    await new Promise((r) => setTimeout(r, 550));
    expect(state.loading()).toBeNull();
  });

  it('keeps the poster when the engine cannot start', async () => {
    const warn = spyOn(console, 'warn');
    startScene.and.rejectWith(new Error('no WebGL2'));
    await create();
    expect(state.live()).toBeFalse();
    expect(el.querySelector('canvas')!.classList).not.toContain('is-live');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('goes back to the poster when the context is lost', async () => {
    await create();
    expect(state.live()).toBeTrue();
    options().onLost();
    expect(state.live()).toBeFalse();
  });

  it('only shows the poster to who saves data', async () => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
    await create();
    delete (navigator as { connection?: unknown }).connection;
    expect(startScene).not.toHaveBeenCalled();
    expect(state.live()).toBeFalse();
  });

  it('starts paused under reduced motion and follows its changes', async () => {
    motion.matches = true;
    await create();
    expect(state.paused()).toBeTrue();
    expect(options().input).toEqual({ view: 'home', night: false, paused: true, covered: false, reduced: true, music: 0 });
    motion.matches = false;
    motion.change();
    fixture.detectChanges();
    expect(state.paused()).toBeFalse();
    expect(scene.update.calls.mostRecent().args[0]).toEqual({ view: 'home', night: false, paused: false, covered: false, reduced: false, music: 0 });
  });

  it('passes on the topic, the pointer and a click on the scene', async () => {
    await create();
    fixture.componentRef.setInput('view', 'contacts');
    fixture.detectChanges();
    expect(scene.update.calls.mostRecent().args[0].view).toBe('contacts');
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: innerWidth, clientY: 0, pointerType: 'mouse' }));
    expect(scene.point).toHaveBeenCalledOnceWith(1, 1);
    window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch' }));
    expect(scene.point).toHaveBeenCalledTimes(1);
    el.click();
    expect(scene.kick).toHaveBeenCalledTimes(1);
  });

  it('rests on the last framing while a page covers it', async () => {
    await create();
    const show = (view: string | null) => {
      fixture.componentRef.setInput('view', view);
      fixture.detectChanges();
      return scene.update.calls.mostRecent().args[0];
    };
    show('contacts');
    expect(show(null)).toEqual({ view: 'contacts', night: false, paused: true, covered: true, reduced: false, music: 0 });
    expect(show('home').paused).toBeFalse();
    expect(state.paused()).toBeFalse();
  });

  it('has a poster for Contacts where the scene does not run', async () => {
    spyOn(console, 'warn');
    startScene.and.rejectWith(new Error('no WebGL2'));
    await create();
    fixture.componentRef.setInput('view', 'contacts');
    fixture.detectChanges();
    expect(el.querySelector('.scene-poster')!.getAttribute('src')).toBe('assets/scene/poster-contacts-day-wide.webp');
  });

  describe('the radio', () => {
    let play: jasmine.Spy;
    let pause: jasmine.Spy;
    const button = () => el.querySelector<HTMLButtonElement>('.scene-radio')!;
    const inSight = () => {
      options().onRadio({ x: 100, y: 200, width: 40, height: 50 });
      fixture.detectChanges();
    };

    beforeEach(() => {
      play = spyOn(HTMLMediaElement.prototype, 'play').and.resolveTo();
      pause = spyOn(HTMLMediaElement.prototype, 'pause');
    });

    it('is a button over the radio, only where the scene shows it', async () => {
      await create();
      expect(button().hidden).toBeTrue();
      inSight();
      expect(button().hidden).toBeFalse();
      expect(button().style.translate).toBe('100px 200px');
      expect(button().style.width).toBe('40px');
      expect(button().getAttribute('aria-label')).toBe('Turn the radio on');
      options().onRadio(null);
      fixture.detectChanges();
      expect(button().hidden).toBeTrue();
    });

    it('plays the music in a loop, with notes, and stops it at the second press', async () => {
      await create();
      inSight();
      button().click();
      fixture.detectChanges();
      expect(state.radio()).toBeTrue();
      expect(play).toHaveBeenCalledTimes(1);
      const audio = play.calls.mostRecent().object as HTMLAudioElement;
      expect(audio.loop).toBeTrue();
      expect(audio.src).toContain('assets/music/i-love-to-swing.mp3');
      expect(scene.update.calls.mostRecent().args[0].music).toBe(1);
      expect(scene.kick).not.toHaveBeenCalled();
      expect(button().getAttribute('aria-label')).toBe('Turn the radio off');
      button().click();
      fixture.detectChanges();
      expect(state.radio()).toBeFalse();
      expect(pause).toHaveBeenCalled();
    });

    it('lets small notes out under the mouse, not under a finger', async () => {
      await create();
      inSight();
      const music = () => scene.update.calls.mostRecent().args[0].music;
      const pointer = (type: string, pointerType: string) => {
        button().dispatchEvent(new PointerEvent(type, { pointerType }));
        fixture.detectChanges();
      };
      pointer('pointerenter', 'touch');
      expect(music()).toBe(0);
      pointer('pointerenter', 'mouse');
      expect(music()).toBeGreaterThan(0);
      expect(music()).toBeLessThan(1);
      expect(play).not.toHaveBeenCalled();
      pointer('pointerleave', 'mouse');
      expect(music()).toBe(0);
      pointer('pointerenter', 'mouse');
      options().onRadio(null);
      fixture.detectChanges();
      expect(music()).toBe(0);
    });

    it('says how to turn it off, only while it plays', async () => {
      await create();
      inSight();
      expect(button().textContent!.trim()).toBe('');
      button().click();
      fixture.detectChanges();
      expect(button().textContent!.trim()).toBe('Turn the radio off');
      button().click();
      fixture.detectChanges();
      expect(button().textContent!.trim()).toBe('');
    });

    it('goes off with the pause and with a change of page', async () => {
      await create();
      state.radio.set(true);
      fixture.detectChanges();
      state.paused.set(true);
      fixture.detectChanges();
      expect(state.radio()).toBeFalse();
      state.paused.set(false);
      state.radio.set(true);
      fixture.detectChanges();
      fixture.componentRef.setInput('view', null);
      fixture.detectChanges();
      expect(state.radio()).toBeFalse();
    });

    it('can play while paused for reduced motion', async () => {
      motion.matches = true;
      await create();
      inSight();
      button().click();
      fixture.detectChanges();
      expect(state.radio()).toBeTrue();
      expect(play).toHaveBeenCalledTimes(1);
    });

    it('goes off when the music cannot load', async () => {
      play.and.rejectWith(new Error('offline'));
      await create();
      state.radio.set(true);
      fixture.detectChanges();
      await new Promise((r) => setTimeout(r));
      expect(state.radio()).toBeFalse();
    });
  });
});

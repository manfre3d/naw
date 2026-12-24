import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, afterNextRender, computed, effect, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import type { RadioBox, SceneHandle, SceneInput } from './engine/scene-engine';
import { LOAD_SCENE_ENGINE } from './scene-engine.token';
import { SceneLoading, SceneState, SceneView } from './scene-state.service';

// A shorter wait goes unsaid: the poster is already there.
const TELL_AFTER_MS = 500;
// The scene waits for the poster, but not for ever: a request that never ends must not stop it.
const POSTER_WAIT_MS = 10000;
// The size of the notes under the mouse, against those of the music.
const HINT = 0.6;
// Sascha Ende's, under CC BY 4.0 (Credits in the terms). Asked for only when the radio is turned on.
const MUSIC = 'assets/music/i-love-to-swing.mp3';

// The comic scene behind every topic: the subject on a steel beam hung above Rome.
// A poster paints first; the WebGL scene takes over once it has drawn a frame,
// and where it cannot run the poster stays.
@Component({
  selector: 'app-scene',
  standalone: true,
  templateUrl: './scene.component.html',
  styleUrl: './scene.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SceneComponent {
  hero = input.required<HeroSection>();
  // The camera moves to the framing of the open topic. Null: a page covers the scene, which rests.
  view = input.required<SceneView | null>();

  protected readonly state = inject(SceneState);
  // The last framing holds while the scene is covered.
  private readonly framed = linkedSignal<SceneView | null, SceneView>({
    source: this.view,
    computation: (view, previous) => view ?? previous?.value ?? 'home',
  });
  // Only Contacts has a poster of its own, for where the scene does not run.
  private readonly poster = computed(() => (this.framed() === 'contacts' && !this.state.live() ? 'poster-contacts' : 'poster'));
  private readonly time = computed(() => (this.state.night() ? 'night' : 'day'));
  protected readonly alt = computed(() => this.hero().sceneAlt[this.time()]);
  // $stacked in stage/_layout.scss.
  protected readonly portraitQuery = '(max-aspect-ratio: 85/100), (max-width: 640px)';
  protected readonly widePoster = computed(() => `assets/scene/${this.poster()}-${this.time()}-wide.webp`);
  protected readonly tallPoster = computed(() => `assets/scene/${this.poster()}-${this.time()}-tall.webp`);
  // The button lies over the radio, wherever the scene draws it.
  protected readonly radioInSight = signal(false);
  // The mouse is on it: it shows that it can play, and leaves the rest to find out.
  private readonly radioHinted = signal(false);
  protected readonly radioLabel = computed(() => (this.state.radio() ? this.hero().radio.off : this.hero().radio.on));

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly loadEngine = inject(LOAD_SCENE_ENGINE);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly posterImage = viewChild.required<ElementRef<HTMLImageElement>>('poster');
  private readonly radioButton = viewChild.required<ElementRef<HTMLButtonElement>>('radio');
  private music: HTMLAudioElement | null = null;
  private readonly leaving = new AbortController();
  private readonly reduced = signal(false);
  // Rendered in the browser, for a visitor who does not save data.
  private readonly ready = signal(false);
  private readonly scene = signal<SceneHandle | null>(null);
  private readonly sceneInput = computed<SceneInput>(() => ({
    view: this.framed(),
    night: this.state.night(),
    paused: this.state.paused() || !this.view(),
    covered: !this.view(),
    reduced: this.reduced(),
    music: this.state.radio() ? 1 : this.radioHinted() ? HINT : 0,
  }));

  constructor() {
    effect(() => {
      const input = this.sceneInput();
      this.zone.runOutsideAngular(() => this.scene()?.update(input));
    });
    // Pausing and leaving Profile turn the radio off; it stays off until pressed again.
    effect(() => {
      if (this.state.paused() || this.view() !== 'home') untracked(() => this.state.radio.set(false));
    });
    effect(() => {
      const on = this.state.radio();
      untracked(() => (on ? this.play() : this.music?.pause()));
    });
    afterNextRender(() => {
      this.followMotionPreference();
      const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
      if (!connection?.saveData) this.ready.set(true);
    });
    // Its files are megabytes: who opens a page that covers the scene does not download them.
    // Not in afterNextRender: there the view is still the prerendered one, not the address's.
    const starting = effect(() => {
      if (!this.ready() || !this.view()) return;
      starting.destroy();
      untracked(() => this.zone.runOutsideAngular(() => this.start()));
    });
    inject(DestroyRef).onDestroy(() => {
      this.leaving.abort();
      this.close();
      this.state.radio.set(false);
      this.music?.pause();
    });
  }

  protected toggleRadio(event: Event): void {
    // Not the scene's click: the camera stays still.
    event.stopPropagation();
    this.state.radio.update((on) => !on);
  }

  // A finger has no hover: it would leave the notes behind.
  protected hintRadio({ pointerType }: PointerEvent, on: boolean): void {
    this.radioHinted.set(on && pointerType !== 'touch');
  }

  private play(): void {
    this.music ??= Object.assign(new Audio(MUSIC), { loop: true });
    this.music.play().catch(() => this.state.radio.set(false));
  }

  private placeRadio(box: RadioBox | null): void {
    this.radioInSight.set(box !== null);
    // A button that goes away tells of no pointer leaving it.
    if (!box) return this.radioHinted.set(false);
    const { style } = this.radioButton().nativeElement;
    style.translate = `${box.x.toFixed(1)}px ${box.y.toFixed(1)}px`;
    style.width = `${box.width.toFixed(1)}px`;
    style.height = `${box.height.toFixed(1)}px`;
  }

  private followMotionPreference(): void {
    const query = matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      this.reduced.set(query.matches);
      this.state.paused.set(query.matches);
    };
    if (query.matches) apply();
    query.addEventListener('change', apply, { signal: this.leaving.signal });
  }

  private async start(): Promise<void> {
    const { signal } = this.leaving;
    let received: SceneLoading = { loaded: 0, total: 0 };
    let telling: ReturnType<typeof setTimeout> | undefined;
    const told = () => {
      clearTimeout(telling);
      this.state.loading.set(null);
    };
    signal.addEventListener('abort', told);
    try {
      const [startScene] = await Promise.all([this.loadEngine(), this.posterShown()]);
      if (signal.aborted) return;
      telling = setTimeout(() => this.state.loading.set(received), TELL_AFTER_MS);
      const scene = await startScene(this.canvas().nativeElement, {
        name: this.hero().primaryHeaderText,
        input: this.sceneInput(),
        signal,
        onProgress: (loaded, total) => {
          received = { loaded, total };
          if (this.state.loading() !== null) this.state.loading.set(received);
        },
        onLost: () => this.close(),
        onRadio: (box) => this.placeRadio(box),
      });
      if (signal.aborted) return scene.destroy();
      this.scene.set(scene);
      this.state.live.set(true);
      this.listen(scene);
    } catch (error) {
      if (!signal.aborted) console.warn('The scene stays a picture:', error);
    } finally {
      told();
      signal.removeEventListener('abort', told);
    }
  }

  // On a slow line the scene's files would hold the poster back: they wait until it shows,
  // or has failed.
  private posterShown(): Promise<unknown> {
    return Promise.race([
      this.posterImage().nativeElement.decode().catch(() => {}),
      new Promise((done) => setTimeout(done, POSTER_WAIT_MS)),
    ]);
  }

  // On the window, because the content sits over the scene. A finger does not
  // steer the camera: it scrolls.
  private listen(scene: SceneHandle): void {
    const { signal } = this.leaving;
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch') scene.point((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    }, { signal, passive: true });
    this.host.addEventListener('click', () => scene.kick(), { signal });
  }

  private close(): void {
    this.scene()?.destroy();
    this.scene.set(null);
    this.state.live.set(false);
    this.radioInSight.set(false);
  }
}

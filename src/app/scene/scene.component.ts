import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, afterNextRender, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import type { SceneHandle, SceneInput } from './engine/scene-engine';
import { LOAD_SCENE_ENGINE } from './scene-engine.token';
import { SceneState, SceneView } from './scene-state.service';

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
  // The open topic: the camera moves to its framing.
  view = input.required<SceneView>();

  protected readonly state = inject(SceneState);
  protected readonly alt = computed(() => this.hero().sceneAlt[this.state.night() ? 'night' : 'day']);
  // $stacked in stage/_layout.scss.
  protected readonly portraitQuery = '(max-aspect-ratio: 85/100), (max-width: 640px)';
  protected readonly widePoster = computed(() => (this.state.night() ? 'assets/scene/poster-night-wide.webp' : this.hero().imgPath));
  protected readonly tallPoster = computed(() => `assets/scene/poster-${this.state.night() ? 'night' : 'day'}-tall.webp`);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly loadEngine = inject(LOAD_SCENE_ENGINE);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly leaving = new AbortController();
  private readonly reduced = signal(false);
  private readonly scene = signal<SceneHandle | null>(null);
  private readonly sceneInput = computed<SceneInput>(() => ({
    view: this.view(),
    night: this.state.night(),
    paused: this.state.paused(),
    reduced: this.reduced(),
  }));

  constructor() {
    effect(() => {
      const input = this.sceneInput();
      this.zone.runOutsideAngular(() => this.scene()?.update(input));
    });
    afterNextRender(() => {
      this.followMotionPreference();
      const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
      if (!connection?.saveData) this.zone.runOutsideAngular(() => this.start());
    });
    inject(DestroyRef).onDestroy(() => {
      this.leaving.abort();
      this.close();
    });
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
    try {
      const startScene = await this.loadEngine();
      if (signal.aborted) return;
      const scene = await startScene(this.canvas().nativeElement, {
        name: this.hero().primaryHeaderText,
        input: this.sceneInput(),
        signal,
        onLost: () => this.close(),
      });
      if (signal.aborted) return scene.destroy();
      this.scene.set(scene);
      this.state.live.set(true);
      this.listen(scene);
    } catch (error) {
      if (!signal.aborted) console.warn('The scene stays a picture:', error);
    }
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
  }
}

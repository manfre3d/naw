import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef,
  afterNextRender, computed, effect, inject, input, signal, untracked, viewChild,
} from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { IconComponent } from '../icon/icon.component';
import { SceneDirector } from './scene-director';
import { Outfit, SceneState } from './scene-state.service';

type VideoRef = ElementRef<HTMLVideoElement>;

// The filmed scene behind every topic: the subject on a steel beam above Rome
// at sunset. On Profile (active) the subject breathes and the sky moves, with
// the outfit switch and the pause button on the scene; elsewhere it holds
// still, dimmed and blurred behind the content. The posters paint first and
// stay as the reduced-motion and no-video picture; the videos only load and
// play in the browser (afterNextRender), never on the server.
@Component({
  selector: 'app-scene',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './scene.component.html',
  styleUrl: './scene.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SceneComponent {
  hero = input.required<HeroSection>();
  // True on Profile: the scene plays. Elsewhere it holds still behind the content.
  active = input.required<boolean>();

  private readonly state = inject(SceneState);
  protected readonly director = new SceneDirector(this.state.outfit);
  protected readonly outfit = this.state.outfit.asReadonly();

  private readonly inBrowser = signal(false);
  protected readonly reduced = signal(false);
  // Videos may load and play: in the browser, without reduced motion.
  protected readonly motion = computed(() => this.inBrowser() && !this.reduced());
  // The transitions load once the visible loop can play through, or as soon
  // as the visitor reaches for the switch: they stay off the first paint.
  protected readonly warm = signal(false);
  protected readonly status = signal('');

  protected readonly alt = computed(() => this.hero().sceneAlt[this.outfit()]);
  protected readonly loopPreload = computed(() => (this.motion() ? 'auto' : 'none'));
  protected readonly clipPreload = computed(() => (!this.motion() ? 'none' : this.warm() ? 'auto' : 'metadata'));

  private readonly loopWork = viewChild.required<VideoRef>('loopWork');
  private readonly loopOff = viewChild.required<VideoRef>('loopOff');
  private readonly intoWork = viewChild.required<VideoRef>('intoWork');
  private readonly intoOff = viewChild.required<VideoRef>('intoOff');
  private readonly trailWork = viewChild.required<VideoRef>('trailWork');
  private readonly trailOff = viewChild.required<VideoRef>('trailOff');
  private readonly sky = viewChild.required<VideoRef>('sky');

  constructor() {
    const destroyRef = inject(DestroyRef);

    effect(() => {
      const active = this.active();
      untracked(() => this.director.setActive(active));
    });

    afterNextRender(() => {
      const query = matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => {
        this.reduced.set(query.matches);
        this.director.setReduced(query.matches);
      };
      this.reduced.set(query.matches);
      this.inBrowser.set(true);
      this.director.attach({
        loop: { work: this.loopWork().nativeElement, off: this.loopOff().nativeElement },
        into: { work: this.intoWork().nativeElement, off: this.intoOff().nativeElement },
        trail: { work: this.trailWork().nativeElement, off: this.trailOff().nativeElement },
        sky: this.sky().nativeElement,
      }, this.active(), query.matches);
      query.addEventListener('change', onChange);
      destroyRef.onDestroy(() => {
        query.removeEventListener('change', onChange);
        this.director.destroy();
      });
    });
  }

  protected go(o: Outfit): void {
    if (o === this.outfit()) return;
    this.director.go(o);
    const labels = this.hero().outfit;
    this.status.set(o === 'work' ? labels.workStatus : labels.offStatus);
  }

  protected toggle(): void {
    this.go(this.outfit() === 'work' ? 'off' : 'work');
  }
}

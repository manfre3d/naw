import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { IconComponent } from '../icon/icon.component';
import { SceneState, SceneView } from './scene-state.service';

// The scene's controls, in the top bar: day or night, pause or play. Where the
// bar is short of room the icon takes the label's place; the label stays the name.
// Only what works on the open topic: Projects is always at night, and nothing
// moves where a page covers the scene.
@Component({
  selector: 'app-scene-controls',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="controls" role="group" [attr.aria-label]="hero().time.label">
      @if (view() === 'home' || view() === 'contacts') {
        <button type="button" class="chip time" (click)="toggleTime()">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            @if (state.night()) {
              <path d="M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10zM12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" />
            } @else {
              <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
            }
          </svg>
          <span class="label">{{ state.night() ? hero().time.toDay : hero().time.toNight }}</span>
        </button>
      }
      @if (state.live() && view()) {
        <button type="button" class="chip pause" (click)="state.paused.set(!state.paused())">
          <app-icon class="icon" [name]="state.paused() ? 'play' : 'pause'" />
          <span class="label">{{ state.paused() ? hero().playLabel : hero().pauseLabel }}</span>
        </button>
      }
    </div>
    <p class="visually-hidden" role="status">{{ status() }}</p>
  `,
  styleUrl: './scene-controls.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SceneControlsComponent {
  hero = input.required<HeroSection>();
  view = input<SceneView | null>('home');

  protected readonly state = inject(SceneState);
  private readonly changed = signal(false);
  protected readonly status = computed(() => {
    if (!this.changed()) return '';
    const t = this.hero().time;
    return this.state.night() ? t.nightStatus : t.dayStatus;
  });

  protected toggleTime(): void {
    this.state.night.update((n) => !n);
    this.changed.set(true);
  }
}

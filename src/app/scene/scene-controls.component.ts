import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { SceneState } from './scene-state.service';

// The scene's controls, in the top bar: day or night, pause or play.
@Component({
  selector: 'app-scene-controls',
  standalone: true,
  template: `
    <div class="controls" role="group" [attr.aria-label]="hero().time.label">
      <button type="button" class="chip" (click)="toggleTime()">{{ state.night() ? hero().time.toDay : hero().time.toNight }}</button>
      @if (state.live()) {
        <button type="button" class="chip" (click)="state.paused.set(!state.paused())">{{ state.paused() ? hero().playLabel : hero().pauseLabel }}</button>
      }
    </div>
    <p class="visually-hidden" role="status">{{ status() }}</p>
  `,
  styles: `
    .controls { display: flex; gap: var(--space-2); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SceneControlsComponent {
  hero = input.required<HeroSection>();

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

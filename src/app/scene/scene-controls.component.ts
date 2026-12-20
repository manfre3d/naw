import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { IconComponent } from '../icon/icon.component';
import { PageTurn } from '../stage/page-turn.service';
import { SceneState } from './scene-state.service';

// In the top bar: day or night, for the whole page, and the scene's pause or play. While the
// scene loads, a box fills up where the pause button will be, and then becomes it. Where the
// bar is short of room the icon takes the label's place; the label stays the name.
@Component({
  selector: 'app-scene-controls',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="controls" role="group" [attr.aria-label]="hero().time.label">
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
      @if (!scene()) {
        <!-- A page covers the scene: nothing moves. -->
      } @else if (state.live()) {
        <button type="button" class="chip pause" (click)="state.paused.set(!state.paused())">
          <app-icon class="icon" [name]="state.paused() ? 'play' : 'pause'" />
          <span class="label">{{ state.paused() ? hero().playLabel : hero().pauseLabel }}</span>
        </button>
      } @else if (state.loading() !== null) {
        <div class="chip pause loading" role="progressbar" aria-valuemin="0" aria-valuemax="100"
          [attr.aria-label]="hero().loadingLabel" [attr.aria-valuenow]="state.loading()" [style.--done]="state.loading()! / 100">
          <span class="icon percent">{{ state.loading() }}%</span>
          <span class="label">{{ hero().loadingLabel }}</span>
          <!-- Holds the width of the button to come. -->
          <span class="label to-come" aria-hidden="true">{{ hero().pauseLabel }}</span>
        </div>
      }
    </div>
    <p class="visually-hidden" role="status">{{ status() }}</p>
  `,
  styleUrl: './scene-controls.component.scss',
  host: { '[class.is-alone]': '!scene()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SceneControlsComponent {
  hero = input.required<HeroSection>();
  // Whether the scene is in sight.
  scene = input(true);

  protected readonly state = inject(SceneState);
  private readonly turn = inject(PageTurn);
  private readonly changed = signal(false);
  protected readonly status = computed(() => {
    if (!this.changed()) return '';
    const t = this.hero().time;
    return this.state.night() ? t.nightStatus : t.dayStatus;
  });

  protected toggleTime(): void {
    this.turn.run('time', () => {
      this.state.night.update((n) => !n);
      this.changed.set(true);
    });
  }
}

import { Component, ChangeDetectionStrategy, effect, input, signal, computed } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { HeroPortrait3dComponent } from '../hero-portrait-3d/hero-portrait-3d.component';
import { IconComponent } from '../icon/icon.component';

// Turn of the 3D portrait per topic, in radians from its resting 3/4 view
// (Profile). The content sits on the figure's left on screen, so the figure
// turns his body that way (negative) and his face to the reader; Contacts is
// a close-up facing the viewer.
const POSE_YAW: Readonly<Record<string, number>> = {
  projects: -0.5,
  experience: -0.75,
  skills: -0.35,
  education: -0.6,
  contacts: -0.24,
};

// The figure beside every topic of the stage. It stays mounted while the
// topic changes, so the 3D portrait loads once and only moves.
@Component({
  selector: 'app-stage-figure',
  standalone: true,
  imports: [HeroPortrait3dComponent, IconComponent],
  templateUrl: './stage-figure.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './stage-figure.component.scss',
  host: { '[attr.data-topic]': 'topic()' },
})
export class StageFigureComponent {
  hero = input.required<HeroSection>();
  // Id of the active topic (the section id): sets the figure's framing.
  topic = input.required<string>();
  poseYaw = computed(() => POSE_YAW[this.topic()] ?? 0);

  // The entrance plays once per load. Stacked layouts hide the figure outside
  // Profile, and showing it again would replay the CSS animation, so the first
  // topic switch retires it.
  entered = signal(false);
  private firstTopic: string | null = null;

  constructor() {
    effect(() => {
      const topic = this.topic();
      this.firstTopic ??= topic;
      if (topic !== this.firstTopic) this.entered.set(true);
    });
  }

  // The photo is a still of the same render (same framing and fade): it paints
  // with the prerendered page and holds the place while the model loads, then
  // fades out under the canvas once the 3D portrait is on screen. It stays as
  // the fallback when there is no model or the 3D portrait can't render
  // (reduced motion / no WebGL / load error).
  private portraitFailed = signal(false);
  portraitReady = signal(false);
  photoHidden = computed(() =>
    !!this.hero().portraitModelPath && this.portraitReady() && !this.portraitFailed());
  showTurnHint = this.photoHidden;

  onPortraitFallback(): void {
    this.portraitFailed.set(true);
  }
}

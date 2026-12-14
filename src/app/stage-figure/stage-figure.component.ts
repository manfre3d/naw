import { Component, ChangeDetectionStrategy, input, signal, computed } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { HeroPortrait3dComponent } from '../hero-portrait-3d/hero-portrait-3d.component';
import { IconComponent } from '../icon/icon.component';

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

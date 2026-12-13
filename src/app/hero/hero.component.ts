import { Component, ChangeDetectionStrategy, input, signal, computed } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { HeroPortrait3dComponent } from '../hero-portrait-3d/hero-portrait-3d.component';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [HeroPortrait3dComponent, IconComponent],
  templateUrl: './hero.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hero.component.scss'
})
export class HeroComponent {
  subDescriptor = input.required<HeroSection>();

  // The surname is set apart at display size; the h1 still reads as the full name.
  name = computed(() => {
    const full = this.subDescriptor().primaryHeaderText.trim();
    const cut = full.lastIndexOf(' ');
    return cut < 0 ? { first: '', last: full } : { first: full.slice(0, cut), last: full.slice(cut + 1) };
  });

  // The photo is a still of the same render (same framing and fade): it paints
  // with the prerendered page and holds the place while the model loads, then
  // fades out under the canvas once the 3D portrait is on screen. It stays as
  // the fallback when there is no model or the 3D portrait can't render
  // (reduced motion / no WebGL / load error).
  private portraitFailed = signal(false);
  portraitReady = signal(false);
  photoHidden = computed(() =>
    !!this.subDescriptor().portraitModelPath && this.portraitReady() && !this.portraitFailed());
  showTurnHint = this.photoHidden;

  onPortraitFallback(): void {
    this.portraitFailed.set(true);
  }
}

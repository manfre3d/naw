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

  // The photo is a fallback: shown only when there's no 3D model configured or
  // the 3D portrait reports it can't render (reduced motion / no WebGL / load
  // error). It is never fetched or shown during a successful 3D render.
  private portraitFailed = signal(false);
  portraitReady = signal(false);
  showPhoto = computed(() => this.portraitFailed() || !this.subDescriptor().portraitModelPath);
  showTurnHint = computed(() => this.portraitReady() && !this.showPhoto());

  onPortraitFallback(): void {
    this.portraitFailed.set(true);
  }
}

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

  // The photo is a fallback: shown only when there's no 3D model configured or
  // the 3D portrait reports it can't render (reduced motion / no WebGL / load
  // error). It is never fetched or shown during a successful 3D render.
  private portraitFailed = signal(false);
  showPhoto = computed(() => this.portraitFailed() || !this.subDescriptor().portraitModelPath);
  onPortraitFallback(): void {
    this.portraitFailed.set(true);
  }
}

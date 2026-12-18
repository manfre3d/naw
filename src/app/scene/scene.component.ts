import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';

// The filmed scene behind every topic: the subject on a steel beam above Rome
// at sunset. Loops on Profile (active), paused, dimmed and blurred elsewhere.
// The stage positions the host behind its content; everything inside is the
// scene's own. Stub: the scene work fills it in.
@Component({
  selector: 'app-scene',
  standalone: true,
  template: `<img class="scene-poster" [src]="hero().imgPath" [alt]="hero().sceneAlt.work" width="1920" height="1080" fetchpriority="high" />`,
  styles: `
    :host { display: block; }
    .scene-poster { width: 100%; height: 100%; object-fit: cover; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SceneComponent {
  hero = input.required<HeroSection>();
  // True on Profile: the scene plays. Elsewhere it holds still behind the content.
  active = input.required<boolean>();
}

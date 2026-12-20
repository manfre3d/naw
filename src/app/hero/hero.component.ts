import { Component, ChangeDetectionStrategy, input, inject } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { LanguageService } from '../services/language.service';
import { SceneState } from '../scene/scene-state.service';

// The Profile topic of the stage: a small sheet over the scene, which draws the
// name. The facts and the main action follow the scene's time: by day the CV,
// at night the projects; the other of the two stays one link away.
@Component({
  selector: 'app-hero',
  standalone: true,
  templateUrl: './hero.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hero.component.scss'
})
export class HeroComponent {
  subDescriptor = input.required<HeroSection>();

  protected readonly lang = inject(LanguageService);
  protected readonly night = inject(SceneState).night.asReadonly();
}

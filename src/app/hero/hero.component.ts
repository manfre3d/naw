import { Component, ChangeDetectionStrategy, input, computed, inject } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { IconComponent } from '../icon/icon.component';
import { SceneState } from '../scene/scene-state.service';

// The Profile topic of the stage: role, intro, actions and the name, over the
// scene (SceneComponent, the stage's). The intro and the main action follow
// the outfit picked on the scene: at work the CV, off hours the projects.
@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './hero.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hero.component.scss'
})
export class HeroComponent {
  subDescriptor = input.required<HeroSection>();

  protected readonly outfit = inject(SceneState).outfit.asReadonly();

  // First name and surname in their own spans (stacked: one per line); the h1 still reads as the full name.
  name = computed(() => {
    const full = this.subDescriptor().primaryHeaderText.trim();
    const cut = full.lastIndexOf(' ');
    return cut < 0 ? { first: '', last: full } : { first: full.slice(0, cut), last: full.slice(cut + 1) };
  });
}

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { SceneState, SceneView } from './scene-state.service';

// The comic scene behind every topic: the subject on a steel beam hung above Rome.
@Component({
  selector: 'app-scene',
  standalone: true,
  templateUrl: './scene.component.html',
  styleUrl: './scene.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SceneComponent {
  hero = input.required<HeroSection>();
  // The open topic: the camera moves to its framing.
  view = input.required<SceneView>();

  protected readonly state = inject(SceneState);
  protected readonly alt = computed(() => this.hero().sceneAlt[this.state.night() ? 'night' : 'day']);
}

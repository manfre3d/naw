import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { SceneControlsComponent } from '../scene/scene-controls.component';
import type { SceneView } from '../scene/scene-state.service';
import { LanguageService } from '../services/language.service';
import { SiteControlsComponent } from '../site-controls/site-controls.component';
import type { Topic } from '../stage/stage.component';

// The top bar over the scene: the topics (wide screens; compact ones have the
// stage's tab bar), the scene's controls and the language.
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [SceneControlsComponent, SiteControlsComponent],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  protected readonly lang = inject(LanguageService);
  topics = input.required<Topic[]>();
  active = input.required<string>();
  navLabel = input.required<string>();
  // The Profile section: it holds the scene controls' labels.
  hero = input<HeroSection>();
  // What the scene shows; null where a page covers it, and there is nothing to pause.
  view = input<SceneView | null>('home');
}

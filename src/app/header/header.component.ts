import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { SiteControlsComponent } from '../site-controls/site-controls.component';
import type { Topic } from '../stage/stage.component';

// The top bar over the scene: the name (back to the first topic), the topics
// (wide screens; compact ones have the stage's tab bar) and the language.
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [SiteControlsComponent],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  topics = input.required<Topic[]>();
  active = input.required<string>();
  navLabel = input.required<string>();

  home = computed(() => `#${this.topics()[0]?.id ?? ''}`);
}

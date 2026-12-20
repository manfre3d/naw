import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { IconComponent } from '../../icon/icon.component';
import { IconName } from '../../icon/icons';
import { LanguageService } from '../../services/language.service';

export interface Tab {
  id: string;
  label: string;
  icon: IconName;
  // The open topic is this tab's, or the topic merged into it.
  current: boolean;
}

// Compact screens: the topics as a bar at the foot of the screen, always in
// reach of the thumb. The stage shows it only where the top nav is hidden.
@Component({
  selector: 'app-tab-bar',
  standalone: true,
  imports: [IconComponent],
  template: `
    <nav class="tabs" [attr.aria-label]="label()">
      <ul class="tabs-list" role="list">
        @for (tab of tabs(); track tab.id) {
          <li>
            <a class="tab" [href]="lang.link('#' + tab.id)" [attr.aria-current]="tab.current ? 'page' : null">
              <app-icon class="tab-icon" [name]="tab.icon" />
              <span class="tab-label">{{ tab.label }}</span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  styleUrl: './tab-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabBarComponent {
  protected readonly lang = inject(LanguageService);
  tabs = input.required<Tab[]>();
  label = input.required<string>();
}

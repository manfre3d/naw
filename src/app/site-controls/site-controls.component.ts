import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';
import { ThemeService } from '../services/theme.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-site-controls',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './site-controls.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './site-controls.component.scss'
})
export class SiteControlsComponent {
  langService  = inject(LanguageService);
  themeService = inject(ThemeService);
}

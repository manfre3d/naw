import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { Lang, LanguageService } from '../services/language.service';

// The language switch (IT / EN), shared by the home page's top bar and the
// legal pages. The site has one dark theme, so the language is the only control.
@Component({
  selector: 'app-site-controls',
  standalone: true,
  templateUrl: './site-controls.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './site-controls.component.scss'
})
export class SiteControlsComponent {
  protected readonly langService = inject(LanguageService);

  protected readonly languages: readonly { code: Lang; short: string; name: string }[] = [
    { code: 'it', short: 'IT', name: 'Italiano' },
    { code: 'en', short: 'EN', name: 'English' },
  ];

  protected groupLabel = computed(() => (this.langService.currentLang() === 'it' ? 'Lingua' : 'Language'));
}

import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { Lang, LanguageService } from '../services/language.service';
import { PageTurn } from '../stage/page-turn.service';

// The language switch (IT / EN), shared by the home page's top bar and the
// legal pages.
@Component({
  selector: 'app-site-controls',
  standalone: true,
  templateUrl: './site-controls.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './site-controls.component.scss'
})
export class SiteControlsComponent {
  protected readonly langService = inject(LanguageService);
  private readonly turn = inject(PageTurn);

  protected readonly languages: readonly { code: Lang; short: string; name: string }[] = [
    { code: 'it', short: 'IT', name: 'Italiano' },
    { code: 'en', short: 'EN', name: 'English' },
  ];

  protected groupLabel = computed(() => (this.langService.currentLang() === 'it' ? 'Lingua' : 'Language'));

  protected setLang(lang: Lang): void {
    this.turn.run('text', () => this.langService.setLang(lang));
  }
}

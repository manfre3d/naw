import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { Lang, LanguageService } from '../services/language.service';
import { isPlainClick } from '../stage/plain-click';
import { StageNav, stageHref } from '../stage/stage-nav.service';

// The language switch (IT / EN), shared by the home page's top bar and the legal
// pages: links to the same page in the other language, at the open topic.
@Component({
  selector: 'app-site-controls',
  standalone: true,
  templateUrl: './site-controls.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './site-controls.component.scss'
})
export class SiteControlsComponent {
  protected readonly langService = inject(LanguageService);
  // Only the home page has topics.
  private readonly nav = inject(StageNav, { optional: true });

  protected readonly languages: readonly { code: Lang; short: string; name: string }[] = [
    { code: 'it', short: 'IT', name: 'Italiano' },
    { code: 'en', short: 'EN', name: 'English' },
  ];

  protected groupLabel = computed(() => (this.langService.currentLang() === 'it' ? 'Lingua' : 'Language'));

  protected readonly hash = computed(() => (this.nav?.topic() ? stageHref(this.nav.topic(), this.nav.item()) : ''));

  protected open(event: MouseEvent, lang: Lang): void {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    this.langService.switchTo(lang, this.hash());
  }
}

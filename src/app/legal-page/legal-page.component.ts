import { Component, ChangeDetectionStrategy, computed, effect, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { LanguageService } from '../services/language.service';
import { PageHeadService } from '../services/page-head.service';
import { SiteControlsComponent } from '../site-controls/site-controls.component';
import { LegalContent, LegalDocKey } from '../models/legal.model';
import legalEn from '../../legal.en.json';
import legalIt from '../../legal.it.json';

@Component({
  selector: 'app-legal-page',
  standalone: true,
  imports: [SiteControlsComponent],
  templateUrl: './legal-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './legal-page.component.scss'
})
export class LegalPageComponent {
  protected readonly langService = inject(LanguageService);
  private readonly head = inject(PageHeadService);

  readonly docKey: LegalDocKey = inject(ActivatedRoute).snapshot.data['page'];
  readonly year = new Date().getFullYear();

  content  = computed<LegalContent>(() =>
    this.langService.currentLang() === 'en' ? legalEn : legalIt
  );
  document = computed(() => this.content()[this.docKey]);

  constructor() {
    // Legal pages stay out of search results.
    inject(Meta).updateTag({ name: 'robots', content: 'noindex, follow' });

    effect(() => {
      const { title, description } = this.document();
      this.head.set({ lang: this.langService.currentLang(), page: `${this.docKey}/`, title: `${title} · Manfredi Piraino`, description });
    });
  }
}

import { Component, ChangeDetectionStrategy, computed, effect, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { LanguageService } from '../services/language.service';
import { SiteControlsComponent } from '../site-controls/site-controls.component';
import { LegalContent, LegalDocKey } from '../models/legal.model';
import legalEn from '../../legal.en.json';
import legalIt from '../../legal.it.json';

const SITE_URL = 'https://manfredipiraino.com';

@Component({
  selector: 'app-legal-page',
  standalone: true,
  imports: [SiteControlsComponent],
  templateUrl: './legal-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './legal-page.component.scss'
})
export class LegalPageComponent {
  private langService  = inject(LanguageService);
  private titleService = inject(Title);
  private metaService  = inject(Meta);
  private doc          = inject(DOCUMENT);

  readonly docKey: LegalDocKey = inject(ActivatedRoute).snapshot.data['doc'];
  readonly year = new Date().getFullYear();

  content  = computed<LegalContent>(() =>
    this.langService.currentLang() === 'en' ? legalEn : legalIt
  );
  document = computed(() => this.content()[this.docKey]);

  constructor() {
    // Legal pages stay out of search results and must not inherit the home
    // page's canonical/hreflang, which index.html declares for "/".
    const url = `${SITE_URL}/${this.docKey}/`;
    this.metaService.updateTag({ name: 'robots', content: 'noindex, follow' });
    this.metaService.updateTag({ property: 'og:url', content: url });
    this.doc.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    this.doc.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el => el.remove());

    effect(() => {
      const lang = this.langService.currentLang();
      const d = this.document();
      const title = `${d.title} · Manfredi Piraino`;

      this.doc.documentElement.lang = lang;
      this.titleService.setTitle(title);
      this.metaService.updateTag({ name: 'description',         content: d.description });
      this.metaService.updateTag({ property: 'og:title',        content: title });
      this.metaService.updateTag({ property: 'og:description',  content: d.description });
      this.metaService.updateTag({ name: 'twitter:title',       content: title });
      this.metaService.updateTag({ name: 'twitter:description', content: d.description });
    });
  }
}

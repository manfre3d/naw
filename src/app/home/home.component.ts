import { Component, ChangeDetectionStrategy, computed, effect, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { StageComponent } from '../stage/stage.component';
import { DescriptorSection } from '../models/descriptor.model';
import { Lang, LanguageService } from '../services/language.service';
import { PageHeadService } from '../services/page-head.service';
import descriptorEn from '../../descriptor.en.json';
import descriptorIt from '../../descriptor.it.json';

// The English text is also in index.html, the template of every prerendered page.
const TITLE = 'Manfredi Piraino · Full Stack Software Engineer';
const DESCRIPTION = {
  en: 'Full stack software engineer at Nova Reply: Python, Angular, TypeScript, Java and Spring Boot for telecommunications, aerospace, insurance and banking. Projects, experience and CV.',
  it: 'Full stack software engineer in Nova Reply: Python, Angular, TypeScript, Java e Spring Boot per telecomunicazioni, aerospazio, assicurazioni e banche. Progetti, esperienza e CV.',
};

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [StageComponent],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly langService = inject(LanguageService);
  private readonly head = inject(PageHeadService);
  private readonly doc = inject(DOCUMENT);

  siteStructure = computed<DescriptorSection[]>(() =>
    this.langService.currentLang() === 'en'
      ? descriptorEn.sections as unknown as DescriptorSection[]
      : descriptorIt.sections as unknown as DescriptorSection[]
  );

  constructor() {
    effect(() => {
      const lang = this.langService.currentLang();
      const description = DESCRIPTION[lang];
      this.head.set({ lang, page: '', title: TITLE, description });
      this.describeProfile(lang, description);
    });
  }

  // The JSON-LD of index.html in the page's language. The site and the person are the
  // same in both, with the same @id; the profile page is one per language.
  private describeProfile(lang: Lang, description: string): void {
    const script = this.doc.querySelector('script[type="application/ld+json"]');
    if (!script?.textContent) return;
    const data = JSON.parse(script.textContent);
    const node = (type: string) => data['@graph'].find((n: Record<string, unknown>) => n['@type'] === type);
    const url = node('WebSite').url + (lang === 'it' ? 'it/' : '');
    Object.assign(node('ProfilePage'), { '@id': `${url}#page`, url, inLanguage: lang });
    Object.assign(node('Person'), { description });
    script.textContent = JSON.stringify(data);
  }
}

import { Component, ChangeDetectionStrategy, computed, effect, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { StageComponent } from '../stage/stage.component';
import { DescriptorSection } from '../models/descriptor.model';
import { LanguageService } from '../services/language.service';
import descriptorEn from '../../descriptor.en.json';
import descriptorIt from '../../descriptor.it.json';

// The English texts are also in index.html, for whoever reads the page without running it.
const META = {
  en: {
    title:       'Manfredi Piraino · Full Stack Software Engineer',
    description: 'Full stack software engineer at Blue Reply: Angular, TypeScript, Java and Spring Boot for aerospace, insurance and banking. Projects, experience and CV.',
    locale:      'en_GB',
  },
  it: {
    title:       'Manfredi Piraino · Full Stack Software Engineer',
    description: 'Full stack software engineer in Blue Reply: Angular, TypeScript, Java e Spring Boot per aerospazio, assicurazioni e banche. Progetti, esperienza e CV.',
    locale:      'it_IT',
  },
};

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [StageComponent],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private langService  = inject(LanguageService);
  private titleService = inject(Title);
  private metaService  = inject(Meta);
  private doc          = inject(DOCUMENT);

  siteStructure = computed<DescriptorSection[]>(() =>
    this.langService.currentLang() === 'en'
      ? descriptorEn.sections as unknown as DescriptorSection[]
      : descriptorIt.sections as unknown as DescriptorSection[]
  );

  constructor() {
    effect(() => {
      const lang = this.langService.currentLang();
      const m = META[lang];

      this.doc.documentElement.lang = lang;
      this.titleService.setTitle(m.title);
      this.metaService.updateTag({ name: 'description',         content: m.description });
      this.metaService.updateTag({ property: 'og:title',        content: m.title });
      this.metaService.updateTag({ property: 'og:description',  content: m.description });
      this.metaService.updateTag({ property: 'og:locale',       content: m.locale });
      this.metaService.updateTag({ property: 'og:locale:alternate', content: META[lang === 'en' ? 'it' : 'en'].locale });
      this.metaService.updateTag({ name: 'twitter:title',       content: m.title });
      this.metaService.updateTag({ name: 'twitter:description', content: m.description });
    });
  }
}

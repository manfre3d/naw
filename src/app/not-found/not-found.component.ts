import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { LanguageService } from '../services/language.service';
import { PageHeadService } from '../services/page-head.service';
import { SiteControlsComponent } from '../site-controls/site-controls.component';
import { DescriptorSection, HeaderSection } from '../models/descriptor.model';
import descriptorEn from '../../descriptor.en.json';
import descriptorIt from '../../descriptor.it.json';

const TEXT = {
  en: {
    title: 'This page does not exist',
    lead: 'The address may be mistyped, or the page may have moved.',
    home: 'Go to the home page',
    topics: 'Or pick a section:',
    figure: 'Manfredi Piraino as a comic character, sitting on the edge of the panel',
  },
  it: {
    title: 'Questa pagina non esiste',
    lead: 'L’indirizzo può contenere un errore, oppure la pagina è stata spostata.',
    home: 'Vai alla pagina iniziale',
    topics: 'Oppure scegli una sezione:',
    figure: 'Manfredi Piraino, in versione fumetto, seduto sul bordo del riquadro',
  },
};

// What GitHub Pages answers at every address without a page: the build turns its /404 into
// 404.html. That one file is in English; under /it/ the text changes once the app runs.
@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [SiteControlsComponent],
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  protected readonly lang = inject(LanguageService);
  private readonly head = inject(PageHeadService);

  protected readonly text = computed(() => TEXT[this.lang.currentLang()]);
  // The first topic is the home page itself.
  protected readonly topics = computed(() => {
    const sections = (this.lang.currentLang() === 'it' ? descriptorIt : descriptorEn).sections as unknown as DescriptorSection[];
    return sections.find((s): s is HeaderSection => s.type === 'HEADER')!.nav.navigationList.slice(1);
  });

  constructor() {
    inject(Meta).updateTag({ name: 'robots', content: 'noindex, follow' });
    effect(() => {
      const { title, lead } = this.text();
      this.head.set({ lang: this.lang.currentLang(), page: '404/', title: `${title} · Manfredi Piraino`, description: lead });
    });
  }
}

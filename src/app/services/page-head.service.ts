import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Lang } from './language.service';

const SITE_URL = 'https://manfredipiraino.com/';
const LOCALES: Record<Lang, string> = { en: 'en_GB', it: 'it_IT' };

export interface PageHead {
  lang: Lang;
  // Without the language: '' for the home page, 'privacy/'.
  page: string;
  title: string;
  description: string;
}

// What the page says of itself in <head>, written while prerendering and again when the
// language changes. index.html holds the English home page's.
@Injectable({ providedIn: 'root' })
export class PageHeadService {
  private readonly doc = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);

  set({ lang, page, title, description }: PageHead): void {
    const urls: Record<Lang, string> = { en: SITE_URL + page, it: `${SITE_URL}it/${page}` };
    this.doc.documentElement.lang = lang;
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: urls[lang] });
    this.meta.updateTag({ property: 'og:locale', content: LOCALES[lang] });
    this.meta.updateTag({ property: 'og:locale:alternate', content: LOCALES[lang === 'en' ? 'it' : 'en'] });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.link('canonical', urls[lang]);
    this.link('alternate"][hreflang="en', urls.en);
    this.link('alternate"][hreflang="it', urls.it);
    this.link('alternate"][hreflang="x-default', urls.en);
  }

  private link(rel: string, href: string): void {
    this.doc.querySelector(`link[rel="${rel}"]`)?.setAttribute('href', href);
  }
}

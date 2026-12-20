import { TestBed } from '@angular/core/testing';
import { PageHeadService } from './page-head.service';

describe('PageHeadService', () => {
  let links: HTMLLinkElement[];
  let before: { lang: string; title: string };

  beforeEach(() => {
    before = { lang: document.documentElement.lang, title: document.title };
    links = [['canonical', ''], ['alternate', 'en'], ['alternate', 'it'], ['alternate', 'x-default']].map(([rel, hreflang]) => {
      const link = Object.assign(document.createElement('link'), { rel });
      if (hreflang) link.setAttribute('hreflang', hreflang);
      return document.head.appendChild(link);
    });
  });

  afterEach(() => {
    links.forEach((link) => link.remove());
    document.documentElement.lang = before.lang;
    document.title = before.title;
  });

  it('gives each language its own address and the same alternates', () => {
    const head = TestBed.inject(PageHeadService);
    const site = 'https://manfredipiraino.com/';
    for (const [lang, page, own] of [['it', '', 'it/'], ['en', '', ''], ['it', 'privacy/', 'it/privacy/'], ['en', 'privacy/', 'privacy/']] as const) {
      head.set({ lang, page, title: 'T', description: 'D' });
      expect(document.documentElement.lang).toBe(lang);
      expect(links.map((l) => l.getAttribute('href'))).toEqual([site + own, site + page, `${site}it/${page}`, site + page]);
      expect(document.querySelector('meta[property="og:url"]')!.getAttribute('content')).toBe(site + own);
    }
  });
});

import { PlatformLocation } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PageTurn } from '../stage/page-turn.service';

export type Lang = 'en' | 'it';

// The address decides the language: Italian lives under /it/, English at the root.
// Nothing is stored and the browser's own language is not asked.
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly location = inject(PlatformLocation);
  private readonly router = inject(Router);
  private readonly turn = inject(PageTurn);

  // The page without its language: '' for the home page, 'privacy/', 'terms/'.
  private readonly page = this.location.pathname.replace(/^\/(it(\/|$))?/, '').replace(/([^/])$/, '$1/');
  private readonly lang = signal<Lang>(this.addressed());
  readonly currentLang = this.lang.asReadonly();

  constructor() {
    // Back and Forward across a change of language.
    this.location.onPopState(() => this.show(this.addressed()));
  }

  // A link inside the open language, relative to <base href="/">: a bare #topic would
  // leave /it/ for the English page.
  link(target: string): string {
    return this.currentLang() === 'it' ? `it/${target}` : target || './';
  }

  // This same page in a language, at the open topic.
  address(lang: Lang, hash = ''): string {
    return `${lang === 'it' ? 'it/' : './'}${this.page}${hash}`;
  }

  // Changes language without loading the page again, so the scene and the hour go on.
  switchTo(lang: Lang, hash = ''): void {
    if (lang === this.currentLang()) return;
    this.show(lang);
    // The router's own addresses have no final slash: its location strategy puts it back.
    const path = new URL(this.address(lang), 'http://x/').pathname.slice(0, -1) || '/';
    this.router.navigateByUrl(`${path}${this.location.search}${hash}`);
  }

  private show(lang: Lang): void {
    if (lang !== this.currentLang()) this.turn.run('text', () => this.lang.set(lang));
  }

  private addressed(): Lang {
    return /^\/it(\/|$)/.test(this.location.pathname) ? 'it' : 'en';
  }
}

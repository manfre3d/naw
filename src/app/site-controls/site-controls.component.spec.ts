import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SiteControlsComponent } from './site-controls.component';
import { LanguageService } from '../services/language.service';

describe('SiteControlsComponent', () => {
  let fixture: ComponentFixture<SiteControlsComponent>;
  let el: HTMLElement;
  let lang: LanguageService;
  let saved: string | null;

  beforeEach(async () => {
    saved = localStorage.getItem('lang');
    await TestBed.configureTestingModule({ imports: [SiteControlsComponent] }).compileComponents();
    lang = TestBed.inject(LanguageService);
    lang.currentLang.set('it');
    fixture = TestBed.createComponent(SiteControlsComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  afterEach(() => (saved === null ? localStorage.removeItem('lang') : localStorage.setItem('lang', saved)));

  const buttons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.lang-btn'));

  it('offers IT / EN, each named in its own language, the active one current', () => {
    expect(buttons().map((b) => b.textContent?.trim())).toEqual(['IT', 'EN']);
    expect(buttons().map((b) => b.getAttribute('aria-label'))).toEqual(['Italiano', 'English']);
    expect(buttons().map((b) => b.getAttribute('lang'))).toEqual(['it', 'en']);
    expect(buttons().map((b) => b.getAttribute('aria-current'))).toEqual(['true', null]);
    expect(el.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Lingua');
  });

  it('switches the language and stores it', () => {
    buttons()[1].click();
    fixture.detectChanges();
    expect(lang.currentLang()).toBe('en');
    expect(localStorage.getItem('lang')).toBe('en');
    expect(buttons().map((b) => b.getAttribute('aria-current'))).toEqual([null, 'true']);
  });

  it('has no theme toggle and stores no theme', () => {
    expect(el.querySelector('.theme-toggle')).toBeNull();
    expect(el.querySelectorAll('button').length).toBe(2);
    expect(document.documentElement.hasAttribute('data-theme')).toBeFalse();
  });
});

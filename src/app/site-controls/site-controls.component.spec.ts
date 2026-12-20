import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SiteControlsComponent } from './site-controls.component';
import { Lang, LanguageService } from '../services/language.service';
import { StageNav } from '../stage/stage-nav.service';

describe('SiteControlsComponent', () => {
  let fixture: ComponentFixture<SiteControlsComponent>;
  let el: HTMLElement;
  let nav: StageNav;
  let switchTo: jasmine.Spy;

  beforeEach(async () => {
    switchTo = jasmine.createSpy('switchTo');
    const address = (lang: Lang, hash: string) => (lang === 'it' ? 'it/' : './') + hash;
    await TestBed.configureTestingModule({
      imports: [SiteControlsComponent],
      providers: [StageNav, { provide: LanguageService, useValue: { currentLang: signal('it'), address, switchTo } }],
    }).compileComponents();
    nav = TestBed.inject(StageNav);
    fixture = TestBed.createComponent(SiteControlsComponent);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  const links = () => Array.from(el.querySelectorAll<HTMLAnchorElement>('.lang-btn'));
  const all = (name: string) => links().map((a) => a.getAttribute(name));

  it('offers IT / EN, each named in its own language, the active one current', () => {
    expect(links().map((a) => a.textContent?.trim())).toEqual(['IT', 'EN']);
    expect(all('aria-label')).toEqual(['Italiano', 'English']);
    expect(all('lang')).toEqual(['it', 'en']);
    expect(all('hreflang')).toEqual(['it', 'en']);
    expect(all('aria-current')).toEqual(['page', null]);
    expect(el.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Lingua');
  });

  it('links to the same topic in the other language', () => {
    expect(all('href')).toEqual(['it/', './']);
    nav.setFromHash('#projects/py-tts');
    fixture.detectChanges();
    expect(all('href')).toEqual(['it/#projects/py-tts', './#projects/py-tts']);
  });

  it('switches in place on a plain click, and leaves the others to the browser', () => {
    nav.setFromHash('#skills');
    const click = (init: MouseEventInit) => {
      const event = new MouseEvent('click', { cancelable: true, ...init });
      links()[1].dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(click({})).toBeTrue();
    expect(switchTo).toHaveBeenCalledOnceWith('en', '#skills');
    // Stopped by the test, or its page would leave.
    links()[1].addEventListener('click', (e) => { expect(e.defaultPrevented).toBeFalse(); e.preventDefault(); }, { once: true });
    click({ metaKey: true });
    expect(switchTo).toHaveBeenCalledTimes(1);
  });
});

import { PlatformLocation } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { PageTurn, Turn } from '../stage/page-turn.service';
import { LanguageService } from './language.service';

describe('LanguageService', () => {
  const at = { pathname: '/', search: '', onPopState: (heard: () => void) => (pop = heard) };
  let pop: () => void;
  let turns: Turn[];
  let navigateByUrl: jasmine.Spy;

  const open = (pathname: string, search = '') => {
    Object.assign(at, { pathname, search });
    turns = [];
    navigateByUrl = jasmine.createSpy('navigateByUrl');
    TestBed.configureTestingModule({
      providers: [
        { provide: PlatformLocation, useValue: at },
        { provide: Router, useValue: { navigateByUrl } },
        { provide: PageTurn, useValue: { run: (turn: Turn, change: () => void) => (turns.push(turn), change()) } },
      ],
    });
    return TestBed.inject(LanguageService);
  };

  it('reads the language from the address alone', () => {
    for (const [path, lang] of [['/', 'en'], ['/privacy/', 'en'], ['/items', 'en'], ['/it', 'it'], ['/it/', 'it'], ['/it/terms', 'it']]) {
      expect(open(path).currentLang()).withContext(path).toBe(lang as 'en' | 'it');
      TestBed.resetTestingModule();
    }
  });

  it('keeps links inside the open language', () => {
    let language = open('/');
    expect([language.link('#skills'), language.link('privacy/'), language.link('')]).toEqual(['#skills', 'privacy/', './']);
    TestBed.resetTestingModule();
    language = open('/it/');
    expect([language.link('#skills'), language.link('privacy/'), language.link('')]).toEqual(['it/#skills', 'it/privacy/', 'it/']);
  });

  it('names the same page in each language, with or without its final slash', () => {
    for (const path of ['/it/terms', '/terms/']) {
      const language = open(path);
      expect([language.address('en'), language.address('it')]).toEqual(['./terms/', 'it/terms/']);
      TestBed.resetTestingModule();
    }
    const home = open('/it/');
    expect([home.address('en', '#projects/py-tts'), home.address('it')]).toEqual(['./#projects/py-tts', 'it/']);
  });

  it('switches in place, keeping the query and the topic', () => {
    const language = open('/', '?from=cv');
    language.switchTo('it', '#skills');
    expect(language.currentLang()).toBe('it');
    expect(navigateByUrl).toHaveBeenCalledOnceWith('/it?from=cv#skills');
    language.switchTo('it', '#skills');
    expect(navigateByUrl).toHaveBeenCalledTimes(1);
    language.switchTo('en');
    expect(navigateByUrl).toHaveBeenCalledWith('/?from=cv');
    expect(turns).toEqual(['text', 'text']);
  });

  it('follows Back to the other language', () => {
    const language = open('/it/');
    at.pathname = '/';
    pop();
    expect(language.currentLang()).toBe('en');
    pop();
    expect(turns).toEqual(['text']);
  });
});

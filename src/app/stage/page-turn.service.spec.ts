import { TestBed } from '@angular/core/testing';
import { PageTurn } from './page-turn.service';

describe('PageTurn', () => {
  const { dataset } = document.documentElement;
  const media = (reduced: boolean) => spyOn(window, 'matchMedia').and.returnValue({ matches: reduced } as MediaQueryList);

  it('makes the change at once, with no transition, for who wants less motion', () => {
    media(true);
    const start = spyOn(document, 'startViewTransition');
    const change = jasmine.createSpy('change');
    TestBed.inject(PageTurn).run('cover', change);
    expect(change).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
    expect(dataset['turn']).toBeUndefined();
  });

  it('makes the change at once where transitions have no classes to draw them with', () => {
    media(false);
    spyOn(CSS, 'supports').and.returnValue(false);
    const start = spyOn(document, 'startViewTransition');
    const change = jasmine.createSpy('change');
    TestBed.inject(PageTurn).run('cover', change);
    expect(change).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });

  it('names the turn and its way for the styles until it is over', async () => {
    media(false);
    let end!: () => void;
    const finished = new Promise<void>((r) => (end = r));
    const start = spyOn(document, 'startViewTransition').and.returnValue({ ready: Promise.resolve(), finished } as unknown as ViewTransition);
    TestBed.inject(PageTurn).run('uncover', () => {}, true);
    expect(start).toHaveBeenCalledTimes(1);
    expect([dataset['turn'], dataset['way']]).toEqual(['uncover', 'back']);
    end();
    await finished;
    await Promise.resolve();
    expect(dataset['turn']).toBeUndefined();
  });

  it('keeps the names of the newer of two turns', async () => {
    media(false);
    const finished = Promise.resolve();
    spyOn(document, 'startViewTransition').and.returnValues(
      { ready: Promise.reject(new Error('skipped')), finished } as unknown as ViewTransition,
      { ready: Promise.resolve(), finished: new Promise(() => {}) } as unknown as ViewTransition,
    );
    const turn = TestBed.inject(PageTurn);
    turn.run('cover', () => {});
    turn.run('scene', () => {});
    await finished;
    await Promise.resolve();
    expect(dataset['turn']).toBe('scene');
    delete dataset['turn'];
    delete dataset['way'];
  });
});

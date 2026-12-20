import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should render the skip link and the router outlet', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('a.skip-nav')?.getAttribute('href')).toBe('./#main-content');
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('moves focus to main without changing the hash (the open topic)', () => {
    const main = document.createElement('main');
    main.id = 'main-content';
    main.tabIndex = -1;
    document.body.appendChild(main);
    history.replaceState(null, '', location.pathname + '#projects');
    try {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();
      (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a.skip-nav')!.click();
      expect(document.activeElement).toBe(main);
      expect(location.hash).toBe('#projects');
    } finally {
      main.remove();
      history.replaceState(null, '', location.pathname);
    }
  });
});

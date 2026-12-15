import { TestBed } from '@angular/core/testing';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HeaderComponent] }).compileComponents();
  });

  it('links the brand to the first topic and shows the site controls', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.nav-brand')?.getAttribute('href')).toBe('#home');
    expect(el.querySelector('.nav-brand')?.textContent?.trim()).toBe('Manfredi Piraino');
    expect(el.querySelector('app-site-controls')).toBeTruthy();
  });
});

import { TestBed } from '@angular/core/testing';

import { TabBarComponent } from './tab-bar.component';

describe('TabBarComponent', () => {
  it('renders each tab as a link with an icon and a label, the current one marked', async () => {
    await TestBed.configureTestingModule({ imports: [TabBarComponent] }).compileComponents();
    const fixture = TestBed.createComponent(TabBarComponent);
    fixture.componentRef.setInput('label', 'Sections');
    fixture.componentRef.setInput('tabs', [
      { id: 'home', label: 'Profile', icon: 'user', current: false },
      { id: 'skills', label: 'Skills', icon: 'code', current: true },
    ]);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Sections');
    const links = Array.from(el.querySelectorAll('a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#home', '#skills']);
    expect(links.map((a) => a.querySelector('.tab-label')?.textContent)).toEqual(['Profile', 'Skills']);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual([null, 'page']);
    expect(links.every((a) => a.querySelector('app-icon')?.getAttribute('aria-hidden') === 'true')).toBeTrue();
  });
});

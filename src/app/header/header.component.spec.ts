import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HeaderComponent] }).compileComponents();
    fixture = TestBed.createComponent(HeaderComponent);
    fixture.componentRef.setInput('topics', [
      { id: 'home', label: 'Profile' },
      { id: 'projects', label: 'Projects' },
    ]);
    fixture.componentRef.setInput('active', 'projects');
    fixture.componentRef.setInput('navLabel', 'Sections');
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('links the brand to the first topic', () => {
    expect(el.querySelector('.bar-brand')?.getAttribute('href')).toBe('#home');
    expect(el.querySelector('.bar-brand-full')?.textContent?.trim()).toBe('Manfredi Piraino');
    expect(el.querySelector('.bar-brand-short')?.textContent?.trim()).toBe('M. Piraino');
  });

  it('lists the topics in a labelled nav, the open one current', () => {
    const nav = el.querySelector('header nav');
    expect(nav?.getAttribute('aria-label')).toBe('Sections');
    const links = Array.from(nav!.querySelectorAll('a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#home', '#projects']);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual([null, 'page']);
  });

  it('ends with the language switch and no theme toggle', () => {
    expect(el.querySelector('app-site-controls')).toBeTruthy();
    expect(el.querySelector('.theme-toggle')).toBeNull();
  });
});

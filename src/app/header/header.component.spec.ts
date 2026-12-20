import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeaderComponent } from './header.component';
import { HERO } from '../scene/hero.fixture';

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

  it('lists the topics in a labelled nav, the open one current', () => {
    const nav = el.querySelector('header nav');
    expect(nav?.getAttribute('aria-label')).toBe('Sections');
    const links = Array.from(nav!.querySelectorAll('a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#home', '#projects']);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual([null, 'page']);
  });

  it('ends with the scene controls, once there is a scene, and the language', () => {
    const controls = () => Array.from(el.querySelector('.bar-controls')!.children).map((c) => c.localName);
    expect(controls()).toEqual(['app-site-controls']);
    fixture.componentRef.setInput('hero', HERO);
    fixture.detectChanges();
    expect(controls()).toEqual(['app-scene-controls', 'app-site-controls']);
    expect(el.querySelector('.time')).not.toBeNull();
    fixture.componentRef.setInput('view', null);
    fixture.detectChanges();
    expect(el.querySelector('.time')).toBeNull();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeroComponent } from './hero.component';
import { SceneState } from '../scene/scene-state.service';
import { HERO } from '../scene/hero.fixture';

describe('HeroComponent', () => {
  let fixture: ComponentFixture<HeroComponent>;
  let el: HTMLElement;
  let state: SceneState;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HeroComponent] }).compileComponents();
    fixture = TestBed.createComponent(HeroComponent);
    fixture.componentRef.setInput('subDescriptor', HERO);
    fixture.detectChanges();
    el = fixture.nativeElement;
    state = TestBed.inject(SceneState);
  });

  const facts = () => Array.from(el.querySelectorAll('.facts:not(.is-off) .fact'))
    .map((f) => [f.querySelector('dt')!.textContent, ...(f.querySelector('.tags') ? Array.from(f.querySelectorAll('.tag')) : [f.querySelector('dd')!]).map((n) => n.textContent!.trim())]);

  it('renders the full name as the focusable h1 the stage moves to', () => {
    const h1 = el.querySelector('h1')!;
    expect(h1.textContent?.trim()).toBe('Manfredi Piraino');
    expect(h1.id).toBe('home-title');
    expect(h1.getAttribute('tabindex')).toBe('-1');
  });

  it('by day leads with the CV download and the email, the projects one link away', () => {
    expect(facts()).toEqual([['Now', 'Consultant'], ['I use', 'Angular', 'Java']]);
    const cta = el.querySelector('.btn-primary')!;
    expect(cta.getAttribute('href')).toBe('assets/cv.pdf');
    expect(cta.hasAttribute('download')).toBeTrue();
    expect(el.querySelector('.btn-outline')?.getAttribute('href')).toBe('mailto:me@example.com');
    expect(el.querySelector('.hero-more')?.getAttribute('href')).toBe('#projects');
  });

  it('at night leads with the projects and keeps the CV one link away', () => {
    state.night.set(true);
    fixture.detectChanges();
    expect(facts()).toEqual([['Evenings', 'Side projects'], ['I use', 'OpenAI']]);
    const cta = el.querySelector('.btn-primary')!;
    expect(cta.getAttribute('href')).toBe('#projects');
    expect(cta.hasAttribute('download')).toBeFalse();
    const more = el.querySelector('.hero-more')!;
    expect(more.getAttribute('href')).toBe('assets/cv.pdf');
    expect(more.hasAttribute('download')).toBeTrue();
  });
});

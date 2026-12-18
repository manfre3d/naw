import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeroComponent } from './hero.component';
import { SceneState } from '../scene/scene-state.service';
import { HERO } from '../scene/scene.component.spec';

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

  it('renders the full name as the focusable h1 the stage moves to', () => {
    const h1 = el.querySelector('h1')!;
    expect(h1.textContent?.trim()).toBe('Manfredi Piraino');
    expect(h1.querySelector('.hero-first')?.textContent?.trim()).toBe('Manfredi');
    expect(h1.querySelector('.hero-last')?.textContent?.trim()).toBe('Piraino');
    expect(h1.id).toBe('home-title');
    expect(h1.getAttribute('tabindex')).toBe('-1');
  });

  it('at work leads with the CV download and the email', () => {
    expect(el.querySelector('.hero-bio')?.textContent?.trim()).toBe('Bio at work');
    const cta = el.querySelector('.hero-cta')!;
    expect(cta.getAttribute('href')).toBe('assets/cv.pdf');
    expect(cta.hasAttribute('download')).toBeTrue();
    expect(el.querySelector('.hero-email')?.getAttribute('href')).toBe('mailto:me@example.com');
    expect(el.querySelector('.hero-cv a')).toBeNull();
  });

  it('off hours leads with the projects and keeps the CV one link away', () => {
    state.outfit.set('off');
    fixture.detectChanges();
    expect(el.querySelector('.hero-bio')?.textContent?.trim()).toBe('Bio off hours');
    const cta = el.querySelector('.hero-cta')!;
    expect(cta.getAttribute('href')).toBe('#projects');
    expect(cta.hasAttribute('download')).toBeFalse();
    expect(el.querySelector('.hero-cv a')?.getAttribute('href')).toBe('assets/cv.pdf');
  });
});

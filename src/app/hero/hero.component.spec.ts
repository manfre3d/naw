import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { HeroComponent } from './hero.component';
import { HeroSection } from '../models/descriptor.model';
import { HeroPortrait3dComponent } from '../hero-portrait-3d/hero-portrait-3d.component';

@Component({ selector: 'app-hero-portrait-3d', standalone: true, template: '' })
class PortraitStubComponent {
  modelPath = input.required<string>();
  readonly fallback = output<void>();
  readonly ready = output<void>();
}

const HERO: HeroSection = {
  id: 'home',
  type: 'HERO',
  style: 'SECTION',
  imgPath: 'assets/photo.jpg',
  primaryHeaderText: 'Manfredi Piraino',
  bio: 'Bio',
  availableForWork: true,
  availableText: 'Available for new roles',
  cvPath: 'assets/cv.pdf',
  ctaDownload: 'Download CV',
  ctaEmail: 'Email me',
  email: 'me@example.com',
  role: 'Full Stack Software Engineer',
  turnHintPointer: 'Drag to turn',
  turnHintTouch: 'Swipe to turn',
};

describe('HeroComponent', () => {
  let fixture: ComponentFixture<HeroComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroComponent]
    })
    .overrideComponent(HeroComponent, {
      remove: { imports: [HeroPortrait3dComponent] },
      add: { imports: [PortraitStubComponent] },
    })
    .compileComponents();

    fixture = TestBed.createComponent(HeroComponent);
    fixture.componentRef.setInput('subDescriptor', HERO);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  const withModel = () => {
    fixture.componentRef.setInput('subDescriptor', { ...HERO, portraitModelPath: 'assets/models/p.glb' });
    fixture.detectChanges();
    return fixture.debugElement.query(By.directive(PortraitStubComponent));
  };

  it('renders the full name as the h1, split into first name and surname', () => {
    const h1 = el.querySelector('h1')!;
    expect(h1.textContent?.trim()).toBe('Manfredi Piraino');
    expect(h1.querySelector('.hero-first')?.textContent?.trim()).toBe('Manfredi');
    expect(h1.querySelector('.hero-last')?.textContent?.trim()).toBe('Piraino');
    expect(h1.querySelector('[aria-hidden]')).toBeNull();
  });

  it('links the email CTA to a mailto address', () => {
    expect(el.querySelector('.hero-email')?.getAttribute('href')).toBe('mailto:me@example.com');
  });

  it('shows the photo when no 3D model is configured', () => {
    expect(el.querySelector('img.hero-photo')).not.toBeNull();
  });

  it('hides the availability line when not available', () => {
    fixture.componentRef.setInput('subDescriptor', { ...HERO, availableForWork: false });
    fixture.detectChanges();
    expect(el.querySelector('.hero-status')).toBeNull();
  });

  it('shows the turn hint, hidden from assistive tech, only once the 3D model is ready', () => {
    const portrait = withModel();
    expect(el.querySelector('.hero-hint')).toBeNull();

    portrait.triggerEventHandler('ready');
    fixture.detectChanges();
    const hint = el.querySelector('.hero-hint');
    expect(hint?.getAttribute('aria-hidden')).toBe('true');
    expect(hint?.textContent).toContain('Drag to turn');
    expect(hint?.textContent).toContain('Swipe to turn');
  });

  it('shows the photo while the model loads, then hides it from view and assistive tech', () => {
    const portrait = withModel();
    const photo = () => el.querySelector('img.hero-photo')!;
    expect(photo().classList).not.toContain('is-hidden');
    expect(photo().getAttribute('aria-hidden')).toBeNull();

    portrait.triggerEventHandler('ready');
    fixture.detectChanges();
    expect(photo().classList).toContain('is-hidden');
    expect(photo().getAttribute('aria-hidden')).toBe('true');
  });

  it('never shows the turn hint with the photo fallback', () => {
    const portrait = withModel();
    portrait.triggerEventHandler('fallback');
    portrait.triggerEventHandler('ready');
    fixture.detectChanges();
    expect(el.querySelector('img.hero-photo')?.classList).not.toContain('is-hidden');
    expect(el.querySelector('.hero-hint')).toBeNull();
  });
});

import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { StageFigureComponent } from './stage-figure.component';
import { HeroSection } from '../models/descriptor.model';
import { HeroPortrait3dComponent } from '../hero-portrait-3d/hero-portrait-3d.component';

@Component({ selector: 'app-hero-portrait-3d', standalone: true, template: '' })
class PortraitStubComponent {
  modelPath = input.required<string>();
  yaw = input(0);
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
    outfit: { label: 'Abbigliamento', work: 'Al lavoro', off: 'Fuori orario', workStatus: 'Modalità al lavoro', offStatus: 'Modalità fuori orario' },
    offBio: 'Fuori orario costruisco progetti personali.', ctaProjects: 'Vedi i progetti',
    sceneAlt: { work: 'In giacca', off: 'In felpa' }, pauseLabel: 'Pausa', playLabel: 'Riprendi',
};

describe('StageFigureComponent', () => {
  let fixture: ComponentFixture<StageFigureComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StageFigureComponent]
    })
    .overrideComponent(StageFigureComponent, {
      remove: { imports: [HeroPortrait3dComponent] },
      add: { imports: [PortraitStubComponent] },
    })
    .compileComponents();

    fixture = TestBed.createComponent(StageFigureComponent);
    fixture.componentRef.setInput('hero', HERO);
    fixture.componentRef.setInput('topic', 'home');
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  const withModel = () => {
    fixture.componentRef.setInput('hero', { ...HERO, portraitModelPath: 'assets/models/p.glb' });
    fixture.detectChanges();
    return fixture.debugElement.query(By.directive(PortraitStubComponent));
  };

  it('shows the photo when no 3D model is configured', () => {
    expect(el.querySelector('img.figure-photo')).not.toBeNull();
  });

  it('shows the turn hint, hidden from assistive tech, only once the 3D model is ready', () => {
    const portrait = withModel();
    expect(el.querySelector('.figure-hint')).toBeNull();

    portrait.triggerEventHandler('ready');
    fixture.detectChanges();
    const hint = el.querySelector('.figure-hint');
    expect(hint?.getAttribute('aria-hidden')).toBe('true');
    expect(hint?.textContent).toContain('Drag to turn');
    expect(hint?.textContent).toContain('Swipe to turn');
  });

  it('shows the photo while the model loads, then hides it from view and assistive tech', () => {
    const portrait = withModel();
    const photo = () => el.querySelector('img.figure-photo')!;
    expect(photo().classList).not.toContain('is-hidden');
    expect(photo().getAttribute('aria-hidden')).toBeNull();

    portrait.triggerEventHandler('ready');
    fixture.detectChanges();
    expect(photo().classList).toContain('is-hidden');
    expect(photo().getAttribute('aria-hidden')).toBe('true');
  });

  it('exposes the topic as data-topic, for the framing', () => {
    fixture.componentRef.setInput('topic', 'projects');
    fixture.detectChanges();
    expect(el.getAttribute('data-topic')).toBe('projects');
  });

  it('retires the entrance at the first topic switch, also back on Profile', () => {
    const entered = () => el.querySelector('.figure')!.classList.contains('has-entered');
    expect(entered()).toBeFalse();

    fixture.componentRef.setInput('topic', 'projects');
    fixture.detectChanges();
    expect(entered()).toBeTrue();

    fixture.componentRef.setInput('topic', 'home');
    fixture.detectChanges();
    expect(entered()).toBeTrue();
  });

  it('turns the portrait to a pose for each topic, the resting one for Profile and unknown topics', () => {
    const portrait = withModel().componentInstance as PortraitStubComponent;
    expect(portrait.yaw()).toBe(0);

    fixture.componentRef.setInput('topic', 'projects');
    fixture.detectChanges();
    const projects = portrait.yaw();
    expect(projects).not.toBe(0);

    fixture.componentRef.setInput('topic', 'contacts');
    fixture.detectChanges();
    expect(portrait.yaw()).not.toBe(projects);

    fixture.componentRef.setInput('topic', 'unknown');
    fixture.detectChanges();
    expect(portrait.yaw()).toBe(0);
  });

  it('never shows the turn hint with the photo fallback', () => {
    const portrait = withModel();
    portrait.triggerEventHandler('fallback');
    portrait.triggerEventHandler('ready');
    fixture.detectChanges();
    expect(el.querySelector('img.figure-photo')?.classList).not.toContain('is-hidden');
    expect(el.querySelector('.figure-hint')).toBeNull();
  });
});

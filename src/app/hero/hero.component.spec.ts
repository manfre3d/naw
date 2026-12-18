import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HeroComponent } from './hero.component';
import { HeroSection } from '../models/descriptor.model';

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

describe('HeroComponent', () => {
  let fixture: ComponentFixture<HeroComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HeroComponent] }).compileComponents();
    fixture = TestBed.createComponent(HeroComponent);
    fixture.componentRef.setInput('subDescriptor', HERO);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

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

  it('hides the availability line when not available', () => {
    fixture.componentRef.setInput('subDescriptor', { ...HERO, availableForWork: false });
    fixture.detectChanges();
    expect(el.querySelector('.hero-status')).toBeNull();
  });
});

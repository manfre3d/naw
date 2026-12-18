import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SceneComponent } from './scene.component';
import { SceneState } from './scene-state.service';
import { HeroSection } from '../models/descriptor.model';

export const HERO: HeroSection = {
  id: 'home',
  type: 'HERO',
  style: 'SECTION',
  imgPath: 'assets/scene/poster-work.webp',
  primaryHeaderText: 'Manfredi Piraino',
  bio: 'Bio at work',
  cvPath: 'assets/cv.pdf',
  ctaDownload: 'Download CV',
  ctaEmail: 'Email me',
  email: 'me@example.com',
  role: 'Full Stack Software Engineer',
  outfit: { label: 'Outfit', work: 'At work', off: 'Off hours', workStatus: 'At work mode', offStatus: 'Off hours mode' },
  offBio: 'Bio off hours',
  ctaProjects: 'See the projects',
  sceneAlt: { work: 'In a jacket', off: 'In a hoodie' },
  pauseLabel: 'Pause the background animation',
  playLabel: 'Play the background animation',
};

describe('SceneComponent', () => {
  let fixture: ComponentFixture<SceneComponent>;
  let el: HTMLElement;
  let state: SceneState;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SceneComponent] }).compileComponents();
    fixture = TestBed.createComponent(SceneComponent);
    fixture.componentRef.setInput('hero', HERO);
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
    el = fixture.nativeElement;
    state = TestBed.inject(SceneState);
  });

  afterEach(() => fixture.destroy());

  it('paints the work poster first, described by the current outfit', () => {
    const poster = el.querySelector<HTMLImageElement>('img.scene-poster.is-on')!;
    expect(poster.getAttribute('src')).toBe('assets/scene/poster-work.webp');
    expect(poster.alt).toBe('In a jacket');
    expect(poster.getAttribute('fetchpriority')).toBe('high');
  });

  it('never autoplays: muted inline videos, webm before mp4, hidden from assistive tech', () => {
    const videos = Array.from(el.querySelectorAll('video'));
    expect(videos.length).toBe(4);
    for (const v of videos) {
      expect(v.hasAttribute('autoplay')).toBeFalse();
      expect(v.hasAttribute('muted') && v.hasAttribute('playsinline')).toBeTrue();
      expect(v.getAttribute('aria-hidden')).toBe('true');
      expect(Array.from(v.querySelectorAll('source')).map((s) => s.type)).toEqual(['video/webm', 'video/mp4']);
    }
  });

  it('switches outfit from the switch, shares it and announces it', () => {
    const track = el.querySelector<HTMLButtonElement>('[role="switch"]')!;
    expect(el.querySelector('.outfit')!.getAttribute('aria-label')).toBe('Outfit');
    expect(track.getAttribute('aria-checked')).toBe('false');
    track.click();
    fixture.detectChanges();
    expect(state.outfit()).toBe('off');
    expect(track.getAttribute('aria-checked')).toBe('true');
    const [work, off] = Array.from(el.querySelectorAll('.outfit-label'));
    expect(work.getAttribute('aria-pressed')).toBe('false');
    expect(off.getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('[role="status"]')!.textContent).toBe('Off hours mode');
    expect(el.querySelector<HTMLImageElement>('img.scene-poster')!.alt).toBe('In a hoodie');

    (work as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(state.outfit()).toBe('work');
    expect(el.querySelector('[role="status"]')!.textContent).toBe('At work mode');
  });

  it('toggles the pause button state, keeping its name', () => {
    const pause = el.querySelector<HTMLButtonElement>('.scene-pause')!;
    expect(pause.getAttribute('aria-pressed')).toBe('false');
    pause.click();
    fixture.detectChanges();
    expect(pause.getAttribute('aria-pressed')).toBe('true');
    expect(pause.getAttribute('aria-label')).toBe('Pause the background animation');
    expect(pause.title).toBe('Play the background animation');
  });

  it('dims the scene and hides its controls off Profile', () => {
    fixture.componentRef.setInput('active', false);
    fixture.detectChanges();
    expect(el.querySelector('.scene')!.classList).toContain('is-dim');
    expect(getComputedStyle(el.querySelector('.scene-controls')!).visibility).toBe('hidden');
  });
});

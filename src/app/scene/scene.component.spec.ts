import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HERO } from './hero.fixture';
import { SceneComponent } from './scene.component';
import { SceneState } from './scene-state.service';

describe('SceneComponent', () => {
  let fixture: ComponentFixture<SceneComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SceneComponent] }).compileComponents();
    fixture = TestBed.createComponent(SceneComponent);
    fixture.componentRef.setInput('hero', HERO);
    fixture.componentRef.setInput('view', 'home');
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('paints the poster first, described by the time of day', () => {
    const poster = el.querySelector<HTMLImageElement>('.scene-poster')!;
    expect(poster.getAttribute('src')).toBe('assets/scene/poster-day-wide.webp');
    expect(poster.alt).toBe('Above Rome by day');
    TestBed.inject(SceneState).night.set(true);
    fixture.detectChanges();
    expect(poster.alt).toBe('Above Rome at night');
  });
});

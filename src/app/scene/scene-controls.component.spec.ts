import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HERO } from './hero.fixture';
import { SceneControlsComponent } from './scene-controls.component';
import { SceneState, SceneView } from './scene-state.service';

describe('SceneControlsComponent', () => {
  let fixture: ComponentFixture<SceneControlsComponent>;
  let el: HTMLElement;
  let state: SceneState;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SceneControlsComponent] }).compileComponents();
    fixture = TestBed.createComponent(SceneControlsComponent);
    fixture.componentRef.setInput('hero', HERO);
    fixture.detectChanges();
    el = fixture.nativeElement;
    state = TestBed.inject(SceneState);
  });

  const labels = () => Array.from(el.querySelectorAll('button')).map((b) => b.textContent?.trim());

  it('switches day and night and announces it', () => {
    expect(labels()).toEqual(['Make it night']);
    expect(el.querySelector('[role="status"]')!.textContent).toBe('');
    el.querySelector('button')!.click();
    fixture.detectChanges();
    expect(state.night()).toBeTrue();
    expect(labels()).toEqual(['Make it day']);
    expect(el.querySelector('[role="status"]')!.textContent).toBe('It is night now');
  });

  it('offers the pause only while the scene is live', () => {
    state.live.set(true);
    fixture.detectChanges();
    expect(labels()).toEqual(['Make it night', 'Pause animation']);
    el.querySelectorAll('button')[1].click();
    fixture.detectChanges();
    expect(state.paused()).toBeTrue();
    expect(labels()[1]).toBe('Play animation');
  });

  it('offers only what works on the open topic', () => {
    state.live.set(true);
    const on = (view: SceneView | null) => {
      fixture.componentRef.setInput('view', view);
      fixture.detectChanges();
      return labels();
    };
    expect(on('contacts')).toEqual(['Make it night', 'Pause animation']);
    expect(on('projects')).toEqual(['Pause animation']);
    expect(on(null)).toEqual([]);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HERO } from './hero.fixture';
import { PageTurn } from '../stage/page-turn.service';
import { SceneControlsComponent } from './scene-controls.component';
import { SceneState } from './scene-state.service';

describe('SceneControlsComponent', () => {
  let fixture: ComponentFixture<SceneControlsComponent>;
  let el: HTMLElement;
  let state: SceneState;
  let turns: string[];

  beforeEach(async () => {
    turns = [];
    await TestBed.configureTestingModule({
      imports: [SceneControlsComponent],
      providers: [{ provide: PageTurn, useValue: { run: (turn: string, change: () => void) => { turns.push(turn); change(); } } }],
    }).compileComponents();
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
    expect(turns).toEqual(['time']);
    expect(labels()).toEqual(['Make it day']);
    expect(el.querySelector('[role="status"]')!.textContent).toBe('It is night now');
  });

  it('fills a box while the scene loads, then gives its place to the pause', () => {
    const box = () => el.querySelector('[role="progressbar"]');
    expect(box()).toBeNull();
    state.loading.set(42);
    fixture.detectChanges();
    expect(box()!.getAttribute('aria-valuenow')).toBe('42');
    expect(box()!.getAttribute('aria-label')).toBe('Loading scene');
    expect(labels()).toEqual(['Make it night']);
    state.loading.set(null);
    state.live.set(true);
    fixture.detectChanges();
    expect(box()).toBeNull();
    expect(labels()).toEqual(['Make it night', 'Pause animation']);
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
});

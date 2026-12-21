import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SceneState } from '../scene/scene-state.service';
import { PageTurn, Turn } from './page-turn.service';
import { StageComponent } from './stage.component';
import { DescriptorSection } from '../models/descriptor.model';
import descriptorEn from '../../descriptor.en.json';

describe('StageComponent', () => {
  let fixture: ComponentFixture<StageComponent>;
  let el: HTMLElement;
  let turns: string[];

  beforeEach(async () => {
    turns = [];
    const run = (turn: Turn, change: () => void, back = false) => {
      turns.push(back ? `${turn} back` : turn);
      change();
    };
    history.replaceState(null, '', location.pathname);
    await TestBed.configureTestingModule({
      imports: [StageComponent],
      providers: [{ provide: PageTurn, useValue: { run } }],
    }).compileComponents();
    fixture = TestBed.createComponent(StageComponent);
    fixture.componentRef.setInput('sections', descriptorEn.sections as unknown as DescriptorSection[]);
    fixture.detectChanges();
    // Once more: the stage is running, and its panels have let go of the links' ids.
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  afterEach(() => history.replaceState(null, '', location.pathname));

  const panel = (id: string) => el.querySelector<HTMLElement>(`#panel-${id}`)!;
  const current = (selector: string) =>
    Array.from(el.querySelectorAll(`${selector}[aria-current="page"]`)).map((a) => a.getAttribute('href'));
  const goTo = async (hash: string) => {
    location.hash = hash;
    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  it('lists the topics in the header nav order, without header and footer', () => {
    const labels = Array.from(el.querySelectorAll('.bar-link')).map((a) => a.textContent?.trim());
    expect(labels).toEqual(['Profile', 'Projects', 'Experience', 'Skills', 'Education', 'Contact']);
    expect(el.querySelectorAll('.panel').length).toBe(6);
  });

  it('starts on Profile: the other topics stay in the page, hidden until found', () => {
    expect(panel('home').hasAttribute('hidden')).toBeFalse();
    expect(panel('experience').getAttribute('hidden')).toBe('until-found');
    expect(current('.bar-link')).toEqual(['#home']);
    expect(current('.tab')).toEqual(['#home']);
  });

  it('follows the hash and replays the entrance on the open panel', async () => {
    await goTo('experience');
    expect(panel('experience').hasAttribute('hidden')).toBeFalse();
    expect(panel('home').getAttribute('hidden')).toBe('until-found');
    expect(panel('experience').classList).toContain('is-active');
    expect(panel('home').classList).not.toContain('is-active');
    expect(current('.bar-link')).toEqual(['#experience']);

    await goTo('home');
    expect(panel('home').classList).toContain('is-active');
    expect(panel('experience').classList).not.toContain('is-active');
  });

  it('turns the page by what covers the scene and by the order of the topics', async () => {
    for (const hash of ['projects', 'projects/viva-voce', 'projects/aipocondriaco', 'experience', 'projects', 'contacts', 'home']) await goTo(hash);
    expect(turns).toEqual(['cover', 'item', 'item back', 'cover', 'cover back', 'uncover', 'scene back']);
  });

  it('keeps the query string of the visit when a topic is clicked', () => {
    const link = el.querySelector<HTMLAnchorElement>('.bar-link[href="#skills"]')!;
    const { search } = location;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(event);
    expect(event.defaultPrevented).toBeTrue();
    expect([location.hash, location.search]).toEqual(['#skills', search]);
  });

  it('leaves the scene in sight on the topics that show it, and lets clicks through to it', async () => {
    const through = () => Array.from(el.querySelectorAll('.panel.is-over-scene')).map((p) => p.id).sort();
    expect(through()).toEqual(['panel-contacts', 'panel-home']);
    const view = () => fixture.componentInstance.view();
    expect(view()).toBe('home');
    for (const [topic, seen] of [['projects', null], ['experience', null], ['skills', null], ['education', null], ['contacts', 'contacts']] as const) {
      await goTo(topic);
      expect(view()).toBe(seen);
    }
  });

  it('puts the whole page at night, on every topic, and by day again', async () => {
    const root = document.documentElement;
    const { night } = TestBed.inject(SceneState);
    expect(root.hasAttribute('data-time')).toBeFalse();
    await goTo('experience');
    el.querySelector<HTMLButtonElement>('.time')!.click();
    fixture.detectChanges();
    expect(night()).toBeTrue();
    expect(root.getAttribute('data-time')).toBe('night');
    await goTo('skills');
    expect(root.getAttribute('data-time')).toBe('night');
    night.set(false);
    fixture.detectChanges();
    expect(root.hasAttribute('data-time')).toBeFalse();
  });

  it('takes the night away with it', () => {
    TestBed.inject(SceneState).night.set(true);
    fixture.detectChanges();
    fixture.destroy();
    expect(document.documentElement.hasAttribute('data-time')).toBeFalse();
  });

  it('ignores a hash that is not a topic', async () => {
    await goTo('nowhere');
    expect(panel('home').hasAttribute('hidden')).toBeFalse();
  });

  it('keeps one main landmark, with the header, the tab bar and the footer outside it', async () => {
    await goTo('contacts');
    expect(el.querySelectorAll('main').length).toBe(1);
    expect(el.querySelector('main app-header')).toBeNull();
    expect(el.querySelector('main app-tab-bar')).toBeNull();
    expect(el.querySelector('app-footer')).toBeTruthy();
    expect(el.querySelector('main app-footer')).toBeNull();
  });

  it('marks the footer as shown under Contacts only', async () => {
    const footer = () => el.querySelector('app-footer')!;
    expect(footer().classList).not.toContain('is-shown');
    await goTo('contacts');
    expect(footer().classList).toContain('is-shown');
    expect(footer().querySelector('.footer-links a')?.getAttribute('href')).toBe('privacy/');
    await goTo('projects');
    expect(footer().classList).not.toContain('is-shown');
  });

  it('goes to the top for a new topic, and stays put for another item of the same one', async () => {
    const scroll = spyOn(window, 'scrollTo');
    await goTo('projects');
    expect(scroll).toHaveBeenCalledTimes(1);
    await goTo('projects/viva-voce');
    expect(scroll).toHaveBeenCalledTimes(1);
    await goTo('experience');
    expect(scroll).toHaveBeenCalledTimes(2);
  });

  describe('compact tab bar', () => {
    it('has one tab per topic, Education merged into Skills', () => {
      const tabs = Array.from(el.querySelectorAll('.tab')).map((a) => a.getAttribute('href'));
      expect(tabs).toEqual(['#home', '#projects', '#experience', '#skills', '#contacts']);
      expect(Array.from(el.querySelectorAll('.tab app-icon')).length).toBe(5);
    });

    it('marks the Skills tab current on Skills and on Education', async () => {
      await goTo('skills');
      expect(current('.tab')).toEqual(['#skills']);
      await goTo('education');
      expect(current('.tab')).toEqual(['#skills']);
      expect(current('.bar-link')).toEqual(['#education']);
    });
  });

  describe('segment', () => {
    const segment = () => el.querySelector('.segment');

    it('switches between the two merged topics, on those topics only', async () => {
      expect(segment()).toBeNull();
      await goTo('skills');
      expect(segment()?.getAttribute('role')).toBe('group');
      expect(segment()?.getAttribute('aria-label')).toBe('Skills and education');
      const links = Array.from(segment()!.querySelectorAll('a'));
      expect(links.map((a) => a.textContent?.trim())).toEqual(['Skills', 'Education']);
      expect(current('.segment-link')).toEqual(['#skills']);
      await goTo('education');
      expect(current('.segment-link')).toEqual(['#education']);
      await goTo('contacts');
      expect(segment()).toBeNull();
    });

    it('comes first in the open topic', async () => {
      await goTo('education');
      expect(panel('education').firstElementChild).toBe(segment());
      expect(el.querySelectorAll('.segment').length).toBe(1);
    });
  });

  describe('focus', () => {
    // The sections give their heading this id; stand in for them here.
    beforeEach(() => {
      el.querySelectorAll<HTMLElement>('.panel').forEach((p) => {
        const h = p.querySelector<HTMLElement>('h1, h2')!;
        h.id = `${p.id.replace('panel-', '')}-title`;
        h.tabIndex = -1;
      });
    });

    it('moves to the heading of the topic the user opens', async () => {
      await goTo('projects');
      expect(document.activeElement?.id).toBe('projects-title');
      await goTo('home');
      expect(document.activeElement?.id).toBe('home-title');
    });

    it('stays put when only the item changes', async () => {
      await goTo('projects');
      (document.activeElement as HTMLElement).blur();
      await goTo('projects/viva-voce');
      expect(document.activeElement).toBe(document.body);
    });

    it('stays with a find-in-page match that opens a topic', async () => {
      panel('education').dispatchEvent(new Event('beforematch'));
      await new Promise((r) => setTimeout(r, 0));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(location.hash).toBe('#education');
      expect(panel('education').hasAttribute('hidden')).toBeFalse();
      expect(document.activeElement?.id).not.toBe('education-title');
    });
  });
});

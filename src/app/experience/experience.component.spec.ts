import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExperienceComponent } from './experience.component';
import { ExperienceSection } from '../models/descriptor.model';
import { PageTurn, Turn } from '../stage/page-turn.service';
import { StageNav } from '../stage/stage-nav.service';

const mockSection: ExperienceSection = {
  id: 'experience',
  type: 'EXPERIENCE',
  style: 'SECTION',
  title: 'Experience', lead: 'Lead',
  navLabel: 'Clients',
  stackLabel: 'Stack',
  elements: [
    {
      company: 'Now Co',
      role: 'Engineer',
      period: '2026 – now',
      projects: [{ client: 'Avio Aero', art: 'avio.svg', headline: 'Engine app', sector: 'Aerospace', stack: ['Java', 'Angular'], description: 'Engine work.' }]
    },
    {
      company: 'Then Co',
      role: 'Developer',
      period: '2022 – 2025',
      projects: [
        { client: 'BPER Banca', shortName: 'BPER', art: 'bper.svg', headline: 'ESB', sector: 'Banking', stack: ['Kafka', 'Docker'], description: 'Middleware.', result: { value: 'Over 50%', text: 'less time' } },
        { client: 'Faber', art: 'faber.svg', headline: 'IoT', sector: 'Industrial IoT', stack: [], description: 'Sensors.' }
      ]
    }
  ]
};

describe('ExperienceComponent', () => {
  let fixture: ComponentFixture<ExperienceComponent>;
  let el: HTMLElement;
  let nav: StageNav;
  let turns: [Turn, boolean][];

  const text = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();
  const details = () => Array.from(el.querySelectorAll<HTMLElement>('.detail'));
  const visible = () => details().filter((e) => !e.hasAttribute('hidden'));
  const clientOf = (e: HTMLElement) => text(e.closest('.client')!.querySelector('.toggle-client')!);
  const jobs = () => Array.from(el.querySelectorAll('.job'));
  const CLIENTS = ['Avio Aero', 'BPER', 'Faber'];
  const toggles = () => Array.from(el.querySelectorAll<HTMLButtonElement>('button.toggle'));
  const show = (hash: string) => {
    nav.setFromHash(hash);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    turns = [];
    await TestBed.configureTestingModule({
      imports: [ExperienceComponent],
      providers: [StageNav, { provide: PageTurn, useValue: { run: (turn: Turn, change: () => void, back = false) => { turns.push([turn, back]); change(); } } }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExperienceComponent);
    fixture.componentRef.setInput('subDescriptor', mockSection);
    nav = TestBed.inject(StageNav);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('renders every client, showing only the latest without a hash', () => {
    expect(el.querySelectorAll('h2').length).toBe(1);
    expect(el.querySelector('h2')!.id).toBe('experience-title');
    expect(details().map(clientOf)).toEqual(CLIENTS);
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
    details().slice(1).forEach((e) => expect(e.getAttribute('hidden')).toBe('until-found'));
  });

  it('shows the client the hash names, in full: headline, result and stack', () => {
    show('#experience/bper-banca');
    expect(visible().map(clientOf)).toEqual(['BPER Banca']);
    const [detail] = visible();
    expect(text(detail.querySelector('.detail-headline')!)).toBe('ESB');
    expect(text(detail.querySelector('.detail-desc')!)).toBe('Middleware.');
    expect(detail.querySelector('.tags')!.getAttribute('aria-label')).toBe('Stack');
    expect(Array.from(detail.querySelectorAll('.tag')).map(text)).toEqual(['Kafka', 'Docker']);
    expect(text(detail.querySelector('.detail-result')!)).toBe('Over 50% less time');
  });

  it('groups the clients by employer, with the dates and the role once', () => {
    expect(jobs().map((j) => text(j.querySelector('h3')!))).toEqual(['2026 – now Now Co Engineer', '2022 – 2025 Then Co Developer']);
    expect(jobs().map((j) => j.querySelectorAll('.client').length)).toEqual([1, 2]);
    expect(jobs().map((j) => j.classList.contains('has-open'))).toEqual([true, false]);
    show('#experience/faber');
    expect(jobs().map((j) => j.classList.contains('has-open'))).toEqual([false, true]);
  });

  it('lists no stack when it is empty', () => {
    show('#experience/faber');
    expect(visible()[0].querySelector('.tags')).toBeNull();
    expect(visible()[0].querySelector('.detail-result')).toBeNull();
  });

  it('brings into view the story the address names, where it is under the clients', () => {
    const scroll = spyOn(Element.prototype, 'scrollIntoView');
    show('#experience');
    expect(scroll).not.toHaveBeenCalled();
    const strip = el.querySelector<HTMLElement>('.strip')!;
    strip.style.display = 'flex';
    show('#experience/bper-banca');
    expect(scroll).not.toHaveBeenCalled();
    strip.style.display = 'grid';
    show('#experience/faber');
    expect(scroll).toHaveBeenCalledOnceWith({ block: 'nearest', behavior: 'instant' });
    expect(scroll.calls.mostRecent().object as unknown as Element).toBe(details()[2]);
  });

  it('names the open client over its story, in full, for who sees it far from its panel', () => {
    show('#experience/bper-banca');
    const name = visible()[0].querySelector('.detail-client')!;
    expect(text(name)).toBe('BPER Banca');
    expect(name.getAttribute('aria-hidden')).toBe('true');
    expect(text(toggles()[1].querySelector('.toggle-short')!)).toBe('BPER');
  });

  it('falls back to the latest for an unknown client or another topic', () => {
    show('#experience/nobody');
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
    show('#projects/faber');
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
  });

  it('opens a hidden client that find-in-page matched', () => {
    const goSpy = spyOn(nav, 'go');
    const event = new Event('beforematch', { bubbles: true });
    const outside = jasmine.createSpy('outside');
    el.addEventListener('beforematch', outside);
    details()[2].dispatchEvent(event);
    expect(goSpy).toHaveBeenCalledWith('experience', 'faber');
    expect(outside).not.toHaveBeenCalled();
  });

  describe('as a strip of panels', () => {
    let replaceState: jasmine.Spy;

    beforeEach(() => {
      replaceState = spyOn(history, 'replaceState');
    });

    const expanded = () => toggles().map((b) => b.getAttribute('aria-expanded'));

    it('names each panel by client and sector, and ties it to its detail', () => {
      expect(el.querySelector('.strip')!.getAttribute('aria-label')).toBe('Clients');
      expect(toggles().map(text)).toEqual([
        'Avio Aero Aerospace',
        'BPER Banking',
        'Faber Industrial IoT'
      ]);
      toggles().forEach((b, i) => expect(b.getAttribute('aria-controls')).toBe(details()[i].id));
      expect(expanded()).toEqual(['true', 'false', 'false']);
    });

    it('opens a client and rewrites the address in place', () => {
      toggles()[2].click();
      fixture.detectChanges();
      expect(expanded()).toEqual(['false', 'false', 'true']);
      expect(visible().map(clientOf)).toEqual(['Faber']);
      expect(nav.item()).toBe('faber');
      expect(replaceState).toHaveBeenCalledWith(history.state, '', `${location.pathname}${location.search}#experience/faber`);
    });

    it('slides the panels in a strip, and swaps the story alone under the clients', () => {
      const strip = el.querySelector<HTMLElement>('.strip')!;
      const press = (i: number) => {
        toggles()[i].click();
        fixture.detectChanges();
      };
      strip.style.display = 'flex';
      press(1);
      strip.style.display = 'grid';
      press(2);
      press(0);
      expect(turns).toEqual([['client', false], ['item', false], ['item', true]]);
    });

    it('opens the client a deep link names', () => {
      show('#experience/bper-banca');
      expect(expanded()).toEqual(['false', 'true', 'false']);
    });

    it('keeps the open client open: its button says so and does nothing', () => {
      expect(toggles().map((b) => b.getAttribute('aria-disabled'))).toEqual(['true', null, null]);
      toggles()[0].click();
      fixture.detectChanges();
      expect(expanded()).toEqual(['true', 'false', 'false']);
      expect(replaceState).not.toHaveBeenCalled();
    });
  });
});

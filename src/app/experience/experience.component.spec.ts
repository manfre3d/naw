import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExperienceComponent } from './experience.component';
import { ExperienceSection } from '../models/descriptor.model';
import { StageNav } from '../stage/stage-nav.service';

const mockSection: ExperienceSection = {
  id: 'experience',
  type: 'EXPERIENCE',
  style: 'SECTION',
  title: 'Experience', lead: 'Lead',
  navLabel: 'Clients',
  roleLabel: 'Role',
  stackLabel: 'Stack',
  elements: [
    {
      company: 'Now Co',
      role: 'Engineer',
      period: '2026 – now',
      projects: [{ client: 'Avio Aero', name: 'Engine app', sector: 'Aerospace', stack: ['Java', 'Angular'], description: 'Engine work.' }]
    },
    {
      company: 'Then Co',
      role: 'Developer',
      period: '2022 – 2025',
      projects: [
        { client: 'BPER Banca', name: 'ESB', sector: 'Banking', stack: ['Kafka'], description: 'Middleware.' },
        { client: 'Faber', name: 'IoT', sector: 'Industrial IoT', stack: [], description: 'Sensors.' }
      ]
    }
  ]
};

describe('ExperienceComponent', () => {
  let fixture: ComponentFixture<ExperienceComponent>;
  let el: HTMLElement;
  let nav: StageNav;

  const text = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();
  const details = () => Array.from(el.querySelectorAll<HTMLElement>('.detail'));
  const visible = () => details().filter((e) => !e.hasAttribute('hidden'));
  const clientOf = (e: HTMLElement) => text(e.querySelector('.detail-client')!);
  const toggles = () => Array.from(el.querySelectorAll<HTMLButtonElement>('button.toggle'));
  const show = (hash: string) => {
    nav.setFromHash(hash);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExperienceComponent],
      providers: [StageNav]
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
    expect(details().map(clientOf)).toEqual(['Avio Aero', 'BPER Banca', 'Faber']);
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
    details().slice(1).forEach((e) => expect(e.getAttribute('hidden')).toBe('until-found'));
  });

  it('shows the client the hash names: employer, sector, project, role and stack', () => {
    show('#experience/bper-banca');
    expect(visible().map(clientOf)).toEqual(['BPER Banca']);
    const [detail] = visible();
    expect(text(detail.querySelector('.detail-period')!)).toBe('2022 – 2025 · Then Co');
    expect(Array.from(detail.querySelectorAll('.detail-meta')).map(text)).toEqual(['Banking · ESB', 'Role Developer']);
    expect(text(detail.querySelector('.detail-desc')!)).toBe('Middleware.');
    expect(detail.querySelector('ul.tags')!.getAttribute('aria-label')).toBe('Stack');
    expect(Array.from(detail.querySelectorAll('.tags li')).map(text)).toEqual(['Kafka']);
  });

  it('lists no stack when it is empty', () => {
    show('#experience/faber');
    expect(visible()[0].querySelector('.tags')).toBeNull();
  });

  it('fades in the client picked, on every switch', () => {
    const fading = () => Array.from(el.querySelectorAll<HTMLElement>('.detail.swap-in')).map(clientOf);
    expect(fading()).toEqual(['Avio Aero']);
    show('#experience/faber');
    expect(fading()).toEqual(['Faber']);
  });

  it('falls back to the latest for an unknown client or another topic', () => {
    show('#experience/nobody');
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
    show('#projects/faber');
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
  });

  it('links the clients grouped by employer, each with its sector, marking the one shown', () => {
    show('#experience/bper-banca');
    const list = el.querySelector('nav.clients')!;
    expect(list.getAttribute('aria-label')).toBe('Clients');
    expect(Array.from(list.querySelectorAll('.employer-head')).map(text)).toEqual(['Now Co 2026 – now', 'Then Co 2022 – 2025']);
    const links = Array.from(list.querySelectorAll<HTMLAnchorElement>('.client-link'));
    expect(links.map(text)).toEqual(['Avio Aero Aerospace', 'BPER Banca Banking', 'Faber Industrial IoT']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#experience/avio-aero', '#experience/bper-banca', '#experience/faber']);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual([null, 'page', null]);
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

  describe('as an accordion (narrow)', () => {
    let replaceState: jasmine.Spy;

    beforeEach(() => {
      replaceState = spyOn(history, 'replaceState');
    });

    const expanded = () => toggles().map((b) => b.getAttribute('aria-expanded'));

    it('names each fold by client, employer and period, and ties it to its detail', () => {
      expect(toggles().map(text)).toEqual(['Avio Aero Now Co, 2026 – now', 'BPER Banca Then Co, 2022 – 2025', 'Faber Then Co, 2022 – 2025']);
      toggles().forEach((b, i) => expect(b.getAttribute('aria-controls')).toBe(details()[i].id));
      expect(expanded()).toEqual(['true', 'false', 'false']);
    });

    it('opens a client and rewrites the address in place', () => {
      toggles()[2].click();
      fixture.detectChanges();
      expect(expanded()).toEqual(['false', 'false', 'true']);
      expect(visible().map(clientOf)).toEqual(['Faber']);
      expect(nav.item()).toBe('faber');
      expect(replaceState).toHaveBeenCalledWith(history.state, '', '#experience/faber');
    });

    it('opens the client a deep link names', () => {
      show('#experience/bper-banca');
      expect(expanded()).toEqual(['false', 'true', 'false']);
    });

    it('folds the open client away and back without changing the address', () => {
      toggles()[0].click();
      fixture.detectChanges();
      expect(expanded()).toEqual(['false', 'false', 'false']);
      expect(el.querySelector('.client.is-folded')).not.toBeNull();
      expect(replaceState).not.toHaveBeenCalled();

      toggles()[0].click();
      fixture.detectChanges();
      expect(expanded()).toEqual(['true', 'false', 'false']);
    });

    it('unfolds when another client opens', () => {
      toggles()[0].click();
      fixture.detectChanges();
      show('#experience/faber');
      expect(expanded()).toEqual(['false', 'false', 'true']);
      expect(el.querySelector('.client.is-folded')).toBeNull();
    });
  });
});

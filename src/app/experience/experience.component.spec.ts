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
      projects: [{ client: 'Avio Aero', art: 'avio.svg', headline: 'Engine app', sector: 'Aerospace', stack: ['Java', 'Angular'], description: 'Engine work.' }]
    },
    {
      company: 'Then Co',
      role: 'Developer',
      period: '2022 – 2025',
      projects: [
        { client: 'BPER Banca', shortName: 'BPER', art: 'bper.svg', headline: 'ESB', sector: 'Banking', stack: ['Kafka'], description: 'Middleware.' },
        { client: 'Faber', art: 'faber.svg', headline: 'IoT', sector: 'Industrial IoT', stack: [], description: 'Sensors.' }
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
  const clientOf = (e: HTMLElement) => text(e.closest('.client')!.querySelector('.toggle-client')!);
  const CLIENTS = ['Avio Aero', 'BPER', 'Faber'];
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
    expect(details().map(clientOf)).toEqual(CLIENTS);
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
    details().slice(1).forEach((e) => expect(e.getAttribute('hidden')).toBe('until-found'));
  });

  it('shows the client the hash names, in full: headline, role and stack', () => {
    show('#experience/bper-banca');
    expect(visible().map(clientOf)).toEqual(['BPER Banca']);
    const [detail] = visible();
    expect(text(detail.querySelector('.detail-headline')!)).toBe('ESB');
    expect(text(detail.querySelector('.detail-desc')!)).toBe('Middleware.');
    expect(Array.from(detail.querySelectorAll('dt')).map(text)).toEqual(['Role', 'Stack']);
    expect(Array.from(detail.querySelectorAll('dd')).map(text)).toEqual(['Developer', 'Kafka']);
  });

  it('lists no stack when it is empty', () => {
    show('#experience/faber');
    expect(Array.from(visible()[0].querySelectorAll('dt')).map(text)).toEqual(['Role']);
  });

  it('brings into view the client the address names, where the panels are in a column', () => {
    const scroll = spyOn(Element.prototype, 'scrollIntoView');
    show('#experience');
    expect(scroll).not.toHaveBeenCalled();
    const strip = el.querySelector<HTMLElement>('.strip')!;
    strip.style.flexDirection = 'row';
    show('#experience/bper-banca');
    expect(scroll).not.toHaveBeenCalled();
    strip.style.flexDirection = 'column';
    show('#experience/faber');
    expect(scroll).toHaveBeenCalledOnceWith({ block: 'nearest' });
    expect(scroll.calls.mostRecent().object as unknown as Element).toBe(details()[2].parentElement!);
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

    it('names each panel by client, sector and period, and ties it to its detail', () => {
      expect(el.querySelector('.strip')!.getAttribute('aria-label')).toBe('Clients');
      expect(toggles().map(text)).toEqual([
        'Avio Aero Aerospace 2026 – now, Now Co',
        'BPER Banking 2022 – 2025',
        'Faber Industrial IoT 2022 – 2025'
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
      expect(replaceState).toHaveBeenCalledWith(history.state, '', '#experience/faber');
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

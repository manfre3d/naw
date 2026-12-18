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
  earlierLabel: 'Earlier',
  latestLabel: 'Back to the latest',
  stackLabel: 'Stack',
  elements: [
    {
      company: 'Now Co',
      role: 'Engineer',
      period: '2026 – now',
      projects: [{ client: 'Avio Aero', name: 'Engine app', img: 'a.png', sector: 'Aerospace', stack: ['Java', 'Angular'], description: 'Engine work.' }]
    },
    {
      company: 'Then Co',
      role: 'Developer',
      period: '2022 – 2025',
      projects: [
        { client: 'BPER Banca', name: 'ESB', img: 'b.png', sector: 'Banking', stack: ['Kafka'], description: 'Middleware.' },
        { client: 'Faber', name: 'IoT', sector: 'Industrial IoT', stack: [], description: 'Sensors.' }
      ]
    }
  ]
};

describe('ExperienceComponent', () => {
  let fixture: ComponentFixture<ExperienceComponent>;
  let el: HTMLElement;
  let nav: StageNav;

  const engagements = () => Array.from(el.querySelectorAll<HTMLElement>('.engagement'));
  const visible = () => engagements().filter((e) => !e.hasAttribute('hidden'));
  const clientOf = (e: HTMLElement) => e.querySelector('.client__heading')!.textContent!.trim();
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

  it('renders every engagement, showing only the latest without a hash', () => {
    expect(el.querySelectorAll('h2').length).toBe(1);
    expect(engagements().map(clientOf)).toEqual(['Avio Aero', 'BPER Banca', 'Faber']);
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
    engagements().slice(1).forEach((e) => expect(e.getAttribute('hidden')).toBe('until-found'));
  });

  it('shows the engagement the hash names, with its employer', () => {
    show('#experience/bper-banca');
    expect(visible().map(clientOf)).toEqual(['BPER Banca']);
    expect(visible()[0].querySelector('.employer__name')!.textContent!.trim()).toBe('Then Co');
    expect(visible()[0].querySelector('.employer__period')!.textContent!.trim()).toBe('2022 – 2025');
    expect(el.querySelector('.timeline__link[aria-current="page"]')!.getAttribute('href')).toBe('#experience/bper-banca');
    const current = el.querySelector('.client-bar__link[aria-current="page"]')!;
    expect(current.querySelector('.client-bar__client')!.textContent!.trim()).toBe('BPER Banca');
    expect(current.querySelector('.client-bar__sector')!.textContent!.trim()).toBe('Banking');
  });

  it('falls back to the latest for an unknown client or another topic', () => {
    show('#experience/nobody');
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
    show('#projects/faber');
    expect(visible().map(clientOf)).toEqual(['Avio Aero']);
  });

  it('links each engagement to the next older one, and the oldest back to the latest', () => {
    const step = (e: HTMLElement) => e.querySelector<HTMLAnchorElement>('.step')!;
    const [avio, bper, faber] = engagements();
    expect(step(avio).textContent!.replace(/\s+/g, ' ').trim()).toBe('Earlier: BPER Banca');
    expect(step(avio).getAttribute('href')).toBe('#experience/bper-banca');
    expect(step(bper).getAttribute('href')).toBe('#experience/faber');
    expect(step(faber).textContent!.replace(/\s+/g, ' ').trim()).toBe('Back to the latest: Avio Aero');
    expect(step(faber).getAttribute('href')).toBe('#experience/avio-aero');
  });

  it('lists the stack of an engagement, and none when it is empty', () => {
    const [avio, , faber] = engagements();
    expect(avio.querySelector('.client__stack')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('Stack: Java, Angular');
    expect(faber.querySelector('.client__stack')).toBeNull();
  });

  it('draws the timeline per employer with its role, each client with its sector', () => {
    expect(el.querySelector('nav.timeline')!.getAttribute('aria-label')).toBe('Clients');
    expect(Array.from(el.querySelectorAll('.timeline__company')).map((n) => n.textContent!.trim())).toEqual(['Now Co', 'Then Co']);
    expect(Array.from(el.querySelectorAll('.timeline__role')).map((n) => n.textContent!.trim())).toEqual(['Engineer', 'Developer']);
    expect(Array.from(el.querySelectorAll('.timeline__project')).map((n) => n.textContent!.trim())).toEqual(['Aerospace', 'Banking', 'Industrial IoT']);
  });

  it('keeps client logos at their size', () => {
    expect(el.querySelectorAll('.timeline__link').length).toBe(3);
    const logo = el.querySelector<HTMLImageElement>('.client__logo')!;
    expect(logo.getAttribute('width')).toBe('20');
    expect(logo.getAttribute('alt')).toBe('');
  });
});

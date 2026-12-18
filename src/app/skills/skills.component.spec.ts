import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SkillsComponent } from './skills.component';
import { DescriptorSection, SkillsSection } from '../models/descriptor.model';

const SECTION: SkillsSection = {
  id: 'skills',
  type: 'SKILLS',
  style: 'SECTION',
  title: 'Skills', lead: 'Lead',
  core: [
    { name: 'Angular', uses: ['Angular'] },
    { name: 'LLM APIs', uses: ['OpenAI', 'Google Gemini'] }
  ],
  productionAtLabel: 'In production at',
  sideProjectsLabel: 'In side projects',
  tableLabel: 'Stack by area',
  clientsLabel: 'Clients',
  projectsLabel: 'Side projects',
  hintPointer: 'Point at a skill',
  hintTouch: 'Tap a skill',
  elsewhereLabel: 'outside the work shown here',
  openLabel: 'See the details',
  clearLabel: 'Clear',
  productionHeader: 'In production',
  sideHeader: 'Side projects and other',
  areas: [
    { name: 'Frontend', skills: ['Angular', 'Vue.js'] },
    { name: 'AI', skills: ['OpenAI'] }
  ]
};

const RELATED = [
  {
    id: 'experience', type: 'EXPERIENCE', style: 'SECTION', title: 'Experience', navLabel: 'Clients',
    earlierLabel: 'Earlier', latestLabel: 'Back to the latest', stackLabel: 'Stack',
    elements: [{
      company: 'Co', role: 'Engineer', period: '2022 – 2025',
      projects: [
        { client: 'Avio Aero', name: 'Engine', sector: 'Aerospace', stack: ['Java', 'Angular'], description: '' },
        { client: 'BPER Banca', name: 'ESB', sector: 'Banking', stack: ['Kafka'], description: '' },
        { client: 'Faber', name: 'IoT', sector: 'IoT', stack: ['Angular'], description: '' }
      ]
    }]
  },
  {
    id: 'projects', type: 'PROJECTS', style: 'SECTION', title: 'Projects', linkLabel: 'Source', liveDemoLabel: 'Demo',
    navLabel: 'Projects', stackLabel: 'Stack',
    elements: [
      { img: 'a.jpg', imgWidth: 1, imgHeight: 1, name: 'Double-O Agent', description: '', tags: ['Angular', 'OpenAI'] },
      { img: 'b.jpg', imgWidth: 1, imgHeight: 1, name: 'py-tts', description: '', tags: ['Python', 'OpenAI'] }
    ]
  }
] as DescriptorSection[];

describe('SkillsComponent', () => {
  let fixture: ComponentFixture<SkillsComponent>;
  let el: HTMLElement;

  const text = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SkillsComponent] }).compileComponents();
    fixture = TestBed.createComponent(SkillsComponent);
    fixture.componentRef.setInput('subDescriptor', SECTION);
    fixture.componentRef.setInput('related', RELATED);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('proves a core skill with the clients whose stack names it, linked to them', () => {
    const [angular] = Array.from(el.querySelectorAll('.core-item'));
    expect(text(angular.querySelector('.core-name')!)).toBe('Angular');
    expect(text(angular.querySelector('.core-proof')!)).toBe('In production at Avio Aero, Faber');
    const links = Array.from(angular.querySelectorAll<HTMLAnchorElement>('.core-proof a'));
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#experience/avio-aero', '#experience/faber']);
  });

  it('falls back to the projects tagged with a skill no client used', () => {
    const llm = el.querySelectorAll('.core-item')[1];
    expect(text(llm.querySelector('.core-proof')!)).toBe('In side projects Double-O Agent, py-tts');
    expect(llm.querySelector('a')!.getAttribute('href')).toBe('#projects/double-o-agent');
  });

  const item = (name: string) => Array.from(el.querySelectorAll<HTMLButtonElement>('button[data-link]'))
    .find((b) => text(b).startsWith(name) && !b.classList.contains('core-button'))!;
  const lit = (selector: string) => Array.from(el.querySelectorAll(`${selector}:not(.is-dim)`)).map(text);
  const status = () => text(el.querySelector('.status-text')!);
  const send = (target: Element, event: Event) => { target.dispatchEvent(event); fixture.detectChanges(); };
  const over = (target: Element, pointerType = 'mouse') =>
    send(target, new PointerEvent('pointerover', { bubbles: true, pointerType }));
  const leave = () => send(el.querySelector('.skills-body')!, new PointerEvent('pointerleave'));
  const click = (target: HTMLElement) => { target.click(); fixture.detectChanges(); };

  it('lists every area, the skills used in production first and filled', () => {
    fixture.componentRef.setInput('subDescriptor', { ...SECTION, areas: [{ name: 'Frontend', skills: ['Vue.js', 'Angular'] }] });
    fixture.detectChanges();
    expect(Array.from(el.querySelectorAll('.area .tag')).map(text)).toEqual(['Angular', 'Vue.js']);
    expect(Array.from(el.querySelectorAll('.tag--production')).map(text)).toEqual(['Angular']);
  });

  it('lights what a skill is linked to while it is pointed at, and says it', () => {
    over(item('Angular'));
    expect(lit('.source-list .source')).toEqual(['Avio Aero Aerospace', 'Faber IoT', 'Double-O Agent']);
    expect(lit('.tag')).toEqual(['Angular']);
    expect(status()).toBe('Angular: in production at Avio Aero and Faber; in side projects Double-O Agent.');

    leave();
    expect(el.querySelectorAll('.is-dim').length).toBe(0);
    expect(status()).toContain('Point at a skill');
  });

  it('lights the stack of a client, and the core skills in it', () => {
    over(item('Avio Aero'));
    expect(lit('.tag')).toEqual(['Angular']);
    expect(lit('.source')).toEqual(['Avio Aero Aerospace']);
    expect(Array.from(el.querySelectorAll('.core-item:not(.is-dim) .core-name')).map(text)).toEqual(['Angular']);
  });

  it('previews on keyboard focus, not on a tap', () => {
    over(item('Angular'), 'touch');
    expect(el.querySelectorAll('.is-dim').length).toBe(0);

    const angular = item('Angular');
    const focusVisible = spyOn(angular, 'matches').and.returnValue(false);
    send(angular, new FocusEvent('focusin', { bubbles: true }));
    expect(el.querySelectorAll('.is-dim').length).toBe(0);

    focusVisible.and.returnValue(true);
    send(angular, new FocusEvent('focusin', { bubbles: true }));
    expect(el.querySelectorAll('.is-dim').length).toBeGreaterThan(0);
  });

  it('keeps a clicked item until it is clicked again or cleared', () => {
    const client = item('Avio Aero');
    click(client);
    leave();
    expect(client.getAttribute('aria-pressed')).toBe('true');
    expect(lit('.source')).toEqual(['Avio Aero Aerospace']);
    expect(el.querySelector('.status-actions a')!.getAttribute('href')).toBe('#experience/avio-aero');

    over(item('OpenAI'));
    expect(lit('.source')).toEqual(['Double-O Agent', 'py-tts']);
    leave();
    expect(lit('.source')).toEqual(['Avio Aero Aerospace']);

    click(client);
    expect(el.querySelectorAll('.is-dim').length).toBe(0);

    click(item('Vue.js'));
    expect(status()).toBe('Vue.js: outside the work shown here.');
    click(el.querySelector<HTMLElement>('.status-clear')!);
    expect(el.querySelectorAll('.is-dim, [aria-pressed="true"]').length).toBe(0);
  });

  it('shows no proof and no sources when there is no evidence', () => {
    fixture.componentRef.setInput('related', []);
    fixture.detectChanges();
    expect(el.querySelectorAll('.core-proof, .source, .tag--production').length).toBe(0);
  });
});

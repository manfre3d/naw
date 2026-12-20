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
    { name: 'LLM APIs', uses: ['OpenAI', 'Google Gemini'] },
    { name: 'Vue', uses: ['Vue.js'] }
  ],
  coreLabel: 'Core skills',
  evidence: { client: '1 client', clients: '{n} clients', project: '1 project', projects: '{n} projects', and: 'and' },
  clientsLabel: 'Clients', projectsLabel: 'Side projects', unusedNote: 'Dashed: not used here.',
  tableLabel: 'Stack by area',
  areas: [
    { name: 'Frontend', skills: ['Angular', 'Vue.js'] },
    { name: 'AI', skills: ['OpenAI'] }
  ]
};

const RELATED = [
  {
    id: 'experience', type: 'EXPERIENCE', style: 'SECTION', title: 'Experience', lead: '', navLabel: 'Clients',
    stackLabel: 'Stack',
    elements: [{
      company: 'Co', role: 'Engineer', period: '2022 – 2025',
      projects: [
        { client: 'Avio Aero', art: 'avio.svg', headline: 'Engine', sector: 'Aerospace', stack: ['Java', 'Angular'], description: '' },
        { client: 'BPER Banca', shortName: 'BPER', art: 'bper.svg', headline: 'ESB', sector: 'Banking', stack: ['Kafka'], description: '' },
        { client: 'Faber', art: 'faber.svg', headline: 'IoT', sector: 'IoT', stack: ['Angular'], description: '' }
      ]
    }]
  },
  {
    id: 'projects', type: 'PROJECTS', style: 'SECTION', title: 'Projects', lead: '', linkLabel: 'Source', liveDemoLabel: 'Demo',
    navLabel: 'Projects', stackLabel: 'Stack', caseLabel: '', whatLabel: '', howLabel: '',
    elements: [
      { img: 'a.jpg', imgWidth: 1, imgHeight: 1, name: 'Double-O Agent', tagline: '', case: '', what: '', how: '', tags: ['Angular', 'OpenAI'] },
      { img: 'b.jpg', imgWidth: 1, imgHeight: 1, name: 'py-tts', tagline: '', case: '', what: '', how: '', tags: ['Python', 'OpenAI'] }
    ]
  }
] as DescriptorSection[];

describe('SkillsComponent', () => {
  let fixture: ComponentFixture<SkillsComponent>;
  let el: HTMLElement;

  const text = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();
  const core = () => Array.from(el.querySelectorAll<HTMLButtonElement>('.core-skill'));
  const works = () => Array.from(el.querySelectorAll<HTMLAnchorElement>('a.work'));
  const lit = () => works().filter((w) => w.classList.contains('is-lit')).map(text);
  const pressed = () => Array.from(el.querySelectorAll('[aria-pressed="true"]')).map(text);
  const summary = () => text(el.querySelector('.summary')!);
  const press = (b: HTMLButtonElement) => {
    b.click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SkillsComponent] }).compileComponents();
    fixture = TestBed.createComponent(SkillsComponent);
    fixture.componentRef.setInput('subDescriptor', SECTION);
    fixture.componentRef.setInput('related', RELATED);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('opens with the titled heading, the core skills and the first one picked', () => {
    expect(el.querySelector('h2')!.id).toBe('skills-title');
    expect(el.querySelector('.core')!.getAttribute('aria-label')).toBe('Core skills');
    expect(core().map(text)).toEqual(['Angular', 'LLM APIs', 'Vue']);
    // In the large row and in the table.
    expect(pressed()).toEqual(['Angular', 'Angular']);
  });

  it('links every client and every project to its own page', () => {
    expect(works().map(text)).toEqual(['Avio Aero', 'BPER', 'Faber', 'Double-O Agent', 'py-tts']);
    expect(works().map((w) => w.getAttribute('href'))).toEqual([
      '#experience/avio-aero', '#experience/bper-banca', '#experience/faber', '#projects/double-o-agent', '#projects/py-tts'
    ]);
  });

  it('tells clients from side projects', () => {
    expect(Array.from(el.querySelectorAll('.group-name')).map(text)).toEqual(['Clients', 'Side projects']);
    expect(Array.from(el.querySelectorAll('.works')).map((g) => g.querySelectorAll('a.work').length)).toEqual([3, 2]);
  });

  it('lights up the work the picked skill was used in, and says it in words', () => {
    expect(lit()).toEqual(['Avio Aero', 'Faber', 'Double-O Agent']);
    expect(summary()).toBe('Angular 2 clients and 1 project');
    press(core()[1]);
    expect(pressed()).toEqual(['LLM APIs']);
    expect(lit()).toEqual(['Double-O Agent', 'py-tts']);
    expect(summary()).toBe('LLM APIs 2 projects');
    press(core()[2]);
    expect(lit()).toEqual([]);
    expect(summary()).toBe('Vue');
  });

  it('lists every skill by area: a button where some work used it, dashed text elsewhere, explained', () => {
    expect(text(el.querySelector('.areas-note')!)).toBe('Dashed: not used here.');
    expect(Array.from(el.querySelectorAll('.is-unused')).map(text)).toEqual(['Vue.js']);
    expect(el.querySelector('.stack')!.getAttribute('aria-label')).toBe('Stack by area');
    expect(Array.from(el.querySelectorAll('.area-name')).map(text)).toEqual(['Frontend', 'AI']);
    const skills = Array.from(el.querySelectorAll('.skill'));
    expect(skills.map((n) => [text(n), n.localName])).toEqual([['Angular', 'button'], ['Vue.js', 'span'], ['OpenAI', 'button']]);
    press(skills[2] as HTMLButtonElement);
    expect(summary()).toBe('OpenAI 2 projects');
  });

  it('shows no evidence when no section names any', () => {
    fixture.componentRef.setInput('related', []);
    fixture.detectChanges();
    expect(works()).toEqual([]);
    expect(summary()).toBe('Angular');
  });
});

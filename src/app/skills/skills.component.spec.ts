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
  productionLabel: 'In production',
  sideProjectsLabel: 'Side projects',
  tableLabel: 'Stack by area',
  areas: [
    { name: 'Frontend', skills: ['Angular', 'Vue.js'] },
    { name: 'AI', skills: ['OpenAI'] }
  ]
};

const RELATED = [
  {
    id: 'experience', type: 'EXPERIENCE', style: 'SECTION', title: 'Experience', lead: '', navLabel: 'Clients',
    roleLabel: 'Role', stackLabel: 'Stack',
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
    id: 'projects', type: 'PROJECTS', style: 'SECTION', title: 'Projects', lead: '', linkLabel: 'Source', liveDemoLabel: 'Demo',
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
  const cards = () => Array.from(el.querySelectorAll('.core-skill'));
  const hrefs = (n: Element) => Array.from(n.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SkillsComponent] }).compileComponents();
    fixture = TestBed.createComponent(SkillsComponent);
    fixture.componentRef.setInput('subDescriptor', SECTION);
    fixture.componentRef.setInput('related', RELATED);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('opens with the titled heading and one card per core skill', () => {
    expect(el.querySelector('h2')!.id).toBe('skills-title');
    expect(cards().map((c) => text(c.querySelector('h3')!))).toEqual(['Angular', 'LLM APIs', 'Vue']);
    cards().forEach((c) => expect(c.classList).toContain('card'));
  });

  it('proves a skill with the clients and the projects that used it, each linked', () => {
    const lines = Array.from(cards()[0].querySelectorAll('.evidence'));
    expect(lines.map(text)).toEqual(['In production Avio Aero, Faber', 'Side projects Double-O Agent']);
    expect(hrefs(lines[0])).toEqual(['#experience/avio-aero', '#experience/faber']);
    expect(hrefs(lines[1])).toEqual(['#projects/double-o-agent']);
  });

  it('says only where a skill was used: side projects alone, or nowhere', () => {
    const [, llm, vue] = cards();
    expect(Array.from(llm.querySelectorAll('.evidence')).map(text)).toEqual(['Side projects Double-O Agent, py-tts']);
    expect(hrefs(llm)).toEqual(['#projects/double-o-agent', '#projects/py-tts']);
    expect(vue.querySelector('.evidence')).toBeNull();
  });

  it('lists every skill by area in a titled card', () => {
    const areas = el.querySelector('.areas')!;
    expect(areas.classList).toContain('card');
    const title = areas.querySelector('h3')!;
    expect(text(title)).toBe('Stack by area');
    expect(areas.getAttribute('aria-labelledby')).toBe(title.id);
    expect(Array.from(areas.querySelectorAll('dt')).map(text)).toEqual(['Frontend', 'AI']);
    expect(Array.from(areas.querySelectorAll('dd')).map(text)).toEqual(['Angular, Vue.js', 'OpenAI']);
  });

  it('shows no evidence when no section names any', () => {
    fixture.componentRef.setInput('related', []);
    fixture.detectChanges();
    expect(el.querySelectorAll('.evidence').length).toBe(0);
  });
});

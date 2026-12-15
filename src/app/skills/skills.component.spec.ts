import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SkillsComponent } from './skills.component';
import { DescriptorSection, SkillsSection } from '../models/descriptor.model';

const SECTION: SkillsSection = {
  id: 'skills',
  type: 'SKILLS',
  style: 'SECTION',
  title: 'Skills',
  core: [
    { name: 'Angular', uses: ['Angular'] },
    { name: 'LLM APIs', uses: ['OpenAI', 'Google Gemini'] }
  ],
  productionAtLabel: 'In production at',
  sideProjectsLabel: 'In side projects',
  tableLabel: 'Stack by area',
  areaHeader: 'Area',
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

  it('splits every area into skills used in production and the rest', () => {
    const rows = Array.from(el.querySelectorAll('tbody tr'));
    expect(rows.map((r) => text(r.querySelector('th')!))).toEqual(['Frontend', 'AI']);
    const [production, side] = Array.from(rows[0].querySelectorAll('td'));
    expect(Array.from(production.querySelectorAll('.tag--production')).map(text)).toEqual(['Angular']);
    expect(Array.from(side.querySelectorAll('.tag')).map(text)).toEqual(['Vue.js']);
    expect(rows[1].querySelectorAll('.tag--production').length).toBe(0);
    expect(Array.from(el.querySelectorAll('thead th')).map(text)).toEqual(['Area', 'In production', 'Side projects and other']);
  });

  it('shows no proof when nothing names the skill', () => {
    fixture.componentRef.setInput('related', []);
    fixture.detectChanges();
    expect(el.querySelectorAll('.core-proof').length).toBe(0);
    expect(el.querySelectorAll('tbody .tag--production').length).toBe(0);
  });
});

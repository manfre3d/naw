import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SkillsComponent } from './skills.component';
import { SkillsSection } from '../models/descriptor.model';

const SECTION: SkillsSection = {
  id: 'skills',
  type: 'SKILLS',
  style: 'SECTION',
  title: 'Skills',
  coreLabel: 'Core stack',
  core: [
    { name: 'Angular', icon: 'angular', note: 'This site', proof: { label: 'EJ200, Vites', href: '#projects' } },
    { name: 'TypeScript', note: 'Frontends' }
  ],
  secondaryLabel: 'Also working with',
  categories: [{ name: 'Frontend', skills: [{ name: 'Vue.js' }, { name: 'HTML / CSS' }] }]
};

describe('SkillsComponent', () => {
  let fixture: ComponentFixture<SkillsComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SkillsComponent] }).compileComponents();
    fixture = TestBed.createComponent(SkillsComponent);
    fixture.componentRef.setInput('subDescriptor', SECTION);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('renders core skills as a list with a plain proof link', () => {
    expect(el.querySelectorAll('.core-item').length).toBe(2);
    const proof = el.querySelector<HTMLAnchorElement>('.core-proof')!;
    expect(proof.textContent!.trim()).toBe('EJ200, Vites');
    expect(proof.getAttribute('href')).toBe('#projects');
    expect(el.querySelectorAll('.core-proof').length).toBe(1);
  });

  it('renders secondary skills as comma-separated text, without chips', () => {
    expect(el.querySelector('.row-name')!.textContent!.trim()).toBe('Frontend');
    expect(el.querySelector('.row-skills')!.textContent!.trim()).toBe('Vue.js, HTML / CSS');
    expect(el.querySelector('.badge-chip')).toBeNull();
  });
});

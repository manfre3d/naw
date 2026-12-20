import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EducationComponent } from './education.component';
import { EducationSection } from '../models/descriptor.model';

const SECTION: EducationSection = {
  id: 'education',
  type: 'EDUCATION',
  style: 'SECTION',
  title: 'Education',
  lead: 'Lead',
  img: 'seated.webp',
  imgAlt: 'Sitting on the last step',
  elements: [
    { institution: 'Uni', degree: 'BSc Computer Science', period: '2024 – 2025', location: 'Turin', result: '109/110', resultNote: 'cum laude', description: 'Software.' },
    { institution: 'School', degree: 'Web Master', period: '2021 – 2022', location: 'Milan', duration: '700 hours', description: 'Full stack.' }
  ]
};

describe('EducationComponent', () => {
  let el: HTMLElement;

  const text = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [EducationComponent] }).compileComponents();
    const fixture: ComponentFixture<EducationComponent> = TestBed.createComponent(EducationComponent);
    fixture.componentRef.setInput('subDescriptor', SECTION);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('opens with the titled heading and lead', () => {
    expect(el.querySelector('h2')!.id).toBe('education-title');
    expect(text(el.querySelector('.head .panel-label')!)).toBe('Lead');
  });

  it('makes a step of each degree, latest first', () => {
    const steps = Array.from(el.querySelectorAll('ol.steps > li'));
    expect(steps.map((s) => text(s.querySelector('h3')!))).toEqual(['BSc Computer Science', 'Web Master']);
    expect(steps.map((s) => text(s.querySelector('.caption')!))).toEqual(['2024 – 2025', '2021 – 2022']);
    expect(text(steps[0].querySelector('.result')!)).toBe('109/110 cum laude');
    expect(steps[1].querySelector('.result')).toBeNull();
    expect(text(steps[1])).toContain('700 hours');
    expect(text(steps[0])).toContain('Uni, Turin');
    expect(text(steps[0])).toContain('Software.');
  });

  it('seats the subject on the latest step only', () => {
    const subject = el.querySelector<HTMLImageElement>('.steps > li:first-child .subject')!;
    expect(subject.getAttribute('src')).toBe('seated.webp');
    expect(subject.alt).toBe('Sitting on the last step');
    expect(el.querySelectorAll('.subject').length).toBe(1);
  });
});

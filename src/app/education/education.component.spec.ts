import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EducationComponent } from './education.component';
import { EducationSection } from '../models/descriptor.model';

const SECTION: EducationSection = {
  id: 'education',
  type: 'EDUCATION',
  style: 'SECTION',
  title: 'Education',
  lead: 'Lead',
  elements: [
    { institution: 'Uni', degree: 'BSc Computer Science', period: '2024 – 2025', location: 'Turin', grade: '109/110', description: 'Software.' },
    { institution: 'School', degree: 'Web Master', period: '2021 – 2022', location: 'Milan', description: 'Full stack.' }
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
    expect(text(el.querySelector('.section-lead')!)).toBe('Lead');
  });

  it('puts each degree on the timeline as a card, latest first', () => {
    const entries = Array.from(el.querySelectorAll('ol.timeline > li.card'));
    expect(entries.map((e) => text(e.querySelector('h3')!))).toEqual(['BSc Computer Science', 'Web Master']);
    const [first, second] = entries;
    expect(text(first.querySelector('.entry-period')!)).toBe('2024 – 2025');
    expect(text(first.querySelector('.entry-text')!)).toBe('Uni, Turin. Software.');
    expect(text(first.querySelector('.entry-grade')!)).toBe('109/110');
    expect(second.querySelector('.entry-grade')).toBeNull();
  });
});

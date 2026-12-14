import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectsComponent } from './projects.component';
import { ProjectsSection } from '../models/descriptor.model';

const mockSection: ProjectsSection = {
  id: 'projects',
  type: 'PROJECTS',
  style: 'SECTION',
  title: 'Projects',
  linkLabel: 'Source on GitHub',
  liveDemoLabel: 'Live demo',
  navLabel: 'Projects',
  nextLabel: 'Next project',
  elements: [
    { img: 'a.jpg', imgWidth: 1100, imgHeight: 529, name: 'Alpha', description: 'Alpha leads. Then the detail. And more.', tags: ['Angular', 'Java'] },
    { img: 'c.jpg', imgWidth: 1100, imgHeight: 573, name: 'Gamma', description: 'Third', link: 'https://example.com/c-src', liveUrl: 'https://example.com/c' },
    { img: 'd.jpg', imgWidth: 800, imgHeight: 533, name: 'Delta', description: 'Fourth', link: 'https://example.com/d' }
  ]
};

describe('ProjectsComponent', () => {
  let fixture: ComponentFixture<ProjectsComponent>;
  let el: HTMLElement;

  const texts = (selector: string) =>
    Array.from(el.querySelectorAll(selector)).map((n) => n.textContent!.trim());
  const project = (name: string) =>
    Array.from(el.querySelectorAll<HTMLElement>('.project')).find((p) => p.querySelector('.project-name')!.textContent!.trim() === name)!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProjectsComponent);
    fixture.componentRef.setInput('subDescriptor', mockSection);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('renders every project in descriptor order as one list under a full-width title', () => {
    expect(el.querySelectorAll('.project-list').length).toBe(1);
    expect(el.querySelector('h2.section-title')!.textContent!.trim()).toBe('Projects');
    expect(el.querySelector('.section-body')).toBeNull();
    expect(texts('.project-name')).toEqual(['Alpha', 'Gamma', 'Delta']);
    expect(el.querySelector('h3.project-name')).not.toBeNull();
    expect(el.querySelector('button')).toBeNull();
  });

  it('reserves image space with intrinsic width and height', () => {
    const img = project('Alpha').querySelector('img')!;
    expect(img.getAttribute('width')).toBe('1100');
    expect(img.getAttribute('height')).toBe('529');
    expect(img.alt).toBe('Alpha');
  });

  it('sets the first sentence of the description apart from the rest', () => {
    const alpha = project('Alpha');
    expect(alpha.querySelector('.project-lead')!.textContent!.trim()).toBe('Alpha leads.');
    expect(alpha.querySelector('.project-more')!.textContent!.trim()).toBe('Then the detail. And more.');
    const gamma = project('Gamma');
    expect(gamma.querySelector('.project-lead')!.textContent!.trim()).toBe('Third');
    expect(gamma.querySelector('.project-more')).toBeNull();
  });

  it('shows tags as plain text and no links when the project has none', () => {
    const alpha = project('Alpha');
    expect(alpha.querySelector('.project-tags')?.textContent?.trim()).toBe('Angular, Java');
    expect(alpha.querySelector('.project-name a')).toBeNull();
    expect(alpha.querySelector('.project-links')).toBeNull();
  });

  it('links the name to the live demo and offers demo plus source links', () => {
    const gamma = project('Gamma');
    expect(gamma.querySelector<HTMLAnchorElement>('.project-name a')!.href).toBe('https://example.com/c');
    const links = Array.from(gamma.querySelectorAll<HTMLAnchorElement>('.project-link'));
    expect(links.map((a) => a.textContent!.trim())).toEqual(['Live demo', 'Source on GitHub']);
    expect(links[0].classList).toContain('project-link--primary');
    const nameId = gamma.querySelector('.project-name')!.id;
    links.forEach((a) => expect(a.getAttribute('aria-describedby')).toBe(nameId));
  });

  it('falls back to the repository when there is no live demo', () => {
    const delta = project('Delta');
    expect(delta.querySelector<HTMLAnchorElement>('.project-name a')!.href).toBe('https://example.com/d');
    expect(texts('.project-link').filter((t) => t === 'Live demo').length).toBe(1);
  });
});

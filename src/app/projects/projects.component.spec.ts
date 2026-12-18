import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectsComponent } from './projects.component';
import { ProjectsSection } from '../models/descriptor.model';
import { StageNav } from '../stage/stage-nav.service';

const mockSection: ProjectsSection = {
  id: 'projects',
  type: 'PROJECTS',
  style: 'SECTION',
  title: 'Projects', lead: 'Lead',
  linkLabel: 'Source on GitHub',
  liveDemoLabel: 'Live demo',
  navLabel: 'Projects',
  stackLabel: 'Stack',
  elements: [
    { img: 'a.jpg', imgWidth: 1100, imgHeight: 529, name: 'Alpha', description: 'Alpha leads. Then the detail. And more.', tags: ['Angular', 'Java'] },
    { img: 'c.jpg', imgWidth: 1100, imgHeight: 573, name: 'Gamma', description: 'Third', link: 'https://example.com/c-src', liveUrl: 'https://example.com/c' },
    { img: 'd.jpg', imgWidth: 800, imgHeight: 533, name: 'Delta', description: 'Fourth', link: 'https://example.com/d' }
  ]
};

describe('ProjectsComponent', () => {
  let fixture: ComponentFixture<ProjectsComponent>;
  let el: HTMLElement;
  let nav: StageNav;

  const texts = (selector: string) =>
    Array.from(el.querySelectorAll(selector)).map((n) => n.textContent!.trim());
  const project = (name: string) =>
    Array.from(el.querySelectorAll<HTMLElement>('.project')).find((p) => p.querySelector('.project-name')!.textContent!.trim() === name)!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectsComponent],
      providers: [StageNav]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProjectsComponent);
    fixture.componentRef.setInput('subDescriptor', mockSection);
    fixture.detectChanges();
    el = fixture.nativeElement;
    nav = TestBed.inject(StageNav);
  });

  const go = (hash: string) => {
    nav.setFromHash(hash);
    fixture.detectChanges();
  };
  const shown = () =>
    Array.from(el.querySelectorAll<HTMLElement>('.project'))
      .filter((p) => !p.hasAttribute('hidden'))
      .map((p) => p.querySelector('.project-name')!.textContent!.trim());

  it('renders every project in descriptor order under one titled heading', () => {
    expect(el.querySelectorAll('h2').length).toBe(1);
    const title = el.querySelector('h2')!;
    expect(title.id).toBe('projects-title');
    expect(title.textContent!.trim()).toBe('Projects');
    expect(el.querySelector('.section-lead')!.textContent!.trim()).toBe('Lead');
    expect(el.querySelector('.section-wrapper')!.classList).toContain('enter');
    expect(el.querySelector('.section-aside')).toBeNull();
    expect(texts('.project-name')).toEqual(['Alpha', 'Gamma', 'Delta']);
    expect(el.querySelector('button')).toBeNull();
  });

  const screenshots = () => Array.from(el.querySelectorAll<HTMLImageElement>('.project-image'));

  it('reserves image space with intrinsic width and height, eager for the first only', () => {
    const [alpha, gamma] = screenshots();
    expect(alpha.getAttribute('width')).toBe('1100');
    expect(alpha.getAttribute('height')).toBe('529');
    expect(alpha.alt).toBe('Alpha');
    expect(alpha.getAttribute('loading')).toBeNull();
    expect(gamma.getAttribute('loading')).toBe('lazy');
  });

  it('shows the first project when the address names none of them', () => {
    expect(shown()).toEqual(['Alpha']);
    go('#projects/nope');
    expect(shown()).toEqual(['Alpha']);
    go('#skills/gamma');
    expect(shown()).toEqual(['Alpha']);
  });

  it('shows the project the address names and keeps the others findable', () => {
    go('#projects/gamma');
    expect(shown()).toEqual(['Gamma']);
    expect(project('Alpha').getAttribute('hidden')).toBe('until-found');
    expect(project('Delta').getAttribute('hidden')).toBe('until-found');
  });

  it('fades in the project picked, on every switch', () => {
    const fading = () => Array.from(el.querySelectorAll('.project.swap-in')).map((p) => p.querySelector('.project-name')!.textContent!.trim());
    expect(fading()).toEqual(['Alpha']);
    go('#projects/gamma');
    expect(fading()).toEqual(['Gamma']);
    go('#projects/alpha');
    expect(fading()).toEqual(['Alpha']);
  });

  it('links each project by its thumbnail, name and first two tags, marking the one shown', () => {
    go('#projects/delta');
    const nav = el.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Projects');
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a'));
    expect(links.map((a) => a.querySelector('.thumb-name')!.textContent!.trim())).toEqual(['Alpha', 'Gamma', 'Delta']);
    expect(links[0].querySelector('.thumb-tags')!.textContent!.trim()).toBe('Angular · Java');
    expect(links[1].querySelector('.thumb-tags')).toBeNull();
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#projects/alpha', '#projects/gamma', '#projects/delta']);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual([null, null, 'page']);
    links.forEach((a) => expect(a.querySelector('img')!.getAttribute('alt')).toBe(''));
  });

  it('opens a hidden project that find-in-page matched', () => {
    const goSpy = spyOn(nav, 'go');
    project('Delta').dispatchEvent(new Event('beforematch', { bubbles: true }));
    expect(goSpy).toHaveBeenCalledWith('projects', 'delta');
  });

  it('sets the first sentence of the description apart from the rest', () => {
    const alpha = project('Alpha');
    expect(alpha.querySelector('.project-lead')!.textContent!.trim()).toBe('Alpha leads.');
    expect(alpha.querySelector('.project-more')!.textContent!.trim()).toBe('Then the detail. And more.');
    const gamma = project('Gamma');
    expect(gamma.querySelector('.project-lead')!.textContent!.trim()).toBe('Third');
    expect(gamma.querySelector('.project-more')).toBeNull();
  });

  it('lists the tags as a named list, and no links when the project has none', () => {
    const alpha = project('Alpha');
    const tags = alpha.querySelector('ul.tags')!;
    expect(tags.getAttribute('aria-label')).toBe('Stack');
    expect(Array.from(tags.querySelectorAll('li')).map((li) => li.textContent!.trim())).toEqual(['Angular', 'Java']);
    expect(alpha.querySelector('.project-links')).toBeNull();
    expect(project('Gamma').querySelector('ul.tags')).toBeNull();
  });

  it('offers the live demo and the source in a new tab, each with its icon', () => {
    const gamma = project('Gamma');
    const links = Array.from(gamma.querySelectorAll<HTMLAnchorElement>('.project-link'));
    expect(links.map((a) => a.textContent!.trim())).toEqual(['Live demo', 'Source on GitHub']);
    expect(links.map((a) => a.href)).toEqual(['https://example.com/c', 'https://example.com/c-src']);
    expect(links[0].classList).toContain('project-link--primary');
    expect(links.map((a) => a.querySelector('app-icon')!.getAttribute('aria-hidden'))).toEqual(['true', 'true']);
    const nameId = gamma.querySelector('.project-name')!.id;
    links.forEach((a) => {
      expect(a.getAttribute('aria-describedby')).toBe(nameId);
      expect(a.target).toBe('_blank');
      expect(a.rel).toBe('noopener noreferrer');
    });
  });

  it('offers only the source when there is no live demo', () => {
    expect(Array.from(project('Delta').querySelectorAll('.project-link')).map((a) => a.textContent!.trim())).toEqual(['Source on GitHub']);
  });
});

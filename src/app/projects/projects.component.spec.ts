import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProjectsComponent } from './projects.component';
import { DemoWarmup } from './demo-warmup.service';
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
  caseLabel: 'The case', whatLabel: 'What it does', howLabel: 'How it is built',
  elements: [
    { img: 'a.jpg', imgWidth: 1100, imgHeight: 529, name: 'Alpha', tagline: 'First', case: 'Why.', what: 'What.', how: 'How.', tags: ['Angular', 'Java'] },
    { img: 'c.jpg', imgWidth: 1100, imgHeight: 573, name: 'Gamma', tagline: 'Third', case: '', what: '', how: '', link: 'https://example.com/c-src', liveUrl: 'https://example.com/c' },
    { img: 'd.jpg', imgWidth: 800, imgHeight: 533, name: 'Delta', tagline: 'Fourth', case: '', what: '', how: '', link: 'https://example.com/d' }
  ]
};

describe('ProjectsComponent', () => {
  let fixture: ComponentFixture<ProjectsComponent>;
  let el: HTMLElement;
  let nav: StageNav;
  let wake: jasmine.Spy;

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

    wake = spyOn(TestBed.inject(DemoWarmup), 'wake');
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
    expect(texts('.project-name')).toEqual(['Alpha', 'Gamma', 'Delta']);
    expect(el.querySelector('button')).toBeNull();
  });

  const screenshots = () => Array.from(el.querySelectorAll<HTMLImageElement>('.project-image'));

  it('reserves image space with intrinsic width and height, and loads it when the page opens', () => {
    const [alpha, gamma] = screenshots();
    expect(alpha.getAttribute('width')).toBe('1100');
    expect(alpha.getAttribute('height')).toBe('529');
    expect(alpha.alt).toBe('Alpha');
    expect(alpha.getAttribute('loading')).toBe('lazy');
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

  // Safari before 26.2 reads until-found as a plain hidden.
  it('takes the other projects off the page where until-found is unknown', () => {
    const others = [project('Gamma'), project('Delta')];
    others.forEach((p) => p.setAttribute('hidden', ''));
    expect(others.map((p) => getComputedStyle(p).display)).toEqual(['none', 'none']);
    expect(getComputedStyle(project('Alpha')).display).toBe('grid');
  });

  it('links each project by name and tagline, marking the one shown', () => {
    go('#projects/delta');
    const nav = el.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Projects');
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a'));
    expect(links.map((a) => a.textContent!.replace(/\s+/g, ' ').trim())).toEqual(['Alpha First', 'Gamma Third', 'Delta Fourth']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#projects/alpha', '#projects/gamma', '#projects/delta']);
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual([null, null, 'page']);
  });

  it('wakes the live demos when the page opens, not before', () => {
    go('#skills');
    expect(wake).not.toHaveBeenCalled();
    go('#projects');
    expect(wake).toHaveBeenCalledOnceWith(['https://example.com/c']);
  });

  it('opens a hidden project that find-in-page matched', () => {
    const goSpy = spyOn(nav, 'go');
    project('Delta').dispatchEvent(new Event('beforematch', { bubbles: true }));
    expect(goSpy).toHaveBeenCalledWith('projects', 'delta');
  });

  it('tells the project in three panels', () => {
    const beats = Array.from(project('Alpha').querySelectorAll('.beat'));
    expect(beats.map((b) => b.querySelector('h4')!.textContent)).toEqual(['The case', 'What it does', 'How it is built']);
    expect(beats.map((b) => b.querySelector('p')!.textContent)).toEqual(['Why.', 'What.', 'How.']);
  });

  it('names the stack, and gives no links when the project has none', () => {
    const alpha = project('Alpha');
    const stack = alpha.querySelector('.tags')!;
    expect(stack.getAttribute('aria-label')).toBe('Stack');
    expect(Array.from(stack.querySelectorAll('li')).map((n) => n.textContent)).toEqual(['Angular', 'Java']);
    expect(alpha.querySelector('.project-links')).toBeNull();
    expect(project('Gamma').querySelector('.tags')).toBeNull();
  });

  it('offers the live demo and the source in a new tab, each with its icon', () => {
    const gamma = project('Gamma');
    const links = Array.from(gamma.querySelectorAll<HTMLAnchorElement>('.project-links a'));
    expect(links.map((a) => a.textContent!.trim())).toEqual(['Live demo', 'Source on GitHub']);
    expect(links.map((a) => a.href)).toEqual(['https://example.com/c', 'https://example.com/c-src']);
    expect(links.map((a) => a.querySelector('app-icon')!.getAttribute('aria-hidden'))).toEqual(['true', 'true']);
    const nameId = gamma.querySelector('.project-name')!.id;
    links.forEach((a) => {
      expect(a.getAttribute('aria-describedby')).toBe(nameId);
      expect(a.target).toBe('_blank');
      expect(a.rel).toBe('noopener noreferrer');
    });
  });

  it('offers only the source when there is no live demo', () => {
    expect(Array.from(project('Delta').querySelectorAll('.project-links a')).map((a) => a.textContent!.trim())).toEqual(['Source on GitHub']);
  });
});

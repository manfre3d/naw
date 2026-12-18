import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StageComponent } from './stage.component';
import { DescriptorSection } from '../models/descriptor.model';
import descriptorEn from '../../descriptor.en.json';

describe('StageComponent', () => {
  let fixture: ComponentFixture<StageComponent>;
  let el: HTMLElement;

  beforeEach(async () => {
    history.replaceState(null, '', location.pathname);
    await TestBed.configureTestingModule({ imports: [StageComponent] }).compileComponents();
    fixture = TestBed.createComponent(StageComponent);
    fixture.componentRef.setInput('sections', descriptorEn.sections as unknown as DescriptorSection[]);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  afterEach(() => history.replaceState(null, '', location.pathname));

  const panel = (id: string) => el.querySelector<HTMLElement>(`.panel#${id}`)!;

  it('lists the topics in the header nav order, without header and footer', () => {
    const labels = Array.from(el.querySelectorAll('.rail-link')).map((a) => a.textContent?.trim());
    expect(labels).toEqual(['Profile', 'Projects', 'Experience', 'Skills', 'Education', 'Contact']);
    expect(el.querySelectorAll('.panel').length).toBe(6);
  });

  it('starts on Profile: the other topics stay in the page, hidden until found', () => {
    expect(panel('home').hasAttribute('hidden')).toBeFalse();
    expect(panel('experience').getAttribute('hidden')).toBe('until-found');
    expect(el.querySelector('.rail-link[aria-current="page"]')?.getAttribute('href')).toBe('#home');
  });

  it('follows the hash', async () => {
    location.hash = 'experience';
    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();
    expect(panel('experience').hasAttribute('hidden')).toBeFalse();
    expect(panel('home').getAttribute('hidden')).toBe('until-found');
    expect(panel('experience').classList).toContain('is-active');
    expect(panel('home').classList).not.toContain('is-active');
    expect(el.querySelector('.rail-link[aria-current="page"]')?.getAttribute('href')).toBe('#experience');
  });

  it('ignores a hash that is not a topic', async () => {
    location.hash = 'nowhere';
    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();
    expect(panel('home').hasAttribute('hidden')).toBeFalse();
  });

  it('keeps one main landmark, with the header and footer outside it', () => {
    expect(el.querySelectorAll('main').length).toBe(1);
    expect(el.querySelector('main app-header')).toBeNull();
    expect(el.querySelector('main app-footer')).toBeNull();
  });
});

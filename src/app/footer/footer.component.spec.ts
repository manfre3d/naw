import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FooterComponent } from './footer.component';
import { FooterSection } from '../models/descriptor.model';

describe('FooterComponent', () => {
  let fixture: ComponentFixture<FooterComponent>;

  const section: FooterSection = {
    id: 'footer',
    type: 'FOOTER',
    style: 'SECTION',
    footerText: 'Manfredi Piraino',
    legalLinks: [
      { description: 'Privacy policy', link: 'privacy/' },
      { description: 'Terms of use', link: 'terms/' },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FooterComponent] }).compileComponents();
    fixture = TestBed.createComponent(FooterComponent);
    fixture.componentRef.setInput('subDescriptor', section);
    fixture.detectChanges();
  });

  it('renders the copyright with the current year', () => {
    const copy: HTMLElement = fixture.nativeElement.querySelector('.footer-copy');
    expect(copy.textContent).toContain(`© ${new Date().getFullYear()} Manfredi Piraino`);
  });

  it('links the legal pages, in the same tab', () => {
    const links: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('.footer-links a'));
    expect(links.map((a) => a.textContent?.trim())).toEqual(['Privacy policy', 'Terms of use']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['privacy/', 'terms/']);
    expect(links.every((a) => a.target === '')).toBeTrue();
  });

  it('is a contentinfo footer with no nav of its own', () => {
    expect(fixture.nativeElement.querySelector('footer')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('nav')).toBeNull();
  });
});

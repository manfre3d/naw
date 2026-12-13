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
    linkElements: [
      { link: 'https://github.com/example', label: 'GitHub' },
      { link: 'mailto:someone@example.com', label: 'Email' },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FooterComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FooterComponent);
    fixture.componentRef.setInput('subDescriptor', section);
    fixture.detectChanges();
  });

  it('renders the copyright with the current year', () => {
    const copy: HTMLElement = fixture.nativeElement.querySelector('.footer-copy');
    expect(copy.textContent).toContain(`© ${new Date().getFullYear()} Manfredi Piraino`);
  });

  it('renders legal and social links as text, opening only external ones in a new tab', () => {
    const links: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('.footer-group a'));
    expect(links.map(a => a.textContent?.trim())).toEqual(['Privacy policy', 'Terms of use', 'GitHub', 'Email']);
    expect(links[2].target).toBe('_blank');
    expect(links[3].target).toBe('');
  });

  it('shares the closing band with Contacts', () => {
    expect(fixture.nativeElement.classList).toContain('band');
  });
});

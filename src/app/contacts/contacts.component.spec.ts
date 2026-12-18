import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContactsComponent } from './contacts.component';
import { ContactsSection } from '../models/descriptor.model';

describe('ContactsComponent', () => {
  let fixture: ComponentFixture<ContactsComponent>;

  const section: ContactsSection = {
    id: 'contacts',
    type: 'CONTACTS',
    style: 'SECTION',
    mail: 'someone@example.com',
    primaryTitleText: 'Contact',
    secondaryTitleText: 'Open to new roles and collaborations.',
    writeLabel: 'Write to me', copyLabel: 'Copy address', copiedLabel: 'Copied', copiedStatus: 'Address copied',
    channels: [
      { label: 'GitHub', icon: 'github', text: 'github.com/someone', href: 'https://github.com/someone' },
      { label: 'CV', icon: 'file', text: 'Download the PDF', href: 'assets/cv.pdf', download: true }
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ContactsComponent);
    fixture.componentRef.setInput('subDescriptor', section);
    fixture.detectChanges();
  });

  it('renders the email as a mailto link without an icon', () => {
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.contacts-email');
    expect(link.getAttribute('href')).toBe('mailto:someone@example.com');
    expect(link.textContent?.trim()).toBe('someone@example.com');
    expect(link.querySelector('app-icon')).toBeNull();
  });

  it('lists the other channels: profiles in a new tab, the CV as a download', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(Array.from(el.querySelectorAll('.channel dt')).map((n) => n.textContent!.trim())).toEqual(['GitHub', 'CV']);
    const [profile, cv] = Array.from(el.querySelectorAll<HTMLAnchorElement>('.channel a'));
    expect(profile.getAttribute('target')).toBe('_blank');
    expect(profile.getAttribute('rel')).toBe('noopener noreferrer');
    expect(cv.hasAttribute('download')).toBeTrue();
    expect(cv.getAttribute('target')).toBeNull();
  });
});

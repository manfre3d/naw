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

  it('sits on the closing band', () => {
    expect(fixture.nativeElement.classList).toContain('band');
  });
});

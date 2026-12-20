import { ComponentFixture, TestBed, fakeAsync, flushMicrotasks, tick } from '@angular/core/testing';

import { ContactsComponent } from './contacts.component';
import { ContactsSection } from '../models/descriptor.model';

describe('ContactsComponent', () => {
  let fixture: ComponentFixture<ContactsComponent>;
  let el: HTMLElement;

  const section: ContactsSection = {
    id: 'contacts',
    type: 'CONTACTS',
    style: 'SECTION',
    mail: 'someone@example.com',
    primaryTitleText: 'Contact',
    secondaryTitleText: 'Open to new roles and collaborations.',
    writeLabel: 'Write to me', copyLabel: 'Copy address', copiedLabel: 'Copied', copiedStatus: 'Address copied',
    channels: [
      { label: 'LinkedIn', icon: 'linkedin', text: 'linkedin.com/in/some-one', href: 'https://www.linkedin.com/in/some-one' },
      { label: 'CV', icon: 'file', text: 'Download the PDF', href: 'assets/cv.pdf', download: true }
    ],
  };

  const text = (n: Element) => n.textContent!.replace(/\s+/g, ' ').trim();
  const button = () => el.querySelector<HTMLButtonElement>('.mail-copy')!;
  const status = () => text(el.querySelector('[role="status"]')!);
  const iconOf = (n: Element) => n.querySelector('app-icon')!.querySelector('path')!.getAttribute('d');
  const press = () => {
    button().click();
    flushMicrotasks();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ContactsComponent);
    fixture.componentRef.setInput('subDescriptor', section);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('says it in a balloon under the section title, then gives the email to write to', () => {
    expect(el.querySelector('h2')!.id).toBe('contacts-title');
    expect(text(el.querySelector('.balloon-line')!)).toBe('Open to new roles and collaborations.');
    const write = el.querySelector('.mail .btn-primary')!;
    expect(text(write)).toBe('Write to me');
    expect(write.getAttribute('href')).toBe('mailto:someone@example.com');
    const link = el.querySelector<HTMLAnchorElement>('.mail-address')!;
    expect(link.getAttribute('href')).toBe('mailto:someone@example.com');
    expect(text(link)).toBe('someone@example.com');
  });

  it('copies the address, says so for a while, then offers it again', fakeAsync(() => {
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    const idle = iconOf(button());
    expect(text(button())).toBe('Copy address');
    expect(status()).toBe('');

    press();
    expect(write).toHaveBeenCalledWith('someone@example.com');
    expect(text(button())).toBe('Copied');
    expect(iconOf(button())).not.toBe(idle);
    expect(status()).toBe('Address copied');

    tick(2000);
    fixture.detectChanges();
    expect(text(button())).toBe('Copy address');
    expect(iconOf(button())).toBe(idle);
    expect(status()).toBe('');
  }));

  it('selects the address instead when the clipboard refuses', fakeAsync(() => {
    spyOn(navigator.clipboard, 'writeText').and.rejectWith(new DOMException('denied', 'NotAllowedError'));
    getSelection()!.removeAllRanges();

    press();
    expect(text(button())).toBe('Copy address');
    expect(status()).toBe('');
    expect(getSelection()!.toString()).toBe('someone@example.com');
  }));

  it('links each channel by its whole row: profiles in a new tab, the CV as a download', () => {
    const [profile, cv] = Array.from(el.querySelectorAll<HTMLAnchorElement>('a.channel'));
    expect(text(profile.querySelector('.channel-label')!)).toBe('LinkedIn');
    expect(profile.getAttribute('target')).toBe('_blank');
    expect(profile.getAttribute('rel')).toBe('noopener noreferrer');
    expect(cv.hasAttribute('download')).toBeTrue();
    expect(cv.getAttribute('target')).toBeNull();
    expect(profile.querySelector('img')!.getAttribute('src')).toBe('assets/brand/linkedin.png');
    expect(profile.querySelector('app-icon')).toBeNull();
    expect(cv.querySelectorAll('app-icon').length).toBe(1);
  });

  it('lets a profile address wrap after its last slash only', () => {
    const [profile, cv] = Array.from(el.querySelectorAll('.channel-text'));
    const wbr = profile.querySelector('wbr')!;
    expect(wbr.previousSibling!.textContent).toBe('linkedin.com/in/');
    expect(wbr.nextSibling!.textContent).toBe('some-one');
    expect(text(cv)).toBe('Download the PDF');
  });
});

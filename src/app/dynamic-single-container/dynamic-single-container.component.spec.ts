import { TestBed } from '@angular/core/testing';

import { DynamicSingleContainerComponent } from './dynamic-single-container.component';

describe('DynamicSingleContainerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DynamicSingleContainerComponent] }).compileComponents();
  });

  it('renders the component for the section type, named by its heading', () => {
    const fixture = TestBed.createComponent(DynamicSingleContainerComponent);
    fixture.componentRef.setInput('section', {
      id: 'contacts', type: 'CONTACTS', style: 'SECTION', mail: 'a@b.c', primaryTitleText: 'Contact', secondaryTitleText: 'Hi',
      writeLabel: 'Write', copyLabel: 'Copy', copiedLabel: 'Copied', copiedStatus: 'Copied it', channels: []
    });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const section = el.querySelector('section')!;
    expect(section.getAttribute('aria-labelledby')).toBe('contacts-title');
    expect(section.querySelector('#contacts-title')!.textContent!.trim()).toBe('Contact');
    expect(el.querySelector('app-contacts')).toBeTruthy();
  });
});

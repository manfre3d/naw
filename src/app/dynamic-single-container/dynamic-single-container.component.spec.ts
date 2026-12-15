import { TestBed } from '@angular/core/testing';

import { DynamicSingleContainerComponent } from './dynamic-single-container.component';

describe('DynamicSingleContainerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DynamicSingleContainerComponent] }).compileComponents();
  });

  it('renders the component for the section type, labelled by it', () => {
    const fixture = TestBed.createComponent(DynamicSingleContainerComponent);
    fixture.componentRef.setInput('section', { id: 'contacts', type: 'CONTACTS', style: 'SECTION', mail: 'a@b.c', primaryTitleText: 'Contact', secondaryTitleText: 'Hi', channels: [] });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('section')?.getAttribute('aria-label')).toBe('Contacts');
    expect(el.querySelector('app-contacts')).toBeTruthy();
  });
});

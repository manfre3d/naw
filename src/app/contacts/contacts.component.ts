import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { ContactsSection } from '../models/descriptor.model';

@Component({
  selector: 'app-contacts',
  standalone: true,
  templateUrl: './contacts.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'band' },
  styleUrl: './contacts.component.scss'
})
export class ContactsComponent {
  subDescriptor = input.required<ContactsSection>();
}

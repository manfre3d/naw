import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { FooterSection } from '../models/descriptor.model';

export interface FooterLink { label: string; href: string; }

// One small line: copyright and the legal pages. The stage shows it under the
// Contacts topic, whose ways to reach me are its own; wide and tall screens
// keep it at the foot of the left column, where it also lists the profiles
// and the email (links, shown there only).
@Component({
  selector: 'app-footer',
  standalone: true,
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  subDescriptor = input.required<FooterSection>();
  links = input<FooterLink[]>([]);
  readonly year = new Date().getFullYear();
}

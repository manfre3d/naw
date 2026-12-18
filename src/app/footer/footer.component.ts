import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { FooterSection } from '../models/descriptor.model';

// One small line: copyright and the legal pages. The stage shows it under the
// Contacts topic; the ways to reach me are that topic's own.
@Component({
  selector: 'app-footer',
  standalone: true,
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  subDescriptor = input.required<FooterSection>();
  readonly year = new Date().getFullYear();
}

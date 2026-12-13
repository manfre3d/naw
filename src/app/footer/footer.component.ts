import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { FooterSection } from '../models/descriptor.model';

@Component({
  selector: 'app-footer',
  standalone: true,
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'band' },
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  subDescriptor = input.required<FooterSection>();
  readonly year = new Date().getFullYear();
}

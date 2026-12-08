import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { FooterSection } from '../models/descriptor.model';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './footer.component.scss'
})
export class FooterComponent {
  subDescriptor = input.required<FooterSection>();
  readonly year = new Date().getFullYear();
}

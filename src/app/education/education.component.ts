import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { EducationSection } from '../models/descriptor.model';
import { SectionTitleComponent } from '../section-title/section-title.component';

// The degrees, latest first, separated by ink rules.
@Component({
  selector: 'app-education',
  standalone: true,
  imports: [SectionTitleComponent],
  templateUrl: './education.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './education.component.scss'
})
export class EducationComponent {
  subDescriptor = input.required<EducationSection>();
}

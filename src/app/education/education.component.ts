import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { EducationSection } from '../models/descriptor.model';

// The degrees as a flight of steps, the subject sitting on the last one. Latest
// first in the page; on wide screens the steps rise from the first, on the left.
@Component({
  selector: 'app-education',
  standalone: true,
  templateUrl: './education.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './education.component.scss'
})
export class EducationComponent {
  subDescriptor = input.required<EducationSection>();
}

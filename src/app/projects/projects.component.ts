import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { ProjectsSection } from '../models/descriptor.model';
import { splitLead } from './split-lead';

@Component({
  selector: 'app-projects',
  standalone: true,
  templateUrl: './projects.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent {
  subDescriptor = input.required<ProjectsSection>();

  protected readonly projects = computed(() =>
    this.subDescriptor().elements.map((project) => ({ ...project, ...splitLead(project.description) }))
  );
}

import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { ProjectsSection } from '../models/descriptor.model';

@Component({
  selector: 'app-projects',
  standalone: true,
  templateUrl: './projects.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent {
  subDescriptor = input.required<ProjectsSection>();

  readonly groupedProjects = computed(() => {
    const { groups, elements } = this.subDescriptor();
    return groups
      .map((group) => ({ ...group, projects: elements.filter((p) => p.category === group.id) }))
      .filter((group) => group.projects.length);
  });
}

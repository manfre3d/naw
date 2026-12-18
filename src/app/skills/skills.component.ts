import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { DescriptorSection, ExperienceSection, ProjectsSection, SkillsSection } from '../models/descriptor.model';
import { SectionTitleComponent } from '../section-title/section-title.component';
import { slugify, stageHref } from '../stage/stage-nav.service';

// A client or a project: where skills were used.
interface Source {
  label: string;
  href: string;
  stack: string[];
}

// The core skills, each with where it was used: the clients whose stack
// (Experience) and the projects whose tags (Projects) name it, linked to
// them. Then every skill by area.
@Component({
  selector: 'app-skills',
  standalone: true,
  imports: [SectionTitleComponent],
  templateUrl: './skills.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './skills.component.scss'
})
export class SkillsComponent {
  subDescriptor = input.required<SkillsSection>();
  // The other sections of the page: Experience and Projects are read for evidence.
  related = input<DescriptorSection[]>([]);

  private readonly clients = computed<Source[]>(() => {
    const experience = this.related().find((s): s is ExperienceSection => s.type === 'EXPERIENCE');
    if (!experience) return [];
    return experience.elements.flatMap((employer) => employer.projects).map((p) => ({
      label: p.client,
      href: stageHref(experience.id, slugify(p.client)),
      stack: p.stack
    }));
  });

  private readonly projects = computed<Source[]>(() => {
    const projects = this.related().find((s): s is ProjectsSection => s.type === 'PROJECTS');
    if (!projects) return [];
    return projects.elements.map((p) => ({
      label: p.name,
      href: stageHref(projects.id, slugify(p.name)),
      stack: p.tags ?? []
    }));
  });

  protected readonly core = computed(() => {
    const { core, productionLabel, sideProjectsLabel } = this.subDescriptor();
    return core.map(({ name, uses }) => ({
      name,
      evidence: [
        { label: productionLabel, sources: this.using(this.clients(), uses) },
        { label: sideProjectsLabel, sources: this.using(this.projects(), uses) }
      ].filter((line) => line.sources.length)
    }));
  });

  private using(sources: Source[], skills: string[]): Source[] {
    return sources.filter((s) => skills.some((name) => s.stack.includes(name)));
  }
}

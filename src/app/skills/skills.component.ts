import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { DescriptorSection, ExperienceSection, ProjectsSection, SkillsSection } from '../models/descriptor.model';
import { slugify, stageHref } from '../stage/stage-nav.service';

interface Use {
  label: string;
  href: string;
}

// The core skills, each with where it was used: the clients whose stack names
// it, or else the projects tagged with it. Under them, every skill by area,
// split into those used in production (some client's stack) and the rest.
@Component({
  selector: 'app-skills',
  standalone: true,
  templateUrl: './skills.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './skills.component.scss'
})
export class SkillsComponent {
  subDescriptor = input.required<SkillsSection>();
  // The other sections of the page: Experience and Projects are read for evidence.
  related = input<DescriptorSection[]>([]);

  private readonly clients = computed(() => {
    const experience = this.related().find((s): s is ExperienceSection => s.type === 'EXPERIENCE');
    if (!experience) return [];
    return experience.elements.flatMap((employer) => employer.projects).map((p) => ({
      stack: p.stack,
      use: { label: p.client, href: stageHref(experience.id, slugify(p.client)) }
    }));
  });

  private readonly projects = computed(() => {
    const projects = this.related().find((s): s is ProjectsSection => s.type === 'PROJECTS');
    if (!projects) return [];
    return projects.elements.map((p) => ({
      stack: p.tags ?? [],
      use: { label: p.name, href: stageHref(projects.id, slugify(p.name)) }
    }));
  });

  private readonly inProduction = computed(() => new Set(this.clients().flatMap((c) => c.stack)));

  protected readonly core = computed(() => {
    const { core, productionAtLabel, sideProjectsLabel } = this.subDescriptor();
    const usedIn = (sources: { stack: string[]; use: Use }[], names: string[]) =>
      sources.filter((s) => names.some((n) => s.stack.includes(n))).map((s) => s.use);
    return core.map((skill) => {
      const work = usedIn(this.clients(), skill.uses);
      return work.length
        ? { name: skill.name, label: productionAtLabel, links: work }
        : { name: skill.name, label: sideProjectsLabel, links: usedIn(this.projects(), skill.uses) };
    });
  });

  protected readonly rows = computed(() => {
    const used = this.inProduction();
    return this.subDescriptor().areas.map((area) => ({
      name: area.name,
      production: area.skills.filter((s) => used.has(s)),
      side: area.skills.filter((s) => !used.has(s))
    }));
  });
}

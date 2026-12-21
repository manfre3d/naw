import { Component, ChangeDetectionStrategy, computed, inject, input, linkedSignal } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { CoreSkill, DescriptorSection, ExperienceSection, ProjectsSection, SkillsSection } from '../models/descriptor.model';
import { LanguageService } from '../services/language.service';
import { projectSlug, slugify, stageHref } from '../stage/stage-nav.service';

// A client or a project: where skills were used.
interface Work {
  label: string;
  href: string;
  img: string;
  width: number;
  height: number;
  stack: string[];
}

// Pick a technology and the work it was used in lights up: the clients whose stack
// (Experience) and the projects whose tags (Projects) name it, each linked to its
// page. The core skills are large; every other one is in the table by area, dashed
// and not a button when no work on the site names it.
@Component({
  selector: 'app-skills',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './skills.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './skills.component.scss'
})
export class SkillsComponent {
  subDescriptor = input.required<SkillsSection>();
  // The other sections of the page: Experience and Projects are read for evidence.
  related = input<DescriptorSection[]>([]);

  private readonly lang = inject(LanguageService);

  // A change of language starts again from the first: names differ.
  protected readonly picked = linkedSignal<CoreSkill>(() => this.subDescriptor().core[0]);

  private readonly clients = computed<Work[]>(() => {
    const experience = this.related().find((s): s is ExperienceSection => s.type === 'EXPERIENCE');
    if (!experience) return [];
    return experience.elements.flatMap((employer) => employer.projects).map((p) => ({
      label: p.shortName ?? p.client,
      href: this.lang.link(stageHref(experience.id, slugify(p.client))),
      img: p.art,
      width: 600,
      height: 600,
      stack: p.stack
    }));
  });

  private readonly projects = computed<Work[]>(() => {
    const projects = this.related().find((s): s is ProjectsSection => s.type === 'PROJECTS');
    if (!projects) return [];
    return projects.elements.map((p) => ({
      label: p.name,
      href: this.lang.link(stageHref(projects.id, projectSlug(p))),
      img: p.img,
      width: p.imgWidth,
      height: p.imgHeight,
      stack: p.tags ?? []
    }));
  });

  // Paid work and side projects, told apart.
  protected readonly groups = computed(() => {
    const { clientsLabel, projectsLabel } = this.subDescriptor();
    return [
      { label: clientsLabel, works: this.clients() },
      { label: projectsLabel, works: this.projects() }
    ]
      .filter((group) => group.works.length)
      .map((group) => ({ ...group, works: group.works.map((work) => ({ ...work, lit: uses(work, this.picked()) })) }));
  });

  protected readonly areas = computed(() => {
    const works = [...this.clients(), ...this.projects()];
    return this.subDescriptor().areas.map((area) => ({
      name: area.name,
      skills: area.skills.map((name) => {
        const skill: CoreSkill = { name, uses: [name] };
        return { ...skill, used: works.some((work) => uses(work, skill)) };
      })
    }));
  });

  protected readonly hasUnused = computed(() => this.areas().some((area) => area.skills.some((skill) => !skill.used)));

  // "3 clients in production and 2 side projects": which ones, the pictures say.
  protected readonly summary = computed(() => {
    const labels = this.subDescriptor().evidence;
    const clients = this.clients().filter((w) => uses(w, this.picked()));
    const projects = this.projects().filter((w) => uses(w, this.picked()));
    return [count(clients, labels.client, labels.clients), count(projects, labels.project, labels.projects)].filter(Boolean).join(` ${labels.and} `);
  });

  protected pick({ name, uses }: CoreSkill): void {
    this.picked.set({ name, uses });
  }
}

const uses = (work: Work, skill: CoreSkill) => skill.uses.some((name) => work.stack.includes(name));

const count = (works: Work[], one: string, many: string) =>
  works.length > 1 ? many.replace('{n}', String(works.length)) : works.length ? one : '';

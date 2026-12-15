import { Component, ChangeDetectionStrategy, computed, inject, input, signal } from '@angular/core';
import { DescriptorSection, ExperienceSection, ProjectsSection, SkillsSection } from '../models/descriptor.model';
import { LanguageService } from '../services/language.service';
import { slugify, stageHref } from '../stage/stage-nav.service';

// A client or a project: where skills were used.
interface Source {
  key: string;
  label: string;
  detail: string;
  href: string;
  stack: string[];
}

// What an item is linked to; `text` says it in words.
interface Links {
  skills: ReadonlySet<string>;
  sources: ReadonlySet<string>;
  text: string;
  href?: string;
}

const skillKey = (name: string) => `skill:${name}`;
const coreKey = (name: string) => `core:${name}`;

// Skills, clients and projects as linked lists: pointing at an item (or
// focusing it) dims whatever it is not linked to, a click keeps it so. The
// links come from the clients' stacks (Experience) and the projects' tags
// (Projects), by name.
//
// Every item carries its key in data-link; the body listens for all of them.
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

  private readonly lang = inject(LanguageService).currentLang;

  private readonly previewed = signal<string | null>(null);
  protected readonly pinned = signal<string | null>(null);

  protected readonly clients = computed<Source[]>(() => {
    const experience = this.related().find((s): s is ExperienceSection => s.type === 'EXPERIENCE');
    if (!experience) return [];
    return experience.elements.flatMap((employer) => employer.projects).map((p) => ({
      key: `client:${slugify(p.client)}`,
      label: p.client,
      detail: p.sector,
      href: stageHref(experience.id, slugify(p.client)),
      stack: p.stack
    }));
  });

  protected readonly projects = computed<Source[]>(() => {
    const projects = this.related().find((s): s is ProjectsSection => s.type === 'PROJECTS');
    if (!projects) return [];
    return projects.elements.map((p) => ({
      key: `project:${slugify(p.name)}`,
      label: p.name,
      detail: '',
      href: stageHref(projects.id, slugify(p.name)),
      stack: p.tags ?? []
    }));
  });

  protected readonly core = computed(() => {
    const { core, productionAtLabel, sideProjectsLabel } = this.subDescriptor();
    return core.map(({ name, uses }) => {
      const work = this.using(this.clients(), uses);
      return {
        name, uses, key: coreKey(name),
        label: work.length ? productionAtLabel : sideProjectsLabel,
        links: work.length ? work : this.using(this.projects(), uses)
      };
    });
  });

  // Skills used in production first.
  protected readonly areas = computed(() => {
    const used = new Set(this.clients().flatMap((c) => c.stack));
    return this.subDescriptor().areas.map((area) => ({
      name: area.name,
      skills: area.skills
        .map((name) => ({ name, key: skillKey(name), production: used.has(name) }))
        .sort((a, b) => Number(b.production) - Number(a.production))
    }));
  });

  private readonly links = computed(() => {
    const links = new Map<string, Links>();
    const skills = this.areas().flatMap((area) => area.skills);
    const sources = [...this.clients(), ...this.projects()];
    const add = (key: string, name: string, uses: string[]) => links.set(key, {
      skills: new Set(uses),
      sources: new Set(this.using(sources, uses).map((s) => s.key)),
      text: `${name}: ${this.where(uses)}.`
    });
    for (const skill of skills) add(skill.key, skill.name, [skill.name]);
    for (const skill of this.core()) add(skill.key, skill.name, skill.uses);
    for (const source of sources) {
      const used = skills.map((s) => s.name).filter((name) => source.stack.includes(name));
      links.set(source.key, {
        skills: new Set(used),
        sources: new Set([source.key]),
        text: `${source.label}: ${used.join(', ')}.`,
        href: source.href
      });
    }
    return links;
  });

  // A key the current language does not have links to nothing.
  protected readonly active = computed(() => this.links().get(this.previewed() ?? this.pinned() ?? ''));
  protected readonly pinnedLinks = computed(() => this.links().get(this.pinned() ?? ''));

  protected dimsSkills(names: string[]): boolean {
    const active = this.active();
    return !!active && !names.some((name) => active.skills.has(name));
  }

  protected dimsSource(key: string): boolean {
    const active = this.active();
    return !!active && !active.sources.has(key);
  }

  protected preview(event: Event): void {
    // Touch has no hover: a tap pins. Focus counts from the keyboard only: on a
    // tap it comes before the click, and a preview then could move the target.
    if ((event as PointerEvent).pointerType === 'touch') return;
    if (event.type === 'focusin' && !(event.target as Element).matches(':focus-visible')) return;
    this.previewed.set(this.keyAt(event));
  }

  protected endPreview(): void {
    this.previewed.set(null);
  }

  protected pick(event: Event): void {
    const button = (event.target as Element).closest('button[data-link]');
    if (!button) return;
    const key = button.getAttribute('data-link');
    this.previewed.set(null);
    this.pinned.update((current) => current === key ? null : key);
  }

  protected clear(): void {
    this.previewed.set(null);
    this.pinned.set(null);
  }

  private keyAt(event: Event): string | null {
    return (event.target as Element).closest('[data-link]')?.getAttribute('data-link') ?? null;
  }

  private using(sources: Source[], skills: string[]): Source[] {
    return sources.filter((s) => skills.some((name) => s.stack.includes(name)));
  }

  // "in production at A, B and C; in side projects D"
  private where(skills: string[]): string {
    const { productionAtLabel, sideProjectsLabel, elsewhereLabel } = this.subDescriptor();
    const list = new Intl.ListFormat(this.lang(), { type: 'conjunction' });
    const part = (label: string, sources: Source[]) => {
      const names = this.using(sources, skills).map((s) => s.label);
      return names.length ? [`${label.charAt(0).toLowerCase()}${label.slice(1)} ${list.format(names)}`] : [];
    };
    return [...part(productionAtLabel, this.clients()), ...part(sideProjectsLabel, this.projects())].join('; ')
      || elsewhereLabel;
  }
}

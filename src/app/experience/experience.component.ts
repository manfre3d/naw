import { Component, ChangeDetectionStrategy, ElementRef, afterRenderEffect, computed, inject, input, viewChild } from '@angular/core';
import { ExperienceElement, ExperienceProject, ExperienceSection } from '../models/descriptor.model';
import { StageNav, slugify, stageHref } from '../stage/stage-nav.service';

interface Engagement extends ExperienceProject {
  slug: string;
  href: string;
  employer: ExperienceElement;
}

interface Employer extends ExperienceElement {
  engagements: Engagement[];
}

interface Step {
  label: string;
  client: string;
  href: string;
}

// One client engagement at a time, latest first, addressed #experience/<client>.
// The career timeline is the navigation: wide, it stands in the figure's
// columns (.section-aside); stacked, the clients become a row of links.
@Component({
  selector: 'app-experience',
  standalone: true,
  imports: [],
  templateUrl: './experience.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './experience.component.scss'
})
export class ExperienceComponent {
  subDescriptor = input.required<ExperienceSection>();

  private readonly nav = inject(StageNav);
  private readonly bar = viewChild<ElementRef<HTMLElement>>('bar');

  employers = computed<Employer[]>(() => {
    const id = this.subDescriptor().id;
    return this.subDescriptor().elements.map((employer) => ({
      ...employer,
      engagements: employer.projects.map((project) => {
        const slug = slugify(project.client);
        return { ...project, slug, href: stageHref(id, slug), employer };
      }),
    }));
  });

  // Each engagement with its link to the next older one; the oldest leads
  // back to the latest.
  engagements = computed(() => {
    const { earlierLabel, latestLabel } = this.subDescriptor();
    const all = this.employers().flatMap((e) => e.engagements);
    return all.map((engagement, i) => {
      const last = i === all.length - 1;
      const target = all[last ? 0 : i + 1];
      const step: Step | null = all.length > 1
        ? { label: last ? latestLabel : earlierLabel, client: target.client, href: target.href }
        : null;
      return { ...engagement, step };
    });
  });

  active = computed(() => {
    const all = this.engagements();
    const item = this.nav.topic() === this.subDescriptor().id ? this.nav.item() : '';
    return all.some((e) => e.slug === item) ? item : (all[0]?.slug ?? '');
  });

  constructor() {
    // Stacked, the clients' row scrolls the active one to where the first sits.
    afterRenderEffect(() => {
      this.active();
      const bar = this.bar()?.nativeElement;
      const first = bar?.querySelector('a');
      const current = bar?.querySelector('[aria-current="page"]');
      if (!bar || !first || !current) return;
      bar.scrollLeft += current.getBoundingClientRect().left - first.getBoundingClientRect().left;
    });
  }

  // Find-in-page matched text in a hidden engagement. The stage's panel, an
  // ancestor, gets its beforematch after this one and sets #experience: go
  // to the client once that has run, or the client would be lost.
  reveal(slug: string): void {
    setTimeout(() => this.nav.go(this.subDescriptor().id, slug));
  }
}

import { Component, ChangeDetectionStrategy, ElementRef, afterRenderEffect, computed, inject, input, viewChild } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ProjectsSection } from '../models/descriptor.model';
import { SectionTitleComponent } from '../section-title/section-title.component';
import { StageNav, slugify, stageHref } from '../stage/stage-nav.service';
import { splitLead } from './split-lead';

// One project at a time, addressed as #projects/<slug>: a row of thumbnails
// picks it, its card shows it. Every project's card stays in the HTML; the
// inactive ones are hidden="until-found".
@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [IconComponent, SectionTitleComponent],
  templateUrl: './projects.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent {
  subDescriptor = input.required<ProjectsSection>();

  private readonly nav = inject(StageNav);
  private readonly thumbs = viewChild<ElementRef<HTMLElement>>('thumbs');
  protected readonly stageHref = stageHref;

  protected readonly projects = computed(() =>
    this.subDescriptor().elements.map((project) => ({
      ...project,
      ...splitLead(project.description),
      slug: slugify(project.name),
      summary: (project.tags ?? []).slice(0, 2).join(' · ')
    }))
  );

  protected readonly active = computed(() => {
    const slugs = this.projects().map((p) => p.slug);
    const item = this.nav.topic() === this.subDescriptor().id ? this.nav.item() : '';
    return slugs.includes(item) ? item : (slugs[0] ?? '');
  });

  constructor() {
    // Narrow, the thumbnails scroll sideways: keep the current one in view.
    afterRenderEffect(() => {
      this.active();
      const row = this.thumbs()?.nativeElement;
      const current = row?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!row || !current || row.scrollWidth <= row.clientWidth) return;
      const left = current.offsetLeft - row.offsetLeft;
      if (left < row.scrollLeft || left + current.offsetWidth > row.scrollLeft + row.clientWidth) {
        row.scrollLeft = left - (row.clientWidth - current.offsetWidth) / 2;
      }
    });
  }

  // Find-in-page matched text in a hidden project. Stopped here so the stage's
  // own handler on the enclosing panel does not readdress the bare topic.
  protected reveal(event: Event, slug: string): void {
    event.stopPropagation();
    this.nav.go(this.subDescriptor().id, slug);
  }
}

import { Component, ChangeDetectionStrategy, computed, effect, inject, input, untracked } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ProjectsSection } from '../models/descriptor.model';
import { LanguageService } from '../services/language.service';
import { DemoWarmup } from './demo-warmup.service';
import { StageNav, projectSlug, stageHref } from '../stage/stage-nav.service';

// A night page: the three projects in a row, and the picked one below it, its
// screenshot beside its story in three panels (the case, what it does, how it is
// built), addressed as #projects/<slug>. Every project stays in the HTML; the
// inactive ones are hidden="until-found".
@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './projects.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './projects.component.scss'
})
export class ProjectsComponent {
  subDescriptor = input.required<ProjectsSection>();

  private readonly nav = inject(StageNav);
  private readonly lang = inject(LanguageService);

  protected readonly projects = computed(() =>
    this.subDescriptor().elements.map((project) => {
      const slug = projectSlug(project);
      return { ...project, slug, href: this.lang.link(stageHref(this.subDescriptor().id, slug)) };
    })
  );

  protected readonly active = computed(() => {
    const slugs = this.projects().map((p) => p.slug);
    const item = this.nav.topic() === this.subDescriptor().id ? this.nav.item() : '';
    return slugs.includes(item) ? item : (slugs[0] ?? '');
  });

  constructor() {
    const warmup = inject(DemoWarmup);
    // Never while prerendering: the topic comes from the hash, which only the browser has.
    effect(() => {
      if (this.nav.topic() !== this.subDescriptor().id) return;
      const demos = this.projects().flatMap((p) => p.liveUrl ?? []);
      untracked(() => warmup.wake(demos));
    });
  }

  // Find-in-page matched text in a hidden project. Stopped here so the stage's
  // own handler on the enclosing panel does not readdress the bare topic.
  protected reveal(event: Event, slug: string): void {
    event.stopPropagation();
    this.nav.go(this.subDescriptor().id, slug);
  }
}

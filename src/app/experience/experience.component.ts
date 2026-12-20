import {
  Component, ChangeDetectionStrategy, ElementRef, afterRenderEffect, computed, inject, input, linkedSignal
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ExperienceElement, ExperienceProject, ExperienceSection } from '../models/descriptor.model';
import { SectionTitleComponent } from '../section-title/section-title.component';
import { StageNav, slugify, stageHref } from '../stage/stage-nav.service';

interface Engagement extends ExperienceProject {
  slug: string;
  employer: ExperienceElement;
}

// One client at a time, latest first, addressed #experience/<client>: an
// accordion. Opening a client rewrites the address in place, adding no history
// entry.
@Component({
  selector: 'app-experience',
  standalone: true,
  imports: [IconComponent, SectionTitleComponent],
  templateUrl: './experience.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './experience.component.scss'
})
export class ExperienceComponent {
  subDescriptor = input.required<ExperienceSection>();

  private readonly nav = inject(StageNav);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly engagements = computed<Engagement[]>(() =>
    this.subDescriptor().elements.flatMap((employer) =>
      employer.projects.map((project) => ({ ...project, slug: slugify(project.client), employer }))
    )
  );

  // The client the address names, if any.
  private readonly addressed = computed(() => {
    const item = this.nav.topic() === this.subDescriptor().id ? this.nav.item() : '';
    return this.engagements().some((e) => e.slug === item) ? item : '';
  });

  protected readonly active = computed(() => this.addressed() || (this.engagements()[0]?.slug ?? ''));

  // The open client folded away. Opening another unfolds it.
  protected readonly folded = linkedSignal({ source: this.active, computation: () => false });

  constructor() {
    // A client opened by a link may be below the screen, and one opened by its
    // toggle moves up when the client above it closes: bring it into view.
    afterRenderEffect(() => {
      const slug = this.addressed();
      if (slug) this.host.nativeElement.querySelector(`#client-${slug}`)?.parentElement?.scrollIntoView({ block: 'nearest' });
    });
  }

  protected toggle(slug: string): void {
    if (slug === this.active()) {
      this.folded.update((folded) => !folded);
      return;
    }
    const href = stageHref(this.subDescriptor().id, slug);
    this.nav.setFromHash(href);
    history.replaceState(history.state, '', href);
  }

  // Find-in-page matched text in a hidden client. Stopped here so the stage's
  // own handler on the enclosing panel does not readdress the bare topic.
  protected reveal(event: Event, slug: string): void {
    event.stopPropagation();
    this.nav.go(this.subDescriptor().id, slug);
  }
}

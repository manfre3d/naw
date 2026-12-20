import {
  Component, ChangeDetectionStrategy, ElementRef, afterRenderEffect, computed, inject, input
} from '@angular/core';
import { ExperienceElement, ExperienceProject, ExperienceSection } from '../models/descriptor.model';
import { PageTurn } from '../stage/page-turn.service';
import { StageNav, slugify, stageHref } from '../stage/stage-nav.service';

interface Engagement extends ExperienceProject {
  slug: string;
}

// An employer with the clients served there.
interface Job extends ExperienceElement {
  clients: Engagement[];
}

// A strip of panels, one per client, latest first, under a band per employer with the
// dates: all in sight, one of them open,
// addressed #experience/<client>. Opening a client rewrites the address in place,
// adding no history entry.
@Component({
  selector: 'app-experience',
  standalone: true,
  templateUrl: './experience.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './experience.component.scss'
})
export class ExperienceComponent {
  subDescriptor = input.required<ExperienceSection>();

  private readonly nav = inject(StageNav);
  private readonly turn = inject(PageTurn);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly employers = computed<Job[]>(() =>
    this.subDescriptor().elements.map((employer) => ({
      ...employer,
      clients: employer.projects.map((project) => ({ ...project, slug: slugify(project.client) }))
    }))
  );

  private readonly engagements = computed(() => this.employers().flatMap((job) => job.clients));

  // The client the address names, if any.
  private readonly addressed = computed(() => {
    const item = this.nav.topic() === this.subDescriptor().id ? this.nav.item() : '';
    return this.engagements().some((e) => e.slug === item) ? item : '';
  });

  protected readonly active = computed(() => this.addressed() || (this.engagements()[0]?.slug ?? ''));

  protected readonly jobs = computed(() =>
    this.employers().map((job) => ({ ...job, hasOpen: job.clients.some((e) => e.slug === this.active()) }))
  );

  constructor() {
    // Where the panels are in a column, a client opened by a link may be below it, and one opened
    // by its button moves up when the client above it closes: bring it into view.
    afterRenderEffect(() => {
      const slug = this.addressed();
      const strip = this.host.nativeElement.querySelector('.strip');
      if (!slug || !strip || getComputedStyle(strip).flexDirection !== 'column') return;
      strip.querySelector(`#client-${slug}`)?.parentElement?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
  }

  protected open(slug: string): void {
    if (slug === this.active()) return;
    const href = stageHref(this.subDescriptor().id, slug);
    this.turn.run('client', () => this.nav.setFromHash(href));
    // The query string stays: an address without it is another page to Back.
    history.replaceState(history.state, '', location.pathname + location.search + href);
  }

  // Find-in-page matched text in a hidden client. Stopped here so the stage's
  // own handler on the enclosing panel does not readdress the bare topic.
  protected reveal(event: Event, slug: string): void {
    event.stopPropagation();
    this.nav.go(this.subDescriptor().id, slug);
  }
}

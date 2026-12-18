import {
  Component, ChangeDetectionStrategy, ElementRef, Injector, afterNextRender, computed, inject, input, linkedSignal
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ExperienceElement, ExperienceProject, ExperienceSection } from '../models/descriptor.model';
import { SectionTitleComponent } from '../section-title/section-title.component';
import { StageNav, slugify, stageHref } from '../stage/stage-nav.service';

interface Engagement extends ExperienceProject {
  slug: string;
  href: string;
  employer: ExperienceElement;
}

interface Employer extends ExperienceElement {
  engagements: Engagement[];
}

// One client at a time, latest first, addressed #experience/<client>.
// Wide: the clients, grouped by employer, are links beside the card of the
// one shown. Narrow: one card of clients that open like an accordion; opening
// one rewrites the address in place, so it does not move the page.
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
  private readonly injector = inject(Injector);

  protected readonly employers = computed<Employer[]>(() => {
    const id = this.subDescriptor().id;
    return this.subDescriptor().elements.map((employer) => ({
      ...employer,
      engagements: employer.projects.map((project) => {
        const slug = slugify(project.client);
        return { ...project, slug, href: stageHref(id, slug), employer };
      }),
    }));
  });

  protected readonly engagements = computed(() => this.employers().flatMap((e) => e.engagements));

  protected readonly active = computed(() => {
    const all = this.engagements();
    const item = this.nav.topic() === this.subDescriptor().id ? this.nav.item() : '';
    return all.some((e) => e.slug === item) ? item : (all[0]?.slug ?? '');
  });

  // Narrow only: the open client folded away. Opening another unfolds it.
  protected readonly folded = linkedSignal({ source: this.active, computation: () => false });

  protected toggle(slug: string): void {
    if (slug === this.active()) {
      this.folded.update((folded) => !folded);
      return;
    }
    const href = stageHref(this.subDescriptor().id, slug);
    this.nav.setFromHash(href);
    history.replaceState(history.state, '', href);
    // The client above may have closed: keep the one just opened in view.
    afterNextRender(() => {
      this.host.nativeElement.querySelector(`#client-toggle-${slug}`)?.scrollIntoView({ block: 'nearest' });
    }, { injector: this.injector });
  }

  // Find-in-page matched text in a hidden client. Stopped here so the stage's
  // own handler on the enclosing panel does not readdress the bare topic.
  protected reveal(event: Event, slug: string): void {
    event.stopPropagation();
    this.nav.go(this.subDescriptor().id, slug);
  }
}

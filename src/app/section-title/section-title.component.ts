import { Component, ChangeDetectionStrategy, input } from '@angular/core';

// A topic's title and the one-line lead under it. The heading takes focus when
// its topic opens, so it is focusable by script only.
@Component({
  selector: 'app-section-title',
  standalone: true,
  template: `
    <h2 class="section-title" [id]="headingId()" tabindex="-1">{{ text() }}</h2>
    @if (lead()) {
      <p class="section-lead">{{ lead() }}</p>
    }
  `,
  styles: `
    :host { display: block; }

    .section-lead {
      margin: var(--space-2) 0 0;
      font-size: var(--text-base);
      line-height: 1.5;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionTitleComponent {
  text = input.required<string>();
  lead = input<string>();
  // Id of the h2, for aria-labelledby and for moving focus to the topic.
  headingId = input.required<string>();
}

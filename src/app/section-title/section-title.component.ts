import { Component, ChangeDetectionStrategy, input } from '@angular/core';

// A topic's title with the gold ribbon beside it (the scene's light trail,
// drawn once on entrance) and the one-line lead under it. The heading takes
// focus when its topic opens, so it is focusable by script only.
@Component({
  selector: 'app-section-title',
  standalone: true,
  template: `
    <div class="section-head">
      <h2 class="section-title" [id]="headingId()" tabindex="-1">{{ text() }}</h2>
      <svg class="ribbon" viewBox="0 0 220 44" aria-hidden="true" focusable="false">
        <path pathLength="1" d="M2 41 C 64 41, 128 33, 218 4" />
        <path pathLength="1" d="M22 43 C 86 42, 146 30, 204 17" />
      </svg>
    </div>
    @if (lead()) {
      <p class="section-lead">{{ lead() }}</p>
    }
  `,
  styles: `
    :host { display: block; }

    .section-head {
      display: flex;
      align-items: flex-end;
      gap: var(--space-4);
    }

    .ribbon {
      flex: none;
      width: 220px;
      height: 44px;
      margin-bottom: 6px;
      overflow: visible;
      fill: none;
      stroke-linecap: round;
      filter: drop-shadow(0 0 4px var(--color-gold-glow));

      path { stroke-dasharray: 1; stroke-dashoffset: 0; }
      path:first-child { stroke: var(--color-gold); stroke-width: 1.6; }
      path:last-child { stroke: var(--color-accent); stroke-width: 1; opacity: 0.65; }

      @media (prefers-reduced-motion: no-preference) {
        path { animation: ribbon-draw 0.9s cubic-bezier(0.3, 0.6, 0.2, 1) 0.18s both; }
        path:last-child { animation-delay: 0.3s; }
      }

      @media (max-width: 860px) {
        width: 120px;
        height: 32px;
      }
    }

    .section-lead {
      margin: var(--space-2) 0 0;
      color: var(--color-muted);
      font-size: var(--text-base);
      line-height: 1.5;
    }

    @keyframes ribbon-draw { from { stroke-dashoffset: 1; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionTitleComponent {
  text = input.required<string>();
  lead = input<string>();
  // Id of the h2, for aria-labelledby and for moving focus to the topic.
  headingId = input.required<string>();
}

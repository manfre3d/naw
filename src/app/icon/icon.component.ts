import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { ICONS, IconName } from './icons';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg [attr.viewBox]="icon().viewBox" focusable="false" [class.is-stroke]="isStroke()">
      <path [attr.d]="icon().path" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      vertical-align: -0.125em;
    }
    svg {
      height: 1em;
      width: auto;
      fill: currentColor;
      overflow: visible;
    }
    svg.is-stroke {
      width: 1em;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  host: { 'aria-hidden': 'true' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  name = input.required<IconName>();

  protected icon = computed(() => ICONS[this.name()]);
  protected isStroke = computed(() => 'stroke' in this.icon());
}

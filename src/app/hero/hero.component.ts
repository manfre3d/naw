import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { HeroSection } from '../models/descriptor.model';
import { IconComponent } from '../icon/icon.component';

// The Profile topic of the stage: intro and name. The figure beside it is the
// stage's (StageFigureComponent), shared by every topic.
@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './hero.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hero.component.scss'
})
export class HeroComponent {
  subDescriptor = input.required<HeroSection>();

  // The surname is set apart at display size; the h1 still reads as the full name.
  name = computed(() => {
    const full = this.subDescriptor().primaryHeaderText.trim();
    const cut = full.lastIndexOf(' ');
    return cut < 0 ? { first: '', last: full } : { first: full.slice(0, cut), last: full.slice(cut + 1) };
  });
}

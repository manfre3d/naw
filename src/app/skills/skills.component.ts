import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { SkillsSection } from '../models/descriptor.model';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-skills',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './skills.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './skills.component.scss'
})
export class SkillsComponent {
  subDescriptor = input.required<SkillsSection>();

  protected readonly categoryRows = computed(() =>
    this.subDescriptor().categories.map(category => ({
      name: category.name,
      skills: category.skills.map(skill => skill.name).join(', ')
    }))
  );
}

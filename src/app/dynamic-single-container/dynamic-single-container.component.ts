import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { HeroComponent } from '../hero/hero.component';
import { ContactsComponent } from '../contacts/contacts.component';
import { ProjectsComponent } from '../projects/projects.component';
import { SkillsComponent } from '../skills/skills.component';
import { ExperienceComponent } from '../experience/experience.component';
import { EducationComponent } from '../education/education.component';
import {
  DescriptorSection, HeroSection, SkillsSection,
  ExperienceSection, EducationSection, ProjectsSection, ContactsSection
} from '../models/descriptor.model';

// One topic of the stage: renders the section component for its type. The
// header and the footer are the stage's own, not topics.
@Component({
  selector: 'app-dynamic-single-container',
  standalone: true,
  imports: [
    HeroComponent,
    ContactsComponent,
    ProjectsComponent,
    SkillsComponent,
    ExperienceComponent,
    EducationComponent,
  ],
  templateUrl: './dynamic-single-container.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './dynamic-single-container.component.scss',
})
export class DynamicSingleContainerComponent {
  section = input.required<DescriptorSection>();
  // Every topic of the page: a section may read another's data (Skills reads
  // the clients' stacks and the projects' tags).
  related = input<DescriptorSection[]>([]);

  sectionLabel = computed(() => {
    const t = this.section().type;
    return t.charAt(0) + t.slice(1).toLowerCase();
  });

  asHero(s: DescriptorSection) { return s as HeroSection; }
  asSkills(s: DescriptorSection) { return s as SkillsSection; }
  asExperience(s: DescriptorSection) { return s as ExperienceSection; }
  asEducation(s: DescriptorSection) { return s as EducationSection; }
  asProjects(s: DescriptorSection) { return s as ProjectsSection; }
  asContacts(s: DescriptorSection) { return s as ContactsSection; }
}

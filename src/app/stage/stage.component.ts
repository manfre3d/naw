import { Component, ChangeDetectionStrategy, DestroyRef, afterNextRender, computed, inject, input } from '@angular/core';
import { DynamicSingleContainerComponent } from '../dynamic-single-container/dynamic-single-container.component';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { StageFigureComponent } from '../stage-figure/stage-figure.component';
import { LanguageService } from '../services/language.service';
import { StageNav } from './stage-nav.service';
import { DescriptorSection, FooterSection, HeaderSection, HeroSection } from '../models/descriptor.model';

export interface Topic { id: string; label: string; }

// The whole home page on one band: the topics (the header's nav list) in a
// column on the left, the active topic's section in the middle, the figure on
// the right. Every section stays in the prerendered HTML; the inactive ones
// are hidden="until-found", so find-in-page still reaches them. Each topic has
// its own address (#id): the hash is the state, so links, Back and deep links
// all work. A topic that shows one item at a time (Projects, Experience) adds
// the item to the address (#projects/py-tts) and puts its own picture in the
// figure's place: the figure steps aside.
@Component({
  selector: 'app-stage',
  standalone: true,
  imports: [DynamicSingleContainerComponent, FooterComponent, HeaderComponent, StageFigureComponent],
  templateUrl: './stage.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './stage.component.scss',
  providers: [StageNav],
})
export class StageComponent {
  sections = input.required<DescriptorSection[]>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly lang = inject(LanguageService);
  private readonly nav = inject(StageNav);

  railLabel = computed(() => (this.lang.currentLang() === 'it' ? 'Sezioni' : 'Sections'));

  header = computed(() => this.sections().find((s): s is HeaderSection => s.type === 'HEADER'));
  footer = computed(() => this.sections().find((s): s is FooterSection => s.type === 'FOOTER'));
  hero = computed(() => this.sections().find((s): s is HeroSection => s.type === 'HERO'));
  panels = computed(() => this.sections().filter((s) => s.type !== 'HEADER' && s.type !== 'FOOTER'));

  topics = computed<Topic[]>(() => {
    const ids = new Set(this.panels().map((s) => s.id));
    return (this.header()?.nav.navigationList ?? [])
      .map((item) => ({ id: item.link.replace('#', ''), label: item.description }))
      .filter((t) => ids.has(t.id));
  });

  // Prerendered on the first topic; the hash takes over once in the browser.
  active = computed(() => {
    const ids = this.panels().map((s) => s.id);
    return ids.includes(this.nav.topic()) ? this.nav.topic() : (ids[0] ?? '');
  });

  isProfile = computed(() => this.active() === this.hero()?.id);

  // These topics show their own picture in the figure's column.
  figureAway = computed(() => {
    const type = this.panels().find((s) => s.id === this.active())?.type;
    return type === 'PROJECTS' || type === 'EXPERIENCE' || type === 'SKILLS';
  });

  constructor() {
    afterNextRender(() => {
      const fromHash = () => {
        this.nav.setFromHash(location.hash);
        // A new topic or item starts at its top, not where the last one was scrolled to.
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
      if (location.hash) fromHash();
      window.addEventListener('hashchange', fromHash);
      this.destroyRef.onDestroy(() => window.removeEventListener('hashchange', fromHash));
    });
  }

  // Find-in-page matched text in a hidden topic: open it, through the hash.
  reveal(id: string): void {
    // A find-in-page match inside an item fires beforematch on the item first;
    // keep the item address it set instead of falling back to the bare topic.
    if (this.nav.topic() !== id) this.nav.go(id);
  }
}

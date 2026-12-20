import { Component, ChangeDetectionStrategy, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, input } from '@angular/core';
import { DynamicSingleContainerComponent } from '../dynamic-single-container/dynamic-single-container.component';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { SceneComponent } from '../scene/scene.component';
import { IconName } from '../icon/icons';
import { LanguageService } from '../services/language.service';
import type { SceneView } from '../scene/scene-state.service';
import { StageNav } from './stage-nav.service';
import { Tab, TabBarComponent } from './tab-bar/tab-bar.component';
import { ContactsSection, DescriptorSection, FooterSection, HeaderSection, HeroSection } from '../models/descriptor.model';
import type { FooterLink } from '../footer/footer.component';

export interface Topic { id: string; label: string; }

const TAB_ICONS: Partial<Record<DescriptorSection['type'], IconName>> = {
  HERO: 'user',
  PROJECTS: 'window',
  EXPERIENCE: 'briefcase',
  SKILLS: 'code',
  EDUCATION: 'file',
  CONTACTS: 'mail',
};

// The whole home page on one screen: the scene behind everything, the top bar,
// and the open topic over the scene (Profile takes the whole screen, the other
// topics a column on the left). Every section stays in the prerendered HTML;
// the inactive ones are hidden="until-found", so find-in-page still reaches
// them. The hash is the state (#topic, #topic/item): links, Back and deep
// links all work. Compact screens swap the top nav for a bottom tab bar, where
// one tab can hold two topics (mergeOnCompact) with a segment between them.
@Component({
  selector: 'app-stage',
  standalone: true,
  imports: [DynamicSingleContainerComponent, FooterComponent, HeaderComponent, SceneComponent, TabBarComponent],
  templateUrl: './stage.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './stage.component.scss',
  providers: [StageNav],
})
export class StageComponent {
  sections = input.required<DescriptorSection[]>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly lang = inject(LanguageService);
  private readonly nav = inject(StageNav);
  // A find-in-page match opens its topic without taking focus from the match.
  private revealing = false;

  navLabel = computed(() => (this.lang.currentLang() === 'it' ? 'Sezioni' : 'Sections'));

  header = computed(() => this.sections().find((s): s is HeaderSection => s.type === 'HEADER'));
  footer = computed(() => this.sections().find((s): s is FooterSection => s.type === 'FOOTER'));
  hero = computed(() => this.sections().find((s): s is HeroSection => s.type === 'HERO'));
  private contacts = computed(() => this.sections().find((s): s is ContactsSection => s.type === 'CONTACTS'));
  panels = computed(() => this.sections().filter((s) => s.type !== 'HEADER' && s.type !== 'FOOTER'));

  topics = computed<Topic[]>(() => {
    const ids = new Set(this.panels().map((s) => s.id));
    return (this.header()?.nav.navigationList ?? [])
      .map((item) => ({ id: item.link.replace('#', ''), label: item.description }))
      .filter((t) => ids.has(t.id));
  });

  // The left column's footer repeats the ways to reach me from Contacts (the
  // profiles and the email, not the CV download).
  profileLinks = computed<FooterLink[]>(() => {
    const c = this.contacts();
    if (!c) return [];
    return [
      ...c.channels.filter((ch) => !ch.download).map((ch) => ({ label: ch.label, href: ch.href })),
      { label: 'Email', href: `mailto:${c.mail}` },
    ];
  });

  // Prerendered on the first topic; the hash takes over once in the browser.
  active = computed(() => {
    const ids = this.panels().map((s) => s.id);
    return ids.includes(this.nav.topic()) ? this.nav.topic() : (ids[0] ?? '');
  });

  private activeType = computed(() => this.panels().find((s) => s.id === this.active())?.type);
  isProfile = computed(() => this.activeType() === 'HERO');
  view = computed(() => (this.activeType()?.toLowerCase().replace('hero', 'home') ?? 'home') as SceneView);
  isContacts = computed(() => this.activeType() === 'CONTACTS');

  // Both merged topics must be on the stage, or each keeps its own tab.
  private merge = computed(() => {
    const m = this.header()?.nav.mergeOnCompact;
    const ids = this.topics().map((t) => t.id);
    return m && ids.includes(m.from) && ids.includes(m.into) ? m : undefined;
  });

  tabs = computed<Tab[]>(() => {
    const m = this.merge();
    const active = this.active();
    return this.topics()
      .filter((t) => t.id !== m?.from)
      .map((t) => ({
        ...t,
        icon: TAB_ICONS[this.panels().find((s) => s.id === t.id)!.type] ?? 'file',
        current: t.id === active || (t.id === m?.into && active === m.from),
      }));
  });

  // Compact only (CSS): the switch between the two topics of a merged tab.
  segment = computed(() => {
    const m = this.merge();
    if (!m || (this.active() !== m.into && this.active() !== m.from)) return undefined;
    const pick = (id: string) => this.topics().find((t) => t.id === id)!;
    return { label: m.label, topics: [pick(m.into), pick(m.from)] };
  });

  constructor() {
    afterNextRender(() => {
      const fromHash = () => {
        const before = this.active();
        this.nav.setFromHash(location.hash);
        // A new topic or item starts at its top, not where the last one was scrolled to.
        window.scrollTo({ top: 0, behavior: 'instant' });
        if (this.active() !== before && !this.revealing) this.focusHeading();
        this.revealing = false;
      };
      if (location.hash) {
        this.nav.setFromHash(location.hash);
        // The browser has scrolled to the topic's panel: the topic opens at the top.
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      window.addEventListener('hashchange', fromHash);
      this.destroyRef.onDestroy(() => window.removeEventListener('hashchange', fromHash));
    });
  }

  // beforematch on a hidden topic: either a link to it (the hash already
  // names it; hashchange follows) or find-in-page (open it, through the hash).
  reveal(id: string): void {
    if (location.hash === `#${id}`) return;
    this.revealing = true;
    // A find-in-page match inside an item fires beforematch on the item first;
    // keep the item address it set instead of falling back to the bare topic.
    if (this.nav.topic() !== id) this.nav.go(id);
  }

  // The user switched topic: take them to its heading, as a new page would.
  private focusHeading(): void {
    afterNextRender({
      write: () => {
        this.host.nativeElement
          .querySelector<HTMLElement>(`[id="${this.active()}-title"]`)
          ?.focus({ preventScroll: true });
      },
    }, { injector: this.injector });
  }
}

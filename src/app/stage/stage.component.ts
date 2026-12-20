import { Component, ChangeDetectionStrategy, DOCUMENT, DestroyRef, ElementRef, Injector, afterNextRender, computed, effect, inject, input, signal } from '@angular/core';
import { DynamicSingleContainerComponent } from '../dynamic-single-container/dynamic-single-container.component';
import { FooterComponent } from '../footer/footer.component';
import { HeaderComponent } from '../header/header.component';
import { SceneComponent } from '../scene/scene.component';
import { IconName } from '../icon/icons';
import { LanguageService } from '../services/language.service';
import { SceneState, type SceneView } from '../scene/scene-state.service';
import { PageTurn, Turn } from './page-turn.service';
import { StageNav, parseHash, slugify } from './stage-nav.service';
import { isPlainClick } from './plain-click';
import { Tab, TabBarComponent } from './tab-bar/tab-bar.component';
import { DescriptorSection, FooterSection, HeaderSection, HeroSection, ProjectsSection } from '../models/descriptor.model';

export interface Topic { id: string; label: string; }

const TAB_ICONS: Partial<Record<DescriptorSection['type'], IconName>> = {
  HERO: 'user',
  PROJECTS: 'window',
  EXPERIENCE: 'briefcase',
  SKILLS: 'code',
  EDUCATION: 'file',
  CONTACTS: 'mail',
};

const SCENE_VIEWS: Partial<Record<DescriptorSection['type'], SceneView>> = {
  HERO: 'home',
  CONTACTS: 'contacts',
};

// The whole home page on one screen: the scene behind everything, the top bar,
// and the open topic as a comic page: over the scene or covering it.
// Every section stays in the prerendered HTML; the inactive ones are
// hidden="until-found", so find-in-page still reaches them. The hash is the state (#topic, #topic/item): links, Back and deep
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
  protected readonly lang = inject(LanguageService);
  private readonly nav = inject(StageNav);
  private readonly turn = inject(PageTurn);
  // Until the stage runs, a panel has the id the links name and the browser opens it by
  // itself. From then on no element has it: the browser would unhide the topic beside
  // the open one and scroll to it before the page can turn.
  private readonly running = signal(false);
  protected readonly panelId = computed(() => (id: string) => (this.running() ? `panel-${id}` : id));
  // A find-in-page match opens its topic without taking focus from the match.
  private revealing = false;

  navLabel = computed(() => (this.lang.currentLang() === 'it' ? 'Sezioni' : 'Sections'));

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
  active = computed(() => this.known(this.nav.topic()));

  // What the scene shows; null where a page covers it.
  view = computed<SceneView | null>(() => this.viewOf(this.active()));
  isContacts = computed(() => this.view() === 'contacts');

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
    // The palette of the hour (styles.scss).
    const root = inject(DOCUMENT).documentElement;
    const { night } = inject(SceneState);
    effect(() => {
      if (night()) root.setAttribute('data-time', 'night');
      else root.removeAttribute('data-time');
    });
    this.destroyRef.onDestroy(() => root.removeAttribute('data-time'));
    afterNextRender(() => {
      const fromHash = () => {
        const { revealing } = this;
        this.revealing = false;
        const [topic, item = ''] = parseHash(location.hash);
        const from = this.active();
        const to = this.known(topic ?? '');
        const change = () => {
          this.nav.setFromHash(location.hash);
          if (to === from) return;
          // A new topic starts at its top; another item of the same one leaves the page where it is.
          window.scrollTo({ top: 0, behavior: 'instant' });
          if (!revealing) this.focusHeading();
        };
        const before = (order: string[], a: string, b: string) => order.indexOf(a) < order.indexOf(b);
        const projects = this.panels().find((s): s is ProjectsSection => s.id === to && s.type === 'PROJECTS');
        if (to !== from) {
          this.turn.run(this.turnTo(to), change, before(this.panels().map((s) => s.id), to, from));
        } else if (projects && item !== this.nav.item()) {
          const names = projects.elements.map((p) => slugify(p.name));
          this.turn.run('item', change, before(names, item, this.nav.item() || names[0]));
        } else {
          change();
        }
      };
      if (location.hash) {
        this.nav.setFromHash(location.hash);
        // The browser has scrolled to the topic's panel: the topic opens at the top.
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      // With <base href>, a link to a topic drops the query string the visitor came with
      // (?utm_source=...), and the page would load again.
      const keepQuery = (event: MouseEvent) => {
        const link = (event.target as Element).closest<HTMLAnchorElement>(`a[href^="${this.lang.link('#')}"]`);
        if (!link || !isPlainClick(event)) return;
        event.preventDefault();
        location.hash = link.hash;
      };
      const host = this.host.nativeElement;
      // A step in the history that also changes language (/it/) brings no hashchange; one
      // inside the same address brings both, and the first is enough.
      let popped = '';
      const onPop = () => {
        popped = location.href;
        fromHash();
      };
      const onHash = () => {
        if (popped !== location.href) fromHash();
        popped = '';
      };
      window.addEventListener('popstate', onPop);
      window.addEventListener('hashchange', onHash);
      host.addEventListener('click', keepQuery);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('popstate', onPop);
        window.removeEventListener('hashchange', onHash);
        host.removeEventListener('click', keepQuery);
      });
      this.running.set(true);
    });
  }

  // The topic an address opens: an unknown one falls back to the first.
  private known(topic: string): string {
    const ids = this.panels().map((s) => s.id);
    return ids.includes(topic) ? topic : (ids[0] ?? '');
  }

  private viewOf(topic: string): SceneView | null {
    const type = this.panels().find((s) => s.id === topic)?.type;
    return type ? (SCENE_VIEWS[type] ?? null) : 'home';
  }

  private turnTo(topic: string): Turn {
    if (!this.viewOf(topic)) return 'cover';
    return this.view() ? 'scene' : 'uncover';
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

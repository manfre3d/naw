import { Injectable, computed, signal } from '@angular/core';

// The stage's address: #topic, or #topic/item for a topic that shows one item
// at a time (a project, a client). Provided by StageComponent, so the panels
// inside it read the same state. Prerendered with no hash; the browser's hash
// takes over after hydration.
@Injectable()
export class StageNav {
  private readonly path = signal<readonly string[]>([]);

  readonly topic = computed(() => this.path()[0] ?? '');
  readonly item = computed(() => this.path()[1] ?? '');

  setFromHash(hash: string): void {
    this.path.set(parseHash(hash));
  }

  // Updates the state now as well: hashchange arrives later, and a second
  // beforematch in the same find-in-page step must see the new address.
  go(topic: string, item?: string): void {
    const href = stageHref(topic, item);
    this.setFromHash(href);
    location.hash = href.slice(1);
  }
}

export function parseHash(hash: string): string[] {
  return decodeURIComponent(hash.replace(/^#/, '')).split('/').filter(Boolean);
}

export function stageHref(topic: string, item?: string): string {
  return item ? `#${topic}/${item}` : `#${topic}`;
}

// Stable address segment for an item named in the descriptor.
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// A project keeps its address when its name changes: links to it have been shared.
export function projectSlug(project: { name: string; slug?: string }): string {
  return project.slug ?? slugify(project.name);
}

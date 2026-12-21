import { DOCUMENT, Injectable, Injector, afterNextRender, inject } from '@angular/core';

// How one view gives way to the next; styles.scss draws each.
// cover: a page slides over what was there. uncover: the page leaves, the scene is
// behind it. scene: the scene stays in sight, its camera moves. item: another
// project of the same page. client: one panel of Experience opens, another closes.
// text: the same page in the other language. time: the same page by day or at night.
export type Turn = 'cover' | 'uncover' | 'scene' | 'item' | 'client' | 'text' | 'time';

@Injectable({ providedIn: 'root' })
export class PageTurn {
  private readonly injector = inject(Injector);
  private readonly doc = inject(DOCUMENT);
  private latest?: ViewTransition;

  // Makes the change, drawn as a view transition where the browser has them and the
  // reader wants motion. `back` mirrors it, for what comes earlier in the order.
  run(turn: Turn, change: () => void, back = false): void {
    const { doc } = this;
    // Without classes (Chrome before 125, Safari before 18.2) the styles match nothing: worse than no transition.
    if (!('startViewTransition' in doc) || !CSS.supports('view-transition-class', 'page') || doc.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change();
      return;
    }
    const { dataset } = doc.documentElement;
    dataset['turn'] = turn;
    dataset['way'] = back ? 'back' : 'forward';
    const transition = doc.startViewTransition(() => new Promise<void>((rendered) => {
      change();
      afterNextRender({ read: () => rendered() }, { injector: this.injector });
    }));
    this.latest = transition;
    // Rejects when a newer turn or a resize cuts it short: the change is made all the same.
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
      if (this.latest !== transition) return;
      delete dataset['turn'];
      delete dataset['way'];
    });
  }
}

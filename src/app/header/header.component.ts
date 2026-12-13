import { Component, ChangeDetectionStrategy, input, signal, afterNextRender, viewChild, ElementRef, HostListener, DestroyRef, inject } from '@angular/core';
import { HeaderSection } from '../models/descriptor.model';
import { SiteControlsComponent } from '../site-controls/site-controls.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [SiteControlsComponent],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './header.component.scss',
  host: { '[class.on-band]': 'onBand()' },
})
export class HeaderComponent {
  subDescriptor   = input.required<HeaderSection>();
  menuOpen        = signal(false);
  activeId = signal<string>('');
  // True while the hero band is under the header. Prerendered as true: the
  // page always loads at the top, over the band.
  onBand = signal(true);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  private hamburgerBtn = viewChild<ElementRef<HTMLButtonElement>>('hamburgerBtn');

  constructor() {
    afterNextRender(() => {
      this.trackHeroBand();
      this.trackActiveSection();
    });
  }

  /** Close the mobile menu on Escape and return focus to the toggle button. */
  @HostListener('keydown.escape')
  closeMenuOnEscape(): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    this.hamburgerBtn()?.nativeElement.focus();
  }

  isActive(link: string): boolean {
    return this.activeId() === link.replace('#', '');
  }

  /** Switches the header from band colours to glass once the hero has scrolled out from under it. */
  private trackHeroBand(): void {
    const hero = document.getElementById('home');
    if (!hero || !('IntersectionObserver' in window)) {
      this.onBand.set(false);
      return;
    }

    // The root is the viewport below the header: the hero intersects it until
    // its bottom edge passes under the header.
    const headerH = Math.round(this.host.nativeElement.getBoundingClientRect().height);
    const observer = new IntersectionObserver(
      ([entry]) => this.onBand.set(entry.isIntersecting),
      { rootMargin: `-${headerH}px 0px 0px 0px`, threshold: 0 }
    );
    observer.observe(hero);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  /** Scroll-spy: highlight the nav entry whose section is currently in view. */
  private trackActiveSection(): void {
    if (!('IntersectionObserver' in window)) return;

    const targets = this.subDescriptor().nav.navigationList
      .map((item) => document.getElementById(item.link.replace('#', '')))
      .filter((el): el is HTMLElement => el !== null);

    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) this.activeId.set(entry.target.id);
        }
      },
      // The "active" band sits just below the sticky header
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );

    targets.forEach((t) => observer.observe(t));
  }
}

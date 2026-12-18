import {
  Component, ChangeDetectionStrategy, DestroyRef, ElementRef, PLATFORM_ID, computed, inject, input, signal, viewChild
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { IconComponent } from '../icon/icon.component';
import { ContactsSection } from '../models/descriptor.model';
import { SectionTitleComponent } from '../section-title/section-title.component';

// How long "Copied" stays on the button.
const COPIED_MS = 2000;

// The email first, with a button that copies it; then the other channels,
// each card a link.
@Component({
  selector: 'app-contacts',
  standalone: true,
  imports: [IconComponent, SectionTitleComponent],
  templateUrl: './contacts.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './contacts.component.scss'
})
export class ContactsComponent {
  subDescriptor = input.required<ContactsSection>();

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly address = viewChild.required<ElementRef<HTMLElement>>('address');
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly copied = signal(false);

  // A profile's address may wrap only after its last slash, not mid-name.
  protected readonly channels = computed(() =>
    this.subDescriptor().channels.map((channel) => {
      const cut = channel.text.lastIndexOf('/') + 1;
      return { ...channel, head: channel.text.slice(0, cut), tail: channel.text.slice(cut) };
    })
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async copy(): Promise<void> {
    if (!this.isBrowser) return;
    try {
      await navigator.clipboard.writeText(this.subDescriptor().mail);
    } catch {
      // No clipboard (insecure context, permission denied): select the
      // address instead, ready for the usual shortcut.
      getSelection()?.selectAllChildren(this.address().nativeElement);
      return;
    }
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(false), COPIED_MS);
  }
}

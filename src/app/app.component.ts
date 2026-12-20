import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { LanguageService } from './services/language.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.component.scss'
})
export class AppComponent {
  protected readonly lang = inject(LanguageService);
  private readonly doc = inject(DOCUMENT);

  // Focus <main> without touching the hash: on the home page the hash is the
  // open topic, and #main-content is not one.
  skipToMain(event: Event): void {
    const main = this.doc.getElementById('main-content');
    if (!main) return;
    event.preventDefault();
    main.focus();
  }
}

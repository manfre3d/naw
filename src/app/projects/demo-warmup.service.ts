import { Injectable } from '@angular/core';

// The demos' free hosting puts a server to sleep after 15 idle minutes, and waking it
// takes up to a minute: opening Projects wakes them while the visitor reads.
const AWAKE_MS = 10 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class DemoWarmup {
  private readonly calledAt = new Map<string, number>();

  wake(urls: readonly string[]): void {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    const now = Date.now();
    for (const url of urls) {
      if (now - (this.calledAt.get(url) ?? -Infinity) < AWAKE_MS) continue;
      this.calledAt.set(url, now);
      // Only the arrival of the request counts. Without cookies and referrer: the privacy page says so.
      fetch(url, { method: 'HEAD', mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
        .catch(() => this.calledAt.delete(url));
    }
  }
}

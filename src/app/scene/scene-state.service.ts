import { Injectable, signal } from '@angular/core';

// The topics that show the scene: one camera position each. The other pages cover it.
export type SceneView = 'home' | 'contacts';

// What the bar's controls, the scene and the Profile text share.
@Injectable({ providedIn: 'root' })
export class SceneState {
  // Day or night, as the visitor asked last, for the whole home page: the scene, the colours
  // of every topic and Profile's text. Not saved: a visit starts by day, with the job.
  readonly night = signal(false);
  // The visitor's pause, and the starting state under prefers-reduced-motion.
  readonly paused = signal(false);
  // True once the WebGL scene is drawing (set by the scene). False on the server,
  // while it loads and where only the poster shows: there is no motion to pause.
  readonly live = signal(false);
  // While the scene loads and the wait is long enough to tell: how far it is, in whole
  // hundredths. Null otherwise.
  readonly loading = signal<number | null>(null);
}

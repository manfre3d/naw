import { Injectable, signal } from '@angular/core';

// The topics that show the scene: one camera position each. The other pages cover it.
export type SceneView = 'home' | 'contacts';

// The bytes of the scene's files received so far, out of all of them (0 when unknown).
export interface SceneLoading {
  loaded: number;
  total: number;
}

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
  // While the scene loads and the wait is long enough to tell: how far it is. Null otherwise.
  readonly loading = signal<SceneLoading | null>(null);
  // The radio beside the subject is playing. Off at every start, and whenever the scene
  // is paused or covered.
  readonly radio = signal(false);
}

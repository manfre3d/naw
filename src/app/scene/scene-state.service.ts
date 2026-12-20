import { Injectable, signal } from '@angular/core';

// The open topic, as the scene frames it: one camera position each.
export type SceneView = 'home' | 'projects' | 'experience' | 'skills' | 'education' | 'contacts';

// What the bar's controls, the scene and the Profile text share.
@Injectable({ providedIn: 'root' })
export class SceneState {
  // Day or night, as the visitor asked last. Profile's text follows it at once.
  readonly night = signal(false);
  // The visitor's pause, and the starting state under prefers-reduced-motion.
  readonly paused = signal(false);
  // True once the WebGL scene is drawing (set by the scene). False on the server,
  // while it loads and where only the poster shows: there is no motion to pause.
  readonly live = signal(false);
}

import { Injectable, signal } from '@angular/core';

export type Outfit = 'work' | 'off';

// The outfit the visitor asked for last, shared by the scene (which plays the
// change) and the Profile text (which follows it at once).
@Injectable({ providedIn: 'root' })
export class SceneState {
  readonly outfit = signal<Outfit>('work');
}

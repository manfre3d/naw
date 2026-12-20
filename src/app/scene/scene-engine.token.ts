import { InjectionToken } from '@angular/core';
import type { startScene } from './engine/scene-engine';

// The WebGL engine, in a chunk of its own; a token so that tests can do without a GPU.
export const LOAD_SCENE_ENGINE = new InjectionToken<() => Promise<typeof startScene>>('LOAD_SCENE_ENGINE', {
  providedIn: 'root',
  factory: () => () => import('./engine/scene-engine').then((m) => m.startScene),
});

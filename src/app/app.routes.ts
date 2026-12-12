import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  {
    path: 'privacy',
    loadComponent: () => import('./legal-page/legal-page.component').then(m => m.LegalPageComponent),
    data: { doc: 'privacy' },
  },
  {
    path: 'terms',
    loadComponent: () => import('./legal-page/legal-page.component').then(m => m.LegalPageComponent),
    data: { doc: 'terms' },
  },
];

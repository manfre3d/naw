import { ActivatedRouteSnapshot, BaseRouteReuseStrategy, Route, Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';

const legal = (doc: string): Route => ({
  path: doc,
  loadComponent: () => import('./legal-page/legal-page.component').then(m => m.LegalPageComponent),
  data: { page: doc },
});

const notFound = (path: string): Route => ({
  path,
  loadComponent: () => import('./not-found/not-found.component').then(m => m.NotFoundComponent),
  data: { page: 'not-found' },
});

const pages: Routes = [
  { path: '', pathMatch: 'full', component: HomeComponent, data: { page: 'home' } },
  legal('privacy'),
  legal('terms'),
];

// Every page in English at the root and in Italian under /it/.
export const routes: Routes = [
  ...pages,
  ...pages.map((page) => ({ ...page, path: ['it', page.path].filter(Boolean).join('/') })),
  // The first is prerendered, and is the file every unknown address gets.
  notFound('404'),
  notFound('**'),
];

// The same page in the other language keeps its component: the scene does not start again.
export class PageReuseStrategy extends BaseRouteReuseStrategy {
  override shouldReuseRoute(future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot): boolean {
    return super.shouldReuseRoute(future, current) || (!!future.data['page'] && future.data['page'] === current.data['page']);
  }
}

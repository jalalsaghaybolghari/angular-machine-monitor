import { Routes } from '@angular/router';

/**
 * Every feature route is lazy (`loadComponent`) so a route only pays for its
 * own code. Guards arrive with auth in a later task.
 */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('@features/fleet/fleet-page').then((m) => m.FleetPage),
    title: 'Fleet overview — Machine Monitor',
  },
  {
    path: '**',
    redirectTo: '',
  },
];

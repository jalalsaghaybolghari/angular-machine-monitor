import { Routes } from '@angular/router';

import { authGuard } from '@core/auth/auth.guard';

/**
 * Every feature route is lazy (`loadComponent`) so a route only pays for its
 * own code. `/login` is public; everything else is behind `authGuard`.
 */
export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('@features/auth/login-page').then((m) => m.LoginPage),
    title: 'Sign in — Machine Monitor',
  },
  {
    path: '',
    pathMatch: 'full',
    canActivate: [authGuard],
    loadComponent: () => import('@features/fleet/fleet-page').then((m) => m.FleetPage),
    title: 'Fleet overview — Machine Monitor',
  },
  {
    path: 'events',
    canActivate: [authGuard],
    loadComponent: () => import('@features/events/events-page').then((m) => m.EventsPage),
    title: 'Events — Machine Monitor',
  },
  {
    path: 'machine/:tag',
    canActivate: [authGuard],
    loadComponent: () =>
      import('@features/machine/machine-detail-page').then((m) => m.MachineDetailPage),
    title: 'Machine — Machine Monitor',
  },
  {
    path: '**',
    redirectTo: '',
  },
];

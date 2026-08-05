import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthStore } from './auth-store';

/**
 * Blocks a route for anyone not signed in, sending them to `/login` with a
 * `returnUrl` so they land back where they were headed. Session restore runs
 * at app start (see `app.config.ts`), so by the time a guard fires the store
 * already reflects any remembered session.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

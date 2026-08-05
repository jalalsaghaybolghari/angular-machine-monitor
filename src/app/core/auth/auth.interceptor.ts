import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthStore } from './auth-store';

// Endpoints that must never carry a (possibly stale) access token.
const SKIP = ['/api/auth/login', '/api/auth/refresh'];

/**
 * Attaches the in-memory access token to outgoing `/api` calls. Reading the
 * token straight from the store's signal means there is one source of truth and
 * nothing to keep in sync.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthStore).accessToken();
  const eligible = req.url.startsWith('/api') && !SKIP.some((path) => req.url.startsWith(path));
  if (token && eligible) {
    return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
  }
  return next(req);
};

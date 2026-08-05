import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { LoginResponse, User } from './user';

/**
 * The HTTP edge for authentication. `AuthStore` owns the resulting state; this
 * class only knows how to talk to `/api/auth/*`.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', { username, password });
  }

  refresh(refreshToken: string): Observable<{ accessToken: string }> {
    return this.http.post<{ accessToken: string }>('/api/auth/refresh', { refreshToken });
  }

  logout(refreshToken: string): Observable<{ ok: true }> {
    return this.http.post<{ ok: true }>('/api/auth/logout', { refreshToken });
  }

  me(): Observable<User> {
    return this.http.get<User>('/api/auth/me');
  }
}

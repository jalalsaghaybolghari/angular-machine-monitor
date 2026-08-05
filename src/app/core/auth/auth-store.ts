import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom, tap } from 'rxjs';

import { AuthService } from './auth.service';
import { LoginResponse, Role, User } from './user';

const REFRESH_KEY = 'mm.refreshToken';

/**
 * Owns authentication state. Components and guards read its signals; the token
 * lifecycle lives nowhere else.
 *
 * The access token is held in memory only; the refresh token goes to
 * localStorage. That split is deliberate (CLAUDE.md): a stolen localStorage
 * value can be rotated and revoked, an access token in JS never touches disk.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly auth = inject(AuthService);

  private readonly _accessToken = signal<string | null>(null);
  private readonly _user = signal<User | null>(null);

  readonly user = this._user.asReadonly();
  /** Read by the HTTP interceptor to attach the bearer token. */
  readonly accessToken = this._accessToken.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null && this._accessToken() !== null);

  hasRole(role: Role): boolean {
    return this._user()?.roles.includes(role) ?? false;
  }

  /** Exchange credentials for a session and remember it. */
  login(username: string, password: string): Observable<LoginResponse> {
    return this.auth.login(username, password).pipe(tap((res) => this.setSession(res)));
  }

  /** Revoke the refresh token and drop all local session state. */
  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (refreshToken) {
      // Best-effort: a failed revoke must not trap the user in a signed-in UI.
      await firstValueFrom(this.auth.logout(refreshToken)).catch(() => undefined);
    }
    this.clear();
  }

  /**
   * Rebuild a session from the stored refresh token on app start, so a reload
   * does not sign the user out. Failure clears state and lands them on login.
   */
  async restore(): Promise<void> {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (!refreshToken) {
      return;
    }
    try {
      const { accessToken } = await firstValueFrom(this.auth.refresh(refreshToken));
      this._accessToken.set(accessToken);
      this._user.set(await firstValueFrom(this.auth.me()));
    } catch {
      this.clear();
    }
  }

  private setSession(res: LoginResponse): void {
    this._accessToken.set(res.accessToken);
    this._user.set(res.user);
    localStorage.setItem(REFRESH_KEY, res.refreshToken);
  }

  private clear(): void {
    this._accessToken.set(null);
    this._user.set(null);
    localStorage.removeItem(REFRESH_KEY);
  }
}

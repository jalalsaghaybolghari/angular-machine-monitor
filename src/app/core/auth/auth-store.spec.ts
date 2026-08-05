import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthStore } from './auth-store';
import { LoginResponse } from './user';

const supervisorLogin: LoginResponse = {
  accessToken: 'access-123',
  refreshToken: 'refresh-abc',
  user: { username: 'supervisor', displayName: 'Supervisor', roles: ['operator', 'supervisor'] },
};

describe('AuthStore', () => {
  let store: AuthStore;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AuthStore, provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(AuthStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('starts signed out', () => {
    expect(store.isAuthenticated()).toBe(false);
    expect(store.hasRole('operator')).toBe(false);
  });

  it('stores the session on login and exposes roles', () => {
    store.login('supervisor', 'supervisor').subscribe();
    http.expectOne('/api/auth/login').flush(supervisorLogin);

    expect(store.isAuthenticated()).toBe(true);
    expect(store.accessToken()).toBe('access-123');
    expect(store.hasRole('supervisor')).toBe(true);
    // Refresh token is persisted; the access token never touches storage.
    expect(localStorage.getItem('mm.refreshToken')).toBe('refresh-abc');
  });

  it('clears everything on logout', async () => {
    store.login('supervisor', 'supervisor').subscribe();
    http.expectOne('/api/auth/login').flush(supervisorLogin);

    const done = store.logout();
    http.expectOne('/api/auth/logout').flush({ ok: true });
    await done;

    expect(store.isAuthenticated()).toBe(false);
    expect(store.accessToken()).toBeNull();
    expect(localStorage.getItem('mm.refreshToken')).toBeNull();
  });
});

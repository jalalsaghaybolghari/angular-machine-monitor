/** Roles a signed-in user can hold. Mirrors the server's `auth/user.ts`. */
export type Role = 'operator' | 'supervisor';

export interface User {
  readonly username: string;
  readonly displayName: string;
  readonly roles: readonly Role[];
}

/** Shape of `POST /api/auth/login`. */
export interface LoginResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly user: User;
}

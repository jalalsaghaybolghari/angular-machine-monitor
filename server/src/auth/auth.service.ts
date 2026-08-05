import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

import { JwtClaims, signJwt, verifyJwt } from './jwt';
import { PublicUser, Role, SEEDED_USERS, User, toPublicUser } from './user';

/** Access tokens are short-lived; refresh tokens are long-lived and opaque. */
const ACCESS_TTL_SEC = 15 * 60;
const REFRESH_TTL_SEC = 7 * 24 * 60 * 60;

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
}

/**
 * Issues and verifies credentials. The access token is a JWT the client keeps
 * in memory; the refresh token is an opaque handle the client keeps in
 * localStorage (that asymmetry is a deliberate domain rule — see CLAUDE.md).
 *
 * The signing secret comes from the environment; a dev fallback keeps the
 * offline demo running with no configuration. Refresh handles live in memory,
 * so a server restart signs everyone out — acceptable for this app.
 */
@Injectable()
export class AuthService {
  private readonly secret = process.env.AUTH_SECRET ?? 'dev-only-insecure-secret';
  private readonly refreshTokens = new Map<string, { username: string; expiresAt: number }>();

  login(username: string, password: string): LoginResult {
    const user = SEEDED_USERS.find((u) => u.username === username);
    if (!user || user.password !== password) {
      throw new UnauthorizedException('Invalid username or password.');
    }
    return this.issue(user);
  }

  refresh(refreshToken: string): { accessToken: string } {
    const record = this.refreshTokens.get(refreshToken);
    if (!record || record.expiresAt < Date.now()) {
      this.refreshTokens.delete(refreshToken);
      throw new UnauthorizedException('Refresh token is invalid or expired.');
    }
    const user = SEEDED_USERS.find((u) => u.username === record.username);
    if (!user) {
      throw new UnauthorizedException('Unknown user.');
    }
    return { accessToken: this.signAccess(user) };
  }

  logout(refreshToken: string): void {
    this.refreshTokens.delete(refreshToken);
  }

  /** Verifies an access token and returns its claims, or throws Unauthorized. */
  verifyAccess(token: string): JwtClaims {
    try {
      return verifyJwt(token, this.secret);
    } catch {
      throw new UnauthorizedException('Access token is invalid or expired.');
    }
  }

  userFromClaims(claims: JwtClaims): PublicUser | undefined {
    const user = SEEDED_USERS.find((u) => u.username === claims.sub);
    return user ? toPublicUser(user) : undefined;
  }

  private issue(user: User): LoginResult {
    const refreshToken = randomBytes(32).toString('base64url');
    this.refreshTokens.set(refreshToken, {
      username: user.username,
      expiresAt: Date.now() + REFRESH_TTL_SEC * 1000,
    });
    return { accessToken: this.signAccess(user), refreshToken, user: toPublicUser(user) };
  }

  private signAccess(user: User): string {
    const roles: Role[] = [...user.roles];
    return signJwt({ sub: user.username, roles }, this.secret, ACCESS_TTL_SEC);
  }
}

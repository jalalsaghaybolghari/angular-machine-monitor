/** Roles a principal can hold. `supervisor` is a strict superset of `operator`. */
export type Role = 'operator' | 'supervisor';

export interface User {
  readonly username: string;
  readonly displayName: string;
  readonly roles: readonly Role[];
}

/** What the client receives about the signed-in user (never the password). */
export interface PublicUser {
  readonly username: string;
  readonly displayName: string;
  readonly roles: readonly Role[];
}

interface SeededUser extends User {
  /** Demo-only shared secret. Real deployments swap this for an IdP. */
  readonly password: string;
}

/**
 * Two seeded accounts so a reviewer can see the role gate work without wiring
 * an identity provider. Passwords are intentionally trivial and printed on the
 * sign-in screen — this app ships with no secrets (see CLAUDE.md).
 */
export const SEEDED_USERS: readonly SeededUser[] = [
  {
    username: 'operator',
    password: 'operator',
    displayName: 'Operator',
    roles: ['operator'],
  },
  {
    username: 'supervisor',
    password: 'supervisor',
    displayName: 'Supervisor',
    roles: ['operator', 'supervisor'],
  },
];

export function toPublicUser(user: User): PublicUser {
  return { username: user.username, displayName: user.displayName, roles: user.roles };
}

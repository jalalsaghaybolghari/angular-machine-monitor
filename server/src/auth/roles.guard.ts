import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AuthService } from './auth.service';
import { ROLES_KEY } from './roles.decorator';
import { PublicUser, Role } from './user';

/**
 * Just the slice of the Express request this guard needs, plus the user it
 * attaches. Typed locally so the server needs no `@types/express` dependency.
 */
export interface AuthedRequest {
  header(name: string): string | undefined;
  user?: PublicUser;
}

/**
 * The security boundary. It verifies the bearer token, attaches the user, then
 * enforces any `@Roles(...)` on the route.
 *
 * This is the real check — the client's `*mmHasRole` only hides controls for
 * usability. Both exist on purpose (CLAUDE.md): never rely on the UI to keep an
 * operator out of a supervisor action.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token = bearer(request.header('authorization'));
    if (!token) {
      throw new UnauthorizedException('Missing bearer token.');
    }

    const claims = this.auth.verifyAccess(token);
    const user = this.auth.userFromClaims(claims);
    if (!user) {
      throw new UnauthorizedException('Unknown user.');
    }
    request.user = user;

    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (required && required.length > 0) {
      const ok = required.some((role) => user.roles.includes(role));
      if (!ok) {
        throw new ForbiddenException('You do not have permission for this action.');
      }
    }
    return true;
  }
}

function bearer(header: string | undefined): string | undefined {
  if (!header) {
    return undefined;
  }
  const [scheme, value] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && value ? value : undefined;
}

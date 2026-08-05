import { SetMetadata } from '@nestjs/common';

import { Role } from './user';

export const ROLES_KEY = 'mm:roles';

/**
 * Declares the roles a route requires. `@UseGuards(RolesGuard)` reads this;
 * with no `@Roles` a guarded route only needs a valid token, not a specific
 * role.
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

import {
  Directive,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  input,
} from '@angular/core';

import { AuthStore } from '@core/auth/auth-store';
import { Role } from '@core/auth/user';

/**
 * Structural directive: renders its content only when the current user holds
 * the given role. `<button *mmHasRole="'supervisor'">Acknowledge</button>`.
 *
 * This is usability, not security — it hides controls the user cannot use. The
 * real gate is the server's `RolesGuard`; both exist deliberately (CLAUDE.md).
 * It reacts to sign-in/out through an effect on the store's signals.
 */
@Directive({ selector: '[mmHasRole]' })
export class HasRoleDirective {
  private readonly auth = inject(AuthStore);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);

  readonly mmHasRole = input.required<Role>();

  private rendered = false;

  constructor() {
    effect(() => {
      const allowed = this.auth.hasRole(this.mmHasRole());
      if (allowed && !this.rendered) {
        this.viewContainer.createEmbeddedView(this.template);
        this.rendered = true;
      } else if (!allowed && this.rendered) {
        this.viewContainer.clear();
        this.rendered = false;
      }
    });
  }
}

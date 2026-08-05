import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthStore } from '@core/auth/auth-store';

/**
 * Application shell: skip link, masthead (nav, the signed-in user and sign-out),
 * and the routed outlet. Deliberately thin — feature routes own their content.
 */
@Component({
  selector: 'mm-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly user = this.auth.user;

  protected async signOut(): Promise<void> {
    await this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}

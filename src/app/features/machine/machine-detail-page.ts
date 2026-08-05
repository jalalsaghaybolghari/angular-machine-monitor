import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { FleetStore } from '@core/state/fleet-store';
import { HasRoleDirective } from '@shared/directives/has-role';
import { RelativeTimePipe } from '@shared/pipes/relative-time-pipe';
import { StatusBadge } from '@shared/status-badge/status-badge';

/**
 * Detail view for a single machine, reached from a fleet row. It reads the
 * live `FleetStore` — the same signal the dashboard uses — so the values here
 * update over the stream too, and there is no second copy of machine state.
 *
 * `tag` is bound from the route param (component input binding). The page keeps
 * the stream open while it is shown, so a deep link works without visiting the
 * fleet first.
 */
@Component({
  selector: 'mm-machine-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatusBadge, RelativeTimePipe, HasRoleDirective],
  templateUrl: './machine-detail-page.html',
  styleUrl: './machine-detail-page.scss',
})
export class MachineDetailPage implements OnInit, OnDestroy {
  private readonly store = inject(FleetStore);

  /** Bound from the `:tag` route param via component input binding. */
  readonly tag = input.required<string>();

  protected readonly machine = computed(() =>
    this.store.machines().find((m) => m.tag === this.tag()),
  );
  protected readonly loading = computed(() => this.store.status() === 'loading');
  protected readonly acknowledging = this.store.acknowledging;

  protected readonly now = signal(nowMs());
  private timer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.store.connect();
    this.timer = setInterval(() => this.now.set(nowMs()), 5000);
  }

  ngOnDestroy(): void {
    this.store.disconnect();
    if (this.timer !== undefined) {
      clearInterval(this.timer);
    }
  }

  protected acknowledge(tag: string): void {
    this.store.acknowledge(tag);
  }
}

function nowMs(): number {
  return new Date().getTime();
}

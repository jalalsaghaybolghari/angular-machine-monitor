import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';

import { RouterLink } from '@angular/router';

import { AssistantPanel } from '@features/assistant/assistant-panel';
import { MACHINE_STATUSES, MachineStatus } from '@core/models/machine';
import { FleetStore } from '@core/state/fleet-store';
import { RelativeTimePipe } from '@shared/pipes/relative-time-pipe';
import { HasRoleDirective } from '@shared/directives/has-role';
import { StatusBadge } from '@shared/status-badge/status-badge';

/**
 * The fleet dashboard — the one route that must be instant. It shows every
 * machine's current status; investigation of *what happened* lives on the
 * (later) events route.
 *
 * All state comes from `FleetStore`; this component owns none of it. The only
 * local state is `now`, a coarse clock that drives every relative timestamp
 * from a single tick instead of each row reading the wall clock.
 */
@Component({
  selector: 'mm-fleet-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatusBadge, RelativeTimePipe, HasRoleDirective, AssistantPanel],
  templateUrl: './fleet-page.html',
  styleUrl: './fleet-page.scss',
})
export class FleetPage implements OnInit, OnDestroy {
  private readonly store = inject(FleetStore);

  protected readonly machines = this.store.machines;
  protected readonly summary = this.store.summary;
  protected readonly total = this.store.total;
  protected readonly status = this.store.status;
  protected readonly streamStatus = this.store.streamStatus;
  protected readonly acknowledging = this.store.acknowledging;
  protected readonly announcement = this.store.announcement;
  protected readonly statuses = MACHINE_STATUSES;

  /** Ticks once every 5s so relative times stay fresh without a timer per row. */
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

  protected reload(): void {
    this.store.connect();
  }

  protected acknowledge(tag: string): void {
    this.store.acknowledge(tag);
  }

  protected statusLabel(status: MachineStatus): string {
    return STATUS_LABELS[status];
  }
}

function nowMs(): number {
  return new Date().getTime();
}

const STATUS_LABELS: Record<MachineStatus, string> = {
  running: $localize`:@@status.running:Running`,
  idle: $localize`:@@status.idle:Idle`,
  maintenance: $localize`:@@status.maintenance:Maintenance`,
  fault: $localize`:@@status.fault:Fault`,
};

import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { FAULT_TEMPERATURE_C, HistoryPoint } from '@core/models/machine';
import { FleetStore } from '@core/state/fleet-store';
import { TelemetryService } from '@core/telemetry/telemetry.service';
import { TrendChart } from '@shared/charts/trend-chart';
import { HasRoleDirective } from '@shared/directives/has-role';
import { RelativeTimePipe } from '@shared/pipes/relative-time-pipe';
import { StatusBadge } from '@shared/status-badge/status-badge';

const HISTORY_POINTS = 240;

/**
 * Detail view for a single machine, reached from a fleet row. Current readings
 * come from the live `FleetStore` (the same signal the dashboard uses, so there
 * is no second copy of state); the 8-hour trend comes from the history
 * endpoint, refetched at higher resolution when the user brushes a range.
 *
 * `tag` is bound from the route param. An effect reloads history whenever it
 * changes, so navigating machine → machine works without re-creating the page.
 */
@Component({
  selector: 'mm-machine-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatusBadge, RelativeTimePipe, HasRoleDirective, TrendChart],
  templateUrl: './machine-detail-page.html',
  styleUrl: './machine-detail-page.scss',
})
export class MachineDetailPage implements OnInit, OnDestroy {
  private readonly store = inject(FleetStore);
  private readonly telemetry = inject(TelemetryService);

  /** Bound from the `:tag` route param via component input binding. */
  readonly tag = input.required<string>();

  protected readonly faultThreshold = FAULT_TEMPERATURE_C;
  protected readonly machine = computed(() =>
    this.store.machines().find((m) => m.tag === this.tag()),
  );
  protected readonly loading = computed(() => this.store.status() === 'loading');
  protected readonly acknowledging = this.store.acknowledging;

  protected readonly history = signal<HistoryPoint[]>([]);
  private readonly zoomWindow = signal<{ from: number; to: number } | null>(null);
  protected readonly zoomed = computed(() => this.zoomWindow() !== null);

  protected readonly now = signal(nowMs());
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    // Reload the trend from scratch whenever the tag changes (fresh zoom).
    effect(() => {
      const tag = this.tag();
      this.zoomWindow.set(null);
      this.loadHistory(tag, {});
    });
  }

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

  protected onZoom(range: { from: number; to: number }): void {
    this.zoomWindow.set(range);
    this.loadHistory(this.tag(), range);
  }

  protected resetZoom(): void {
    this.zoomWindow.set(null);
    this.loadHistory(this.tag(), {});
  }

  private loadHistory(tag: string, window: { from?: number; to?: number }): void {
    this.telemetry
      .fetchHistory(tag, { ...window, points: HISTORY_POINTS })
      .subscribe((points) => this.history.set(points));
  }
}

function nowMs(): number {
  return new Date().getTime();
}

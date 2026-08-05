import { Injectable, computed, inject, signal } from '@angular/core';

import { FleetSummary, Machine, summarise } from '@core/models/machine';
import { TelemetryService } from '@core/telemetry/telemetry.service';

/** What the fleet load is currently doing. */
export type FleetStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * The single owner of fleet state. Components read its signals; nothing else
 * holds machine or alarm state — duplicated state is how two parts of the UI
 * start disagreeing about the same machine.
 *
 * State here is synchronous and always has a value, so it is signals, not
 * observables. The one edge — the HTTP fetch — lives in `TelemetryService`.
 */
@Injectable({ providedIn: 'root' })
export class FleetStore {
  private readonly telemetry = inject(TelemetryService);

  private readonly _machines = signal<readonly Machine[]>([]);
  private readonly _status = signal<FleetStatus>('idle');

  /** Every machine in the fleet, most recently loaded. */
  readonly machines = this._machines.asReadonly();
  readonly status = this._status.asReadonly();

  /** Count per status, recomputed only when the machine list changes. */
  readonly summary = computed<FleetSummary>(() => summarise(this._machines()));
  readonly total = computed(() => this._machines().length);

  /** Load (or reload) the whole fleet. Safe to call repeatedly. */
  load(): void {
    this._status.set('loading');
    this.telemetry.fetchMachines().subscribe({
      next: (machines) => {
        this._machines.set(machines);
        this._status.set('ready');
      },
      error: () => this._status.set('error'),
    });
  }
}

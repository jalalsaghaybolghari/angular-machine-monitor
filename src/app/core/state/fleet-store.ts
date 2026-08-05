import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';

import { FleetSummary, Machine, summarise } from '@core/models/machine';
import { TelemetryService } from '@core/telemetry/telemetry.service';
import { TelemetryStream } from '@core/telemetry/telemetry-stream';

/** What the fleet load is currently doing. */
export type FleetStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * The single owner of fleet state. Components read its signals; nothing else
 * holds machine or alarm state — duplicated state is how two parts of the UI
 * start disagreeing about the same machine.
 *
 * Live data arrives over SSE (`TelemetryStream`); the one-shot `load()` and the
 * `acknowledge()` POST use `TelemetryService`. State itself is signals.
 */
@Injectable({ providedIn: 'root' })
export class FleetStore {
  private readonly telemetry = inject(TelemetryService);
  private readonly stream = inject(TelemetryStream);

  private readonly _machines = signal<readonly Machine[]>([]);
  private readonly _status = signal<FleetStatus>('idle');
  private readonly _acknowledging = signal<ReadonlySet<string>>(new Set());
  private readonly _announcement = signal('');
  private streamSub?: Subscription;

  /** Every machine in the fleet, most recently pushed. */
  readonly machines = this._machines.asReadonly();
  readonly status = this._status.asReadonly();
  /** Live-connection status, for the "Live / reconnecting" indicator. */
  readonly streamStatus = this.stream.status;
  /** Tags with an acknowledge request in flight — drives per-row `aria-busy`. */
  readonly acknowledging = this._acknowledging.asReadonly();
  /** Last thing worth announcing to a screen reader via a polite live region. */
  readonly announcement = this._announcement.asReadonly();

  /** Count per status, recomputed only when the machine list changes. */
  readonly summary = computed<FleetSummary>(() => summarise(this._machines()));
  readonly total = computed(() => this._machines().length);

  constructor() {
    // A connection failure is only an error while there is nothing on screen.
    // Once machines are showing, a drop is a staleness concern the live
    // indicator handles, not a reason to blank the table.
    effect(() => {
      if (this.stream.status() === 'error' && this._machines().length === 0) {
        this._status.set('error');
      }
    });
  }

  /** Open the live telemetry stream. Safe to call again to reconnect. */
  connect(): void {
    this._status.set('loading');
    this.streamSub?.unsubscribe();
    this.streamSub = this.stream.connect().subscribe((machines) => {
      this._machines.set(machines);
      this._status.set('ready');
    });
  }

  /** Close the live stream (call from the consuming component's teardown). */
  disconnect(): void {
    this.streamSub?.unsubscribe();
    this.streamSub = undefined;
  }

  /** One-shot snapshot load, for contexts without a live stream. */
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

  /**
   * Acknowledge a machine's fault. The server confirms who and when, so the row
   * updates from its response (and again over the stream), and a polite
   * announcement tells a screen-reader user it landed.
   */
  acknowledge(tag: string): void {
    if (this._acknowledging().has(tag)) {
      return;
    }
    this._acknowledging.update((set) => new Set(set).add(tag));
    this.telemetry.acknowledge(tag).subscribe({
      next: (updated) => {
        this._machines.update((list) => list.map((m) => (m.tag === tag ? updated : m)));
        this.clearAcknowledging(tag);
        this._announcement.set($localize`:@@fleet.ack.done:Acknowledged ${tag}:tag:.`);
      },
      error: () => {
        this.clearAcknowledging(tag);
        this._announcement.set($localize`:@@fleet.ack.failed:Could not acknowledge ${tag}:tag:.`);
      },
    });
  }

  private clearAcknowledging(tag: string): void {
    this._acknowledging.update((set) => {
      const next = new Set(set);
      next.delete(tag);
      return next;
    });
  }
}

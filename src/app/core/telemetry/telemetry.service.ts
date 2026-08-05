import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Machine } from '@core/models/machine';

/**
 * The only place that talks to the telemetry REST API. Components never call
 * `HttpClient` directly — they read the `FleetStore`, which drives this.
 *
 * HTTP is an edge (time, cancellation, failure), so it stays RxJS. The store
 * bridges the result into a signal.
 */
@Injectable({ providedIn: 'root' })
export class TelemetryService {
  private readonly http = inject(HttpClient);

  /** Snapshot of the whole fleet. Paging/streaming arrives in later tasks. */
  fetchMachines(): Observable<Machine[]> {
    return this.http.get<Machine[]>('/api/machines');
  }
}

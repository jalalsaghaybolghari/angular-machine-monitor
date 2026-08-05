import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { HistoryPoint, Machine } from '@core/models/machine';

/** Window + resolution for a history fetch (epoch ms). */
export interface HistoryQuery {
  from?: number;
  to?: number;
  points?: number;
}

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

  /** Acknowledge a machine's fault (supervisor only, enforced server-side). */
  acknowledge(tag: string): Observable<Machine> {
    return this.http.post<Machine>(`/api/machines/${encodeURIComponent(tag)}/acknowledge`, {});
  }

  /** Downsampled temperature/error-rate trail for one machine. */
  fetchHistory(tag: string, query: HistoryQuery = {}): Observable<HistoryPoint[]> {
    let params = new HttpParams();
    if (query.from !== undefined) {
      params = params.set('from', Math.round(query.from));
    }
    if (query.to !== undefined) {
      params = params.set('to', Math.round(query.to));
    }
    if (query.points !== undefined) {
      params = params.set('points', Math.round(query.points));
    }
    return this.http.get<HistoryPoint[]>(
      `/api/machines/${encodeURIComponent(tag)}/history`,
      { params },
    );
  }
}

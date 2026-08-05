import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { Machine } from '@core/models/machine';

/** Connection state of the live telemetry feed. */
export type StreamStatus = 'idle' | 'connecting' | 'live' | 'error';

/**
 * The live telemetry edge. It wraps one `EventSource` in an observable so the
 * store can treat streaming like any other RxJS source, and exposes a `status`
 * signal that later features (staleness, offline) read directly.
 *
 * A dropped connection flips `status` to `error` but does not error the
 * observable — EventSource reconnects on its own, and callers keep showing the
 * last-known fleet with a "reconnecting" marker rather than a blank screen.
 */
@Injectable({ providedIn: 'root' })
export class TelemetryStream {
  private readonly _status = signal<StreamStatus>('idle');
  readonly status = this._status.asReadonly();

  /** Opens an SSE connection on subscribe; teardown closes it. */
  connect(): Observable<Machine[]> {
    return new Observable<Machine[]>((subscriber) => {
      this._status.set('connecting');
      const source = new EventSource('/api/telemetry/stream');

      source.onopen = () => this._status.set('live');
      source.onmessage = (event: MessageEvent<string>) => {
        this._status.set('live');
        try {
          subscriber.next(JSON.parse(event.data) as Machine[]);
        } catch {
          // Ignore a malformed frame rather than tearing down the stream.
        }
      };
      source.onerror = () => this._status.set('error');

      return () => {
        source.close();
        this._status.set('idle');
      };
    });
  }
}

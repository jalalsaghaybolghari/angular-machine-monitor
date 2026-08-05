import { TestBed } from '@angular/core/testing';

import { Machine } from '@core/models/machine';
import { TelemetryStream } from './telemetry-stream';

const sample: Machine[] = [
  {
    tag: 'EXT-01',
    name: 'Extruder 1',
    line: 'Extrusion',
    status: 'running',
    temperatureC: 62,
    errorRate: 0.4,
    updatedAt: '2026-08-05T10:00:00.000Z',
    acknowledgedBy: null,
    acknowledgedAt: null,
  },
];

type Handler = ((ev?: unknown) => void) | null;

/** Minimal EventSource stand-in — jsdom has no real one. */
class FakeEventSource {
  static instances: FakeEventSource[] = [];
  onopen: Handler = null;
  onmessage: Handler = null;
  onerror: Handler = null;
  closed = false;
  constructor(public url: string) {
    FakeEventSource.instances.push(this);
  }
  close(): void {
    this.closed = true;
  }
}

describe('TelemetryStream', () => {
  let stream: TelemetryStream;
  const original = (globalThis as { EventSource?: unknown }).EventSource;

  beforeEach(() => {
    FakeEventSource.instances = [];
    (globalThis as { EventSource?: unknown }).EventSource = FakeEventSource;
    TestBed.configureTestingModule({ providers: [TelemetryStream] });
    stream = TestBed.inject(TelemetryStream);
  });

  afterEach(() => {
    (globalThis as { EventSource?: unknown }).EventSource = original;
  });

  it('tracks status through connect, message, error and teardown', () => {
    const received: Machine[][] = [];
    const sub = stream.connect().subscribe((m) => received.push(m));
    expect(stream.status()).toBe('connecting');

    const es = FakeEventSource.instances[0];
    expect(es.url).toBe('/api/telemetry/stream');

    es.onopen?.();
    expect(stream.status()).toBe('live');

    es.onmessage?.({ data: JSON.stringify(sample) });
    expect(received).toHaveLength(1);
    expect(received[0][0].tag).toBe('EXT-01');

    es.onerror?.();
    expect(stream.status()).toBe('error');

    sub.unsubscribe();
    expect(es.closed).toBe(true);
    expect(stream.status()).toBe('idle');
  });

  it('ignores a malformed frame without emitting or erroring', () => {
    const received: Machine[][] = [];
    stream.connect().subscribe((m) => received.push(m));
    const es = FakeEventSource.instances[0];
    es.onmessage?.({ data: 'not-json' });
    expect(received).toHaveLength(0);
    expect(stream.status()).toBe('live');
  });
});

import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { Machine } from '@core/models/machine';
import { TelemetryService } from '@core/telemetry/telemetry.service';
import { FleetStore } from './fleet-store';

const sample: Machine[] = [
  {
    tag: 'EXT-01',
    name: 'Extruder 1',
    line: 'Extrusion',
    status: 'running',
    temperatureC: 62,
    errorRate: 0.4,
    updatedAt: '2026-08-05T10:00:00.000Z',
  },
  {
    tag: 'EXT-02',
    name: 'Extruder 2',
    line: 'Extrusion',
    status: 'fault',
    temperatureC: 88,
    errorRate: 9,
    updatedAt: '2026-08-05T10:00:00.000Z',
  },
];

class FakeTelemetry {
  result: Observable<Machine[]> = of(sample);
  fetchMachines(): Observable<Machine[]> {
    return this.result;
  }
}

describe('FleetStore', () => {
  let store: FleetStore;
  let telemetry: FakeTelemetry;

  beforeEach(() => {
    telemetry = new FakeTelemetry();
    TestBed.configureTestingModule({
      providers: [FleetStore, { provide: TelemetryService, useValue: telemetry }],
    });
    store = TestBed.inject(FleetStore);
  });

  it('starts idle and empty', () => {
    expect(store.status()).toBe('idle');
    expect(store.total()).toBe(0);
  });

  it('loads machines and derives the summary', () => {
    store.load();
    expect(store.status()).toBe('ready');
    expect(store.total()).toBe(2);
    expect(store.summary()).toEqual({ running: 1, idle: 0, maintenance: 0, fault: 1 });
  });

  it('moves to error state when the fetch fails', () => {
    telemetry.result = throwError(() => new Error('offline'));
    store.load();
    expect(store.status()).toBe('error');
    expect(store.total()).toBe(0);
  });
});

import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';

import { HistoryPoint, Machine } from '@core/models/machine';
import { FleetStore } from '@core/state/fleet-store';
import { TelemetryService } from '@core/telemetry/telemetry.service';
import { StreamStatus, TelemetryStream } from '@core/telemetry/telemetry-stream';
import { MachineDetailPage } from './machine-detail-page';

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

const history: HistoryPoint[] = [
  { t: '2026-08-05T06:00:00.000Z', temperatureC: 60, errorRate: 1 },
  { t: '2026-08-05T07:00:00.000Z', temperatureC: 72, errorRate: 2 },
  { t: '2026-08-05T08:00:00.000Z', temperatureC: 65, errorRate: 1 },
];

class FakeTelemetry {
  fetchMachines(): Observable<Machine[]> {
    return of(sample);
  }
  acknowledge(): Observable<Machine> {
    return of(sample[0]);
  }
  fetchHistory(): Observable<HistoryPoint[]> {
    return of(history);
  }
}

class FakeStream {
  readonly status = signal<StreamStatus>('live');
  connect(): Observable<Machine[]> {
    // Emit the current fleet immediately, like the real SSE snapshot on connect.
    return of(sample);
  }
}

function setup(tag: string) {
  TestBed.configureTestingModule({
    imports: [MachineDetailPage],
    providers: [
      FleetStore,
      { provide: TelemetryService, useClass: FakeTelemetry },
      { provide: TelemetryStream, useClass: FakeStream },
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });
  const fixture = TestBed.createComponent(MachineDetailPage);
  fixture.componentRef.setInput('tag', tag);
  fixture.detectChanges();
  return fixture;
}

describe('MachineDetailPage', () => {
  it('renders the machine matching the tag', () => {
    const el = setup('EXT-01').nativeElement as HTMLElement;
    expect(el.querySelector('#detail-heading')?.textContent).toContain('Extruder 1');
    expect(el.querySelector('.detail__tag')?.textContent).toContain('EXT-01');
    expect(el.textContent).toContain('Extrusion');
  });

  it('shows a not-found message for an unknown tag', () => {
    const el = setup('NOPE-99').nativeElement as HTMLElement;
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('NOPE-99');
  });
});

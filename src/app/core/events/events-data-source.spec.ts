import { ListRange } from '@angular/cdk/collections';
import { Observable, Subject, of } from 'rxjs';

import { EventPage } from './event';
import { EventsDataSource, PAGE_SIZE } from './events-data-source';
import { EventQuery } from './events.service';

class FakeEvents {
  readonly calls: EventQuery[] = [];
  total = 250;
  fetch(query: EventQuery): Observable<EventPage> {
    this.calls.push(query);
    const offset = query.offset ?? 0;
    const limit = query.limit ?? PAGE_SIZE;
    const count = Math.max(0, Math.min(limit, this.total - offset));
    const items = Array.from({ length: count }, (_, i) => ({
      id: offset + i,
      at: '2026-08-05T10:00:00.000Z',
      machineTag: 'EXT-01',
      severity: 'info' as const,
      message: `event ${offset + i}`,
    }));
    return of({ items, total: this.total });
  }
}

describe('EventsDataSource', () => {
  it('fetches page 0 and exposes the total on setQuery', () => {
    const service = new FakeEvents();
    const source = new EventsDataSource(service);
    source.setQuery({ severity: 'info' });

    expect(service.calls).toHaveLength(1);
    expect(service.calls[0]).toMatchObject({ offset: 0, limit: PAGE_SIZE, severity: 'info' });
    expect(source.total()).toBe(250);
  });

  it('fetches the pages a scrolled range covers, once each', () => {
    const service = new FakeEvents();
    const source = new EventsDataSource(service);
    const viewChange = new Subject<ListRange>();
    const emitted: (unknown[] | undefined)[] = [];
    source.connect({ viewChange }).subscribe((data) => emitted.push(data));

    source.setQuery({});
    // Scroll so rows 150–260 are needed → pages 1 and 2.
    viewChange.next({ start: 150, end: 260 });
    viewChange.next({ start: 150, end: 260 }); // same range must not refetch

    const offsets = service.calls.map((c) => c.offset);
    expect(offsets).toEqual([0, PAGE_SIZE, 2 * PAGE_SIZE]);

    const latest = emitted.at(-1) as unknown[];
    expect(latest.length).toBe(250);
    expect(latest[150]).toMatchObject({ id: 150 });
    // A page that was never scrolled into stays a placeholder.
    expect(latest[300]).toBeUndefined();

    source.disconnect();
  });
});

import { CollectionViewer, DataSource } from '@angular/cdk/collections';
import { signal } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';

import { FleetEvent } from './event';
import { EventQuery, EventsService } from './events.service';

/** How many rows a single server request covers. */
export const PAGE_SIZE = 100;

/**
 * A CDK `DataSource` that server-pages the event log as the viewport scrolls,
 * so a 12k-row list costs a handful of requests and a near-constant number of
 * DOM nodes. Rows that haven't loaded yet surface as `undefined` placeholders.
 *
 * Filtering and sorting is a full reset (`setQuery`) — a different filter is a
 * different list, so cached pages are dropped and page 0 is fetched afresh.
 */
export class EventsDataSource extends DataSource<FleetEvent | undefined> {
  private readonly stream = new BehaviorSubject<(FleetEvent | undefined)[]>([]);
  private readonly fetchedPages = new Set<number>();
  private cache: (FleetEvent | undefined)[] = [];
  private query: EventQuery = {};
  private readonly subscription = new Subscription();

  private readonly _total = signal(0);
  /** Total rows matching the current filter (from the server). */
  readonly total = this._total.asReadonly();

  // Depend only on `fetch` so the source is trivial to fake in tests.
  constructor(private readonly events: Pick<EventsService, 'fetch'>) {
    super();
  }

  /** Apply a new filter/sort, dropping cached pages and reloading page 0. */
  setQuery(query: EventQuery): void {
    this.query = query;
    this.fetchedPages.clear();
    this.cache = [];
    this.stream.next(this.cache);
    this.fetchPage(0);
  }

  override connect(viewer: CollectionViewer): Observable<(FleetEvent | undefined)[]> {
    this.subscription.add(
      viewer.viewChange.subscribe((range) => {
        const first = Math.floor(range.start / PAGE_SIZE);
        const last = Math.floor((range.end - 1) / PAGE_SIZE);
        for (let page = first; page <= last; page += 1) {
          this.fetchPage(page);
        }
      }),
    );
    return this.stream;
  }

  override disconnect(): void {
    this.subscription.unsubscribe();
  }

  private fetchPage(page: number): void {
    if (page < 0 || this.fetchedPages.has(page)) {
      return;
    }
    this.fetchedPages.add(page);
    this.events
      .fetch({ ...this.query, offset: page * PAGE_SIZE, limit: PAGE_SIZE })
      .subscribe((result) => {
        this._total.set(result.total);
        if (this.cache.length !== result.total) {
          const resized: (FleetEvent | undefined)[] = new Array(result.total);
          for (let i = 0; i < this.cache.length && i < resized.length; i += 1) {
            resized[i] = this.cache[i];
          }
          this.cache = resized;
        }
        result.items.forEach((item, i) => {
          this.cache[page * PAGE_SIZE + i] = item;
        });
        this.stream.next(this.cache);
      });
  }
}

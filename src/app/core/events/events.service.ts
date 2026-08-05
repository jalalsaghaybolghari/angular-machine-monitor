import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { EventPage, EventSeverity } from './event';

/** How the log is ordered. */
export type EventSort = 'newest' | 'oldest' | 'severity';

/** Filter + sort + paging for an events fetch. */
export interface EventQuery {
  offset?: number;
  limit?: number;
  machineTag?: string;
  severity?: EventSeverity | '';
  sort?: EventSort;
}

/** The HTTP edge for the activity log. */
@Injectable({ providedIn: 'root' })
export class EventsService {
  private readonly http = inject(HttpClient);

  fetch(query: EventQuery): Observable<EventPage> {
    let params = new HttpParams();
    if (query.offset !== undefined) {
      params = params.set('offset', query.offset);
    }
    if (query.limit !== undefined) {
      params = params.set('limit', query.limit);
    }
    if (query.machineTag) {
      params = params.set('machineTag', query.machineTag.trim());
    }
    if (query.severity) {
      params = params.set('severity', query.severity);
    }
    if (query.sort) {
      params = params.set('sort', query.sort);
    }
    return this.http.get<EventPage>('/api/events', { params });
  }
}

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { AssistantAnswer } from './assistant';

/**
 * The only place that talks to the assistant API. A single stateless
 * request-response call — the server holds no conversation state, so neither
 * does this service.
 */
@Injectable({ providedIn: 'root' })
export class AssistantService {
  private readonly http = inject(HttpClient);

  ask(question: string, machineTag?: string): Observable<AssistantAnswer> {
    return this.http.post<AssistantAnswer>('/api/assistant/ask', { question, machineTag });
  }
}

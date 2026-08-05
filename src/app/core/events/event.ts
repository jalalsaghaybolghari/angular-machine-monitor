/** How serious an event is. Mirrors the server's `events/event.ts`. */
export type EventSeverity = 'info' | 'warning' | 'critical';

export const EVENT_SEVERITIES: readonly EventSeverity[] = ['info', 'warning', 'critical'] as const;

/** A single thing that happened to a machine — a state change or a sign-off. */
export interface FleetEvent {
  readonly id: number;
  readonly at: string;
  readonly machineTag: string;
  readonly severity: EventSeverity;
  readonly message: string;
}

/** A page of events plus the total matching the filter. */
export interface EventPage {
  readonly items: FleetEvent[];
  readonly total: number;
}

/** How serious an event is. Drives colour + glyph on the client. */
export type EventSeverity = 'info' | 'warning' | 'critical';

/** A single thing that happened to a machine — a state change or a sign-off. */
export interface FleetEvent {
  id: number;
  /** ISO-8601 time the event occurred. */
  at: string;
  machineTag: string;
  severity: EventSeverity;
  message: string;
}

/** A page of events plus the total matching the filter (for "load more"). */
export interface EventPage {
  items: FleetEvent[];
  total: number;
}

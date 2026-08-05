import { Injectable, OnModuleInit } from '@nestjs/common';

import { EventPage, EventSeverity, FleetEvent } from './event';

export interface EventQuery {
  offset?: number;
  limit?: number;
  machineTag?: string;
  severity?: EventSeverity;
}

const LINE_PREFIXES = ['EXT', 'INJ', 'ASM', 'PKG'] as const;
const PER_LINE = 6;
const BACKLOG = 260;
const BACKLOG_SPAN_MS = 8 * 60 * 60 * 1000;

/**
 * The fleet's activity log. It holds a seeded backlog so the feed is never
 * empty on a fresh boot, and the telemetry simulator appends to it as machines
 * change state and supervisors acknowledge faults.
 *
 * In-memory and capped-free for now; server-side paging keeps the client honest
 * about volume (the virtualised event log builds on this endpoint later).
 */
@Injectable()
export class EventsService implements OnModuleInit {
  private events: FleetEvent[] = [];
  private nextId = 1;

  onModuleInit(): void {
    this.events = seedBacklog(() => this.nextId++);
    this.nextId = this.events.length + 1;
  }

  /** Append a new event at the current time and return it. */
  record(machineTag: string, severity: EventSeverity, message: string): FleetEvent {
    const event: FleetEvent = {
      id: this.nextId++,
      at: new Date().toISOString(),
      machineTag,
      severity,
      message,
    };
    this.events.push(event);
    return event;
  }

  /** Newest-first page of events matching the filter, with the total count. */
  list(query: EventQuery): EventPage {
    const tag = query.machineTag?.trim().toLowerCase();
    const filtered = this.events
      .filter((e) => (query.severity ? e.severity === query.severity : true))
      .filter((e) => (tag ? e.machineTag.toLowerCase().includes(tag) : true))
      .sort((a, b) => b.id - a.id);

    const offset = Math.max(0, Math.trunc(query.offset ?? 0));
    const limit = Math.min(200, Math.max(1, Math.trunc(query.limit ?? 50)));
    return { items: filtered.slice(offset, offset + limit), total: filtered.length };
  }
}

function allTags(): string[] {
  const tags: string[] = [];
  for (const prefix of LINE_PREFIXES) {
    for (let i = 1; i <= PER_LINE; i += 1) {
      tags.push(`${prefix}-${String(i).padStart(2, '0')}`);
    }
  }
  return tags;
}

// Deterministic backlog: one event every ~1.85 min over the last 8 hours, so a
// fresh boot always shows the same believable history (no Math.random).
function seedBacklog(nextId: () => number): FleetEvent[] {
  const tags = allTags();
  const now = Date.now();
  const step = BACKLOG_SPAN_MS / BACKLOG;
  const out: FleetEvent[] = [];
  for (let i = 0; i < BACKLOG; i += 1) {
    const tag = tags[i % tags.length];
    const roll = (i * 7 + 3) % 20;
    const { severity, verb } = classify(roll);
    out.push({
      id: nextId(),
      at: new Date(now - (BACKLOG - i) * step).toISOString(),
      machineTag: tag,
      severity,
      message: `${tag} ${verb}`,
    });
  }
  return out;
}

function classify(roll: number): { severity: EventSeverity; verb: string } {
  if (roll === 0) {
    return { severity: 'critical', verb: 'entered fault' };
  }
  if (roll < 4) {
    return { severity: 'warning', verb: 'temperature elevated' };
  }
  if (roll < 7) {
    return { severity: 'info', verb: 'moved to maintenance' };
  }
  if (roll < 12) {
    return { severity: 'info', verb: 'returned to running' };
  }
  return { severity: 'info', verb: 'reported idle' };
}

import { Controller, Get, Query } from '@nestjs/common';

import { EventPage, EventSeverity } from './event';
import { EventsService } from './events.service';

const SEVERITIES: readonly EventSeverity[] = ['info', 'warning', 'critical'];

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  /**
   * GET /api/events — newest-first, server-paged activity log.
   * Query: `offset`, `limit`, `machineTag` (substring), `severity`.
   */
  @Get()
  list(
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
    @Query('machineTag') machineTag?: string,
    @Query('severity') severity?: string,
  ): EventPage {
    return this.events.list({
      offset: toInt(offset),
      limit: toInt(limit),
      machineTag,
      severity: isSeverity(severity) ? severity : undefined,
    });
  }
}

function toInt(value: string | undefined): number | undefined {
  const parsed = Number(value);
  return value !== undefined && Number.isFinite(parsed) ? parsed : undefined;
}

function isSeverity(value: string | undefined): value is EventSeverity {
  return value !== undefined && (SEVERITIES as readonly string[]).includes(value);
}

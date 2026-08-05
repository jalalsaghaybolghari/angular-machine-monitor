import {
  Controller,
  Get,
  MessageEvent,
  Param,
  Post,
  Query,
  Req,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

import { AuthedRequest, RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { HistoryPoint, Machine } from './machine';
import { TelemetryService } from './telemetry.service';

const EIGHT_HOURS_MS = 8 * 60 * 60 * 1000;

@Controller()
export class TelemetryController {
  constructor(private readonly telemetry: TelemetryService) {}

  /** GET /api/machines — current snapshot of the whole fleet. */
  @Get('machines')
  machines(): Machine[] {
    return this.telemetry.list();
  }

  /**
   * GET /api/telemetry/stream — Server-Sent Events pushing a fresh fleet
   * snapshot on every simulator tick. Public, like the snapshot endpoint:
   * EventSource cannot send an Authorization header, and telemetry is not
   * sensitive. The client route that shows it is still auth-guarded.
   */
  @Sse('telemetry/stream')
  stream(): Observable<MessageEvent> {
    return this.telemetry.stream().pipe(map((machines): MessageEvent => ({ data: machines })));
  }

  /**
   * GET /api/machines/:tag/history — downsampled temperature/error trail.
   * Defaults to the last 8 hours at 240 points; `from`/`to` (epoch ms) and
   * `points` let the client refetch a narrower window at higher resolution.
   */
  @Get('machines/:tag/history')
  history(
    @Param('tag') tag: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('points') points?: string,
  ): HistoryPoint[] {
    const toMs = numberOr(to, Date.now());
    const fromMs = numberOr(from, toMs - EIGHT_HOURS_MS);
    const count = Math.min(1000, Math.max(2, Math.trunc(numberOr(points, 240))));
    return this.telemetry.history(tag, Math.min(fromMs, toMs), Math.max(fromMs, toMs), count);
  }

  /**
   * POST /api/machines/:tag/acknowledge — supervisor acknowledges a fault.
   * The guard is the real check; the client's `*mmHasRole` only hides the button.
   */
  @Post('machines/:tag/acknowledge')
  @UseGuards(RolesGuard)
  @Roles('supervisor')
  acknowledge(@Param('tag') tag: string, @Req() req: AuthedRequest): Machine {
    const username = req.user?.username ?? 'unknown';
    return this.telemetry.acknowledge(tag, username);
  }
}

/** Parse a query value to a finite number, falling back when absent/invalid. */
function numberOr(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return value !== undefined && Number.isFinite(parsed) ? parsed : fallback;
}

import { Controller, Get, MessageEvent, Param, Post, Req, Sse, UseGuards } from '@nestjs/common';
import { Observable, map } from 'rxjs';

import { AuthedRequest, RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Machine } from './machine';
import { TelemetryService } from './telemetry.service';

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

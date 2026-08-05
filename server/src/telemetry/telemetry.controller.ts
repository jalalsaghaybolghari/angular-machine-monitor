import { Controller, Get } from '@nestjs/common';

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
}

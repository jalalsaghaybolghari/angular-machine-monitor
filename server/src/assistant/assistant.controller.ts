import { Body, Controller, Post } from '@nestjs/common';

import { AssistantService } from './assistant.service';
import { AskRequest, AssistantAnswer } from './assistant.types';

@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  /**
   * POST /api/assistant/ask — a grounded answer with citations, or a refusal.
   * Public and read-only, like the telemetry snapshot: it exposes maintenance
   * guidance, and it runs on the offline provider with no credentials.
   */
  @Post('ask')
  ask(@Body() body: AskRequest): AssistantAnswer {
    return this.assistant.ask(body ?? {});
  }
}

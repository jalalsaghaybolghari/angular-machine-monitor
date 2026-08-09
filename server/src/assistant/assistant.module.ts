import { Module } from '@nestjs/common';

import { EventsModule } from '../events/events.module';
import { TelemetryModule } from '../telemetry/telemetry.module';
import { AssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';
import { LLM_PROVIDER, OfflineProvider } from './llm-provider';

@Module({
  imports: [TelemetryModule, EventsModule],
  controllers: [AssistantController],
  providers: [AssistantService, { provide: LLM_PROVIDER, useClass: OfflineProvider }],
})
export class AssistantModule {}

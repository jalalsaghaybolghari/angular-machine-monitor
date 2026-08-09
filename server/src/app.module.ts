import { Module } from '@nestjs/common';

import { AssistantModule } from './assistant/assistant.module';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { TelemetryModule } from './telemetry/telemetry.module';

@Module({
  imports: [AuthModule, EventsModule, TelemetryModule, AssistantModule],
})
export class AppModule {}

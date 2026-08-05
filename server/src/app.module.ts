import { Module } from '@nestjs/common';

import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { TelemetryModule } from './telemetry/telemetry.module';

@Module({
  imports: [AuthModule, EventsModule, TelemetryModule],
})
export class AppModule {}

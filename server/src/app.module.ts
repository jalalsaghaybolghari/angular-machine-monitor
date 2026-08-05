import { Module } from '@nestjs/common';

import { AuthModule } from './auth/auth.module';
import { TelemetryModule } from './telemetry/telemetry.module';

@Module({
  imports: [AuthModule, TelemetryModule],
})
export class AppModule {}

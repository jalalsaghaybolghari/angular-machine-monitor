import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';

/**
 * Bootstraps the API on :3000. In development the Angular dev server proxies
 * `/api/*` here (see proxy.conf.json), so the browser only ever talks to :4200
 * and there is no CORS surface to configure.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`[api] listening on http://localhost:${port}/api`);
}

void bootstrap();

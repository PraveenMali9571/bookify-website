import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { ENV } from './config/env.js';
import { authService } from './modules/auth/auth.service.js';
import { pricingService } from './modules/pricing/pricing.service.js';
import { blogController } from './modules/blogs/blog.controller.js';

async function bootstrap() {
  console.log('----------------------------------------------------');
  console.log('Starting Bookify REST API (Modular Monolith)...');
  console.log('Location: Udaipur, Rajasthan, India');
  console.log('----------------------------------------------------');

  // Connect Database
  await connectDatabase();

  // Initialize and seed default operational data if empty
  await authService.seedInitialAdminIfEmpty();
  await pricingService.seedDefaultRulesIfEmpty();
  await blogController.seedSampleBlogsIfEmpty();

  const app = createApp();

  const server = app.listen(ENV.PORT, () => {
    console.log(`[Bookify API] Server actively listening on port ${ENV.PORT} (Prefix: ${ENV.API_PREFIX})`);
    console.log(`[Bookify API] Health check available at: http://localhost:${ENV.PORT}/health`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n[Bookify API] Received ${signal}. Gracefully shutting down...`);
    server.close(() => {
      console.log('[Bookify API] Closed remaining connections. Exiting process.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[Bookify API] Fatal startup error:', err);
  process.exit(1);
});


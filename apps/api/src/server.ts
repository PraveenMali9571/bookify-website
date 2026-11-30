import { connectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { ENV } from './config/env.js';
import { authService } from './modules/auth/auth.service.js';
import { pricingService } from './modules/pricing/pricing.service.js';
import { blogController } from './modules/blogs/blog.controller.js';
import { sheetsService } from './modules/sheets/sheets.service.js';
import { pdfService } from './modules/bookings/pdf.service.js';
import { initSocketServer, closeSocketServer } from './modules/notifications/socket.server.js';

async function bootstrap() {
  console.log('----------------------------------------------------');
  console.log('Starting Bookify REST API (Modular Monolith)...');
  console.log('Location: Udaipur, Rajasthan, India');
  console.log('----------------------------------------------------');

  // Connect Database
  await connectDatabase();

  // Initialize and seed default operational data if database is connected
  const mongoose = (await import('mongoose')).default;
  if (mongoose.connection.readyState === 1) {
    await authService.seedInitialAdminIfEmpty();
    await pricingService.seedDefaultRulesIfEmpty();
    await blogController.seedSampleBlogsIfEmpty();
    sheetsService.startSyncWorker();
    pdfService.startPdfWorker();
  } else {
    console.log('[Bookify API] Database offline. Seeding skipped until MONGODB_URI is configured.');
  }

  const app = createApp();

  const server = app.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`[Bookify API] Server actively listening on http://localhost:${ENV.PORT} (Prefix: ${ENV.API_PREFIX})`);
    console.log(`[Bookify API] Health check available at: http://localhost:${ENV.PORT}/health`);
  });
  initSocketServer(server);

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`[Bookify API] Port ${ENV.PORT} is already in use.`);
      console.warn(`[Bookify API] Retrying on fallback port ${ENV.PORT + 1}...`);
      const fallbackServer = app.listen(ENV.PORT + 1, '0.0.0.0', () => {
        console.log(`[Bookify API] Server running on fallback http://localhost:${ENV.PORT + 1}`);
      });
    } else {
      console.error('[Bookify API] Server error:', err);
    }
  });

  const shutdown = (signal: string) => {
    console.log(`\n[Bookify API] Received ${signal}. Gracefully shutting down...`);
    sheetsService.stopSyncWorker();
    pdfService.stopPdfWorker();
    closeSocketServer();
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


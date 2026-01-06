import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { limiter } from './middleware/rateLimiter.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import shipmentsRoutes from './modules/shipments/shipments.routes.js';
import galleryRoutes from './modules/gallery/gallery.routes.js';
import notificationsRoutes from './modules/notifications/notifications.routes.js';
import uploadsRoutes from './modules/uploads/uploads.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import contactRoutes from './modules/contact/contact.routes.js';
import containersRoutes from './modules/containers/containers.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';

const app = new Hono();

// Global Middlewares
app.use('*', cors());
app.use('*', logger());
app.use('*', limiter);
app.use('*', errorHandler);

// Error handler
app.onError(async (error, c) => {
  console.error('Error:', error);
  if (error && typeof error === 'object' && 'statusCode' in error && 'code' in error) {
    // For CustomError instances, return consistent payload
    const customError = error as any;
    return c.json({
      code: customError.code,
      message: customError.message,
      details: customError.details || undefined
    }, customError.statusCode);
  }

  // For unknown errors, return consistent payload
  return c.json({
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Internal Server Error'
  }, 500);
});

// Routes
app.route('/api/auth', authRoutes);
app.route('/api/users', usersRoutes);
app.route('/api/shipments', shipmentsRoutes);
app.route('/api/gallery', galleryRoutes);
app.route('/api/notifications', notificationsRoutes);
app.route('/api/uploads', uploadsRoutes);
app.route('/api/dashboard', dashboardRoutes);
app.route('/api/contact', contactRoutes);
app.route('/api/containers', containersRoutes);
app.route('/api/payments', paymentsRoutes);

// Health check
app.get('/health', (c) => c.json({ status: 'OK' }));

export default app;
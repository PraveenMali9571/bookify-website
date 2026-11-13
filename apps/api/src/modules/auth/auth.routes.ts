import { Router } from 'express';
import { authController } from './auth.controller.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { rateLimiter } from '../../middleware/rateLimiter.middleware.js';
import { LoginRequestSchema } from '@bookify/validation';

const router = Router();

// POST /api/v1/auth/login - Rate limited
router.post(
  '/login',
  rateLimiter(10, 60 * 1000), // Max 10 attempts per minute
  validateRequest(LoginRequestSchema),
  (req, res) => authController.login(req, res)
);

// GET /api/v1/auth/me - Protected
router.get('/me', authenticateJwt, (req, res) => authController.me(req, res));

export default router;


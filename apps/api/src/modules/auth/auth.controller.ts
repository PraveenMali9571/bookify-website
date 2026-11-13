import { Request, Response } from 'express';
import { authService } from './auth.service.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';

export class AuthController {
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);

      await logAuditEvent({
        action: 'USER_LOGIN',
        performedBy: result.user.id,
        userEmail: result.user.email,
        targetEntity: 'User',
        targetId: result.user.id,
        ipAddress: req.ip,
      });

      sendSuccess(res, result, 'Login successful');
    } catch (error: any) {
      sendError(res, error.message || 'Login failed', 401);
    }
  }

  async me(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      sendError(res, 'Not authenticated', 401);
      return;
    }
    sendSuccess(res, req.user, 'Current user profile');
  }
}

export const authController = new AuthController();


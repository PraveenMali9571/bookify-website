import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { Permission, UserRole } from '@bookify/shared-types';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  permissions: Permission[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export const authenticateJwt = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Authentication required. Missing or malformed token.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as any;

    // Strict partition: Customer tokens cannot be used for administrative operations
    if (decoded.type === 'CUSTOMER_AUTH') {
      res.status(403).json({
        success: false,
        error: 'Access Denied: Customer credentials cannot be used for administrative operations.',
      });
      return;
    }

    req.user = decoded as AuthenticatedUser;
    next();
  } catch (err) {
    res.status(401).json({
      success: false,
      error: 'Invalid or expired token.',
    });
  }
};


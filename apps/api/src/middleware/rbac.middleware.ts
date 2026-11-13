import { Request, Response, NextFunction } from 'express';
import { Permission, UserRole } from '@bookify/shared-types';

export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized. Please sign in.' });
      return;
    }

    if (req.user.role === 'SUPER_ADMIN' || allowedRoles.includes(req.user.role)) {
      next();
      return;
    }

    res.status(403).json({
      success: false,
      error: `Forbidden. Role '${req.user.role}' lacks authorization for this resource.`,
    });
  };
};

export const requirePermission = (permission: Permission) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized. Please sign in.' });
      return;
    }

    // Super Admin has all permissions
    if (req.user.role === 'SUPER_ADMIN' || req.user.permissions.includes(permission)) {
      next();
      return;
    }

    res.status(403).json({
      success: false,
      error: `Access Denied: Missing required permission '${permission}'.`,
    });
  };
};


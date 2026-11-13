import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel, UserDocument } from '../users/user.model.js';
import { ENV } from '../../config/env.js';
import { Permission, UserRole } from '@bookify/shared-types';

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  SUPER_ADMIN: [
    'pricing.view',
    'pricing.calculate',
    'pricing.create',
    'pricing.update',
    'pricing.publish',
    'pricing.history.view',
    'bookings.view',
    'bookings.manage',
    'leads.view',
    'leads.manage',
    'documents.view',
    'documents.manage',
    'blogs.manage',
    'users.manage',
    'sheets.sync',
    'audit.view',
  ],
  OPERATIONS: [
    'bookings.view',
    'bookings.manage',
    'leads.view',
    'leads.manage',
    'documents.view',
    'sheets.sync',
  ],
  PRICING_OFFICER: [
    'pricing.view',
    'pricing.calculate',
    'pricing.create',
    'pricing.update',
    'pricing.history.view',
  ],
  CONTENT_EDITOR: [
    'blogs.manage',
    'documents.view',
  ],
};

export class AuthService {
  async login(email: string, pass: string): Promise<{ token: string; user: any }> {
    const isDbConnected = mongoose.connection.readyState === 1;

    // Safe development fallback strictly disabled in production
    if (!isDbConnected) {
      if (ENV.NODE_ENV === 'production') {
        throw new Error('Database connection unavailable. Administrative access blocked.');
      }
      console.log('[Bookify Auth] MongoDB is offline. Checking fallback dev credentials for:', email);
      if (email.toLowerCase() === 'admin@bookify.in' && pass === 'BookifyAdmin@2026') {
        const mockUser = {
          id: 'dev-admin-id-001',
          name: 'Bookify Administrator',
          email: 'admin@bookify.in',
          mobile: '9571612594',
          role: 'SUPER_ADMIN' as UserRole,
          permissions: DEFAULT_ROLE_PERMISSIONS.SUPER_ADMIN,
        };

        const token = jwt.sign(mockUser, ENV.JWT_SECRET, { expiresIn: '7d' });
        return { token, user: mockUser };
      } else {
        throw new Error('Invalid email or password.');
      }
    }

    const user = await UserModel.findOne({ email: email.toLowerCase() });
    if (!user || !user.isActive) {
      throw new Error('Invalid email or inactive account.');
    }

    const isMatch = await user.comparePassword(pass);
    if (!isMatch) {
      throw new Error('Invalid password.');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = jwt.sign(
      {
        id: user._id.toString(),
        email: user.email,
        role: user.role,
        permissions: user.permissions,
      },
      ENV.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return {
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        permissions: user.permissions,
      },
    };
  }

  async seedInitialAdminIfEmpty(): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      if (!isDbConnected) return;

      const count = await UserModel.countDocuments();
      if (count === 0) {
        const hashedPassword = await bcrypt.hash('BookifyAdmin@2026', 10);
        await UserModel.create({
          name: 'Bookify Administrator',
          email: 'admin@bookify.in',
          mobile: '9571612594',
          passwordHash: hashedPassword,
          role: 'SUPER_ADMIN',
          permissions: DEFAULT_ROLE_PERMISSIONS.SUPER_ADMIN,
          isActive: true,
        });
        console.log('[Bookify Auth] Initial Super Admin account seeded: admin@bookify.in / BookifyAdmin@2026');
      }
    } catch (err) {
      console.warn('[Bookify Auth] Admin seeding skipped or database not ready yet.');
    }
  }
}

export const authService = new AuthService();

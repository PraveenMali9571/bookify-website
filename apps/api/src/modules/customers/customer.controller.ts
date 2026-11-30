import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import {
  customerService,
  DatabaseUnavailableError,
  CUSTOMER_JWT_SECRET,
  CUSTOMER_REFRESH_SECRET,
} from './customer.service.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { localStorageService } from '../storage/localStorage.service.js';

function getCustomerCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
  };
}

function handleCustomerError(res: Response, err: any, fallbackMessage: string, defaultStatus = 400): void {
  if (err instanceof DatabaseUnavailableError || err?.statusCode === 503) {
    sendError(res, err.message || 'Database temporarily unavailable', 503);
    return;
  }
  sendError(res, err?.message || fallbackMessage, defaultStatus);
}

export class CustomerController {
  // Public Customer Registration
  async register(req: Request, res: Response): Promise<void> {
    try {
      const result = await customerService.register(req.body);
      sendSuccess(res, result, result.message, 201);
    } catch (err: any) {
      handleCustomerError(res, err, 'Registration failed', 400);
    }
  }

  // Public Verify Password Setup Token
  async verifySetupToken(req: Request, res: Response): Promise<void> {
    try {
      const token = req.query.token as string;
      if (!token) {
        sendError(res, 'Setup token is required', 400);
        return;
      }
      const result = await customerService.verifySetupToken(token);
      sendSuccess(res, result, 'Token is valid');
    } catch (err: any) {
      sendError(res, err.message || 'Invalid or expired setup token', 400);
    }
  }

  // Public Setup Password (Consumes Token)
  async setupPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, password } = req.body;
      const result = await customerService.setupPassword(token, password);
      sendSuccess(res, result, 'Password has been set successfully. You can now log in.');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to set password', 400);
    }
  }

  // Public Customer Login
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { identifier, password } = req.body;
      const result = await customerService.login(identifier, password);

      const cookieOptions = getCustomerCookieOptions();

      res.cookie('bookify_customer_token', result.token, {
        ...cookieOptions,
        maxAge: 60 * 60 * 1000, // 1 hour
      });

      res.cookie('bookify_customer_refresh', result.refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      sendSuccess(res, result, 'Login successful');
    } catch (err: any) {
      sendError(res, err.message || 'Login failed', 401);
    }
  }

  // Refresh Customer Token (HttpOnly Cookie, Body, or Header)
  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const refreshToken =
        req.cookies?.bookify_customer_refresh ||
        req.body?.refreshToken ||
        (req.headers['x-refresh-token'] as string);

      if (!refreshToken) {
        sendError(res, 'Refresh token missing', 401);
        return;
      }

      const result = await customerService.refreshToken(refreshToken);

      const cookieOptions = getCustomerCookieOptions();

      res.cookie('bookify_customer_token', result.token, {
        ...cookieOptions,
        maxAge: 60 * 60 * 1000, // 1 hour
      });

      res.cookie('bookify_customer_refresh', result.refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      sendSuccess(res, result, 'Token refreshed successfully');
    } catch (err: any) {
      const cookieOptions = getCustomerCookieOptions();
      res.clearCookie('bookify_customer_token', cookieOptions);
      res.clearCookie('bookify_customer_refresh', cookieOptions);
      sendError(res, err.message || 'Token refresh failed', 401);
    }
  }

  // Customer Logout (Revocation & Cookie Cleanup)
  async logout(req: Request, res: Response): Promise<void> {
    const cookieOptions = getCustomerCookieOptions();
    try {
      let customerId = req.customer?.id;

      // Resolve customer ID from HttpOnly cookies even if access token already expired
      if (!customerId && req.cookies?.bookify_customer_token) {
        try {
          const decoded = jwt.verify(req.cookies.bookify_customer_token, CUSTOMER_JWT_SECRET, {
            audience: 'bookify-customer',
            issuer: 'bookify-api',
            ignoreExpiration: true,
          }) as any;
          if (decoded?.type === 'CUSTOMER_AUTH' && decoded?.id) {
            customerId = String(decoded.id);
          }
        } catch {
          // Fallback to refresh cookie
        }
      }

      if (!customerId && req.cookies?.bookify_customer_refresh) {
        try {
          const decoded = jwt.verify(req.cookies.bookify_customer_refresh, CUSTOMER_REFRESH_SECRET, {
            audience: 'bookify-customer',
            issuer: 'bookify-api',
            ignoreExpiration: true,
          }) as any;
          if (decoded?.type === 'CUSTOMER_REFRESH' && decoded?.id) {
            customerId = String(decoded.id);
          }
        } catch {
          // Ignore malformed token on logout
        }
      }

      if (customerId) {
        await customerService.logout(customerId);
      }

      res.clearCookie('bookify_customer_token', cookieOptions);
      res.clearCookie('bookify_customer_refresh', cookieOptions);

      sendSuccess(res, { success: true }, 'Logged out successfully');
    } catch (err: any) {
      res.clearCookie('bookify_customer_token', cookieOptions);
      res.clearCookie('bookify_customer_refresh', cookieOptions);
      sendSuccess(res, { success: true }, 'Logged out');
    }
  }

  // Protected Customer Profile
  async me(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Customer not authenticated', 401);
      return;
    }
    try {
      const profile = await customerService.getProfile(req.customer.id);
      sendSuccess(res, profile, 'Customer profile');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch customer profile', 500);
    }
  }

  async updateAddress(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Customer not authenticated', 401);
      return;
    }
    try {
      const updated = await customerService.updateAddress(req.customer.id, req.body);
      sendSuccess(res, updated, 'Customer profile address updated successfully');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to update customer address', 400);
    }
  }

  async uploadBusinessLogo(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Customer not authenticated', 401);
      return;
    }
    try {
      const { mimeType, dataBase64 } = req.body;
      const saved = await localStorageService.saveBusinessLogo(req.customer.id, mimeType, dataBase64);
      sendSuccess(res, saved, 'Business logo uploaded successfully', 201);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to upload business logo', 400);
    }
  }

  async getBusinessLogo(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Customer not authenticated', 401);
      return;
    }
    const fileName = String(req.params.fileName || '');
    const isOwner =
      fileName.startsWith(`${req.customer.id}-`) ||
      fileName.startsWith(`${req.customer.mobile}-`);

    if (!isOwner) {
      sendError(res, 'Access denied to this business logo', 403);
      return;
    }

    const file = await localStorageService.readBusinessLogo(fileName);
    if (!file) {
      sendError(res, 'Business logo not found', 404);
      return;
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(file.buffer);
  }

  async updateBusinessProfile(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Customer not authenticated', 401);
      return;
    }
    try {
      const updated = await customerService.updateBusinessProfile(req.customer.id, req.body);
      sendSuccess(res, updated, 'Business profile updated successfully');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to update business profile', 400);
    }
  }

  // ------------------------------------------
  // Admin Endpoints
  // ------------------------------------------

  async adminGetCustomers(req: Request, res: Response): Promise<void> {
    try {
      const { status, search, page, limit } = req.query;
      const result = await customerService.getCustomers({
        status: status as string,
        search: search as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
      });
      sendSuccess(res, result, 'Customers retrieved');
    } catch (err: any) {
      handleCustomerError(res, err, 'Failed to retrieve customers', 500);
    }
  }

  async adminGetCustomerById(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const customer = await customerService.getCustomerById(id);
      if (!customer) {
        sendError(res, 'Customer not found', 404);
        return;
      }
      sendSuccess(res, customer, 'Customer detail retrieved');
    } catch (err: any) {
      handleCustomerError(res, err, 'Failed to fetch customer', 500);
    }
  }

  async adminApproveCustomer(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const result = await customerService.approveCustomer(id, {
        id: req.user?.id || 'admin',
        email: req.user?.email,
      });
      sendSuccess(
        res,
        result,
        `Customer approved successfully. Customer ID ${result.customerId}${result.loginId ? ` (${result.loginId})` : ''} active.`
      );
    } catch (err: any) {
      handleCustomerError(res, err, 'Failed to approve customer', 400);
    }
  }

  async adminRejectCustomer(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const { reason } = req.body;
      const result = await customerService.rejectCustomer(id, reason, {
        id: req.user?.id || 'admin',
        email: req.user?.email,
      });
      sendSuccess(res, result, 'Customer registration rejected.');
    } catch (err: any) {
      handleCustomerError(res, err, 'Failed to reject customer', 400);
    }
  }

  async adminSuspendCustomer(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const { reason } = req.body;
      const result = await customerService.suspendCustomer(id, reason, {
        id: req.user?.id || 'admin',
        email: req.user?.email,
      });
      sendSuccess(res, result, 'Customer account suspended.');
    } catch (err: any) {
      handleCustomerError(res, err, 'Failed to suspend customer', 400);
    }
  }
}

export const customerController = new CustomerController();

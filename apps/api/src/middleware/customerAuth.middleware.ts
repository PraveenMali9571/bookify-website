import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { CustomerModel } from '../modules/customers/customer.model.js';
import { ENV } from '../config/env.js';

const CUSTOMER_JWT_SECRET = process.env.CUSTOMER_JWT_SECRET || `${ENV.JWT_SECRET}:customer`;

export interface AuthenticatedCustomer {
  id: string;
  customerId: string;
  customerCode?: string;
  loginId?: string;
  mobile: string;
  fullName: string;
  email?: string;
  registeredAddress: any;
  status: string;
}

declare global {
  namespace Express {
    interface Request {
      customer?: AuthenticatedCustomer;
    }
  }
}

export const authenticateCustomerJwt = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies?.bookify_customer_token) {
    token = req.cookies.bookify_customer_token;
  }

  if (!token) {
    res.status(401).json({
      success: false,
      error: 'Authentication required. Missing or malformed token.',
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, CUSTOMER_JWT_SECRET, {
      audience: 'bookify-customer',
      issuer: 'bookify-api',
    }) as any;

    if (decoded.type !== 'CUSTOMER_AUTH') {
      res.status(403).json({
        success: false,
        error: 'Access Denied: Invalid token audience or type.',
      });
      return;
    }

    const isDbConnected = mongoose.connection.readyState === 1;

    if (isDbConnected) {
      const customer = await CustomerModel.findById(decoded.id);

      if (!customer) {
        res.status(401).json({
          success: false,
          error: 'Customer account no longer exists.',
        });
        return;
      }

      if (customer.status !== 'APPROVED') {
        res.status(403).json({
          success: false,
          error: `Account access blocked. Account status is ${customer.status}.`,
        });
        return;
      }

      if ((customer.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
        res.status(401).json({
          success: false,
          error: 'Session expired due to a recent password change or security update. Please sign in again.',
        });
        return;
      }

      req.customer = {
        id: customer._id.toString(),
        customerId: customer.customerId || '',
        customerCode: customer.customerCode || undefined,
        loginId: customer.loginId || undefined,
        mobile: customer.mobile,
        fullName: customer.fullName,
        email: customer.email,
        registeredAddress: customer.registeredAddress,
        status: customer.status,
      };
    } else {
      // Dev memory mode fallback
      req.customer = {
        id: decoded.id,
        customerId: decoded.customerId || 'BK-CUS-DEV001',
        customerCode: decoded.customerCode || 'DEV',
        loginId: decoded.loginId || 'DEV-000001',
        mobile: decoded.mobile,
        fullName: 'Dev Customer',
        registeredAddress: {
          addressLine1: 'Dev Road',
          city: 'Udaipur',
          state: 'Rajasthan',
          pincode: '313001',
        },
        status: decoded.status || 'APPROVED',
      };
    }

    next();
  } catch (err: any) {
    res.status(401).json({
      success: false,
      error: 'Invalid or expired customer session. Please log in again.',
    });
  }
};

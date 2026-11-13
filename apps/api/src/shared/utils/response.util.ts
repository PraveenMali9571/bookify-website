import { Response } from 'express';

export function sendSuccess<T>(res: Response, data: T, message?: string, statusCode = 200): void {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(res: Response, error: string, statusCode = 400, details?: any): void {
  res.status(statusCode).json({
    success: false,
    error,
    details,
  });
}


import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger.js';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  logger.error(`Error processing [${req.method}] ${req.url}:`, err);

  let statusCode: number = err?.statusCode || err?.status || 500;
  let message: string =
    err?.message || (typeof err === 'string' ? err : err?.error) || 'Internal Server Error';

  if (!err?.statusCode) {
    if (err?.name === 'ValidationError' || err?.name === 'CastError' || err?.type === 'entity.parse.failed') {
      statusCode = 400;
    } else if (err?.code === 11000) {
      statusCode = 409;
      const dupField = err?.keyPattern ? Object.keys(err.keyPattern).join(', ') : 'record';
      message = `Duplicate value for ${dupField}.`;
    } else if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
      statusCode = 401;
    }
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV !== 'production' && {
      errorName: err?.name,
      stack: err?.stack,
    }),
  });
};


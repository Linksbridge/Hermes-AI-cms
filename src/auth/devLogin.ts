import type { RequestHandler } from 'express';
import type { User } from '../core/types';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export function devLoginMiddleware(): RequestHandler {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Dev login cannot be used in production');
  }
  return (req, _res, next) => {
    req.user = { id: 'dev-user-1', name: 'Dev User', email: 'dev@localhost', role: 'admin' };
    next();
  };
}

export function requireAuth(): RequestHandler {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    next();
  };
}

import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors';
import type { AuthPrincipal, AuthService } from './authService';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      principal?: AuthPrincipal;
    }
  }
}

/** Requires a valid "Authorization: Bearer <jwt>" header. */
export function requireAuth(auth: AuthService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError();
    }
    req.principal = auth.verifyToken(token);
    next();
  };
}

/** Must run after requireAuth. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.principal?.role !== 'admin') {
    throw new ForbiddenError('Admin access required');
  }
  next();
};

/** Reads the principal set by requireAuth (throws if the route forgot it). */
export function principalOf(req: Request): AuthPrincipal {
  if (!req.principal) throw new UnauthorizedError();
  return req.principal;
}

import { Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { AuthedRequest } from './authMiddleware';
import { RbacService } from '../../services/RbacService';
import { UnauthorizedError } from '../../domain/errors/AppError';

const rbac = new RbacService();

/**
 * Express middleware factory: requires the caller to hold at least
 * `minimumRole` in the organization identified by `req.params[orgParam]`.
 */
export function requireRole(minimumRole: Role, orgParam = 'organizationId') {
  return async (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) throw new UnauthorizedError();
    const organizationId = req.params[orgParam] ?? req.body.organizationId;
    await rbac.requireRole(organizationId, req.user.id, minimumRole);
    next();
  };
}

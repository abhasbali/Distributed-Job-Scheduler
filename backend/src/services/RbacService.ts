import { Role } from '@prisma/client';
import { OrganizationRepository } from '../repositories/OrganizationRepository';
import { ForbiddenError } from '../domain/errors/AppError';

// Role hierarchy: OWNER > ADMIN > DEVELOPER > VIEWER.
// Higher-ranked roles inherit all permissions of lower ones.
const ROLE_RANK: Record<Role, number> = {
  OWNER: 4,
  ADMIN: 3,
  DEVELOPER: 2,
  VIEWER: 1,
};

export class RbacService {
  constructor(private readonly orgs = new OrganizationRepository()) {}

  async requireRole(organizationId: string, userId: string, minimumRole: Role): Promise<Role> {
    const membership = await this.orgs.getMembership(organizationId, userId);
    if (!membership) {
      throw new ForbiddenError('You are not a member of this organization');
    }
    if (ROLE_RANK[membership.role] < ROLE_RANK[minimumRole]) {
      throw new ForbiddenError(`Requires ${minimumRole} role or higher`);
    }
    return membership.role;
  }

  canManageQueues(role: Role): boolean {
    return ROLE_RANK[role] >= ROLE_RANK.DEVELOPER;
  }

  canManageMembers(role: Role): boolean {
    return ROLE_RANK[role] >= ROLE_RANK.ADMIN;
  }

  canViewOnly(role: Role): boolean {
    return ROLE_RANK[role] >= ROLE_RANK.VIEWER;
  }
}

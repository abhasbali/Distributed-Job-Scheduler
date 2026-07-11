import { OrganizationRepository } from '../repositories/OrganizationRepository';
import { AuditService } from './AuditService';
import { ConflictError } from '../domain/errors/AppError';

export class OrganizationService {
  constructor(
    private readonly repo = new OrganizationRepository(),
    private readonly audit = new AuditService(),
  ) {}

  async create(name: string, slug: string, ownerId: string) {
    const org = await this.repo.create(name, slug, ownerId);
    await this.audit.log({ organizationId: org.id, userId: ownerId, action: 'CREATE', entityType: 'Organization', entityId: org.id });
    return org;
  }

  listForUser(userId: string) {
    return this.repo.findForUser(userId);
  }
}

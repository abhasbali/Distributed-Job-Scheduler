import { ProjectRepository } from '../repositories/ProjectRepository';
import { AuditService } from './AuditService';
import { parsePagination, buildPaginatedResult } from '../utils/pagination';

export class ProjectService {
  constructor(
    private readonly repo = new ProjectRepository(),
    private readonly audit = new AuditService(),
  ) {}

  async create(organizationId: string, userId: string, name: string, slug: string, description?: string) {
    const project = await this.repo.create(organizationId, name, slug, description);
    await this.audit.log({
      organizationId,
      projectId: project.id,
      userId,
      action: 'CREATE',
      entityType: 'Project',
      entityId: project.id,
    });
    return project;
  }

  async list(organizationId: string, query: Record<string, unknown>) {
    const pagination = parsePagination(query);
    const [data, total] = await this.repo.findByOrg(organizationId, pagination.page, pagination.pageSize);
    return buildPaginatedResult(data, total, pagination);
  }

  get(id: string) {
    return this.repo.findById(id);
  }
}

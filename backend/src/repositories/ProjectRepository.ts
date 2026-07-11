import { PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';

export class ProjectRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  create(organizationId: string, name: string, slug: string, description?: string) {
    return this.db.project.create({ data: { organizationId, name, slug, description } });
  }

  findByOrg(organizationId: string, page: number, pageSize: number) {
    return Promise.all([
      this.db.project.findMany({
        where: { organizationId },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.project.count({ where: { organizationId } }),
    ]);
  }

  findById(id: string) {
    return this.db.project.findUnique({ where: { id }, include: { organization: true } });
  }
}

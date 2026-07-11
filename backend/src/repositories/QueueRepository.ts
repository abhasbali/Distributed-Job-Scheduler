import { PrismaClient, QueueState } from '@prisma/client';
import { prisma } from '../config/prisma';

export class QueueRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  create(projectId: string, name: string, opts: Partial<{ concurrencyLimit: number; maxWorkers: number; retryPolicyId: string }> = {}) {
    return this.db.queue.create({ data: { projectId, name, ...opts } });
  }

  findByProject(projectId: string) {
    return this.db.queue.findMany({ where: { projectId }, orderBy: { createdAt: 'desc' } });
  }

  findById(id: string) {
    return this.db.queue.findUnique({ where: { id }, include: { retryPolicy: true, project: true } });
  }

  setState(id: string, state: QueueState) {
    return this.db.queue.update({ where: { id }, data: { state } });
  }

  update(id: string, data: Partial<{ concurrencyLimit: number; maxWorkers: number; retryPolicyId: string; name: string }>) {
    return this.db.queue.update({ where: { id }, data });
  }
}

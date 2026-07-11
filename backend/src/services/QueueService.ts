import { QueueRepository } from '../repositories/QueueRepository';
import { AuditService } from './AuditService';
import { NotFoundError } from '../domain/errors/AppError';

export class QueueService {
  constructor(
    private readonly repo = new QueueRepository(),
    private readonly audit = new AuditService(),
  ) {}

  create(projectId: string, userId: string, name: string, opts: any = {}) {
    return this.repo.create(projectId, name, opts).then(async (q: { id: string }) => {
      await this.audit.log({ projectId, userId, action: 'CREATE', entityType: 'Queue', entityId: q.id });
      return q;
    });
  }

  list(projectId: string) {
    return this.repo.findByProject(projectId);
  }

  async get(id: string) {
    const queue = await this.repo.findById(id);
    if (!queue) throw new NotFoundError('Queue');
    return queue;
  }

  async pause(id: string, userId: string) {
    const q = await this.repo.setState(id, 'PAUSED');
    await this.audit.log({ userId, action: 'PAUSE', entityType: 'Queue', entityId: id });
    return q;
  }

  async resume(id: string, userId: string) {
    const q = await this.repo.setState(id, 'ACTIVE');
    await this.audit.log({ userId, action: 'RESUME', entityType: 'Queue', entityId: id });
    return q;
  }

  update(id: string, data: any) {
    return this.repo.update(id, data);
  }
}

import { DeadLetterService } from '../queues/DeadLetterService';
import { AuditService } from './AuditService';

export class DeadLetterQueueService {
  constructor(
    private readonly dlq = new DeadLetterService(),
    private readonly audit = new AuditService(),
  ) {}

  list(queueId: string, page: number, pageSize: number) {
    return this.dlq.list(queueId, page, pageSize);
  }

  async reprocess(id: string, userId: string) {
    await this.dlq.reprocess(id);
    await this.audit.log({ userId, action: 'RETRY', entityType: 'DeadLetterQueue', entityId: id });
  }
}

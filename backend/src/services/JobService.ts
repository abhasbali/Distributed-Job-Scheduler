import { v4 as uuid } from 'uuid';
import { JobRepository } from '../repositories/JobRepository';
import { AuditService } from './AuditService';
import { JobPayloadInput } from '../types';
import { prisma } from '../config/prisma';
import { NotFoundError, ValidationError } from '../domain/errors/AppError';

export class JobService {
  constructor(
    private readonly repo = new JobRepository(),
    private readonly audit = new AuditService(),
  ) {}

  async enqueue(queueId: string, userId: string, input: JobPayloadInput) {
    if (input.type === 'CRON' && input.cronExpression) {
      // Cron jobs are represented as ScheduledJob templates, not raw Job rows.
      throw new ValidationError('Use the /scheduled-jobs endpoint for CRON job type');
    }
    const job = await this.repo.create(queueId, input);
    await this.audit.log({ userId, action: 'CREATE', entityType: 'Job', entityId: job.id });
    return job;
  }

  async enqueueBatch(queueId: string, userId: string, jobs: JobPayloadInput[]) {
    const batchId = uuid();
    const created = await this.repo.createBatch(queueId, jobs, batchId);
    await this.audit.log({ userId, action: 'CREATE', entityType: 'BatchJob', entityId: batchId, metadata: { count: jobs.length } });
    return { batchId, jobs: created };
  }

  async get(id: string) {
    const job = await this.repo.findById(id);
    if (!job) throw new NotFoundError('Job');
    return job;
  }

  list(queueId: string, filters: any, page: number, pageSize: number, sortBy?: string, sortDir?: 'asc' | 'desc') {
    return this.repo.findByQueue(queueId, filters, page, pageSize, sortBy, sortDir);
  }

  async cancel(id: string, userId: string) {
    const job = await this.repo.cancel(id);
    await this.audit.log({ userId, action: 'CANCEL', entityType: 'Job', entityId: id });
    return job;
  }

  async retryNow(id: string, userId: string) {
    const job = await prisma.job.update({
      where: { id },
      data: { status: 'PENDING', runAt: new Date(), lockedBy: null, lockedAt: null },
    });
    await this.audit.log({ userId, action: 'RETRY', entityType: 'Job', entityId: id });
    return job;
  }

  getLogs(jobId: string) {
    return prisma.jobLog.findMany({ where: { jobId }, orderBy: { createdAt: 'desc' } });
  }
}

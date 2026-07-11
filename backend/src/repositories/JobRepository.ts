import { PrismaClient, JobStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { JobPayloadInput } from '../types';

export class JobRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  create(queueId: string, input: JobPayloadInput) {
    return this.db.job.create({
      data: {
        queueId,
        name: input.name,
        type: input.type,
        payload: input.payload as any,
        priority: input.priority ?? 0,
        runAt: input.runAt ? new Date(input.runAt) : new Date(),
        cronExpression: input.cronExpression,
        timezone: input.timezone ?? 'UTC',
        maxAttempts: input.maxAttempts ?? 5,
        retryPolicyId: input.retryPolicyId,
        idempotencyKey: input.idempotencyKey,
        timeoutMs: input.timeoutMs ?? 300000,
        batchId: input.batchId,
        status: input.runAt && new Date(input.runAt) > new Date() ? JobStatus.DELAYED : JobStatus.PENDING,
      },
    });
  }

  createBatch(queueId: string, jobs: JobPayloadInput[], batchId: string) {
    return this.db.$transaction(
      jobs.map((j) =>
        this.db.job.create({
          data: {
            queueId,
            name: j.name,
            type: 'BATCH',
            payload: j.payload as any,
            priority: j.priority ?? 0,
            batchId,
            maxAttempts: j.maxAttempts ?? 5,
            runAt: new Date(),
          },
        }),
      ),
    );
  }

  findById(id: string) {
    return this.db.job.findUnique({
      where: { id },
      include: { executions: { orderBy: { startedAt: 'desc' } }, logs: { orderBy: { createdAt: 'desc' }, take: 50 } },
    });
  }

  async findByQueue(
    queueId: string,
    filters: { status?: JobStatus; name?: string },
    page: number,
    pageSize: number,
    sortBy = 'createdAt',
    sortDir: 'asc' | 'desc' = 'desc',
  ) {
    const where = {
      queueId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.name ? { name: { contains: filters.name, mode: 'insensitive' as const } } : {}),
    };
    const [data, total] = await Promise.all([
      this.db.job.findMany({
        where,
        orderBy: { [sortBy]: sortDir },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.job.count({ where }),
    ]);
    return { data, total };
  }

  cancel(id: string) {
    return this.db.job.update({ where: { id }, data: { status: JobStatus.CANCELLED } });
  }
}

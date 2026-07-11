import { PrismaClient } from '@prisma/client';
import { prisma } from '../config/prisma';

export class DeadLetterService {
  constructor(private readonly db: PrismaClient = prisma) {}

  async moveToDeadLetter(jobId: string, reason: string, lastError: string): Promise<void> {
    const job = await this.db.job.findUniqueOrThrow({ where: { id: jobId } });
    await this.db.$transaction([
      this.db.deadLetterQueue.create({
        data: {
          jobId,
          reason,
          failedPayload: job.payload as any,
          lastError,
        },
      }),
      this.db.job.update({
        where: { id: jobId },
        data: { status: 'DEAD', lockedBy: null, lockedAt: null },
      }),
    ]);
  }

  async reprocess(deadLetterId: string): Promise<void> {
    const entry = await this.db.deadLetterQueue.findUniqueOrThrow({ where: { id: deadLetterId } });
    await this.db.$transaction([
      this.db.job.update({
        where: { id: entry.jobId },
        data: { status: 'PENDING', attempts: 0, runAt: new Date() },
      }),
      this.db.deadLetterQueue.update({
        where: { id: deadLetterId },
        data: { reprocessedAt: new Date() },
      }),
    ]);
  }

  async list(queueId: string, page: number, pageSize: number) {
    const [data, total] = await Promise.all([
      this.db.deadLetterQueue.findMany({
        where: { job: { queueId } },
        include: { job: true },
        orderBy: { movedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.deadLetterQueue.count({ where: { job: { queueId } } }),
    ]);
    return { data, total };
  }
}

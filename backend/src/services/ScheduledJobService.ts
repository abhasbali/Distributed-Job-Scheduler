import { prisma } from '../config/prisma';
import { computeNextFireTime, isValidCronExpression } from '../scheduler/CronExpressionUtil';
import { ValidationError, NotFoundError } from '../domain/errors/AppError';

export class ScheduledJobService {
  async create(queueId: string, input: {
    name: string;
    jobTemplate: Record<string, unknown>;
    cronExpression?: string;
    intervalMs?: number;
    timezone?: string;
  }) {
    if (input.cronExpression && !isValidCronExpression(input.cronExpression)) {
      throw new ValidationError('Invalid cron expression');
    }
    if (!input.cronExpression && !input.intervalMs) {
      throw new ValidationError('Either cronExpression or intervalMs is required');
    }

    const nextRunAt = computeNextFireTime({
      cronExpression: input.cronExpression ?? null,
      intervalMs: input.intervalMs ?? null,
      timezone: input.timezone ?? 'UTC',
    });

    return prisma.scheduledJob.create({
      data: {
        queueId,
        name: input.name,
        jobTemplate: input.jobTemplate as any,
        cronExpression: input.cronExpression,
        intervalMs: input.intervalMs,
        timezone: input.timezone ?? 'UTC',
        nextRunAt,
      },
    });
  }

  list(queueId: string) {
    return prisma.scheduledJob.findMany({ where: { queueId }, orderBy: { createdAt: 'desc' } });
  }

  async toggle(id: string, isActive: boolean) {
    const existing = await prisma.scheduledJob.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('ScheduledJob');
    return prisma.scheduledJob.update({ where: { id }, data: { isActive } });
  }

  delete(id: string) {
    return prisma.scheduledJob.delete({ where: { id } });
  }
}

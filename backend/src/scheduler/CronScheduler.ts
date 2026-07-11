import { prisma } from '../config/prisma';
import { logger } from '../config/logger';
import { generateIdempotencyKey } from '../utils/idempotency';
import { computeNextFireTime, isValidCronExpression } from './CronExpressionUtil';

/**
 * CronScheduler owns ScheduledJob rows: cron-based or fixed-interval
 * "templates" that spawn concrete Job rows when due.
 *
 * Timezone support: cron-parser accepts an IANA tz string and computes the
 * next fire time honoring DST transitions correctly (unlike naive UTC-offset
 * math). See CronExpressionUtil for the pure math.
 *
 * Missed execution recovery: if the scheduler process itself was down when
 * a fire time passed, `nextRunAt` will be in the past on the next tick. We
 * detect that (`nextRunAt <= now`) and still fire it once (not once per
 * missed interval — we intentionally coalesce missed fires to avoid a
 * "thundering herd" of backlogged jobs after downtime), then recompute the
 * next future occurrence from now.
 */
export class CronScheduler {
  async tick(): Promise<void> {
    const due = await prisma.scheduledJob.findMany({
      where: { isActive: true, nextRunAt: { lte: new Date() } },
    });

    for (const scheduled of due) {
      await this.fire(scheduled);
    }
  }

  async fire(scheduled: {
    id: string;
    queueId: string;
    name: string;
    jobTemplate: any;
    cronExpression: string | null;
    intervalMs: number | null;
    timezone: string;
  }): Promise<void> {
    try {
      await prisma.job.create({
        data: {
          queueId: scheduled.queueId,
          name: scheduled.jobTemplate?.name ?? scheduled.name,
          type: scheduled.cronExpression ? 'CRON' : 'RECURRING',
          payload: scheduled.jobTemplate?.payload ?? {},
          priority: scheduled.jobTemplate?.priority ?? 0,
          maxAttempts: scheduled.jobTemplate?.maxAttempts ?? 5,
          idempotencyKey: `${scheduled.id}-${Date.now()}-${generateIdempotencyKey()}`,
          runAt: new Date(),
        },
      });

      const nextRunAt = this.computeNext(scheduled);

      await prisma.scheduledJob.update({
        where: { id: scheduled.id },
        data: { lastRunAt: new Date(), nextRunAt },
      });

      logger.info({ scheduledJobId: scheduled.id, nextRunAt }, 'Fired scheduled job');
    } catch (err) {
      logger.error({ err, scheduledJobId: scheduled.id }, 'Failed to fire scheduled job');
    }
  }

  computeNext(scheduled: { cronExpression: string | null; intervalMs: number | null; timezone: string }): Date {
    return computeNextFireTime(scheduled);
  }

  validateCronExpression(expr: string): boolean {
    return isValidCronExpression(expr);
  }
}

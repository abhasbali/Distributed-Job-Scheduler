import { prisma } from '../config/prisma';

/**
 * Delayed and future-scheduled jobs are stored directly as Job rows with
 * status PENDING and a future `runAt`. JobClaimService already filters on
 * `runAt <= NOW()`, so no separate promotion step is strictly required —
 * but we expose this helper for the dashboard's "upcoming jobs" view and
 * for tests that want to assert on due-vs-not-due partitioning explicitly.
 */
export class DelayedJobPromoter {
  async getDueCount(queueId: string): Promise<number> {
    return prisma.job.count({
      where: {
        queueId,
        status: { in: ['PENDING', 'WAITING'] },
        runAt: { lte: new Date() },
      },
    });
  }

  async getUpcoming(queueId: string, limit = 20) {
    return prisma.job.findMany({
      where: { queueId, status: { in: ['PENDING', 'DELAYED'] }, runAt: { gt: new Date() } },
      orderBy: { runAt: 'asc' },
      take: limit,
    });
  }
}

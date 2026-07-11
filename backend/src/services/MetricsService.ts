import { prisma } from '../config/prisma';

/**
 * Computes queue and worker metrics on read (rather than only relying on the
 * pre-aggregated QueueMetric rollup table), so the dashboard always reflects
 * current state even before a rollup job has run for the current bucket.
 */
export class MetricsService {
  async getQueueSummary(queueId: string) {
    const [statusCounts, avgDuration, dlqCount] = await Promise.all([
      prisma.job.groupBy({ by: ['status'], where: { queueId }, _count: true }),
      prisma.jobExecution.aggregate({
        where: { job: { queueId }, status: 'SUCCEEDED' },
        _avg: { durationMs: true },
      }),
      prisma.deadLetterQueue.count({ where: { job: { queueId } } }),
    ]);

    const counts: Record<string, number> = {};
    for (const row of statusCounts) counts[row.status] = row._count;

    const completed = counts['COMPLETED'] ?? 0;
    const failed = counts['FAILED'] ?? 0;
    const total = completed + failed;

    return {
      statusCounts: counts,
      avgExecutionMs: avgDuration._avg.durationMs ?? 0,
      deadLetterCount: dlqCount,
      successRate: total > 0 ? completed / total : null,
      failureRate: total > 0 ? failed / total : null,
    };
  }

  async getThroughput(queueId: string, minutes = 60) {
    const since = new Date(Date.now() - minutes * 60 * 1000);
    const completed = await prisma.jobExecution.count({
      where: { job: { queueId }, status: 'SUCCEEDED', finishedAt: { gte: since } },
    });
    return { windowMinutes: minutes, completedCount: completed, perMinute: completed / minutes };
  }

  async getWorkerUtilization(queueId: string) {
    const workers = await prisma.worker.findMany({
      where: { queueId },
      include: { heartbeats: { orderBy: { receivedAt: 'desc' }, take: 1 } },
    });
    return workers.map((w: (typeof workers)[number]) => ({
      id: w.id,
      hostname: w.hostname,
      status: w.status,
      concurrency: w.concurrency,
      activeJobs: w.heartbeats[0]?.activeJobs ?? 0,
      utilization: w.concurrency > 0 ? (w.heartbeats[0]?.activeJobs ?? 0) / w.concurrency : 0,
    }));
  }

  async getRetryStats(queueId: string) {
    const retried = await prisma.job.count({ where: { queueId, attempts: { gt: 1 } } });
    const total = await prisma.job.count({ where: { queueId } });
    return { retriedCount: retried, totalJobs: total, retryRate: total > 0 ? retried / total : 0 };
  }
}

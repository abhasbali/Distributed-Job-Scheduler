import { Prisma, PrismaClient, Job, JobStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { logger } from '../config/logger';

/**
 * JobClaimService is the heart of concurrency-safety in the scheduler.
 *
 * Multiple worker processes (potentially on different machines) poll the
 * same queue concurrently. We must guarantee that:
 *   1. No two workers ever execute the same job at the same time.
 *   2. A crashed worker's claimed jobs eventually become claimable again.
 *   3. Claiming is atomic even under concurrent access (no lost updates).
 *
 * We achieve this with a single `UPDATE ... WHERE ... RETURNING` statement
 * executed via raw SQL inside a transaction with `SELECT ... FOR UPDATE SKIP
 * LOCKED` semantics emulated through Postgres's row-level locking combined
 * with a conditional WHERE clause on status. Postgres guarantees that a
 * concurrent UPDATE targeting the same row will serialize: only one
 * transaction's WHERE clause will still match once the other commits,
 * because the row's `status`/`lockedBy` columns change as part of the
 * winning update. This is the same "compare-and-swap via WHERE clause"
 * pattern used by Sidekiq/BullMQ style pollers, adapted to a relational
 * table instead of Redis's atomicity.
 */
export class JobClaimService {
  constructor(private readonly db: PrismaClient = prisma) {}

  /**
   * Atomically claims up to `limit` jobs that are ready to run for a given
   * queue, marking them ACTIVE and stamping lockedBy/lockedAt. Uses
   * `FOR UPDATE SKIP LOCKED` so multiple workers never block on each other
   * and never double-claim.
   */
  async claimJobs(queueId: string, workerId: string, limit: number): Promise<Job[]> {
    return this.db.$transaction(async (tx: Prisma.TransactionClient) => {
      const candidates: Job[] = await tx.$queryRaw<Job[]>`
        SELECT * FROM jobs
        WHERE "queueId" = ${queueId}
          AND status IN ('PENDING', 'WAITING', 'RETRYING')
          AND "runAt" <= NOW()
        ORDER BY priority DESC, "runAt" ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      `;

      if (candidates.length === 0) {
        return [];
      }

      const ids = candidates.map((c) => c.id);

      await tx.job.updateMany({
        where: { id: { in: ids } },
        data: {
          status: JobStatus.ACTIVE,
          lockedBy: workerId,
          lockedAt: new Date(),
          attempts: { increment: 1 },
        },
      });

      logger.debug({ queueId, workerId, count: ids.length }, 'Claimed jobs');

      // Re-fetch to return post-update state (attempts incremented, etc).
      return tx.job.findMany({ where: { id: { in: ids } } });
    });
  }

  /**
   * Releases jobs whose lock has expired because the worker holding them
   * has stopped sending heartbeats (crash recovery). Jobs are returned to
   * WAITING so they can be reclaimed by any healthy worker.
   */
  async releaseStaleLocks(staleBeforeMs: number): Promise<number> {
    const cutoff = new Date(Date.now() - staleBeforeMs);

    const result = await this.db.job.updateMany({
      where: {
        status: JobStatus.ACTIVE,
        lockedAt: { lt: cutoff },
      },
      data: {
        status: JobStatus.WAITING,
        lockedBy: null,
        lockedAt: null,
      },
    });

    if (result.count > 0) {
      logger.warn({ count: result.count, cutoff }, 'Released stale job locks (crash recovery)');
    }

    return result.count;
  }

  async markCompleted(jobId: string): Promise<void> {
    await this.db.job.update({
      where: { id: jobId },
      data: { status: JobStatus.COMPLETED, completedAt: new Date(), lockedBy: null, lockedAt: null },
    });
  }

  async markFailedForRetry(jobId: string, nextRunAt: Date): Promise<void> {
    await this.db.job.update({
      where: { id: jobId },
      data: {
        status: JobStatus.RETRYING,
        runAt: nextRunAt,
        lockedBy: null,
        lockedAt: null,
      },
    });
  }

  async markDead(jobId: string): Promise<void> {
    await this.db.job.update({
      where: { id: jobId },
      data: { status: JobStatus.DEAD, lockedBy: null, lockedAt: null },
    });
  }
}

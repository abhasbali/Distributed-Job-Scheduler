import { prisma } from './config/prisma';
import { logger } from './config/logger';
import { env } from './config/env';
import { WorkerRuntime } from './workers/WorkerRuntime';
import { buildDefaultHandlers } from './workers/handlers';
import { JobClaimService } from './queues/JobClaimService';

/**
 * Standalone worker process entrypoint. Run one instance per queue (or loop
 * over multiple queues assigned to this worker via env var / CLI arg) so
 * worker clusters can be scaled horizontally and independently from the API
 * server.
 *
 * Usage: QUEUE_ID=<uuid> node dist/worker-process.js
 */
async function main() {
  const queueId = process.env.QUEUE_ID;
  if (!queueId) {
    logger.error('QUEUE_ID environment variable is required');
    process.exit(1);
  }

  const runtime = new WorkerRuntime(queueId, buildDefaultHandlers(), env.workerConcurrency);
  await runtime.start();

  // Periodic stale-lock sweep runs alongside this worker so a single-process
  // deployment still gets crash recovery without a separate scheduler.
  const claimService = new JobClaimService();
  setInterval(() => {
    claimService.releaseStaleLocks(env.heartbeatTimeoutMs).catch((err) => logger.error({ err }, 'Stale lock sweep failed'));
  }, env.heartbeatTimeoutMs);
}

main().catch((err) => {
  logger.error({ err }, 'Worker process failed to start');
  prisma.$disconnect();
  process.exit(1);
});

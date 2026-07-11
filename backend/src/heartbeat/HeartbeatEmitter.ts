import { prisma } from '../config/prisma';
import { logger } from '../config/logger';
import { env } from '../config/env';
import os from 'os';

/**
 * Periodically writes a heartbeat row for a worker. The scheduler process
 * runs a complementary sweep (see HeartbeatMonitor) that treats any worker
 * whose most recent heartbeat is older than `heartbeatTimeoutMs` as crashed,
 * triggering stale-lock release for crash recovery.
 */
export class HeartbeatEmitter {
  private timer?: NodeJS.Timeout;

  constructor(
    private readonly workerId: string,
    private readonly getActiveJobCount: () => number,
    private readonly intervalMs: number = env.heartbeatIntervalMs,
  ) {}

  start(): void {
    this.timer = setInterval(async () => {
      try {
        const load = os.loadavg()[0];
        const mem = process.memoryUsage().rss / (1024 * 1024);
        await prisma.workerHeartbeat.create({
          data: {
            workerId: this.workerId,
            cpuLoad: load,
            memoryMb: mem,
            activeJobs: this.getActiveJobCount(),
          },
        });
      } catch (err) {
        logger.error({ err }, 'Failed to emit heartbeat');
      }
    }, this.intervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
  }
}

/**
 * Runs in the scheduler process. Detects workers whose heartbeats have
 * stopped (crash) and marks them CRASHED, then releases any job locks
 * they were holding so those jobs become claimable again.
 */
export class HeartbeatMonitor {
  constructor(private readonly timeoutMs: number = env.heartbeatTimeoutMs) {}

  async sweep(): Promise<void> {
    const cutoff = new Date(Date.now() - this.timeoutMs);

    const onlineWorkers = await prisma.worker.findMany({
      where: { status: 'ONLINE' },
      include: { heartbeats: { orderBy: { receivedAt: 'desc' }, take: 1 } },
    });

    for (const worker of onlineWorkers) {
      const last = worker.heartbeats[0];
      const lastSeen = last?.receivedAt ?? worker.startedAt;
      if (lastSeen < cutoff) {
        logger.warn({ workerId: worker.id }, 'Worker heartbeat timeout - marking CRASHED');
        await prisma.worker.update({ where: { id: worker.id }, data: { status: 'CRASHED' } });
      }
    }

    // Release locks held by any non-ONLINE worker (CRASHED or OFFLINE),
    // regardless of when exactly they died — this is the actual recovery step.
    await prisma.job.updateMany({
      where: {
        status: 'ACTIVE',
        lockedBy: { in: (await prisma.worker.findMany({ where: { status: { in: ['CRASHED', 'OFFLINE'] } }, select: { id: true } })).map((w: { id: string }) => w.id) },
      },
      data: { status: 'WAITING', lockedBy: null, lockedAt: null },
    });
  }
}

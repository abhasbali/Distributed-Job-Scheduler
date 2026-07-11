import { logger } from './config/logger';
import { CronScheduler } from './scheduler/CronScheduler';
import { HeartbeatMonitor } from './heartbeat/HeartbeatEmitter';

/**
 * Standalone scheduler process. Responsibilities:
 *  1. Tick the CronScheduler every `TICK_MS` to fire due cron/recurring jobs.
 *  2. Sweep worker heartbeats to detect crashed workers and release their
 *     job locks (crash recovery), independent of any single worker process.
 *
 * Should run as a single active instance (or use a distributed lock / leader
 * election such as a Postgres advisory lock if run redundantly for HA).
 */
const TICK_MS = 5000;

async function main() {
  const scheduler = new CronScheduler();
  const monitor = new HeartbeatMonitor();

  logger.info('Scheduler process started');

  setInterval(async () => {
    try {
      await scheduler.tick();
    } catch (err) {
      logger.error({ err }, 'Scheduler tick failed');
    }
  }, TICK_MS);

  setInterval(async () => {
    try {
      await monitor.sweep();
    } catch (err) {
      logger.error({ err }, 'Heartbeat sweep failed');
    }
  }, TICK_MS);
}

main();

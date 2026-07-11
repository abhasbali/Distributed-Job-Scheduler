import parser from 'cron-parser';

/**
 * Pure cron/interval math, deliberately kept free of any DB or IO
 * dependency so it can be unit tested in isolation and reused by both the
 * scheduler process and API validation (e.g. rejecting a bad cron
 * expression at creation time instead of discovering it later).
 */
export function computeNextFireTime(config: {
  cronExpression: string | null;
  intervalMs: number | null;
  timezone: string;
}): Date {
  if (config.cronExpression) {
    const interval = parser.parseExpression(config.cronExpression, {
      tz: config.timezone || 'UTC',
      currentDate: new Date(),
    });
    return interval.next().toDate();
  }
  if (config.intervalMs) {
    return new Date(Date.now() + config.intervalMs);
  }
  return new Date(Date.now() + 60 * 60 * 1000);
}

export function isValidCronExpression(expr: string): boolean {
  try {
    parser.parseExpression(expr);
    return true;
  } catch {
    return false;
  }
}

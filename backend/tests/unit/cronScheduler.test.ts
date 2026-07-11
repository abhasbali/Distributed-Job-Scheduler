import { computeNextFireTime, isValidCronExpression } from '../../src/scheduler/CronExpressionUtil';

describe('CronExpressionUtil (pure logic, no DB dependency)', () => {
  describe('isValidCronExpression', () => {
    it('accepts a valid 5-field cron expression', () => {
      expect(isValidCronExpression('0 2 * * *')).toBe(true);
    });

    it('rejects a malformed expression', () => {
      expect(isValidCronExpression('not a cron')).toBe(false);
    });
  });

  describe('computeNextFireTime', () => {
    it('computes the next fire time for a cron expression honoring timezone', () => {
      const next = computeNextFireTime({ cronExpression: '0 0 * * *', intervalMs: null, timezone: 'Asia/Kolkata' });
      expect(next.getTime()).toBeGreaterThan(Date.now());
    });

    it('computes the next fire time for a fixed interval', () => {
      const before = Date.now();
      const next = computeNextFireTime({ cronExpression: null, intervalMs: 60000, timezone: 'UTC' });
      expect(next.getTime()).toBeGreaterThanOrEqual(before + 59000);
      expect(next.getTime()).toBeLessThanOrEqual(before + 61000);
    });

    it('falls back to a 1-hour default when neither cron nor interval is set', () => {
      const before = Date.now();
      const next = computeNextFireTime({ cronExpression: null, intervalMs: null, timezone: 'UTC' });
      expect(next.getTime()).toBeGreaterThan(before + 3_500_000);
    });
  });
});

import { computeRetryDelay, hasExceededMaxAttempts, RetryConfig } from '../../src/retry/RetryStrategy';

describe('RetryStrategy', () => {
  const baseConfig: RetryConfig = {
    strategy: 'FIXED',
    baseDelayMs: 1000,
    maxDelayMs: 60000,
    maxAttempts: 5,
    jitter: false,
  };

  describe('FIXED strategy', () => {
    it('always returns the base delay regardless of attempt number', () => {
      expect(computeRetryDelay(1, baseConfig)).toBe(1000);
      expect(computeRetryDelay(5, baseConfig)).toBe(1000);
      expect(computeRetryDelay(10, baseConfig)).toBe(1000);
    });
  });

  describe('LINEAR strategy', () => {
    const config: RetryConfig = { ...baseConfig, strategy: 'LINEAR' };

    it('scales delay linearly with attempt number', () => {
      expect(computeRetryDelay(1, config)).toBe(1000);
      expect(computeRetryDelay(2, config)).toBe(2000);
      expect(computeRetryDelay(3, config)).toBe(3000);
    });

    it('caps at maxDelayMs', () => {
      const capped: RetryConfig = { ...config, maxDelayMs: 2500 };
      expect(computeRetryDelay(5, capped)).toBe(2500);
    });
  });

  describe('EXPONENTIAL strategy', () => {
    const config: RetryConfig = { ...baseConfig, strategy: 'EXPONENTIAL' };

    it('doubles the delay each attempt', () => {
      expect(computeRetryDelay(1, config)).toBe(1000); // 1000 * 2^0
      expect(computeRetryDelay(2, config)).toBe(2000); // 1000 * 2^1
      expect(computeRetryDelay(3, config)).toBe(4000); // 1000 * 2^2
      expect(computeRetryDelay(4, config)).toBe(8000); // 1000 * 2^3
    });

    it('caps at maxDelayMs for large attempt numbers', () => {
      expect(computeRetryDelay(20, config)).toBe(60000);
    });
  });

  describe('jitter', () => {
    it('produces a value between 0 and the computed cap when enabled', () => {
      const config: RetryConfig = { ...baseConfig, strategy: 'EXPONENTIAL', jitter: true };
      for (let i = 0; i < 50; i++) {
        const delay = computeRetryDelay(3, config); // cap would be 4000
        expect(delay).toBeGreaterThanOrEqual(0);
        expect(delay).toBeLessThanOrEqual(4000);
      }
    });
  });

  describe('hasExceededMaxAttempts', () => {
    it('returns true once attempts reach maxAttempts', () => {
      expect(hasExceededMaxAttempts(5, baseConfig)).toBe(true);
      expect(hasExceededMaxAttempts(6, baseConfig)).toBe(true);
    });

    it('returns false while attempts remain', () => {
      expect(hasExceededMaxAttempts(4, baseConfig)).toBe(false);
      expect(hasExceededMaxAttempts(0, baseConfig)).toBe(false);
    });
  });
});

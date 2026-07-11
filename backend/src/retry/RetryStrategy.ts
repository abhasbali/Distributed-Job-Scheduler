export type RetryStrategyName = 'FIXED' | 'LINEAR' | 'EXPONENTIAL';

export interface RetryConfig {
  strategy: RetryStrategyName;
  baseDelayMs: number;
  maxDelayMs: number;
  maxAttempts: number;
  jitter: boolean;
}

/**
 * Computes the delay (in ms) before the next retry attempt, given the
 * attempt number (1-indexed: this will be the Nth retry).
 *
 * FIXED:       delay = baseDelay
 * LINEAR:      delay = baseDelay * attempt
 * EXPONENTIAL: delay = baseDelay * 2^(attempt - 1)
 *
 * All strategies are capped at maxDelayMs. Optional full jitter (per AWS's
 * "Exponential Backoff And Jitter" article) randomizes the delay between
 * 0 and the computed cap to avoid thundering-herd retries.
 */
export function computeRetryDelay(attempt: number, config: RetryConfig): number {
  let delay: number;

  switch (config.strategy) {
    case 'FIXED':
      delay = config.baseDelayMs;
      break;
    case 'LINEAR':
      delay = config.baseDelayMs * attempt;
      break;
    case 'EXPONENTIAL':
      delay = config.baseDelayMs * Math.pow(2, attempt - 1);
      break;
    default:
      delay = config.baseDelayMs;
  }

  delay = Math.min(delay, config.maxDelayMs);

  if (config.jitter) {
    delay = Math.floor(Math.random() * delay);
  }

  return Math.max(0, delay);
}

export function hasExceededMaxAttempts(attempts: number, config: RetryConfig): boolean {
  return attempts >= config.maxAttempts;
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  strategy: 'EXPONENTIAL',
  baseDelayMs: 1000,
  maxDelayMs: 3_600_000,
  maxAttempts: 5,
  jitter: true,
};

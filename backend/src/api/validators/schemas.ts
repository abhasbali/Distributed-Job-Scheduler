import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const createOrgSchema = z.object({
  name: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
});

export const createProjectSchema = z.object({
  name: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  description: z.string().optional(),
});

export const createQueueSchema = z.object({
  name: z.string().min(1),
  concurrencyLimit: z.number().int().positive().optional(),
  maxWorkers: z.number().int().positive().optional(),
  retryPolicyId: z.string().uuid().optional(),
});

export const createJobSchema = z.object({
  name: z.string().min(1),
  payload: z.record(z.unknown()),
  type: z.enum(['IMMEDIATE', 'DELAYED', 'SCHEDULED', 'RECURRING', 'BATCH']),
  priority: z.number().int().optional(),
  runAt: z.string().datetime().optional(),
  maxAttempts: z.number().int().positive().optional(),
  retryPolicyId: z.string().uuid().optional(),
  idempotencyKey: z.string().optional(),
  timeoutMs: z.number().int().positive().optional(),
});

export const createBatchJobSchema = z.object({
  jobs: z.array(createJobSchema).min(1).max(1000),
});

export const createScheduledJobSchema = z.object({
  name: z.string().min(1),
  jobTemplate: z.record(z.unknown()),
  cronExpression: z.string().optional(),
  intervalMs: z.number().int().positive().optional(),
  timezone: z.string().optional(),
});

export const createRetryPolicySchema = z.object({
  name: z.string().min(1),
  strategy: z.enum(['FIXED', 'LINEAR', 'EXPONENTIAL']),
  baseDelayMs: z.number().int().positive(),
  maxDelayMs: z.number().int().positive(),
  maxAttempts: z.number().int().positive(),
  jitter: z.boolean().default(true),
});

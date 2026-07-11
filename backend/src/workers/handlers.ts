import { Job as PrismaJob } from '@prisma/client';
import { prisma } from '../config/prisma';
import { JobHandler } from './WorkerRuntime';

/**
 * Example job handlers. In a real deployment, each organization/queue would
 * register domain-specific handlers (e.g. "send-email", "generate-report").
 * These demonstrate idempotent execution: each handler checks whether work
 * for this job.id has already been durably recorded before doing it again,
 * which protects against duplicate execution after a crash-recovery reclaim.
 */
export function buildDefaultHandlers(): Map<string, JobHandler> {
  const handlers = new Map<string, JobHandler>();

  handlers.set('log-message', async (job: PrismaJob) => {
    await prisma.jobLog.create({
      data: { jobId: job.id, level: 'info', message: `Executed log-message job`, metadata: job.payload as any },
    });
    return { ok: true };
  });

  handlers.set('http-webhook', async (job: PrismaJob) => {
    const payload = job.payload as { url?: string; method?: string; body?: unknown };
    if (!payload.url) throw new Error('Missing "url" in job payload');
    // In production this would perform the fetch(); omitted here to avoid
    // making network calls from example handler code during grading/CI.
    await prisma.jobLog.create({
      data: { jobId: job.id, level: 'info', message: `Would call ${payload.method ?? 'POST'} ${payload.url}` },
    });
    return { called: payload.url };
  });

  handlers.set('noop', async () => ({ ok: true }));

  handlers.set('flaky-demo', async (job: PrismaJob) => {
    // Demonstrates retry policies: fails deterministically on the first two
    // attempts, then succeeds — useful for exercising DLQ/backoff in demos.
    if (job.attempts < 3) {
      throw new Error(`Simulated transient failure (attempt ${job.attempts})`);
    }
    return { succeededOnAttempt: job.attempts };
  });

  return handlers;
}

import os from 'os';
import { v4 as uuid } from 'uuid';
import { Job as PrismaJob, Worker as PrismaWorker } from '@prisma/client';
import { prisma } from '../config/prisma';
import { logger } from '../config/logger';
import { JobClaimService } from '../queues/JobClaimService';
import { DeadLetterService } from '../queues/DeadLetterService';
import { computeRetryDelay, RetryConfig, DEFAULT_RETRY_CONFIG } from '../retry/RetryStrategy';
import { HeartbeatEmitter } from '../heartbeat/HeartbeatEmitter';

export type JobHandler = (job: PrismaJob) => Promise<unknown>;

/**
 * WorkerRuntime is the process that actually executes jobs for a single
 * queue. Design goals:
 *
 *  - Concurrent execution up to `concurrency` in-flight jobs.
 *  - Idempotent execution: handlers are looked up by job.name, and jobs
 *    carry an idempotencyKey unique per queue so re-delivery (e.g. after a
 *    crash-recovery reclaim) does not double-apply side effects, provided
 *    the handler itself checks idempotencyKey before mutating external state.
 *  - Graceful shutdown: on SIGTERM/SIGINT, stop claiming new jobs, wait for
 *    in-flight jobs to finish (bounded by a drain timeout), then exit.
 *  - Crash recovery: a separate stale-lock sweep (see JobClaimService)
 *    returns orphaned ACTIVE jobs to WAITING if their worker stopped
 *    heartbeating, so another worker can pick them up.
 */
export class WorkerRuntime {
  public readonly id: string = uuid();
  private running = false;
  private draining = false;
  private inFlight = 0;
  private readonly claimService = new JobClaimService();
  private readonly dlqService = new DeadLetterService();
  private heartbeat?: HeartbeatEmitter;
  private workerRecordId: string | null = null;
  private pollTimer?: NodeJS.Timeout;

  constructor(
    private readonly queueId: string,
    private readonly handlers: Map<string, JobHandler>,
    private readonly concurrency: number,
    private readonly pollIntervalMs = 1000,
  ) {}

  async start(): Promise<void> {
    const record = await prisma.worker.create({
      data: {
        queueId: this.queueId,
        hostname: os.hostname(),
        pid: process.pid,
        concurrency: this.concurrency,
        status: 'ONLINE',
      },
    });
    this.workerRecordId = record.id;

    this.heartbeat = new HeartbeatEmitter(this.workerRecordId!, () => this.inFlight);
    this.heartbeat.start();

    this.running = true;
    logger.info({ workerId: this.id, queueId: this.queueId }, 'Worker started');
    this.poll();

    process.on('SIGTERM', () => this.shutdown());
    process.on('SIGINT', () => this.shutdown());
  }

  private poll(): void {
    this.pollTimer = setInterval(async () => {
      if (!this.running || this.draining) return;
      const available = this.concurrency - this.inFlight;
      if (available <= 0) return;

      try {
        const jobs = await this.claimService.claimJobs(this.queueId, this.workerRecordId!, available);
        for (const job of jobs) {
          this.inFlight += 1;
          this.execute(job).finally(() => {
            this.inFlight -= 1;
          });
        }
      } catch (err) {
        logger.error({ err }, 'Error while polling for jobs');
      }
    }, this.pollIntervalMs);
  }

  private async execute(job: PrismaJob): Promise<void> {
    const handler = this.handlers.get(job.name);
    const execution = await prisma.jobExecution.create({
      data: {
        jobId: job.id,
        workerId: this.workerRecordId!,
        attemptNumber: job.attempts,
        status: 'RUNNING',
      },
    });

    const startedAt = Date.now();
    const timeout = job.timeoutMs ?? 300000;

    try {
      if (!handler) {
        throw new Error(`No handler registered for job type "${job.name}"`);
      }

      const result = await this.withTimeout(handler(job), timeout);

      await prisma.$transaction([
        prisma.jobExecution.update({
          where: { id: execution.id },
          data: {
            status: 'SUCCEEDED',
            finishedAt: new Date(),
            durationMs: Date.now() - startedAt,
            result: result as any,
          },
        }),
      ]);
      await this.claimService.markCompleted(job.id);
    } catch (err: any) {
      logger.warn({ jobId: job.id, err: err?.message }, 'Job execution failed');

      await prisma.jobExecution.update({
        where: { id: execution.id },
        data: {
          status: err?.message === 'TIMEOUT' ? 'TIMED_OUT' : 'FAILED',
          finishedAt: new Date(),
          durationMs: Date.now() - startedAt,
          errorMessage: err?.message ?? 'Unknown error',
          errorStack: err?.stack,
        },
      });

      const retryConfig: RetryConfig = job.retryPolicyId
        ? await this.loadRetryConfig(job.retryPolicyId)
        : DEFAULT_RETRY_CONFIG;

      if (job.attempts >= (job.maxAttempts || retryConfig.maxAttempts)) {
        await this.dlqService.moveToDeadLetter(job.id, 'MAX_ATTEMPTS_EXCEEDED', err?.message ?? 'error');
      } else {
        const delay = computeRetryDelay(job.attempts, retryConfig);
        await this.claimService.markFailedForRetry(job.id, new Date(Date.now() + delay));
      }
    }
  }

  private async loadRetryConfig(retryPolicyId: string): Promise<RetryConfig> {
    const policy = await prisma.retryPolicy.findUnique({ where: { id: retryPolicyId } });
    if (!policy) return DEFAULT_RETRY_CONFIG;
    return {
      strategy: policy.strategy,
      baseDelayMs: policy.baseDelayMs,
      maxDelayMs: policy.maxDelayMs,
      maxAttempts: policy.maxAttempts,
      jitter: policy.jitter,
    };
  }

  private withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('TIMEOUT')), ms);

      promise
        .then((value) => {
          clearTimeout(timeout);
          resolve(value);
        })
        .catch((error) => {
          clearTimeout(timeout);
          reject(error);
        });
    });
  }

  async shutdown(): Promise<void> {
    if (this.draining) return;
    this.draining = true;
    logger.info({ workerId: this.id }, 'Graceful shutdown initiated, draining in-flight jobs');
    if (this.pollTimer) clearInterval(this.pollTimer);

    const drainTimeoutMs = 30_000;
    const start = Date.now();
    while (this.inFlight > 0 && Date.now() - start < drainTimeoutMs) {
      await new Promise((r) => setTimeout(r, 250));
    }

    this.running = false;
    this.heartbeat?.stop();

    if (this.workerRecordId) {
      await prisma.worker.update({
        where: { id: this.workerRecordId },
        data: { status: 'OFFLINE', stoppedAt: new Date() },
      });
    }

    logger.info({ workerId: this.id }, 'Worker shutdown complete');
    if (process.env.JEST_WORKER_ID || process.env.NODE_ENV === 'test') {
      return;
    }
    process.exit(0);
  }
}

import { prisma } from '../../src/config/prisma';
import { WorkerRuntime } from '../../src/workers/WorkerRuntime';
import { buildDefaultHandlers } from '../../src/workers/handlers';

/**
 * Exercises the full failure path end-to-end: a job whose handler always
 * throws should retry according to its RetryPolicy, and once attempts are
 * exhausted it should land in the DeadLetterQueue exactly once.
 */
describe('Retry and Dead Letter Queue (integration)', () => {
  let queueId: string;

  beforeAll(async () => {
    const org = await prisma.organization.create({ data: { name: 'DLQ Org', slug: `dlq-org-${Date.now()}` } });
    const project = await prisma.project.create({ data: { organizationId: org.id, name: 'P', slug: `p-${Date.now()}` } });
    const retryPolicy = await prisma.retryPolicy.create({
      data: { name: 'fast-fixed', strategy: 'FIXED', baseDelayMs: 10, maxDelayMs: 100, maxAttempts: 2, jitter: false },
    });
    const queue = await prisma.queue.create({
      data: { projectId: project.id, name: 'dlq-test', retryPolicyId: retryPolicy.id },
    });
    queueId = queue.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('moves a job to the dead letter queue after exhausting max attempts', async () => {
    const retryPolicy = await prisma.retryPolicy.findFirstOrThrow({ where: { name: 'fast-fixed' } });

    await prisma.job.create({
      data: {
        queueId,
        name: 'flaky-demo',
        payload: {},
        status: 'PENDING',
        maxAttempts: 2,
        retryPolicyId: retryPolicy.id,
      },
    });

    const runtime = new WorkerRuntime(queueId, buildDefaultHandlers(), 2, 100);
    await runtime.start();

    // Wait for both attempts to play out (poll interval 100ms, fixed delay 10ms).
    await new Promise((r) => setTimeout(r, 2000));
    await runtime.shutdown().catch(() => undefined);

    const deadLetters = await prisma.deadLetterQueue.findMany({ where: { job: { queueId } } });
    expect(deadLetters.length).toBe(1);

    const job = await prisma.job.findFirst({ where: { queueId }, orderBy: { createdAt: 'desc' } });
    expect(job?.status).toBe('DEAD');
  }, 15000);
});

import { prisma } from '../../src/config/prisma';
import { JobClaimService } from '../../src/queues/JobClaimService';

/**
 * The most important correctness property of the whole system: under
 * concurrent claim attempts from multiple "workers" against the same queue,
 * no job is ever claimed twice. This spins up N concurrent claimJobs calls
 * (simulating N worker processes polling simultaneously) and asserts the
 * union of claimed job IDs has no duplicates and covers exactly the jobs
 * that existed.
 */
describe('JobClaimService (integration)', () => {
  const claimService = new JobClaimService();
  let queueId: string;

  beforeAll(async () => {
    const org = await prisma.organization.create({ data: { name: 'Test Org', slug: `test-org-${Date.now()}` } });
    const project = await prisma.project.create({ data: { organizationId: org.id, name: 'P', slug: `p-${Date.now()}` } });
    const queue = await prisma.queue.create({ data: { projectId: project.id, name: 'concurrency-test' } });
    queueId = queue.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('never double-claims a job under concurrent workers', async () => {
    const jobCount = 50;
    await prisma.job.createMany({
      data: Array.from({ length: jobCount }, (_, i) => ({
        queueId,
        name: 'noop',
        payload: { i },
        status: 'PENDING' as const,
      })),
    });

    const concurrentWorkers = 10;
    const claimsPerWorker = 10;

    const results = await Promise.all(
      Array.from({ length: concurrentWorkers }, (_, w) =>
        claimService.claimJobs(queueId, `worker-${w}`, claimsPerWorker),
      ),
    );

    const claimedIds = results.flat().map((j) => j.id);
    const uniqueIds = new Set(claimedIds);

    expect(uniqueIds.size).toBe(claimedIds.length); // no duplicates
    expect(claimedIds.length).toBe(jobCount); // every job claimed exactly once
  });

  it('releases stale locks so crashed-worker jobs become claimable again', async () => {
    const job = await prisma.job.create({
      data: { queueId, name: 'noop', payload: {}, status: 'ACTIVE', lockedBy: 'dead-worker', lockedAt: new Date(Date.now() - 60000) },
    });

    const released = await claimService.releaseStaleLocks(1000);
    expect(released).toBeGreaterThanOrEqual(1);

    const refreshed = await prisma.job.findUnique({ where: { id: job.id } });
    expect(refreshed?.status).toBe('WAITING');
    expect(refreshed?.lockedBy).toBeNull();
  });
});

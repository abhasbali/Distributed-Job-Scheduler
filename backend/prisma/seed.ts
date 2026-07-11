import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('Password123!', 12);

  const owner = await prisma.user.upsert({
    where: { email: 'owner@example.com' },
    update: {},
    create: { email: 'owner@example.com', passwordHash, name: 'Ada Owner' },
  });

  const dev = await prisma.user.upsert({
    where: { email: 'dev@example.com' },
    update: {},
    create: { email: 'dev@example.com', passwordHash, name: 'Dev User' },
  });

  const org = await prisma.organization.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: { name: 'Acme Corp', slug: 'acme-corp' },
  });

  await prisma.organizationMember.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: owner.id } },
    update: {},
    create: { organizationId: org.id, userId: owner.id, role: Role.OWNER },
  });

  await prisma.organizationMember.upsert({
    where: { organizationId_userId: { organizationId: org.id, userId: dev.id } },
    update: {},
    create: { organizationId: org.id, userId: dev.id, role: Role.DEVELOPER },
  });

  const project = await prisma.project.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'billing-platform' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'Billing Platform',
      slug: 'billing-platform',
      description: 'Handles invoicing and payment processing jobs',
    },
  });

  const retryPolicy = await prisma.retryPolicy.create({
    data: {
      name: 'Default Exponential',
      strategy: 'EXPONENTIAL',
      baseDelayMs: 1000,
      maxDelayMs: 60000,
      maxAttempts: 5,
      jitter: true,
    },
  });

  const queue = await prisma.queue.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001', // fixed ID: referenced directly by docker-compose's default worker QUEUE_ID
      projectId: project.id,
      name: 'invoice-processing',
      description: 'Generates and emails invoices',
      concurrencyLimit: 5,
      maxWorkers: 10,
      retryPolicyId: retryPolicy.id,
    },
  });

  const webhookQueue = await prisma.queue.upsert({
    where: { projectId_name: { projectId: project.id, name: 'webhook-delivery' } },
    update: {},
    create: {
      projectId: project.id,
      name: 'webhook-delivery',
      description: 'Dispatches outbound webhooks with higher parallelism',
      concurrencyLimit: 8,
      maxWorkers: 6,
      retryPolicyId: retryPolicy.id,
    },
  });

  const batchQueue = await prisma.queue.upsert({
    where: { projectId_name: { projectId: project.id, name: 'analytics-batch' } },
    update: {},
    create: {
      projectId: project.id,
      name: 'analytics-batch',
      description: 'Nightly rollups and heavier batch work',
      state: 'PAUSED',
      concurrencyLimit: 2,
      maxWorkers: 2,
      retryPolicyId: retryPolicy.id,
    },
  });

  await prisma.job.deleteMany({ where: { queueId: { in: [queue.id, webhookQueue.id, batchQueue.id] } } });
  await prisma.scheduledJob.deleteMany({ where: { queueId: { in: [queue.id, batchQueue.id] } } });

  await prisma.job.createMany({
    data: [
      { queueId: queue.id, name: 'log-message', type: 'IMMEDIATE', payload: { text: 'Hello world' }, status: 'PENDING' },
      { queueId: queue.id, name: 'flaky-demo', type: 'IMMEDIATE', payload: {}, status: 'PENDING', maxAttempts: 5 },
      { queueId: queue.id, name: 'http-webhook', type: 'DELAYED', payload: { url: 'https://example.com/webhook' }, runAt: new Date(Date.now() + 60000), status: 'DELAYED' },
      { queueId: webhookQueue.id, name: 'http-webhook', type: 'IMMEDIATE', payload: { url: 'https://example.com/hook-1' }, status: 'PENDING' },
      { queueId: webhookQueue.id, name: 'http-webhook', type: 'IMMEDIATE', payload: { url: 'https://example.com/hook-2' }, status: 'PENDING' },
      { queueId: batchQueue.id, name: 'noop', type: 'SCHEDULED', payload: { batch: true }, runAt: new Date(Date.now() + 2 * 3600 * 1000), status: 'WAITING' },
    ],
  });

  await prisma.scheduledJob.create({
    data: {
      queueId: queue.id,
      name: 'nightly-invoice-sweep',
      jobTemplate: { name: 'log-message', payload: { text: 'nightly sweep' } },
      cronExpression: '0 2 * * *',
      timezone: 'Asia/Kolkata',
      nextRunAt: new Date(Date.now() + 3600 * 1000),
    },
  });

  await prisma.auditLog.deleteMany({ where: { organizationId: org.id } });
  await prisma.auditLog.createMany({
    data: [
      { organizationId: org.id, userId: owner.id, action: 'CREATE', entityType: 'Organization', entityId: org.id },
      { organizationId: org.id, projectId: project.id, userId: owner.id, action: 'CREATE', entityType: 'Project', entityId: project.id },
      { organizationId: org.id, projectId: project.id, userId: owner.id, action: 'CREATE', entityType: 'Queue', entityId: queue.id },
      { organizationId: org.id, projectId: project.id, userId: owner.id, action: 'CREATE', entityType: 'Queue', entityId: webhookQueue.id },
      { organizationId: org.id, projectId: project.id, userId: owner.id, action: 'CREATE', entityType: 'Queue', entityId: batchQueue.id },
      { organizationId: org.id, projectId: project.id, userId: owner.id, action: 'PAUSE', entityType: 'Queue', entityId: batchQueue.id },
    ],
  });

  console.log('Seed complete. Login with owner@example.com / Password123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

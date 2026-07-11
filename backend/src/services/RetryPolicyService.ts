import { prisma } from '../config/prisma';
import { RetryStrategy } from '@prisma/client';

export class RetryPolicyService {
  create(data: { name: string; strategy: RetryStrategy; baseDelayMs: number; maxDelayMs: number; maxAttempts: number; jitter: boolean }) {
    return prisma.retryPolicy.create({ data });
  }

  list() {
    return prisma.retryPolicy.findMany({ orderBy: { createdAt: 'desc' } });
  }

  get(id: string) {
    return prisma.retryPolicy.findUnique({ where: { id } });
  }

  update(id: string, data: Partial<{ name: string; strategy: RetryStrategy; baseDelayMs: number; maxDelayMs: number; maxAttempts: number; jitter: boolean }>) {
    return prisma.retryPolicy.update({ where: { id }, data });
  }
}

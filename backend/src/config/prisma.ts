import { PrismaClient } from '@prisma/client';
import { env } from './env';

// Single shared Prisma client instance (connection pooling handled internally).
// In multi-process deployments (API server, worker cluster, scheduler) each
// process gets its own instance since they run as separate Node processes.
export const prisma = new PrismaClient({
  log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
});

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
}

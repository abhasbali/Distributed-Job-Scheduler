import { prisma } from '../config/prisma';

export class WorkerService {
  listByQueue(queueId: string) {
    return prisma.worker.findMany({
      where: { queueId },
      include: { heartbeats: { orderBy: { receivedAt: 'desc' }, take: 1 } },
      orderBy: { startedAt: 'desc' },
    });
  }

  get(id: string) {
    return prisma.worker.findUnique({
      where: { id },
      include: { heartbeats: { orderBy: { receivedAt: 'desc' }, take: 20 } },
    });
  }
}

import { AuditAction } from '@prisma/client';
import { prisma } from '../config/prisma';

interface AuditInput {
  organizationId?: string;
  projectId?: string;
  userId?: string;
  action: AuditAction;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

export class AuditService {
  async log(input: AuditInput) {
    return prisma.auditLog.create({ data: { ...input, metadata: input.metadata as any } });
  }

  list(organizationId: string, page: number, pageSize: number) {
    return Promise.all([
      prisma.auditLog.findMany({
        where: { organizationId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.auditLog.count({ where: { organizationId } }),
    ]);
  }
}

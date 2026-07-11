import { PrismaClient, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';

export class OrganizationRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  async create(name: string, slug: string, ownerId: string) {
    return this.db.$transaction(async (tx: Prisma.TransactionClient) => {
      const org = await tx.organization.create({ data: { name, slug } });
      await tx.organizationMember.create({
        data: { organizationId: org.id, userId: ownerId, role: Role.OWNER },
      });
      return org;
    });
  }

  findForUser(userId: string) {
    return this.db.organization.findMany({
      where: { members: { some: { userId } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getMembership(organizationId: string, userId: string) {
    return this.db.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
  }

  findById(id: string) {
    return this.db.organization.findUnique({ where: { id } });
  }
}

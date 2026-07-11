import { RbacService } from '../../src/services/RbacService';
import { ForbiddenError } from '../../src/domain/errors/AppError';

describe('RbacService', () => {
  function buildService(membership: { role: string } | null) {
    const fakeOrgRepo: any = {
      getMembership: jest.fn().mockResolvedValue(membership),
    };
    return new (RbacService as any)(fakeOrgRepo) as RbacService;
  }

  it('allows access when the member role meets the minimum', async () => {
    const service = buildService({ role: 'ADMIN' } as any);
    await expect(service.requireRole('org-1', 'user-1', 'DEVELOPER' as any)).resolves.toBe('ADMIN');
  });

  it('allows access when the member role exactly matches the minimum', async () => {
    const service = buildService({ role: 'VIEWER' } as any);
    await expect(service.requireRole('org-1', 'user-1', 'VIEWER' as any)).resolves.toBe('VIEWER');
  });

  it('rejects access when the member role is below the minimum', async () => {
    const service = buildService({ role: 'VIEWER' } as any);
    await expect(service.requireRole('org-1', 'user-1', 'ADMIN' as any)).rejects.toThrow(ForbiddenError);
  });

  it('rejects access when the user is not a member at all', async () => {
    const service = buildService(null);
    await expect(service.requireRole('org-1', 'user-1', 'VIEWER' as any)).rejects.toThrow(ForbiddenError);
  });

  describe('capability helpers', () => {
    const service = new RbacService();

    it('canManageQueues is true for DEVELOPER and above', () => {
      expect(service.canManageQueues('DEVELOPER' as any)).toBe(true);
      expect(service.canManageQueues('ADMIN' as any)).toBe(true);
      expect(service.canManageQueues('VIEWER' as any)).toBe(false);
    });

    it('canManageMembers is true for ADMIN and above only', () => {
      expect(service.canManageMembers('ADMIN' as any)).toBe(true);
      expect(service.canManageMembers('OWNER' as any)).toBe(true);
      expect(service.canManageMembers('DEVELOPER' as any)).toBe(false);
    });
  });
});

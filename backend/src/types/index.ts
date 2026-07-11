import { Role } from '@prisma/client';

export interface JwtAccessPayload {
  sub: string; // user id
  email: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
}

export interface OrgRoleContext {
  organizationId: string;
  role: Role;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface JobPayloadInput {
  name: string;
  payload: Record<string, unknown>;
  type: 'IMMEDIATE' | 'DELAYED' | 'SCHEDULED' | 'CRON' | 'RECURRING' | 'BATCH';
  priority?: number;
  runAt?: string;
  cronExpression?: string;
  timezone?: string;
  maxAttempts?: number;
  retryPolicyId?: string;
  idempotencyKey?: string;
  timeoutMs?: number;
  batchId?: string;
}

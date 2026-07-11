import { Response } from 'express';
import { AuditService } from '../../services/AuditService';
import { asyncHandler } from '../../utils/asyncHandler';
import { AuthedRequest } from '../middleware/authMiddleware';
import { parsePagination, buildPaginatedResult } from '../../utils/pagination';

const service = new AuditService();

export const listAuditLogs = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const pagination = parsePagination(req.query as any);
  const [data, total] = await service.list(req.params.organizationId, pagination.page, pagination.pageSize);
  res.status(200).json(buildPaginatedResult(data, total, pagination));
});

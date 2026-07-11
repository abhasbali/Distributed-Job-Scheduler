import { Response } from 'express';
import { DeadLetterQueueService } from '../../services/DeadLetterQueueService';
import { asyncHandler } from '../../utils/asyncHandler';
import { AuthedRequest } from '../middleware/authMiddleware';
import { parsePagination, buildPaginatedResult } from '../../utils/pagination';

const service = new DeadLetterQueueService();

export const listDeadLetters = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const pagination = parsePagination(req.query as any);
  const { data, total } = await service.list(req.params.queueId, pagination.page, pagination.pageSize);
  res.status(200).json(buildPaginatedResult(data, total, pagination));
});

export const reprocessDeadLetter = asyncHandler(async (req: AuthedRequest, res: Response) => {
  await service.reprocess(req.params.deadLetterId, req.user!.id);
  res.status(200).json({ success: true });
});

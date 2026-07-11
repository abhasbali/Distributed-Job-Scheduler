import { Response } from 'express';
import { MetricsService } from '../../services/MetricsService';
import { asyncHandler } from '../../utils/asyncHandler';
import { AuthedRequest } from '../middleware/authMiddleware';

const service = new MetricsService();

export const getQueueSummary = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const summary = await service.getQueueSummary(req.params.queueId);
  res.status(200).json(summary);
});

export const getThroughput = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const minutes = req.query.minutes ? parseInt(req.query.minutes as string, 10) : 60;
  const result = await service.getThroughput(req.params.queueId, minutes);
  res.status(200).json(result);
});

export const getWorkerUtilization = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const result = await service.getWorkerUtilization(req.params.queueId);
  res.status(200).json({ data: result });
});

export const getRetryStats = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const result = await service.getRetryStats(req.params.queueId);
  res.status(200).json(result);
});

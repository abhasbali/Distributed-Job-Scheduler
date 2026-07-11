import { Response } from 'express';
import { WorkerService } from '../../services/WorkerService';
import { asyncHandler } from '../../utils/asyncHandler';
import { AuthedRequest } from '../middleware/authMiddleware';

const service = new WorkerService();

export const listWorkers = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const workers = await service.listByQueue(req.params.queueId);
  res.status(200).json({ data: workers });
});

export const getWorker = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const worker = await service.get(req.params.workerId);
  res.status(200).json(worker);
});

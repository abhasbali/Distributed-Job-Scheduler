import { Response } from 'express';
import { ScheduledJobService } from '../../services/ScheduledJobService';
import { asyncHandler } from '../../utils/asyncHandler';
import { createScheduledJobSchema } from '../validators/schemas';
import { AuthedRequest } from '../middleware/authMiddleware';

const service = new ScheduledJobService();

export const createScheduledJob = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = createScheduledJobSchema.parse(req.body);
  const job = await service.create(req.params.queueId, input);
  res.status(201).json(job);
});

export const listScheduledJobs = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const jobs = await service.list(req.params.queueId);
  res.status(200).json({ data: jobs });
});

export const toggleScheduledJob = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const job = await service.toggle(req.params.scheduledJobId, req.body.isActive);
  res.status(200).json(job);
});

export const deleteScheduledJob = asyncHandler(async (req: AuthedRequest, res: Response) => {
  await service.delete(req.params.scheduledJobId);
  res.status(204).send();
});

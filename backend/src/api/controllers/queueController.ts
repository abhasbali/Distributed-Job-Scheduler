import { Response } from 'express';
import { QueueService } from '../../services/QueueService';
import { asyncHandler } from '../../utils/asyncHandler';
import { createQueueSchema } from '../validators/schemas';
import { AuthedRequest } from '../middleware/authMiddleware';

const service = new QueueService();

export const createQueue = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = createQueueSchema.parse(req.body);
  const queue = await service.create(req.params.projectId, req.user!.id, input.name, input);
  res.status(201).json(queue);
});

export const listQueues = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const queues = await service.list(req.params.projectId);
  res.status(200).json({ data: queues });
});

export const getQueue = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const queue = await service.get(req.params.queueId);
  res.status(200).json(queue);
});

export const pauseQueue = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const queue = await service.pause(req.params.queueId, req.user!.id);
  res.status(200).json(queue);
});

export const resumeQueue = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const queue = await service.resume(req.params.queueId, req.user!.id);
  res.status(200).json(queue);
});

export const updateQueue = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const queue = await service.update(req.params.queueId, req.body);
  res.status(200).json(queue);
});

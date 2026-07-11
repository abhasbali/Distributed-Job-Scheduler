import { Response } from 'express';
import { JobService } from '../../services/JobService';
import { asyncHandler } from '../../utils/asyncHandler';
import { createJobSchema, createBatchJobSchema } from '../validators/schemas';
import { AuthedRequest } from '../middleware/authMiddleware';
import { parsePagination, buildPaginatedResult } from '../../utils/pagination';

const service = new JobService();

export const enqueueJob = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = createJobSchema.parse(req.body);
  const job = await service.enqueue(req.params.queueId, req.user!.id, input as any);
  res.status(201).json(job);
});

export const enqueueBatch = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = createBatchJobSchema.parse(req.body);
  const result = await service.enqueueBatch(req.params.queueId, req.user!.id, input.jobs as any);
  res.status(201).json(result);
});

export const listJobs = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const pagination = parsePagination(req.query as any);
  const filters = { status: req.query.status as any, name: req.query.name as string | undefined };
  const sortBy = (req.query.sortBy as string) || 'createdAt';
  const sortDir = (req.query.sortDir as 'asc' | 'desc') || 'desc';
  const { data, total } = await service.list(req.params.queueId, filters, pagination.page, pagination.pageSize, sortBy, sortDir);
  res.status(200).json(buildPaginatedResult(data, total, pagination));
});

export const getJob = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const job = await service.get(req.params.jobId);
  res.status(200).json(job);
});

export const cancelJob = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const job = await service.cancel(req.params.jobId, req.user!.id);
  res.status(200).json(job);
});

export const retryJob = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const job = await service.retryNow(req.params.jobId, req.user!.id);
  res.status(200).json(job);
});

export const getJobLogs = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const logs = await service.getLogs(req.params.jobId);
  res.status(200).json({ data: logs });
});

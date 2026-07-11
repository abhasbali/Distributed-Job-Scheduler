import { Response } from 'express';
import { RetryPolicyService } from '../../services/RetryPolicyService';
import { asyncHandler } from '../../utils/asyncHandler';
import { createRetryPolicySchema } from '../validators/schemas';
import { AuthedRequest } from '../middleware/authMiddleware';

const service = new RetryPolicyService();

export const createRetryPolicy = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = createRetryPolicySchema.parse(req.body);
  const policy = await service.create(input);
  res.status(201).json(policy);
});

export const listRetryPolicies = asyncHandler(async (_req: AuthedRequest, res: Response) => {
  const policies = await service.list();
  res.status(200).json({ data: policies });
});

export const getRetryPolicy = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const policy = await service.get(req.params.retryPolicyId);
  res.status(200).json(policy);
});

export const updateRetryPolicy = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const policy = await service.update(req.params.retryPolicyId, req.body);
  res.status(200).json(policy);
});

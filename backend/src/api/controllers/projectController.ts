import { Response } from 'express';
import { ProjectService } from '../../services/ProjectService';
import { asyncHandler } from '../../utils/asyncHandler';
import { createProjectSchema } from '../validators/schemas';
import { AuthedRequest } from '../middleware/authMiddleware';

const service = new ProjectService();

export const createProject = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = createProjectSchema.parse(req.body);
  const project = await service.create(req.params.organizationId, req.user!.id, input.name, input.slug, input.description);
  res.status(201).json(project);
});

export const listProjects = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const result = await service.list(req.params.organizationId, req.query as any);
  res.status(200).json(result);
});

export const getProject = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const project = await service.get(req.params.projectId);
  res.status(200).json(project);
});

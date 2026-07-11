import { Response } from 'express';
import { OrganizationService } from '../../services/OrganizationService';
import { asyncHandler } from '../../utils/asyncHandler';
import { createOrgSchema } from '../validators/schemas';
import { AuthedRequest } from '../middleware/authMiddleware';

const service = new OrganizationService();

export const createOrganization = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = createOrgSchema.parse(req.body);
  const org = await service.create(input.name, input.slug, req.user!.id);
  res.status(201).json(org);
});

export const listOrganizations = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const orgs = await service.listForUser(req.user!.id);
  res.status(200).json({ data: orgs });
});

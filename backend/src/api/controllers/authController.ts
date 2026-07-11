import { Response } from 'express';
import { AuthService } from '../../services/AuthService';
import { asyncHandler } from '../../utils/asyncHandler';
import { registerSchema, loginSchema, refreshSchema } from '../validators/schemas';
import { AuthedRequest } from '../middleware/authMiddleware';

const authService = new AuthService();

export const register = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = registerSchema.parse(req.body);
  const tokens = await authService.register(input.email, input.password, input.name);
  res.status(201).json(tokens);
});

export const login = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = loginSchema.parse(req.body);
  const tokens = await authService.login(input.email, input.password);
  res.status(200).json(tokens);
});

export const refresh = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const input = refreshSchema.parse(req.body);
  const tokens = await authService.refresh(input.refreshToken);
  res.status(200).json(tokens);
});

export const me = asyncHandler(async (req: AuthedRequest, res: Response) => {
  res.status(200).json({ user: req.user });
});

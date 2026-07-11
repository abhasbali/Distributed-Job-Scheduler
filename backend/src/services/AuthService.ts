import { v4 as uuid } from 'uuid';
import { prisma } from '../config/prisma';
import { UserRepository } from '../repositories/UserRepository';
import { hashPassword, verifyPassword } from '../utils/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { ConflictError, UnauthorizedError } from '../domain/errors/AppError';

export class AuthService {
  constructor(private readonly users = new UserRepository()) {}

  async register(email: string, password: string, name: string) {
    const existing = await this.users.findByEmail(email);
    if (existing) throw new ConflictError('A user with this email already exists');

    const passwordHash = await hashPassword(password);
    const user = await this.users.create({ email, passwordHash, name });
    return this.issueTokens(user.id, user.email);
  }

  async login(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    if (!user || !user.isActive) throw new UnauthorizedError('Invalid credentials');

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError('Invalid credentials');

    return this.issueTokens(user.id, user.email);
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; jti: string };
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    const stored = await prisma.refreshToken.findFirst({
      where: { id: payload.jti, userId: payload.sub, revokedAt: null },
    });
    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedError('Refresh token revoked or expired');
    }

    // Rotate: revoke the old token and issue a new pair (refresh-token rotation
    // prevents replay of a stolen refresh token beyond a single use).
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });

    const user = await prisma.user.findUniqueOrThrow({ where: { id: payload.sub } });
    return this.issueTokens(user.id, user.email);
  }

  async logout(refreshTokenId: string) {
    await prisma.refreshToken.updateMany({
      where: { id: refreshTokenId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(userId: string, email: string) {
    const accessToken = signAccessToken({ sub: userId, email });

    const jti = uuid();
    const refreshToken = signRefreshToken({ sub: userId, jti });
    await prisma.refreshToken.create({
      data: {
        id: jti,
        userId,
        tokenHash: jti, // token itself is signed/opaque; jti is the DB lookup key
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken, userId };
  }
}

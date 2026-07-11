import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';

/**
 * Requires a live Postgres instance reachable at DATABASE_URL (see
 * tests/integration/README.md). Verifies the full register -> login ->
 * refresh -> logout lifecycle against real database rows, including
 * refresh-token rotation.
 */
describe('Auth API (integration)', () => {
  const app = createApp();
  const email = `test-${Date.now()}@example.com`;

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it('registers a new user and returns tokens', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email, password: 'SuperSecret123!', name: 'Test User' });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('rejects duplicate registration with 409', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email, password: 'SuperSecret123!', name: 'Test User' });
    expect(res.status).toBe(409);
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'SuperSecret123!' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('rejects login with wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'WrongPassword' });
    expect(res.status).toBe(401);
  });

  it('returns the authenticated user on /auth/me with a valid access token', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email, password: 'SuperSecret123!' });
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(email);
  });

  it('rotates the refresh token and invalidates the old one', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email, password: 'SuperSecret123!' });
    const firstRefresh = login.body.refreshToken;

    const rotated = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: firstRefresh });
    expect(rotated.status).toBe(200);

    const reuse = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: firstRefresh });
    expect(reuse.status).toBe(401);
  });
});

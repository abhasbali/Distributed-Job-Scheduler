import { signAccessToken, verifyAccessToken, signRefreshToken, verifyRefreshToken } from '../../src/utils/jwt';

describe('JWT utils', () => {
  it('signs and verifies an access token round-trip', () => {
    const token = signAccessToken({ sub: 'user-1', email: 'a@b.com' });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe('user-1');
    expect(payload.email).toBe('a@b.com');
  });

  it('signs and verifies a refresh token round-trip', () => {
    const token = signRefreshToken({ sub: 'user-1', jti: 'token-id-1' });
    const payload = verifyRefreshToken(token);
    expect(payload.sub).toBe('user-1');
    expect(payload.jti).toBe('token-id-1');
  });

  it('throws when verifying a tampered token', () => {
    const token = signAccessToken({ sub: 'user-1', email: 'a@b.com' });
    const tampered = token.slice(0, -2) + 'xx';
    expect(() => verifyAccessToken(tampered)).toThrow();
  });

  it('throws when verifying a token signed with a different secret', () => {
    process.env.JWT_ACCESS_SECRET = 'a-different-secret';
    jest.resetModules();
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const otherJwt = require('../../src/utils/jwt');
    const token = otherJwt.signAccessToken({ sub: 'x', email: 'y@z.com' });
    process.env.JWT_ACCESS_SECRET = 'test_access_secret';
    jest.resetModules();
    expect(() => verifyAccessToken(token)).toThrow();
  });
});

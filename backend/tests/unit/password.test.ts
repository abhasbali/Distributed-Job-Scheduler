import { hashPassword, verifyPassword } from '../../src/utils/password';

describe('Password utils', () => {
  it('hashes a password to a bcrypt digest distinct from the plaintext', async () => {
    const hash = await hashPassword('SuperSecret123!');
    expect(hash).not.toBe('SuperSecret123!');
    expect(hash.startsWith('$2')).toBe(true);
  });

  it('verifies a correct password against its hash', async () => {
    const hash = await hashPassword('CorrectHorseBattery');
    await expect(verifyPassword('CorrectHorseBattery', hash)).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await hashPassword('CorrectHorseBattery');
    await expect(verifyPassword('WrongPassword', hash)).resolves.toBe(false);
  });
});

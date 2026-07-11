import { customAlphabet } from 'nanoid';

const nanoid = customAlphabet('1234567890abcdefghijklmnopqrstuvwxyz', 16);

export function generateIdempotencyKey(): string {
  return nanoid();
}

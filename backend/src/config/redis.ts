import Redis from 'ioredis';
import { env } from './env';

// A shared ioredis connection factory. BullMQ requires `maxRetriesPerRequest: null`
// on connections used for blocking operations (queues/workers).
export function createRedisConnection(): Redis {
  return new Redis({
    host: env.redisHost,
    port: env.redisPort,
    password: env.redisPassword,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });
}

export const redisConnection = createRedisConnection();

import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';

const app = createApp();
const server = createServer(app);

// Lightweight WebSocket broadcast channel for live dashboard updates
// (queue/job/worker state changes). A production system would likely back
// this with Redis pub/sub so any API instance can broadcast; here it
// demonstrates the pattern for a single instance.
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'connected', timestamp: Date.now() }));
});

export function broadcast(event: { type: string; payload: unknown }) {
  const message = JSON.stringify(event);
  wss.clients.forEach((client) => {
    if (client.readyState === client.OPEN) client.send(message);
  });
}

server.listen(env.port, () => {
  logger.info(`API server listening on port ${env.port}`);
  logger.info(`WebSocket server available at ws://localhost:${env.port}/ws`);
  logger.info(`Swagger docs at http://localhost:${env.port}/docs`);
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, closing server');
  server.close(() => process.exit(0));
});

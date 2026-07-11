import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';
import { router } from './api/routes';
import { errorHandler, notFoundHandler } from './api/middleware/errorHandler';
import { globalRateLimiter } from './api/middleware/rateLimiter';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan('dev'));
  app.use(globalRateLimiter);

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  try {
    const openapiDocument = YAML.load(path.join(__dirname, '..', '..', 'docs', 'openapi.yaml'));
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));
  } catch {
    // OpenAPI spec optional at runtime (present in the delivered docs/ folder).
  }

  app.use('/api/v1', router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

import { Router } from 'express';
import * as auth from '../controllers/authController';
import * as org from '../controllers/organizationController';
import * as project from '../controllers/projectController';
import * as queue from '../controllers/queueController';
import * as job from '../controllers/jobController';
import * as worker from '../controllers/workerController';
import * as retryPolicy from '../controllers/retryPolicyController';
import * as scheduledJob from '../controllers/scheduledJobController';
import * as dlq from '../controllers/dlqController';
import * as metrics from '../controllers/metricsController';
import * as audit from '../controllers/auditController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireRole } from '../middleware/rbacMiddleware';
import { authRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// -- Auth (public) --
router.post('/auth/register', authRateLimiter, auth.register);
router.post('/auth/login', authRateLimiter, auth.login);
router.post('/auth/refresh', authRateLimiter, auth.refresh);
router.get('/auth/me', authMiddleware, auth.me);

// -- Organizations --
router.post('/organizations', authMiddleware, org.createOrganization);
router.get('/organizations', authMiddleware, org.listOrganizations);

// -- Projects (nested under organization) --
router.post('/organizations/:organizationId/projects', authMiddleware, requireRole('DEVELOPER'), project.createProject);
router.get('/organizations/:organizationId/projects', authMiddleware, requireRole('VIEWER'), project.listProjects);
router.get('/projects/:projectId', authMiddleware, project.getProject);

// -- Queues (nested under project) --
router.post('/projects/:projectId/queues', authMiddleware, queue.createQueue);
router.get('/projects/:projectId/queues', authMiddleware, queue.listQueues);
router.get('/queues/:queueId', authMiddleware, queue.getQueue);
router.patch('/queues/:queueId', authMiddleware, queue.updateQueue);
router.post('/queues/:queueId/pause', authMiddleware, queue.pauseQueue);
router.post('/queues/:queueId/resume', authMiddleware, queue.resumeQueue);

// -- Jobs (nested under queue) --
router.post('/queues/:queueId/jobs', authMiddleware, job.enqueueJob);
router.post('/queues/:queueId/jobs/batch', authMiddleware, job.enqueueBatch);
router.get('/queues/:queueId/jobs', authMiddleware, job.listJobs);
router.get('/jobs/:jobId', authMiddleware, job.getJob);
router.post('/jobs/:jobId/cancel', authMiddleware, job.cancelJob);
router.post('/jobs/:jobId/retry', authMiddleware, job.retryJob);
router.get('/jobs/:jobId/logs', authMiddleware, job.getJobLogs);

// -- Scheduled Jobs (cron/recurring) --
router.post('/queues/:queueId/scheduled-jobs', authMiddleware, scheduledJob.createScheduledJob);
router.get('/queues/:queueId/scheduled-jobs', authMiddleware, scheduledJob.listScheduledJobs);
router.patch('/scheduled-jobs/:scheduledJobId', authMiddleware, scheduledJob.toggleScheduledJob);
router.delete('/scheduled-jobs/:scheduledJobId', authMiddleware, scheduledJob.deleteScheduledJob);

// -- Workers --
router.get('/queues/:queueId/workers', authMiddleware, worker.listWorkers);
router.get('/workers/:workerId', authMiddleware, worker.getWorker);

// -- Retry Policies --
router.post('/retry-policies', authMiddleware, retryPolicy.createRetryPolicy);
router.get('/retry-policies', authMiddleware, retryPolicy.listRetryPolicies);
router.get('/retry-policies/:retryPolicyId', authMiddleware, retryPolicy.getRetryPolicy);
router.patch('/retry-policies/:retryPolicyId', authMiddleware, retryPolicy.updateRetryPolicy);

// -- Dead Letter Queue --
router.get('/queues/:queueId/dead-letters', authMiddleware, dlq.listDeadLetters);
router.post('/dead-letters/:deadLetterId/reprocess', authMiddleware, dlq.reprocessDeadLetter);

// -- Metrics --
router.get('/queues/:queueId/metrics/summary', authMiddleware, metrics.getQueueSummary);
router.get('/queues/:queueId/metrics/throughput', authMiddleware, metrics.getThroughput);
router.get('/queues/:queueId/metrics/workers', authMiddleware, metrics.getWorkerUtilization);
router.get('/queues/:queueId/metrics/retries', authMiddleware, metrics.getRetryStats);

// -- Audit --
router.get('/organizations/:organizationId/audit-logs', authMiddleware, requireRole('ADMIN'), audit.listAuditLogs);

export { router };

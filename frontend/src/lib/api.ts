const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('djs_access_token');
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message ?? `Request failed with status ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  login: (email: string, password: string) =>
    apiFetch<{ accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, name: string) =>
    apiFetch<{ accessToken: string; refreshToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    }),
  me: () => apiFetch<{ user: { id: string; email: string } }>('/auth/me'),

  listOrganizations: () => apiFetch<{ data: any[] }>('/organizations'),
  createOrganization: (name: string, slug: string) =>
    apiFetch('/organizations', { method: 'POST', body: JSON.stringify({ name, slug }) }),

  listProjects: (orgId: string) => apiFetch<{ data: any[] }>(`/organizations/${orgId}/projects`),
  listQueues: (projectId: string) => apiFetch<{ data: any[] }>(`/projects/${projectId}/queues`),
  getQueue: (queueId: string) => apiFetch<any>(`/queues/${queueId}`),
  pauseQueue: (queueId: string) => apiFetch(`/queues/${queueId}/pause`, { method: 'POST' }),
  resumeQueue: (queueId: string) => apiFetch(`/queues/${queueId}/resume`, { method: 'POST' }),

  listJobs: (queueId: string, params: Record<string, string> = {}) =>
    apiFetch<{ data: any[]; pagination: any }>(`/queues/${queueId}/jobs?${new URLSearchParams(params)}`),
  getJob: (jobId: string) => apiFetch<any>(`/jobs/${jobId}`),
  retryJob: (jobId: string) => apiFetch(`/jobs/${jobId}/retry`, { method: 'POST' }),
  cancelJob: (jobId: string) => apiFetch(`/jobs/${jobId}/cancel`, { method: 'POST' }),

  listWorkers: (queueId: string) => apiFetch<{ data: any[] }>(`/queues/${queueId}/workers`),

  getQueueSummary: (queueId: string) => apiFetch<any>(`/queues/${queueId}/metrics/summary`),
  getThroughput: (queueId: string, minutes = 60) => apiFetch<any>(`/queues/${queueId}/metrics/throughput?minutes=${minutes}`),
  getWorkerUtilization: (queueId: string) => apiFetch<{ data: any[] }>(`/queues/${queueId}/metrics/workers`),
  getRetryStats: (queueId: string) => apiFetch<any>(`/queues/${queueId}/metrics/retries`),

  listRetryPolicies: () => apiFetch<{ data: any[] }>('/retry-policies'),
  createRetryPolicy: (data: any) => apiFetch('/retry-policies', { method: 'POST', body: JSON.stringify(data) }),

  listDeadLetters: (queueId: string) => apiFetch<{ data: any[]; pagination: any }>(`/queues/${queueId}/dead-letters`),
  reprocessDeadLetter: (id: string) => apiFetch(`/dead-letters/${id}/reprocess`, { method: 'POST' }),

  listAuditLogs: (orgId: string) => apiFetch<{ data: any[]; pagination: any }>(`/organizations/${orgId}/audit-logs`),
};

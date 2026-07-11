'use client';

import { Suspense } from 'react';
import { QueueSelector } from '@/components/selectors/QueueSelector';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { RotateCw, XCircle } from 'lucide-react';

const STATUS_FILTERS = ['ALL', 'PENDING', 'ACTIVE', 'COMPLETED', 'FAILED', 'RETRYING', 'DEAD'];

function JobExplorerPageInner() {
  const params = useSearchParams();
  const queueId = params.get('queueId');
  const [status, setStatus] = useState('ALL');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['job-explorer', queueId, status],
    queryFn: () => api.listJobs(queueId!, status !== 'ALL' ? { status } : {}),
    enabled: !!queueId,
  });

  async function handleRetry(jobId: string) {
    await api.retryJob(jobId);
    queryClient.invalidateQueries({ queryKey: ['job-explorer'] });
  }

  async function handleCancel(jobId: string) {
    await api.cancelJob(jobId);
    queryClient.invalidateQueries({ queryKey: ['job-explorer'] });
  }

  return (
    <div>
      <Topbar title="Job Explorer" subtitle="Search, filter, and act on individual job executions" />

      {!queueId && <div className="mb-5"><QueueSelector prompt="Pick a queue to explore its jobs:" /></div>}

      {queueId && (
        <>
      <div className="flex gap-2 mb-5 flex-wrap">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              status === s ? 'bg-neon-violet/20 border-neon-violet/40 text-white' : 'glass text-slate-400 border-white/10'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <GlassCard>
        {isLoading ? (
          <p className="text-slate-400 text-sm">Loading jobs...</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-400 border-b border-white/5">
                <th className="pb-3 font-normal">Name</th>
                <th className="pb-3 font-normal">Status</th>
                <th className="pb-3 font-normal">Attempts</th>
                <th className="pb-3 font-normal">Created</th>
                <th className="pb-3 font-normal">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((job: any) => (
                <tr key={job.id} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                  <td className="py-3">{job.name}</td>
                  <td className="py-3"><Badge status={job.status} /></td>
                  <td className="py-3">{job.attempts}/{job.maxAttempts}</td>
                  <td className="py-3 text-slate-400">{new Date(job.createdAt).toLocaleString()}</td>
                  <td className="py-3 flex gap-2">
                    <button onClick={() => handleRetry(job.id)} className="text-neon-cyan hover:brightness-125" title="Retry">
                      <RotateCw size={16} />
                    </button>
                    <button onClick={() => handleCancel(job.id)} className="text-rose-400 hover:brightness-125" title="Cancel">
                      <XCircle size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {(data?.data ?? []).length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-slate-500">No jobs match this filter.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </GlassCard>
        </>
      )}
    </div>
  );
}

export default function JobExplorerPage() {
  return (
    <Suspense fallback={<div className="text-slate-500 text-sm">Loading...</div>}>
      <JobExplorerPageInner />
    </Suspense>
  );
}

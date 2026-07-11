'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { StatusBarChart } from '@/components/charts/StatusBarChart';
import { ThroughputChart } from '@/components/charts/ThroughputChart';
import { api } from '@/lib/api';
import { Pause, Play } from 'lucide-react';

const TABS = ['Jobs', 'Metrics', 'Workers', 'Scheduled'] as const;

export default function QueueDetailPage() {
  const { queueId } = useParams<{ queueId: string }>();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Jobs');

  const { data: queue } = useQuery({ queryKey: ['queue', queueId], queryFn: () => api.getQueue(queueId) });
  const { data: jobs } = useQuery({ queryKey: ['jobs', queueId], queryFn: () => api.listJobs(queueId), enabled: tab === 'Jobs' });
  const { data: summary } = useQuery({ queryKey: ['summary', queueId], queryFn: () => api.getQueueSummary(queueId), enabled: tab === 'Metrics' });
  const { data: throughput } = useQuery({ queryKey: ['throughput', queueId], queryFn: () => api.getThroughput(queueId), enabled: tab === 'Metrics' });
  const { data: workers } = useQuery({ queryKey: ['workers', queueId], queryFn: () => api.listWorkers(queueId), enabled: tab === 'Workers' });

  async function togglePause() {
    if (queue?.state === 'PAUSED') await api.resumeQueue(queueId);
    else await api.pauseQueue(queueId);
    queryClient.invalidateQueries({ queryKey: ['queue', queueId] });
  }

  const statusCounts = summary?.statusCounts ?? {};
  const barData = Object.entries(statusCounts).map(([status, count]) => ({ status, count: count as number }));

  const throughputSeries =
    throughput ? [{ time: 'now', value: throughput.perMinute }] : [];

  return (
    <div>
      <Topbar title={queue?.name ?? 'Queue'} subtitle={`Concurrency ${queue?.concurrencyLimit ?? '—'} · Max workers ${queue?.maxWorkers ?? '—'}`} />

      <div className="flex gap-2 mb-5 flex-wrap">
        <Link href={`/jobs?queueId=${queueId}`} className="text-xs px-3 py-1.5 rounded-full glass text-slate-400 hover:text-white transition-colors">
          Open in Job Explorer →
        </Link>
        <Link href={`/workers?queueId=${queueId}`} className="text-xs px-3 py-1.5 rounded-full glass text-slate-400 hover:text-white transition-colors">
          Open in Worker Dashboard →
        </Link>
        <Link href={`/metrics?queueId=${queueId}`} className="text-xs px-3 py-1.5 rounded-full glass text-slate-400 hover:text-white transition-colors">
          Open in Metrics →
        </Link>
        <Link href={`/dead-letters?queueId=${queueId}`} className="text-xs px-3 py-1.5 rounded-full glass text-slate-400 hover:text-white transition-colors">
          Open in Dead Letter Queue →
        </Link>
      </div>

      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-2 glass rounded-xl p-1">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === t ? 'bg-gradient-to-r from-neon-violet to-neon-cyan text-white' : 'text-slate-400'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {queue && <Badge status={queue.state} />}
          <Button variant="ghost" onClick={togglePause}>
            <span className="flex items-center gap-2">
              {queue?.state === 'PAUSED' ? <Play size={16} /> : <Pause size={16} />}
              {queue?.state === 'PAUSED' ? 'Resume' : 'Pause'}
            </span>
          </Button>
        </div>
      </div>

      {tab === 'Jobs' && (
        <GlassCard>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-400 border-b border-white/5">
                <th className="pb-3 font-normal">Name</th>
                <th className="pb-3 font-normal">Status</th>
                <th className="pb-3 font-normal">Priority</th>
                <th className="pb-3 font-normal">Attempts</th>
                <th className="pb-3 font-normal">Run At</th>
              </tr>
            </thead>
            <tbody>
              {(jobs?.data ?? []).map((job: any) => (
                <tr key={job.id} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                  <td className="py-3">{job.name}</td>
                  <td className="py-3"><Badge status={job.status} /></td>
                  <td className="py-3">{job.priority}</td>
                  <td className="py-3">{job.attempts}/{job.maxAttempts}</td>
                  <td className="py-3 text-slate-400">{new Date(job.runAt).toLocaleString()}</td>
                </tr>
              ))}
              {(jobs?.data ?? []).length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-slate-500">No jobs in this queue yet.</td></tr>
              )}
            </tbody>
          </table>
        </GlassCard>
      )}

      {tab === 'Metrics' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <GlassCard>
            <h3 className="font-display font-medium mb-4">Jobs by Status</h3>
            <StatusBarChart data={barData} />
          </GlassCard>
          <GlassCard>
            <h3 className="font-display font-medium mb-4">Throughput (per minute)</h3>
            <ThroughputChart data={throughputSeries} />
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="glass rounded-xl p-3">
                <p className="text-xs text-slate-400">Success Rate</p>
                <p className="text-xl font-display">{summary?.successRate != null ? `${(summary.successRate * 100).toFixed(1)}%` : '—'}</p>
              </div>
              <div className="glass rounded-xl p-3">
                <p className="text-xs text-slate-400">Avg Execution</p>
                <p className="text-xl font-display">{summary?.avgExecutionMs != null ? `${Math.round(summary.avgExecutionMs)}ms` : '—'}</p>
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {tab === 'Workers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {(workers?.data ?? []).map((worker: any) => (
            <GlassCard key={worker.id}>
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-sm">{worker.hostname}</p>
                <Badge status={worker.status} />
              </div>
              <p className="text-xs text-slate-500">Concurrency: {worker.concurrency}</p>
              <p className="text-xs text-slate-500">Active jobs: {worker.heartbeats?.[0]?.activeJobs ?? 0}</p>
            </GlassCard>
          ))}
          {(workers?.data ?? []).length === 0 && (
            <p className="text-slate-500 text-sm">No workers currently registered for this queue.</p>
          )}
        </div>
      )}

      {tab === 'Scheduled' && (
        <GlassCard>
          <p className="text-slate-400 text-sm">
            Scheduled (cron / recurring) job templates for this queue are managed via the
            <code className="mx-1 px-1.5 py-0.5 rounded bg-white/10">/queues/{'{queueId}'}/scheduled-jobs</code>
            API — see API.md for the full contract.
          </p>
        </GlassCard>
      )}
    </div>
  );
}

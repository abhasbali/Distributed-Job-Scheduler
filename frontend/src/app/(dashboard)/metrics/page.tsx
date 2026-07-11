'use client';

import { Suspense } from 'react';
import { QueueSelector } from '@/components/selectors/QueueSelector';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatusBarChart } from '@/components/charts/StatusBarChart';
import { api } from '@/lib/api';

function MetricsPageInner() {
  const params = useSearchParams();
  const queueId = params.get('queueId');

  const { data: summary } = useQuery({ queryKey: ['metrics-summary', queueId], queryFn: () => api.getQueueSummary(queueId!), enabled: !!queueId });
  const { data: retryStats } = useQuery({ queryKey: ['metrics-retry', queueId], queryFn: () => api.getRetryStats(queueId!), enabled: !!queueId });

  const barData = Object.entries(summary?.statusCounts ?? {}).map(([status, count]) => ({ status, count: count as number }));

  return (
    <div>
      <Topbar title="Metrics" subtitle="Execution health, retries, and throughput for a selected queue" />

      {!queueId && <QueueSelector prompt="Pick a queue to see its metrics:" />}

      {queueId && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <GlassCard>
            <h3 className="font-display font-medium mb-4">Jobs by Status</h3>
            <StatusBarChart data={barData} />
          </GlassCard>
          <GlassCard>
            <h3 className="font-display font-medium mb-4">Retry & Failure Stats</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="glass rounded-xl p-4">
                <p className="text-xs text-slate-400">Retry Rate</p>
                <p className="text-2xl font-display">{retryStats ? `${(retryStats.retryRate * 100).toFixed(1)}%` : '—'}</p>
              </div>
              <div className="glass rounded-xl p-4">
                <p className="text-xs text-slate-400">Dead Letter Count</p>
                <p className="text-2xl font-display">{summary?.deadLetterCount ?? '—'}</p>
              </div>
              <div className="glass rounded-xl p-4">
                <p className="text-xs text-slate-400">Success Rate</p>
                <p className="text-2xl font-display">{summary?.successRate != null ? `${(summary.successRate * 100).toFixed(1)}%` : '—'}</p>
              </div>
              <div className="glass rounded-xl p-4">
                <p className="text-xs text-slate-400">Avg Duration</p>
                <p className="text-2xl font-display">{summary?.avgExecutionMs != null ? `${Math.round(summary.avgExecutionMs)}ms` : '—'}</p>
              </div>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}

export default function MetricsPage() {
  return (
    <Suspense fallback={<div className="text-slate-500 text-sm">Loading...</div>}>
      <MetricsPageInner />
    </Suspense>
  );
}

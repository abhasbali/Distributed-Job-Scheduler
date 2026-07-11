'use client';

import { Suspense } from 'react';
import { QueueSelector } from '@/components/selectors/QueueSelector';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { Cpu, MemoryStick } from 'lucide-react';

function WorkersPageInner() {
  const params = useSearchParams();
  const queueId = params.get('queueId');

  const { data, isLoading } = useQuery({
    queryKey: ['workers-page', queueId],
    queryFn: () => api.listWorkers(queueId!),
    enabled: !!queueId,
  });

  return (
    <div>
      <Topbar title="Worker Dashboard" subtitle="Live worker fleet status, concurrency, and resource usage" />

      {!queueId && <QueueSelector prompt="Pick a queue to view its worker fleet:" />}

      {queueId && (
        <>
      {isLoading && <p className="text-slate-400 text-sm">Loading workers...</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {(data?.data ?? []).map((worker: any) => {
          const hb = worker.heartbeats?.[0];
          const utilization = worker.concurrency > 0 ? ((hb?.activeJobs ?? 0) / worker.concurrency) * 100 : 0;
          return (
            <GlassCard key={worker.id} glow={worker.status === 'ONLINE' ? 'cyan' : 'none'}>
              <div className="flex items-center justify-between mb-3">
                <p className="font-medium">{worker.hostname}</p>
                <Badge status={worker.status} />
              </div>
              <div className="space-y-2 text-xs text-slate-400">
                <div className="flex items-center gap-2"><Cpu size={14} /> Load: {hb?.cpuLoad?.toFixed(2) ?? '—'}</div>
                <div className="flex items-center gap-2"><MemoryStick size={14} /> Memory: {hb?.memoryMb?.toFixed(0) ?? '—'} MB</div>
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Utilization</span><span>{utilization.toFixed(0)}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-neon-violet to-neon-cyan" style={{ width: `${utilization}%` }} />
                </div>
              </div>
            </GlassCard>
          );
        })}
        {(data?.data ?? []).length === 0 && (
          <p className="text-slate-500 text-sm">No workers registered for this queue yet.</p>
        )}
      </div>
        </>
      )}
    </div>
  );
}

export default function WorkersPage() {
  return (
    <Suspense fallback={<div className="text-slate-500 text-sm">Loading...</div>}>
      <WorkersPageInner />
    </Suspense>
  );
}

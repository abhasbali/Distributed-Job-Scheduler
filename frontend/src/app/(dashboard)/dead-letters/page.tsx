'use client';

import { Suspense } from 'react';
import { QueueSelector } from '@/components/selectors/QueueSelector';

import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { api } from '@/lib/api';
import { RefreshCcw, Skull } from 'lucide-react';

function DeadLettersPageInner() {
  const params = useSearchParams();
  const queueId = params.get('queueId');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['dead-letters', queueId],
    queryFn: () => api.listDeadLetters(queueId!),
    enabled: !!queueId,
  });

  async function handleReprocess(id: string) {
    await api.reprocessDeadLetter(id);
    queryClient.invalidateQueries({ queryKey: ['dead-letters'] });
  }

  return (
    <div>
      <Topbar title="Dead Letter Queue" subtitle="Jobs that exhausted all retry attempts, awaiting manual triage" />

      {!queueId && <QueueSelector prompt="Pick a queue to inspect its dead letter queue:" />}

      {queueId && (
        <>
      {isLoading && <p className="text-slate-400 text-sm">Loading...</p>}

      <div className="space-y-3">
        {(data?.data ?? []).map((entry: any) => (
          <GlassCard key={entry.id} hover={false} glow="none" className="!p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 mt-0.5"><Skull size={16} /></div>
                <div>
                  <p className="text-sm font-medium">{entry.job?.name ?? entry.jobId}</p>
                  <p className="text-xs text-slate-500 mt-1">{entry.reason}</p>
                  {entry.lastError && <p className="text-xs text-rose-400/80 mt-1 font-mono">{entry.lastError}</p>}
                  <p className="text-xs text-slate-600 mt-1">Moved {new Date(entry.movedAt).toLocaleString()}</p>
                </div>
              </div>
              {!entry.reprocessedAt && (
                <button onClick={() => handleReprocess(entry.id)} className="text-neon-cyan hover:brightness-125 flex items-center gap-1 text-xs">
                  <RefreshCcw size={14} /> Reprocess
                </button>
              )}
              {entry.reprocessedAt && <span className="text-xs text-emerald-400">Reprocessed</span>}
            </div>
          </GlassCard>
        ))}
        {(data?.data ?? []).length === 0 && (
          <p className="text-slate-500 text-sm">No dead-lettered jobs — nice and clean.</p>
        )}
      </div>
        </>
      )}
    </div>
  );
}

export default function DeadLettersPage() {
  return (
    <Suspense fallback={<div className="text-slate-500 text-sm">Loading...</div>}>
      <DeadLettersPageInner />
    </Suspense>
  );
}

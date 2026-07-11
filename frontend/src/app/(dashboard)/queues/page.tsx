'use client';

import { Suspense } from 'react';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { ListOrdered } from 'lucide-react';
import Link from 'next/link';

function QueuesPageInner() {
  const params = useSearchParams();
  const projectId = params.get('projectId');

  const { data, isLoading } = useQuery({
    queryKey: ['queues', projectId],
    queryFn: () => api.listQueues(projectId!),
    enabled: !!projectId,
  });

  return (
    <div>
      <Topbar title="Queues" subtitle="Named work channels with independent concurrency and retry settings" />

      {!projectId && (
        <GlassCard><p className="text-slate-400 text-sm">Pick a project from the Projects page to see its queues.</p></GlassCard>
      )}

      {isLoading && <p className="text-slate-400 text-sm">Loading queues...</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {(data?.data ?? []).map((queue: any) => (
          <Link key={queue.id} href={`/queues/${queue.id}`}>
            <GlassCard glow="violet">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-white/5 text-neon-violet"><ListOrdered size={20} /></div>
                  <div>
                    <p className="font-medium">{queue.name}</p>
                    <p className="text-xs text-slate-500">Concurrency: {queue.concurrencyLimit}</p>
                  </div>
                </div>
                <Badge status={queue.state} />
              </div>
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function QueuesPage() {
  return (
    <Suspense fallback={<div className="text-slate-500 text-sm">Loading...</div>}>
      <QueuesPageInner />
    </Suspense>
  );
}

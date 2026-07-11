'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter, usePathname } from 'next/navigation';
import { api } from '@/lib/api';
import { GlassCard } from '../ui/GlassCard';
import { ListOrdered } from 'lucide-react';

interface FlatQueue {
  id: string;
  name: string;
  projectName: string;
  orgName: string;
}

/**
 * Composes organizations -> projects -> queues into a flat pickable list.
 * Used by pages that need a queueId in the URL (Job Explorer, Workers,
 * Metrics, Dead Letter Queue) but have no other way to get one.
 */
function useAllQueues() {
  return useQuery({
    queryKey: ['all-queues'],
    queryFn: async (): Promise<FlatQueue[]> => {
      const orgs = (await api.listOrganizations()).data ?? [];
      const result: FlatQueue[] = [];
      for (const org of orgs) {
        const projects = (await api.listProjects(org.id)).data ?? [];
        for (const project of projects) {
          const queues = (await api.listQueues(project.id)).data ?? [];
          for (const queue of queues) {
            result.push({ id: queue.id, name: queue.name, projectName: project.name, orgName: org.name });
          }
        }
      }
      return result;
    },
  });
}

export function QueueSelector({ prompt }: { prompt: string }) {
  const { data: queues, isLoading } = useAllQueues();
  const router = useRouter();
  const pathname = usePathname();

  function select(queueId: string) {
    router.push(`${pathname}?queueId=${queueId}`);
  }

  return (
    <GlassCard>
      <p className="text-slate-400 text-sm mb-4">{prompt}</p>

      {isLoading && <p className="text-slate-500 text-sm">Loading your queues...</p>}

      {!isLoading && (queues?.length ?? 0) === 0 && (
        <p className="text-slate-500 text-sm">
          No queues found yet. Create an organization, project, and queue first — or run{' '}
          <code className="px-1.5 py-0.5 rounded bg-white/10">npx prisma db seed</code> for demo data.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(queues ?? []).map((q) => (
          <button
            key={q.id}
            onClick={() => select(q.id)}
            className="glass rounded-xl px-4 py-3 text-left hover:bg-white/10 transition-colors flex items-center gap-3"
          >
            <div className="p-2 rounded-lg bg-white/5 text-neon-violet"><ListOrdered size={16} /></div>
            <div>
              <p className="text-sm font-medium">{q.name}</p>
              <p className="text-xs text-slate-500">{q.orgName} / {q.projectName}</p>
            </div>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}

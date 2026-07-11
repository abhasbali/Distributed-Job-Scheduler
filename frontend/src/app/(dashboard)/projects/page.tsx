'use client';

import { Suspense } from 'react';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { api } from '@/lib/api';
import { FolderKanban } from 'lucide-react';
import Link from 'next/link';

function ProjectsPageInner() {
  const params = useSearchParams();
  const organizationId = params.get('organizationId');

  const { data, isLoading } = useQuery({
    queryKey: ['projects', organizationId],
    queryFn: () => api.listProjects(organizationId!),
    enabled: !!organizationId,
  });

  return (
    <div>
      <Topbar title="Projects" subtitle={organizationId ? 'Projects in this organization' : 'Select an organization first'} />

      {!organizationId && (
        <GlassCard><p className="text-slate-400 text-sm">Pick an organization from the Organizations page to see its projects.</p></GlassCard>
      )}

      {isLoading && <p className="text-slate-400 text-sm">Loading projects...</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {(data?.data ?? []).map((project: any) => (
          <Link key={project.id} href={`/queues?projectId=${project.id}`}>
            <GlassCard glow="cyan">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/5 text-neon-cyan"><FolderKanban size={20} /></div>
                <div>
                  <p className="font-medium">{project.name}</p>
                  <p className="text-xs text-slate-500">{project.description ?? project.slug}</p>
                </div>
              </div>
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <Suspense fallback={<div className="text-slate-500 text-sm">Loading...</div>}>
      <ProjectsPageInner />
    </Suspense>
  );
}

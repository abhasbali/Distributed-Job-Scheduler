'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter, usePathname } from 'next/navigation';
import { api } from '@/lib/api';
import { GlassCard } from '../ui/GlassCard';
import { Building2 } from 'lucide-react';

export function OrganizationSelector({ prompt }: { prompt: string }) {
  const { data, isLoading } = useQuery({ queryKey: ['organizations'], queryFn: api.listOrganizations });
  const router = useRouter();
  const pathname = usePathname();

  function select(organizationId: string) {
    router.push(`${pathname}?organizationId=${organizationId}`);
  }

  const orgs = data?.data ?? [];

  return (
    <GlassCard>
      <p className="text-slate-400 text-sm mb-4">{prompt}</p>

      {isLoading && <p className="text-slate-500 text-sm">Loading your organizations...</p>}

      {!isLoading && orgs.length === 0 && (
        <p className="text-slate-500 text-sm">No organizations yet — create one on the Organizations page first.</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {orgs.map((org: any) => (
          <button
            key={org.id}
            onClick={() => select(org.id)}
            className="glass rounded-xl px-4 py-3 text-left hover:bg-white/10 transition-colors flex items-center gap-3"
          >
            <div className="p-2 rounded-lg bg-white/5 text-neon-cyan"><Building2 size={16} /></div>
            <div>
              <p className="text-sm font-medium">{org.name}</p>
              <p className="text-xs text-slate-500">{org.slug}</p>
            </div>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}

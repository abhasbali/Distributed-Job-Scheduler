'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { Building2, Plus } from 'lucide-react';
import Link from 'next/link';

export default function OrganizationsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['organizations'],
    queryFn: api.listOrganizations,
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await api.createOrganization(name, slug);
    setShowForm(false);
    setName('');
    setSlug('');
    queryClient.invalidateQueries({ queryKey: ['organizations'] });
  }

  return (
    <div>
      <Topbar title="Organizations" subtitle="Top-level tenants that own projects and queues" />

      <div className="flex justify-end mb-5">
        <Button onClick={() => setShowForm((v) => !v)}>
          <span className="flex items-center gap-2"><Plus size={16} /> New Organization</span>
        </Button>
      </div>

      {showForm && (
        <GlassCard className="mb-5">
          <form onSubmit={handleCreate} className="flex gap-3 items-end flex-wrap">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required
                className="glass rounded-xl px-3 py-2 text-sm outline-none w-56" />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Slug</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} required
                placeholder="acme-corp"
                className="glass rounded-xl px-3 py-2 text-sm outline-none w-56" />
            </div>
            <Button type="submit">Create</Button>
          </form>
        </GlassCard>
      )}

      {isLoading ? (
        <p className="text-slate-400 text-sm">Loading organizations...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {(data?.data ?? []).map((org: any) => (
            <GlassCard key={org.id} glow="violet">
              <Link href={`/projects?organizationId=${org.id}`} className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white/5 text-neon-violet"><Building2 size={20} /></div>
                <div>
                  <p className="font-medium">{org.name}</p>
                  <p className="text-xs text-slate-500">{org.slug}</p>
                </div>
              </Link>
              <Link
                href={`/audit-logs?organizationId=${org.id}`}
                className="text-xs text-slate-500 hover:text-neon-cyan transition-colors mt-3 inline-block"
              >
                View audit trail →
              </Link>
            </GlassCard>
          ))}
          {(data?.data ?? []).length === 0 && (
            <p className="text-slate-500 text-sm">No organizations yet — create one to get started.</p>
          )}
        </div>
      )}
    </div>
  );
}

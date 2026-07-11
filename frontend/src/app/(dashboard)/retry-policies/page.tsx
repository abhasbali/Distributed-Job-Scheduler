'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { Plus } from 'lucide-react';

export default function RetryPoliciesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', strategy: 'EXPONENTIAL', baseDelayMs: 1000, maxDelayMs: 60000, maxAttempts: 5, jitter: true });

  const { data, isLoading } = useQuery({ queryKey: ['retry-policies'], queryFn: api.listRetryPolicies });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    await api.createRetryPolicy(form);
    setShowForm(false);
    queryClient.invalidateQueries({ queryKey: ['retry-policies'] });
  }

  return (
    <div>
      <Topbar title="Retry Policies" subtitle="Reusable backoff strategies attachable to queues and jobs" />

      <div className="flex justify-end mb-5">
        <Button onClick={() => setShowForm((v) => !v)}>
          <span className="flex items-center gap-2"><Plus size={16} /> New Policy</span>
        </Button>
      </div>

      {showForm && (
        <GlassCard className="mb-5">
          <form onSubmit={handleCreate} className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="glass rounded-xl px-3 py-2 text-sm outline-none w-full" />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Strategy</label>
              <select value={form.strategy} onChange={(e) => setForm({ ...form, strategy: e.target.value })} className="glass rounded-xl px-3 py-2 text-sm outline-none w-full bg-base-800">
                <option value="FIXED">Fixed</option>
                <option value="LINEAR">Linear</option>
                <option value="EXPONENTIAL">Exponential</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Max Attempts</label>
              <input type="number" value={form.maxAttempts} onChange={(e) => setForm({ ...form, maxAttempts: Number(e.target.value) })} className="glass rounded-xl px-3 py-2 text-sm outline-none w-full" />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Base Delay (ms)</label>
              <input type="number" value={form.baseDelayMs} onChange={(e) => setForm({ ...form, baseDelayMs: Number(e.target.value) })} className="glass rounded-xl px-3 py-2 text-sm outline-none w-full" />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Max Delay (ms)</label>
              <input type="number" value={form.maxDelayMs} onChange={(e) => setForm({ ...form, maxDelayMs: Number(e.target.value) })} className="glass rounded-xl px-3 py-2 text-sm outline-none w-full" />
            </div>
            <div className="flex items-center gap-2 mt-5">
              <input type="checkbox" checked={form.jitter} onChange={(e) => setForm({ ...form, jitter: e.target.checked })} />
              <label className="text-sm text-slate-300">Enable jitter</label>
            </div>
            <div className="col-span-full">
              <Button type="submit">Save Policy</Button>
            </div>
          </form>
        </GlassCard>
      )}

      {isLoading ? (
        <p className="text-slate-400 text-sm">Loading policies...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {(data?.data ?? []).map((policy: any) => (
            <GlassCard key={policy.id}>
              <p className="font-medium mb-2">{policy.name}</p>
              <div className="text-xs text-slate-400 space-y-1">
                <p>Strategy: <span className="text-slate-200">{policy.strategy}</span></p>
                <p>Base delay: {policy.baseDelayMs}ms · Max delay: {policy.maxDelayMs}ms</p>
                <p>Max attempts: {policy.maxAttempts} · Jitter: {policy.jitter ? 'on' : 'off'}</p>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}

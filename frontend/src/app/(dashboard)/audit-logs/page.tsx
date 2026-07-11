'use client';

import { Suspense } from 'react';
import { OrganizationSelector } from '@/components/selectors/OrganizationSelector';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { api } from '@/lib/api';

function AuditLogsPageInner() {
  const params = useSearchParams();
  const organizationId = params.get('organizationId');

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', organizationId],
    queryFn: () => api.listAuditLogs(organizationId!),
    enabled: !!organizationId,
  });

  return (
    <div>
      <Topbar title="Audit Logs" subtitle="Every mutating action taken within your organization" />

      {!organizationId && <OrganizationSelector prompt="Pick an organization to view its audit trail:" />}

      {organizationId && (
        <>
      {isLoading && <p className="text-slate-400 text-sm">Loading...</p>}

      <GlassCard>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-400 border-b border-white/5">
              <th className="pb-3 font-normal">Action</th>
              <th className="pb-3 font-normal">Entity</th>
              <th className="pb-3 font-normal">User</th>
              <th className="pb-3 font-normal">Time</th>
            </tr>
          </thead>
          <tbody>
            {(data?.data ?? []).map((log: any) => (
              <tr key={log.id} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                <td className="py-3">{log.action}</td>
                <td className="py-3 text-slate-300">{log.entityType} <span className="text-slate-500">{log.entityId?.slice(0, 8)}</span></td>
                <td className="py-3 text-slate-400">{log.userId?.slice(0, 8) ?? '—'}</td>
                <td className="py-3 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
              </tr>
            ))}
            {(data?.data ?? []).length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-slate-500">No audit events recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </GlassCard>
        </>
      )}
    </div>
  );
}

export default function AuditLogsPage() {
  return (
    <Suspense fallback={<div className="text-slate-500 text-sm">Loading...</div>}>
      <AuditLogsPageInner />
    </Suspense>
  );
}

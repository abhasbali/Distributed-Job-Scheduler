'use client';

import { Topbar } from '@/components/layout/Topbar';
import { StatCard } from '@/components/ui/StatCard';
import { GlassCard } from '@/components/ui/GlassCard';
import { ThroughputChart } from '@/components/charts/ThroughputChart';
import { ExecutionHeatmap } from '@/components/charts/ExecutionHeatmap';
import { Activity, ListOrdered, ServerCog, Skull } from 'lucide-react';
import { useMemo } from 'react';

// Demo-shaped series so the overview renders meaningfully even before a
// specific queue is selected; queue-scoped pages fetch live data from the API.
function useDemoSeries() {
  return useMemo(() => {
    const throughput = Array.from({ length: 24 }, (_, i) => ({
      time: `${i}:00`,
      value: Math.round(20 + Math.sin(i / 3) * 15 + Math.random() * 10),
    }));
    const heatmap = Array.from({ length: 7 * 24 }, () => Math.random() * (Math.random() > 0.7 ? 1 : 0.3));
    return { throughput, heatmap };
  }, []);
}

export default function DashboardOverviewPage() {
  const { throughput, heatmap } = useDemoSeries();

  return (
    <div>
      <Topbar title="Overview" subtitle="Real-time health across all your queues and workers" />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
        <StatCard label="Jobs Completed (24h)" value={4218} icon={ListOrdered} accent="violet" trend={{ direction: 'up', value: '12.4% vs yesterday' }} />
        <StatCard label="Active Workers" value={18} icon={ServerCog} accent="cyan" trend={{ direction: 'up', value: '2 new' }} />
        <StatCard label="Avg Throughput / min" value={62} icon={Activity} accent="pink" />
        <StatCard label="Dead Letter Jobs" value={7} icon={Skull} accent="lime" trend={{ direction: 'down', value: '3 fewer than last week' }} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <GlassCard className="xl:col-span-2">
          <h3 className="font-display font-medium mb-4">Throughput — last 24 hours</h3>
          <ThroughputChart data={throughput} />
        </GlassCard>

        <GlassCard>
          <h3 className="font-display font-medium mb-4">Queue Health</h3>
          <div className="space-y-3">
            {[
              { name: 'invoice-processing', state: 'ACTIVE', load: 62 },
              { name: 'email-notifications', state: 'ACTIVE', load: 34 },
              { name: 'report-generation', state: 'PAUSED', load: 0 },
            ].map((q) => (
              <div key={q.name} className="flex items-center justify-between glass rounded-xl px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium">{q.name}</p>
                  <p className="text-xs text-slate-500">{q.state}</p>
                </div>
                <div className="w-20 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-neon-violet to-neon-cyan"
                    style={{ width: `${q.load}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <GlassCard className="mt-5">
        <h3 className="font-display font-medium mb-4">Execution Heatmap — this week</h3>
        <ExecutionHeatmap data={heatmap} />
      </GlassCard>
    </div>
  );
}

'use client';

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const COLORS: Record<string, string> = {
  COMPLETED: '#34d399',
  FAILED: '#fb7185',
  ACTIVE: '#22d3ee',
  PENDING: '#94a3b8',
  RETRYING: '#fbbf24',
  DEAD: '#e11d48',
  WAITING: '#94a3b8',
  DELAYED: '#fbbf24',
  CANCELLED: '#64748b',
};

export function StatusBarChart({ data }: { data: { status: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}>
        <XAxis dataKey="status" stroke="rgba(255,255,255,0.3)" fontSize={11} />
        <YAxis stroke="rgba(255,255,255,0.3)" fontSize={11} />
        <Tooltip
          contentStyle={{ background: 'rgba(18,20,31,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }}
          cursor={{ fill: 'rgba(255,255,255,0.03)' }}
        />
        <Bar dataKey="count" radius={[8, 8, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={COLORS[entry.status] ?? '#8b5cf6'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

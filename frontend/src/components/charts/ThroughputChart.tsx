'use client';

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export function ThroughputChart({ data }: { data: { time: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="throughputGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.6} />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
        <XAxis dataKey="time" stroke="rgba(255,255,255,0.3)" fontSize={11} />
        <YAxis stroke="rgba(255,255,255,0.3)" fontSize={11} />
        <Tooltip
          contentStyle={{ background: 'rgba(18,20,31,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }}
          labelStyle={{ color: '#e2e8f0' }}
        />
        <Area type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={2} fill="url(#throughputGradient)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

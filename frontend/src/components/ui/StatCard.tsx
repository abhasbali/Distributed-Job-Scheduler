'use client';

import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect } from 'react';
import { GlassCard } from './GlassCard';
import { LucideIcon } from 'lucide-react';

export function StatCard({
  label,
  value,
  suffix = '',
  icon: Icon,
  accent = 'violet',
  trend,
}: {
  label: string;
  value: number;
  suffix?: string;
  icon: LucideIcon;
  accent?: 'violet' | 'cyan' | 'pink' | 'lime';
  trend?: { direction: 'up' | 'down'; value: string };
}) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString());

  useEffect(() => {
    const controls = animate(count, value, { duration: 1.2, ease: 'easeOut' });
    return controls.stop;
  }, [value]);

  const accentColor = {
    violet: 'text-neon-violet',
    cyan: 'text-neon-cyan',
    pink: 'text-neon-pink',
    lime: 'text-neon-lime',
  }[accent];

  return (
    <GlassCard glow={accent === 'lime' ? 'none' : (accent as any)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400 font-body">{label}</p>
          <motion.p className={`text-3xl font-display font-semibold mt-2 ${accentColor}`}>
            <motion.span>{rounded}</motion.span>
            {suffix}
          </motion.p>
          {trend && (
            <p className={`text-xs mt-2 ${trend.direction === 'up' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {trend.direction === 'up' ? '▲' : '▼'} {trend.value}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-white/5 ${accentColor}`}>
          <Icon size={22} />
        </div>
      </div>
    </GlassCard>
  );
}

'use client';

import { motion } from 'framer-motion';

// 7 days x 24 hours execution-density heatmap. `data` is a flat 7*24 array
// of intensities 0..1 (e.g. executions-per-hour normalized).
export function ExecutionHeatmap({ data }: { data: number[] }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="grid grid-cols-[auto_1fr] gap-2">
      <div className="flex flex-col justify-between py-1 text-xs text-slate-500">
        {days.map((d) => (
          <span key={d} className="h-4 leading-4">{d}</span>
        ))}
      </div>
      <div className="grid grid-rows-7 gap-1">
        {days.map((_, dayIdx) => (
          <div key={dayIdx} className="grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1">
            {Array.from({ length: 24 }).map((_, hourIdx) => {
              const intensity = data[dayIdx * 24 + hourIdx] ?? 0;
              return (
                <motion.div
                  key={hourIdx}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: (dayIdx * 24 + hourIdx) * 0.002 }}
                  className="h-4 rounded-sm"
                  style={{
                    background: `rgba(139, 92, 246, ${0.08 + intensity * 0.75})`,
                  }}
                  title={`${days[dayIdx]} ${hourIdx}:00 — intensity ${(intensity * 100).toFixed(0)}%`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

'use client';

import { Bell, Search } from 'lucide-react';

export function Topbar({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex items-center justify-between mb-8">
      <div>
        <h1 className="text-2xl font-display font-semibold text-white">{title}</h1>
        {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        <div className="glass rounded-xl px-3 py-2 flex items-center gap-2 w-64">
          <Search size={16} className="text-slate-400" />
          <input
            placeholder="Search jobs, queues..."
            className="bg-transparent outline-none text-sm text-slate-200 placeholder:text-slate-500 w-full"
          />
        </div>
        <button className="glass rounded-xl p-2.5 text-slate-300 hover:text-white transition-colors">
          <Bell size={18} />
        </button>
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-neon-violet to-neon-pink flex items-center justify-center text-sm font-semibold shadow-glow-violet">
          A
        </div>
      </div>
    </div>
  );
}

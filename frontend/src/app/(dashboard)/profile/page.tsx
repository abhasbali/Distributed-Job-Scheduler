'use client';

import { useQuery } from '@tanstack/react-query';
import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { api } from '@/lib/api';
import { UserCircle } from 'lucide-react';

export default function ProfilePage() {
  const { data } = useQuery({ queryKey: ['me'], queryFn: api.me });

  return (
    <div>
      <Topbar title="Profile" subtitle="Your account details" />
      <GlassCard className="max-w-md">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-neon-violet to-neon-pink flex items-center justify-center shadow-glow-violet">
            <UserCircle size={32} className="text-white" />
          </div>
          <div>
            <p className="font-medium">{data?.user?.email ?? 'Loading...'}</p>
            <p className="text-xs text-slate-500">{data?.user?.id}</p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

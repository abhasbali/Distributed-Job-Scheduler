'use client';

import { Topbar } from '@/components/layout/Topbar';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';

export default function SettingsPage() {
  return (
    <div>
      <Topbar title="Settings" subtitle="Workspace preferences and API configuration" />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <GlassCard>
          <h3 className="font-display font-medium mb-4">API Endpoint</h3>
          <input
            defaultValue={process.env.NEXT_PUBLIC_API_URL}
            className="glass rounded-xl px-3 py-2 text-sm outline-none w-full"
            readOnly
          />
          <p className="text-xs text-slate-500 mt-2">
            Set via <code className="px-1 rounded bg-white/10">NEXT_PUBLIC_API_URL</code> at build time.
          </p>
        </GlassCard>
        <GlassCard>
          <h3 className="font-display font-medium mb-4">Notifications</h3>
          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between glass rounded-xl px-3 py-2.5">
              Email on job failure <input type="checkbox" defaultChecked />
            </label>
            <label className="flex items-center justify-between glass rounded-xl px-3 py-2.5">
              Email on dead-letter <input type="checkbox" defaultChecked />
            </label>
            <label className="flex items-center justify-between glass rounded-xl px-3 py-2.5">
              Weekly summary digest <input type="checkbox" />
            </label>
          </div>
          <Button className="mt-4">Save preferences</Button>
        </GlassCard>
      </div>
    </div>
  );
}

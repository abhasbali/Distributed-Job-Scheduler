'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  ListOrdered,
  ServerCog,
  Activity,
  RotateCcw,
  Skull,
  Settings,
  UserCircle,
  ScrollText,
  Orbit,
} from 'lucide-react';
import { motion } from 'framer-motion';

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/organizations', label: 'Organizations', icon: Building2 },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/queues', label: 'Queues', icon: ListOrdered },
  { href: '/jobs', label: 'Job Explorer', icon: ScrollText },
  { href: '/workers', label: 'Workers', icon: ServerCog },
  { href: '/metrics', label: 'Metrics', icon: Activity },
  { href: '/retry-policies', label: 'Retry Policies', icon: RotateCcw },
  { href: '/dead-letters', label: 'Dead Letter Queue', icon: Skull },
  { href: '/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/profile', label: 'Profile', icon: UserCircle },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 shrink-0 h-screen sticky top-0 glass-strong border-r border-white/5 flex flex-col p-5">
      <div className="flex items-center gap-2 mb-8 px-2">
        <div className="p-2 rounded-xl bg-gradient-to-br from-neon-violet to-neon-cyan shadow-glow-violet">
          <Orbit size={20} className="text-white" />
        </div>
        <span className="font-display text-lg font-semibold text-gradient">Orbital</span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto scrollbar-thin">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname?.startsWith(href);
          return (
            <Link key={href} href={href} className="block relative">
              {active && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-neon-violet/20 to-neon-cyan/10 border border-white/10"
                  transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}
                />
              )}
              <div
                className={clsx(
                  'relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200',
                )}
              >
                <Icon size={18} />
                {label}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 p-3 rounded-xl glass text-xs text-slate-400">
        <p className="font-medium text-slate-300 mb-1">Orbital v1.0</p>
        <p>Distributed job scheduler</p>
      </div>
    </aside>
  );
}

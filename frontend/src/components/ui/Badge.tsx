import clsx from 'clsx';

const STATUS_STYLES: Record<string, string> = {
  COMPLETED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  SUCCEEDED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  ACTIVE: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  ONLINE: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  RUNNING: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  PENDING: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  WAITING: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  DELAYED: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  RETRYING: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  FAILED: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  TIMED_OUT: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  DEAD: 'bg-rose-600/20 text-rose-300 border-rose-600/40',
  CRASHED: 'bg-rose-600/20 text-rose-300 border-rose-600/40',
  CANCELLED: 'bg-slate-600/15 text-slate-400 border-slate-600/30',
  PAUSED: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  OFFLINE: 'bg-slate-600/15 text-slate-400 border-slate-600/30',
};

export function Badge({ status }: { status: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border',
        STATUS_STYLES[status] ?? 'bg-slate-500/15 text-slate-300 border-slate-500/30',
      )}
    >
      {status}
    </span>
  );
}

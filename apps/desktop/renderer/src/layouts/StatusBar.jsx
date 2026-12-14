import { cn } from '@/lib/utils';

const STATES = {
  ready: { label: 'Backend ready', dot: 'bg-success' },
  starting: { label: 'Backend starting', dot: 'bg-warning' },
  stopping: { label: 'Backend stopping', dot: 'bg-warning' },
  stopped: { label: 'Backend stopped', dot: 'bg-muted-foreground' },
  failed: { label: 'Backend failed', dot: 'bg-destructive' },
};

export function StatusBar({ status }) {
  const { label, dot } = STATES[status.state];
  return (
    <footer className="flex h-7 shrink-0 items-center justify-between px-4 text-xs text-muted-foreground">
      <span data-testid="backend-state" className="flex items-center gap-2">
        <span className={cn('size-2 rounded-full', dot)} />
        {label}
      </span>
      {status.version && <span className="tabular-nums">v{status.version}</span>}
    </footer>
  );
}

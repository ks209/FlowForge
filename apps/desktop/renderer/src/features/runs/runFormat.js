import { CircleCheck, CircleDashed, CircleMinus, CircleX, LoaderCircle, OctagonX } from 'lucide-react';

/** How a run or a step looks, by its status. */
export const STATUS_LOOK = {
  RUNNING: { label: 'Running', icon: LoaderCircle, className: 'text-info', spin: true },
  PASSED: { label: 'Passed', icon: CircleCheck, className: 'text-success' },
  FAILED: { label: 'Failed', icon: CircleX, className: 'text-destructive' },
  SKIPPED: { label: 'Skipped', icon: CircleMinus, className: 'text-muted-foreground' },
  CANCELLED: { label: 'Stopped', icon: OctagonX, className: 'text-warning' },
  INTERRUPTED: { label: 'Interrupted', icon: CircleDashed, className: 'text-warning' },
};

/** "850 ms", "4.2 s" or "3 min 5 s". */
export function formatDuration(millis) {
  if (millis == null) return '';
  if (millis < 1000) return `${Math.round(millis)} ms`;
  if (millis < 60_000) return `${(millis / 1000).toFixed(1)} s`;
  const seconds = Math.round(millis / 1000);
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

/** How long a run took, or has taken so far. */
export function runDuration(run, now = Date.now()) {
  const start = Date.parse(run.startedAt);
  const end = run.finishedAt ? Date.parse(run.finishedAt) : now;
  return Number.isNaN(start) ? null : Math.max(0, end - start);
}

/** "Today 14:05", "Yesterday 09:12" or a date. */
export function formatWhen(text, now = new Date()) {
  const time = new Date(text);
  if (Number.isNaN(time.getTime())) return '';
  const clock = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const day = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((day(now) - day(time)) / 86_400_000);
  if (days === 0) return `Today ${clock}`;
  if (days === 1) return `Yesterday ${clock}`;
  return `${time.toLocaleDateString([], { day: 'numeric', month: 'short', year: time.getFullYear() === now.getFullYear() ? undefined : 'numeric' })} ${clock}`;
}

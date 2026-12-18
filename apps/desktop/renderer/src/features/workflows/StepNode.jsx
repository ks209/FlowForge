import { Handle, Position } from '@xyflow/react';
import { TriangleAlert } from 'lucide-react';
import { createContext, memo, useContext } from 'react';
import { METHOD_COLORS } from '@/features/requests/definition';
import { StatusIcon } from '@/features/runs/RunView';
import { cn } from '@/lib/utils';
import { STEP_TYPES, stepSummary, stepTitle } from './stepTypes';

/**
 * What steps show besides their own data: { requests: id -> summary, problems: step id -> message,
 * runStatuses: step id -> its status in the run shown }.
 */
export const StepContext = createContext({ requests: new Map(), problems: new Map(), runStatuses: new Map() });

/** A step on the canvas. React Flow renders it, so its props are React Flow's. */
export const StepNode = memo(function StepNode({ id, data, selected }) {
  const { requests, problems, runStatuses } = useContext(StepContext);
  const runStatus = runStatuses?.get(id);
  const { type } = data.config;
  const { icon: Icon, color } = STEP_TYPES[type];
  const problem = problems.get(id);
  const summary = stepSummary(data.config, requests);

  return (
    <div
      className={cn(
        'flex size-full items-center gap-2.5 rounded-lg border bg-popover px-3 text-left shadow-sm transition-colors [.react-flow\\_\\_node:focus-visible_&]:border-ring',
        problem && 'border-warning/50',
        runStatus === 'PASSED' && 'border-success/60',
        runStatus === 'FAILED' && 'border-destructive/70',
        runStatus === 'SKIPPED' && 'opacity-60',
        selected && 'border-primary ring-1 ring-primary',
      )}
    >
      <Handle type="target" position={Position.Top} />
      <Icon className={cn('size-4 shrink-0', color)} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{stepTitle(data, requests)}</p>
        {problem ? (
          <p className="truncate text-xs text-warning" title={problem}>
            {problem}
          </p>
        ) : (
          <p className={cn('truncate font-mono text-[11px] text-muted-foreground', type === 'HTTP_REQUEST' && METHOD_COLORS[summary])}>
            {summary}
          </p>
        )}
      </div>
      {problem && <TriangleAlert aria-hidden className="size-3.5 shrink-0 text-warning" />}
      {runStatus && !problem && <StatusIcon status={runStatus} />}
      {type === 'CONDITION' ? (
        <>
          <Handle type="source" position={Position.Bottom} id="TRUE" title="If true" style={{ left: '28%', background: 'var(--color-success)' }} />
          <Handle type="source" position={Position.Bottom} id="FALSE" title="If false" style={{ left: '72%', background: 'var(--color-destructive)' }} />
        </>
      ) : (
        <Handle type="source" position={Position.Bottom} />
      )}
    </div>
  );
});

import { Variable } from 'lucide-react';
import { useState } from 'react';
import { ResponsePanel } from '@/features/requests/ResponsePanel';
import { STEP_TYPES } from '@/features/workflows/stepTypes';
import { cn } from '@/lib/utils';
import { formatDuration, STATUS_LOOK } from './runFormat';

const VARIABLES = 'variables';

/** The status of a run or a step, as an icon with its name. */
export function StatusIcon({ status, className, withLabel = false }) {
  const look = STATUS_LOOK[status] ?? STATUS_LOOK.RUNNING;
  const Icon = look.icon;
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1.5', look.className, className)}>
      <Icon aria-label={withLabel ? undefined : look.label} role={withLabel ? undefined : 'img'} className={cn('size-4', look.spin && 'animate-spin')} />
      {withLabel && <span className="font-medium">{look.label}</span>}
    </span>
  );
}

export const stepLabel = (step) => step.name || STEP_TYPES[step.type]?.label || step.type;

/**
 * The steps of a run, and what the chosen one did.
 *
 * @param selectedId   the step shown, controlled from outside when given
 * @param onSelect     called with a step's node id, or 'variables'
 */
export function RunView({ run, selectedId, onSelect }) {
  const [ownSelection, setOwnSelection] = useState(null);
  const chosen = selectedId !== undefined ? selectedId : ownSelection;
  const select = (id) => (onSelect ? onSelect(id) : setOwnSelection(id));
  // Without a choice: the step that failed, else the one running, else the last.
  const fallback =
    run.steps.find((step) => step.status === 'FAILED') ?? run.steps.find((step) => step.status === 'RUNNING') ?? run.steps.at(-1);
  const step = chosen === VARIABLES ? null : (run.steps.find((candidate) => candidate.nodeId === chosen) ?? fallback);
  const variables = Object.entries(run.variables ?? {});

  return (
    <div className="flex h-full min-h-0">
      <ol aria-label="Run steps" className="w-72 shrink-0 overflow-auto border-r p-1">
        {run.steps.map((candidate, index) => (
          <li key={candidate.nodeId}>
            <button
              type="button"
              aria-current={step?.nodeId === candidate.nodeId && chosen !== VARIABLES ? 'true' : undefined}
              onClick={() => select(candidate.nodeId)}
              className={cn(
                'flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent',
                step?.nodeId === candidate.nodeId && chosen !== VARIABLES && 'bg-accent',
              )}
            >
              <StatusIcon status={candidate.status} className="mt-0.5" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="truncate font-medium">
                    <span className="mr-1.5 text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                    {stepLabel(candidate)}
                  </span>
                  {candidate.durationMs != null && (
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">{formatDuration(candidate.durationMs)}</span>
                  )}
                </span>
                {candidate.message && <span className="block truncate text-xs text-muted-foreground">{candidate.message}</span>}
              </span>
            </button>
          </li>
        ))}
        {run.steps.length === 0 && <li className="p-2 text-muted-foreground">Starting…</li>}
        {variables.length > 0 && (
          <li className="mt-1 border-t pt-1">
            <button
              type="button"
              aria-current={chosen === VARIABLES ? 'true' : undefined}
              onClick={() => select(VARIABLES)}
              className={cn('flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent', chosen === VARIABLES && 'bg-accent')}
            >
              <Variable className="size-4 text-violet" />
              <span className="flex-1 font-medium">Variables</span>
              <span className="text-xs text-muted-foreground tabular-nums">{variables.length}</span>
            </button>
          </li>
        )}
      </ol>
      <div className="flex min-w-0 flex-1 flex-col">
        {chosen === VARIABLES ? (
          <div className="overflow-auto">
            <ValueTable label="Variables at the end of the run" rows={variables} />
          </div>
        ) : step ? (
          <StepDetails key={step.nodeId} step={step} />
        ) : null}
      </div>
    </div>
  );
}

function StepDetails({ step }) {
  const variables = Object.entries(step.variables ?? {});
  const result = step.response || step.request ? { url: step.request?.url ?? null, response: step.response, error: null } : null;
  return (
    <section aria-label={`Step ${stepLabel(step)}`} className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 space-y-1 border-b px-4 py-2.5">
        <p className="flex items-center gap-2">
          <StatusIcon status={step.status} withLabel />
          <span className="truncate font-medium">{stepLabel(step)}</span>
          {step.durationMs != null && <span className="text-muted-foreground tabular-nums">{formatDuration(step.durationMs)}</span>}
        </p>
        {step.message && <p className={cn('select-text', step.status === 'FAILED' && 'text-destructive')}>{step.message}</p>}
        {step.request && (
          <p className="font-mono text-xs break-all text-muted-foreground select-text">
            {step.request.method} {step.request.url}
          </p>
        )}
      </div>
      {step.checks?.length > 0 && (
        <table aria-label="Checks" className="w-full shrink-0 table-fixed border-b text-left text-sm select-text">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="w-10 px-4 py-1.5 font-normal" />
              <th className="px-2 py-1.5 font-normal">Check</th>
              <th className="w-2/5 px-2 py-1.5 font-normal">Found</th>
            </tr>
          </thead>
          <tbody>
            {step.checks.map((check, index) => (
              <tr key={index} className="border-t border-border/60 align-top">
                <td className="px-4 py-1.5">
                  <StatusIcon status={check.passed ? 'PASSED' : 'FAILED'} />
                </td>
                <td className="px-2 py-1.5 font-mono text-xs break-all">{check.description}</td>
                <td className="px-2 py-1.5 font-mono text-xs break-all text-muted-foreground">
                  {check.actual ?? <em className="font-sans">nothing</em>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {variables.length > 0 && (
        <div className="max-h-1/2 shrink-0 overflow-auto border-b">
          <ValueTable label="Variables set" rows={variables} />
        </div>
      )}
      {result?.response ? (
        <div className="min-h-0 flex-1">
          <ResponsePanel result={result} />
        </div>
      ) : (
        step.status === 'SKIPPED' && <p className="p-4 text-muted-foreground">This step did not run.</p>
      )}
    </section>
  );
}

function ValueTable({ label, rows }) {
  return (
    <table aria-label={label} className="w-full table-fixed text-left font-mono text-xs select-text">
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name} className="border-b border-border/60 align-top">
            <th className="w-48 px-4 py-1.5 font-normal break-all text-muted-foreground">{name}</th>
            <td className="py-1.5 pr-4 break-all whitespace-pre-wrap">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

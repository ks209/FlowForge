import { ChevronRight, Globe } from 'lucide-react';
import { useMemo, useState } from 'react';
import { METHOD_COLORS, SHORT_METHODS } from '@/features/requests/definition';
import { statusColor } from '@/features/requests/ResponsePanel';
import { cn } from '@/lib/utils';
import { endpointOf, groupCalls } from './groupCalls';

/** The calls by host and endpoint. Hosts start open, endpoints closed, except the one of the chosen call. */
export function CallTree({ calls, selectedId, onSelect }) {
  const hosts = useMemo(() => groupCalls(calls), [calls]);
  const [closedHosts, setClosedHosts] = useState(() => new Set());
  const [openEndpoints, setOpenEndpoints] = useState(() => new Set());
  const selected = calls.find(({ id }) => id === selectedId);
  const selectedKey =
    selected && `${endpointOf(selected.url).host} ${selected.method} ${endpointOf(selected.url).pattern}`;

  const toggle = (set, key) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  };

  return (
    <ul role="tree" aria-label="Calls by endpoint" className="min-h-0 flex-1 overflow-auto p-1">
      {hosts.map(({ host, count, endpoints }) => {
        const hostOpen = !closedHosts.has(host);
        return (
          <li key={host} role="treeitem" aria-expanded={hostOpen} aria-selected={false}>
            <button
              type="button"
              className="flex h-8 w-full items-center gap-1.5 rounded-md px-1.5 text-left font-medium hover:bg-accent"
              onClick={() => setClosedHosts((set) => toggle(set, host))}
            >
              <ChevronRight
                className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', hostOpen && 'rotate-90')}
              />
              <Globe className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{host || 'Other'}</span>
              <span className="shrink-0 text-xs font-normal text-muted-foreground tabular-nums">{count}</span>
            </button>
            {hostOpen && (
              <ul role="group">
                {endpoints.map((endpoint) => {
                  const open = openEndpoints.has(endpoint.key) || endpoint.key === selectedKey;
                  return (
                    <li key={endpoint.key} role="treeitem" aria-expanded={open} aria-selected={false}>
                      <button
                        type="button"
                        title={`${endpoint.method} ${endpoint.pattern}`}
                        className="flex h-8 w-full items-center gap-1.5 rounded-md pr-1.5 pl-5 text-left hover:bg-accent"
                        onClick={() =>
                          setOpenEndpoints((set) =>
                            endpoint.key === selectedKey && open ? set : toggle(set, endpoint.key),
                          )
                        }
                      >
                        <ChevronRight
                          className={cn(
                            'size-3.5 shrink-0 text-muted-foreground transition-transform',
                            open && 'rotate-90',
                          )}
                        />
                        <span
                          className={cn(
                            'w-9 shrink-0 font-mono text-[11px] font-semibold',
                            METHOD_COLORS[endpoint.method],
                          )}
                        >
                          {SHORT_METHODS[endpoint.method] ?? endpoint.method}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-mono text-xs">{endpoint.pattern}</span>
                        {endpoint.failed > 0 && (
                          <span
                            className="shrink-0 rounded bg-destructive/12 px-1.5 text-xs text-destructive tabular-nums"
                            title="Failed, or 4xx and 5xx"
                          >
                            {endpoint.failed} failed
                          </span>
                        )}
                        <span
                          className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums"
                          title="Average time"
                        >
                          {endpoint.averageMs} ms
                        </span>
                        <span className="w-6 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                          {endpoint.calls.length}
                        </span>
                      </button>
                      {open && (
                        <ul role="group">
                          {endpoint.calls.map((call) => (
                            <li key={call.id} role="treeitem" aria-selected={call.id === selectedId}>
                              <CallLeaf
                                call={call}
                                active={call.id === selectedId}
                                onSelect={() => onSelect(call.id)}
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CallLeaf({ call, active, onSelect }) {
  const { status, durationMs, url, startedAt, app } = call; // the app shows when pointed at
  const rest = useMemo(() => {
    try {
      const { pathname, search } = new URL(url);
      return pathname + search;
    } catch {
      return url;
    }
  }, [url]);
  return (
    <button
      type="button"
      data-call={call.id}
      aria-current={active ? 'true' : undefined}
      title={url}
      onClick={onSelect}
      className={cn(
        'flex h-7 w-full items-center gap-2 rounded-md pr-1.5 pl-[3.25rem] text-left text-xs hover:bg-accent',
        active && 'bg-accent',
      )}
    >
      <span
        className={cn(
          'shrink-0 rounded px-1.5 font-semibold tabular-nums',
          status === null ? 'bg-destructive/12 text-destructive' : statusColor(status),
        )}
      >
        {status ?? 'Failed'}
      </span>
      <span className="min-w-0 flex-1 truncate font-mono">{rest}</span>
      <span className="shrink-0 text-muted-foreground tabular-nums" title={app}>
        {new Date(startedAt).toLocaleTimeString()}
      </span>
      <span className="w-14 shrink-0 text-right text-muted-foreground tabular-nums">{durationMs} ms</span>
    </button>
  );
}

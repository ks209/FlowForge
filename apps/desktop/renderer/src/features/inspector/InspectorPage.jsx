import { Circle, Link2, Square, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { VirtualList } from '@/components/VirtualList';
import { BackendNotice } from '@/features/backend/BackendNotice';
import { METHOD_COLORS, SHORT_METHODS } from '@/features/requests/definition';
import { ResponsePanel, statusColor } from '@/features/requests/ResponsePanel';
import { useStoredState } from '@/hooks/useStoredState';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { capturedRequest } from './capturedRequest';
import { ConnectPanel } from './ConnectPanel';
import { useCapture } from './useCapture';

/** Shows the HTTP calls of Android apps that include the FlowForge library, as they happen. */
export function InspectorPage({ backendStatus, onOpenRequest }) {
  const capture = useCapture(backendStatus.state === 'ready');
  const { state, error, change, clear } = capture;
  const [storedWifi, setStoredWifi] = useStoredState('flowforge.capture-wifi');
  const [filter, setFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const running = state?.running ?? false;
  const wifi = running ? state.wifi : storedWifi === 'on';
  const calls = state?.calls;

  // Newest first.
  const shown = useMemo(() => {
    const words = filter.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = ({ method, url, status, app }) => {
      const text = `${method} ${status ?? 'failed'} ${url} ${app}`.toLowerCase();
      return words.every((word) => text.includes(word));
    };
    return (calls ?? []).filter(matches).reverse();
  }, [calls, filter]);
  const selected = calls?.find(({ id }) => id === selectedId);

  const changeWifi = (on) => {
    setStoredWifi(on ? 'on' : null);
    if (running) change({ running: true, wifi: on });
  };
  const connect = running && <ConnectPanel capture={capture} />;
  const connected = (state?.phones ?? []).filter((phone) => phone.connected).map(({ name }) => name);

  return (
    <div className="flex min-h-0 flex-1 flex-col pt-2 pr-2">
      <section aria-label="Network Inspector" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-background">
        {backendStatus.state === 'failed' && <BackendNotice status={backendStatus} />}
        <div className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
          <Button
            variant={running ? 'outline' : 'default'}
            disabled={!state}
            onClick={() => change({ running: !running, wifi })}
          >
            {running ? <Square className="text-destructive" /> : <Circle />}
            {running ? 'Stop' : 'Start capture'}
          </Button>
          <label className="flex items-center gap-1.5 px-1" title="Also accept phones in the same network, not only over USB">
            <input type="checkbox" className="accent-primary" checked={wifi} onChange={(event) => changeWifi(event.target.checked)} />
            Wi-Fi
          </label>
          {running && (
            <p role="status" className="min-w-0 truncate px-1 text-muted-foreground">
              {connected.length > 0 ? `Connected: ${connected.join(', ')}` : 'Waiting for an app…'}
            </p>
          )}
          <span className="flex-1" />
          {calls?.length > 0 && (
            <>
              <Input
                aria-label="Filter calls"
                className="w-56"
                placeholder="Filter, such as post 404"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              />
              {running && (
                <Button variant="ghost" size="icon" title="Connect an app" aria-label="Connect an app" onClick={() => setConnecting(true)}>
                  <Link2 />
                </Button>
              )}
              <Button variant="ghost" size="icon" title="Clear the list" aria-label="Clear the list" onClick={clear}>
                <Trash2 />
              </Button>
            </>
          )}
        </div>
        {error && (
          <p role="alert" className="shrink-0 border-b bg-muted px-4 py-2 text-destructive">
            {error}
          </p>
        )}

        {calls?.length > 0 ? (
          <div className="flex min-h-0 flex-1">
            <div className="flex w-[38%] min-w-72 shrink-0 flex-col border-r">
              {shown.length === 0 && <p className="p-4 text-muted-foreground">No call matches the filter.</p>}
              <VirtualList label="Calls" count={shown.length} rowHeight={44} getKey={(index) => shown[index].id} className="flex-1 p-1">
                {(index) => (
                  <CallRow call={shown[index]} active={shown[index].id === selectedId} onSelect={() => setSelectedId(shown[index].id)} />
                )}
              </VirtualList>
            </div>
            <div className="min-w-0 flex-1">
              {selected ? (
                <CallDetails key={selected.id} summary={selected} onOpenRequest={onOpenRequest} />
              ) : (
                <p className="p-4 text-muted-foreground">Choose a call to see it.</p>
              )}
            </div>
          </div>
        ) : (
          state && (
            <div className="min-h-0 flex-1 overflow-auto p-8">
              <div className="mx-auto max-w-2xl">
                {connect || (
                  <div className="space-y-2 pt-16 text-center">
                    <p className="font-medium">See every API call your Android app makes</p>
                    <p className="text-muted-foreground">
                      Works with HTTPS and pinned certificates, without a proxy. Start capture to connect an app.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </section>
      {connecting && connect && (
        <Dialog open onOpenChange={() => setConnecting(false)}>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-auto">
            <DialogTitle>Connect an app</DialogTitle>
            <DialogDescription className="mb-5">Several apps can be connected at once.</DialogDescription>
            {connect}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function CallRow({ call, active, onSelect }) {
  const { method, url, status, durationMs, app } = call;
  const { path, host } = splitUrl(url);
  return (
    <button
      type="button"
      aria-current={active ? 'true' : undefined}
      title={url}
      onClick={onSelect}
      className={cn('flex size-full items-center gap-2.5 rounded-md px-2 text-left hover:bg-accent', active && 'bg-accent')}
    >
      <span className={cn('w-10 shrink-0 font-mono text-[11px] font-semibold', METHOD_COLORS[method])}>
        {SHORT_METHODS[method] ?? method}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{path}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {host} · {app}
        </span>
      </span>
      <span className="shrink-0 text-right text-xs tabular-nums">
        <span className={cn('rounded px-1.5 py-0.5 font-semibold', status === null ? 'bg-destructive/12 text-destructive' : statusColor(status))}>
          {status ?? 'Failed'}
        </span>
        <span className="mt-0.5 block text-muted-foreground">{durationMs} ms</span>
      </span>
    </button>
  );
}

function CallDetails({ summary, onOpenRequest }) {
  const [call, setCall] = useState(null);
  const [error, setError] = useState(null);
  const { id } = summary;
  useEffect(() => {
    let current = true;
    api.capture.call(id).then(
      (loaded) => current && setCall(loaded),
      (cause) => current && setError(cause.message),
    );
    return () => {
      current = false;
    };
  }, [id]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-start gap-3 border-b py-2 pr-3 pl-4">
        <p className="max-h-24 min-w-0 flex-1 overflow-auto py-1.5 font-mono text-xs break-all select-text">
          <span className={cn('mr-2 font-semibold', METHOD_COLORS[summary.method])}>{summary.method}</span>
          {summary.url}
        </p>
        <Button variant="outline" disabled={!call} title="Edit it, send it again or save it" onClick={() => onOpenRequest(capturedRequest(call))}>
          Open as request
        </Button>
      </div>
      <div className="min-h-0 flex-1">
        {error && (
          <p role="alert" className="p-4 text-destructive">
            {error}
          </p>
        )}
        {call && (
          <ResponsePanel
            result={{ url: null, response: call.response, error: call.error && { message: call.error } }}
            request={{ headers: call.requestHeaders, body: call.requestBody }}
          />
        )}
      </div>
    </div>
  );
}

function splitUrl(text) {
  try {
    const { host, pathname, search } = new URL(text);
    return { host, path: pathname + search };
  } catch {
    return { host: '', path: text };
  }
}

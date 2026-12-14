import { Plus, SquareTerminal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VirtualList } from '@/components/VirtualList';
import { METHOD_COLORS, SHORT_METHODS } from '@/features/requests/definition';
import { cn } from '@/lib/utils';
import { tabTitle, useStore } from './requestStore';

/** The requests being worked on, as a list that leaves room for their names. */
export function OpenRequests({ store, keys, activeKey, onClose, onNew, onImport }) {
  return (
    <section aria-label="Working on" className="flex max-h-[45%] shrink-0 flex-col border-b pb-2">
      <div className="flex shrink-0 items-center gap-1 py-2">
        <Button variant="outline" className="min-w-0 flex-1 justify-start" title="New request (Ctrl+T)" onClick={onNew}>
          <Plus /> New request
        </Button>
        <Button variant="outline" size="icon" title="Import cURL" aria-label="Import cURL" onClick={onImport}>
          <SquareTerminal />
        </Button>
      </div>
      <h2 className="shrink-0 px-2 pb-1 text-xs font-medium text-muted-foreground">
        Open {keys.length > 1 && <span className="font-normal tabular-nums">{keys.length.toLocaleString()}</span>}
      </h2>
      <VirtualList
        label="Open requests"
        count={keys.length}
        rowHeight={32}
        activeIndex={keys.indexOf(activeKey)}
        getKey={(index) => keys[index]}
      >
        {(index) => <OpenRequest store={store} tabKey={keys[index]} active={keys[index] === activeKey} onClose={onClose} />}
      </VirtualList>
    </section>
  );
}

function OpenRequest({ store, tabKey, active, onClose }) {
  const tab = useStore(store, () => store.get(tabKey));
  const unsaved = useStore(store, () => store.isUnsaved(tabKey));
  if (!tab) return null; // Just closed, and the list is about to leave it out.
  const title = tabTitle(tab);
  const { method } = tab.definition;

  return (
    <div
      className={cn(
        'group flex h-full items-center rounded-md border border-transparent text-muted-foreground hover:bg-accent hover:text-foreground',
        active && 'border-border bg-background text-foreground hover:bg-background',
      )}
      onAuxClick={(event) => event.button === 1 && onClose(tabKey)}
    >
      <button
        type="button"
        aria-current={active ? 'true' : undefined}
        title={title}
        onClick={() => store.activate(tabKey)}
        className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-md pl-2 text-left"
      >
        <span className={cn('w-9 shrink-0 font-mono text-[10px] font-semibold', METHOD_COLORS[method])}>
          {SHORT_METHODS[method] ?? method}
        </span>
        <span className="truncate">{title}</span>
      </button>
      <button
        type="button"
        aria-label={`Close ${title}`}
        title="Close (Ctrl+W)"
        onClick={() => onClose(tabKey)}
        className="group/close mx-1 grid size-5 shrink-0 place-items-center rounded-sm hover:bg-accent"
      >
        {unsaved && (
          <span role="img" aria-label="Unsaved changes" className="size-2 rounded-full bg-primary group-hover/close:hidden" />
        )}
        <X
          className={cn(
            'size-3.5',
            unsaved ? 'hidden group-hover/close:block' : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100',
          )}
        />
      </button>
    </div>
  );
}

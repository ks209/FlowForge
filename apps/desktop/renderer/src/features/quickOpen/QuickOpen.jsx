import { Folder, Search, Workflow } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { METHOD_COLORS, SHORT_METHODS } from '@/features/requests/definition';
import { sections } from '@/layouts/sections';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { rank } from './rank';

/**
 * Goes anywhere by typing: a section, a project, a saved request or a workflow of the current project. Mount it only
 * while open. `onChoose` gets { kind: 'section' | 'project' | 'request' | 'workflow', id }.
 */
export function QuickOpen({ projects, project, onChoose, onClose }) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState({ requests: [], workflows: [] });
  const [selected, setSelected] = useState(0);
  const list = useRef(null);

  useEffect(() => {
    if (!project) return undefined;
    let current = true;
    Promise.allSettled([api.requests.list(project.id), api.workflows.list(project.id)]).then(([requests, workflows]) => {
      if (current) {
        setFound({
          requests: requests.status === 'fulfilled' ? requests.value : [],
          workflows: workflows.status === 'fulfilled' ? workflows.value : [],
        });
      }
    });
    return () => {
      current = false;
    };
  }, [project]);

  const items = useMemo(
    () => [
      ...found.requests.map((request) => ({
        kind: 'request',
        id: request.id,
        label: request.name,
        detail: 'Saved request',
        method: request.method,
      })),
      ...found.workflows.map((workflow) => ({ kind: 'workflow', id: workflow.id, label: workflow.name, detail: 'Workflow' })),
      ...sections.map(({ id, label, icon }) => ({ kind: 'section', id, label, detail: 'Section', icon })),
      ...(projects ?? [])
        .filter(({ id }) => id !== project?.id)
        .map(({ id, name }) => ({ kind: 'project', id, label: name, detail: 'Switch to this project' })),
    ],
    [found, projects, project],
  );
  // With nothing typed, sections come first, as they are what is wanted most.
  const shown = useMemo(
    () => (query.trim() ? rank(items, query) : [...items.filter(({ kind }) => kind === 'section'), ...items.filter(({ kind }) => kind !== 'section')].slice(0, 50)),
    [items, query],
  );
  const active = Math.min(selected, Math.max(shown.length - 1, 0));

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);

  const choose = (item) => {
    onClose();
    onChoose(item);
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setSelected((active + step + shown.length) % Math.max(shown.length, 1));
    } else if (event.key === 'Enter' && shown[active]) {
      event.preventDefault();
      choose(shown[active]);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent aria-describedby={undefined} className="top-[18%] max-w-xl translate-y-0 p-0">
        <DialogTitle className="sr-only">Go to</DialogTitle>
        <div className="flex items-center gap-2 border-b px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="quick-open-list"
            aria-activedescendant={shown[active] ? `quick-open-${active}` : undefined}
            aria-label="Go to"
            placeholder={project ? `Go to a request, workflow or section of ${project.name}` : 'Go to a section'}
            className="h-11 min-w-0 flex-1 bg-transparent pr-8 outline-none placeholder:text-muted-foreground"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <ul id="quick-open-list" ref={list} role="listbox" aria-label="Places" className="max-h-80 overflow-y-auto p-1.5">
          {shown.map((item, index) => (
            <li
              key={`${item.kind}:${item.id}`}
              id={`quick-open-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseMove={() => index !== active && setSelected(index)}
              onClick={() => choose(item)}
              className={cn(
                'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5',
                index === active && 'bg-accent text-accent-foreground',
              )}
            >
              <ItemIcon item={item} />
              <span className="truncate">{item.label}</span>
              <span className="ml-auto truncate pl-4 text-xs text-muted-foreground">{item.detail}</span>
            </li>
          ))}
          {shown.length === 0 && <li className="px-2.5 py-6 text-center text-muted-foreground">Nothing matches “{query}”.</li>}
        </ul>
        <p className="border-t px-3 py-1.5 text-xs text-muted-foreground">Up and down to choose, Enter to open, Esc to close</p>
      </DialogContent>
    </Dialog>
  );
}

function ItemIcon({ item }) {
  if (item.kind === 'request') {
    return (
      <span className={cn('w-9 shrink-0 font-mono text-[10px] font-semibold', METHOD_COLORS[item.method])}>
        {SHORT_METHODS[item.method] ?? item.method}
      </span>
    );
  }
  const Icon = item.kind === 'section' ? item.icon : item.kind === 'workflow' ? Workflow : Folder;
  return (
    <span className="flex w-9 shrink-0 justify-center text-muted-foreground">
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
}

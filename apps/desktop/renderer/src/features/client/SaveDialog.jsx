import { useEffect, useRef, useState } from 'react';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/input';
import { VirtualList } from '@/components/VirtualList';
import { METHOD_COLORS, SHORT_METHODS } from '@/features/requests/definition';
import { useSubmit } from '@/hooks/useSubmit';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { tabTitle } from './requestStore';

const NEW = 'new';

/**
 * Saves open requests, asking where the ones without a place belong. All of them are in one question, so a
 * second click can never answer for a request that has not been read. Mount it only while open.
 *
 * @param keys      the tabs to ask about
 * @param closing   whether they are about to be closed, which adds the choice not to save
 * @param onDone    called once everything is saved or given up, with the place used for quick tests, if any
 */
export function SaveDialog({ store, keys, closing, projects, projectId, onCreateProject, onDone, onCancel }) {
  const single = keys.length === 1;
  const tab = store.get(keys[0]);
  const [left, setLeft] = useState(() => new Set()); // the ones not to save
  const [name, setName] = useState(() => tabTitle(tab));
  const chosen = keys.filter((key) => !left.has(key));
  const needsPlace = chosen.some((key) => !store.get(key)?.requestId);
  const place = usePlace({ projects: projects ?? [], projectId, onCreateProject });
  const [step, setStep] = useState(null);

  const { submit, pending, fields, message } = useSubmit(async () => {
    const target = needsPlace ? await place.resolve() : null;
    for (const key of chosen) {
      // Saving again after a failure half way skips what is done.
      if (store.get(key).requestId && !store.isUnsaved(key)) continue;
      setStep(key);
      await store.save(key, target && { ...target, name: single ? name : tabTitle(store.get(key)) });
    }
    onDone(target);
  });

  const problem = message ?? (step && !single ? Object.values(fields)[0] : Object.entries(fields).find(([f]) => f !== 'name')?.[1]);
  const title = !closing
    ? 'Save request'
    : single
      ? `Save “${tabTitle(tab)}” before closing?`
      : `Save ${keys.length.toLocaleString()} requests before closing?`;

  return (
    <Dialog open onOpenChange={onCancel}>
      <DialogContent onInteractOutside={(event) => event.preventDefault()}>
        <DialogTitle className="truncate pr-6">{title}</DialogTitle>
        <DialogDescription>
          {!single
            ? 'Untick the ones you do not need.'
            : tab.requestId
              ? 'It has changes that are not saved.'
              : 'Choose the project and collection to keep it in.'}
        </DialogDescription>
        <form onSubmit={submit} noValidate className="mt-5 space-y-4">
          {single && !tab.requestId && (
            <Field id="save-name" label="Name" error={step ? fields.name : undefined}>
              {(props) => (
                <Input
                  {...props}
                  autoFocus
                  onFocus={(event) => event.target.select()}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </Field>
          )}
          {!single && <Choices store={store} keys={keys} left={left} onChange={setLeft} />}
          {needsPlace && place.fields(step ? {} : fields)}
          {problem && (
            <p role="alert" className="text-destructive">
              {problem}
              {step && !single && ` (${tabTitle(store.get(step))})`}
            </p>
          )}
          <div className="flex items-center gap-1 pt-1">
            {closing && (
              <Button variant="ghost" className="-ml-3 text-destructive" disabled={pending} onClick={() => onDone(null)}>
                {single ? 'Don’t save' : 'Don’t save any'}
              </Button>
            )}
            <Button variant="ghost" className="ml-auto" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || chosen.length === 0 || (needsPlace && place.loading)}>
              {pending ? 'Saving…' : single ? 'Save' : `Save ${chosen.length.toLocaleString()}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Choices({ store, keys, left, onChange }) {
  const toggle = (key) => {
    const next = new Set(left);
    if (!next.delete(key)) next.add(key);
    onChange(next);
  };
  return (
    <div className="rounded-lg border p-1">
      <VirtualList label="Unsaved requests" count={keys.length} rowHeight={30} getKey={(index) => keys[index]} className="max-h-60">
        {(index) => {
          const tab = store.get(keys[index]);
          if (!tab) return null;
          const { method, url } = tab.definition;
          return (
            <label className="flex h-full items-center gap-2 rounded-md px-2 hover:bg-accent" title={url}>
              <input type="checkbox" className="accent-primary" checked={!left.has(tab.key)} onChange={() => toggle(tab.key)} />
              <span className={cn('w-9 shrink-0 font-mono text-[10px] font-semibold', METHOD_COLORS[method])}>
                {SHORT_METHODS[method] ?? method}
              </span>
              <span className="truncate">{tabTitle(tab)}</span>
            </label>
          );
        }}
      </VirtualList>
    </div>
  );
}

/** The choice of a project and a collection, either of which can be new. `resolve` creates what is new. */
function usePlace({ projects, projectId: initialProjectId, onCreateProject }) {
  const [projectId, setProjectId] = useState(initialProjectId ?? projects[0]?.id ?? NEW);
  const [projectName, setProjectName] = useState('My project');
  const [collections, setCollections] = useState(projectId === NEW ? [] : null); // null while loading
  const [collectionId, setCollectionId] = useState(NEW);
  const [collectionName, setCollectionName] = useState('Requests');
  const [loadError, setLoadError] = useState(null);
  const creating = useRef(null); // what was being created, so a message lands on the right field

  useEffect(() => {
    if (projectId === NEW) return undefined;
    let active = true;
    api.collections.list(projectId).then(
      (list) => {
        if (!active) return;
        setCollections(list);
        setCollectionId((chosen) => (list.some(({ id }) => id === chosen) ? chosen : (list[0]?.id ?? NEW)));
      },
      (cause) => active && setLoadError(cause.message),
    );
    return () => {
      active = false;
    };
  }, [projectId]);

  const chooseProject = (id) => {
    setProjectId(id);
    setCollections(id === NEW ? [] : null);
    setCollectionId(NEW);
    setLoadError(null);
  };

  const resolve = async () => {
    // Each step is remembered once done, so trying again after an error does not repeat it.
    let project = projectId;
    if (project === NEW) {
      creating.current = 'project';
      project = (await onCreateProject({ name: projectName, description: '' })).id;
      setProjectId(project);
    }
    let collection = collectionId;
    if (collection === NEW) {
      creating.current = 'collection';
      const created = await api.collections.create(project, collectionName);
      collection = created.id;
      setCollections((list) => [...(list ?? []), created]);
      setCollectionId(collection);
    }
    return { projectId: project, collectionId: collection };
  };

  const fields = (errors) => (
    <div className="grid grid-cols-2 gap-3">
      <PlaceField
        id="save-project"
        label="Project"
        options={projects}
        value={projectId}
        onChange={chooseProject}
        newName={projectName}
        onNewName={setProjectName}
        error={creating.current === 'project' ? errors.name : undefined}
      />
      <PlaceField
        id="save-collection"
        label="Collection"
        options={collections ?? []}
        value={collectionId}
        onChange={setCollectionId}
        newName={collectionName}
        onNewName={setCollectionName}
        error={(creating.current === 'collection' ? errors.name : undefined) ?? loadError}
      />
    </div>
  );

  return { resolve, fields, loading: collections === null };
}

/** Chooses an existing project or collection, or names a new one. */
function PlaceField({ id, label, options, value, onChange, newName, onNewName, error }) {
  const lower = label.toLowerCase();
  const choosable = options.length > 0;
  return (
    <Field id={id} label={label} error={error}>
      {(props) => (
        <div className="space-y-1.5">
          {choosable && (
            <Select {...props} value={value} onChange={(event) => onChange(event.target.value)}>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
              <option value={NEW}>{`New ${lower}…`}</option>
            </Select>
          )}
          {value === NEW && (
            <Input
              id={choosable ? undefined : props.id}
              aria-invalid={props['aria-invalid']}
              aria-describedby={props['aria-describedby']}
              aria-label={`New ${lower} name`}
              value={newName}
              onChange={(event) => onNewName(event.target.value)}
            />
          )}
        </div>
      )}
    </Field>
  );
}

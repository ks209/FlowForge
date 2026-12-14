import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/input';
import { useSubmit } from '@/hooks/useSubmit';
import { guessEnvironmentName } from '@/lib/suggest-variables';
import { api } from '@/services/api';

const NEW = 'new';

/** One line that offers to replace values in the request with variables. */
export function SuggestionBar({ suggestions, onReview, onDismiss }) {
  return (
    <div role="status" className="mx-3 mb-3 flex shrink-0 items-center gap-2 rounded-lg bg-primary/10 py-1 pr-1 pl-3">
      <Sparkles className="size-4 shrink-0 text-primary" />
      <p className="min-w-0 flex-1 truncate">
        Keep{' '}
        {suggestions.map(({ id, name }, index) => (
          <span key={id}>
            {index > 0 && ', '}
            <code className="font-mono text-xs text-primary">{name}</code>
          </span>
        ))}{' '}
        in an environment?
      </p>
      <Button variant="ghost" className="h-7" onClick={onDismiss}>
        Not now
      </Button>
      <Button className="h-7" onClick={onReview}>
        Set up
      </Button>
    </div>
  );
}

/** The variable in an environment that already holds a value, if any. */
const holder = (environment, value) => environment?.variables.find((variable) => variable.value === value);

/**
 * The environment to propose: one that knows the server address already, else the selected one if nothing in it
 * would change its meaning, else a new one.
 */
function proposeTarget(suggestions, environments, selectedId) {
  const address = suggestions.find(({ id }) => id === 'url');
  const knows = address && environments.find((environment) => holder(environment, address.value));
  if (knows) return knows.id;
  const selected = environments.find(({ id }) => id === selectedId);
  const clashes = suggestions.some(({ name, value }) =>
    selected?.variables.some((variable) => variable.name === name && variable.value !== value),
  );
  return selected && !clashes ? selected.id : NEW;
}

/**
 * Reviews the suggested variables, saves them in an environment, and hands back the names to use.
 * Mount it only while open.
 *
 * @param projectId null when there is no project yet. One is then created, because environments belong to projects.
 * @param onApply   called with { projectId, environmentId, names }, where names maps suggestion ids to variables
 */
export function SuggestionDialog({ suggestions, environments, selectedId, projectId, onCreateProject, onApply, onClose }) {
  // Values that could not be decrypted would be lost by saving the environment again.
  const usable = environments.filter(({ variables }) => variables.every(({ value }) => value !== null));
  const [targetId, setTargetId] = useState(() => proposeTarget(suggestions, usable, selectedId));
  const target = usable.find(({ id }) => id === targetId);
  const [environmentName, setEnvironmentName] = useState(() => {
    const guess = guessEnvironmentName(suggestions.find(({ id }) => id === 'url')?.value);
    let name = guess;
    for (let n = 2; environments.some((environment) => environment.name === name); n += 1) name = `${guess} ${n}`;
    return name;
  });
  const [createdProjectId, setCreatedProjectId] = useState(null);
  const [edits, setEdits] = useState({}); // id -> { name, skip }
  const [problem, setProblem] = useState(null);

  const rows = suggestions.map((suggestion) => {
    const existing = holder(target, suggestion.value);
    return {
      ...suggestion,
      existing: Boolean(existing),
      name: existing?.name ?? edits[suggestion.id]?.name ?? suggestion.name,
      skip: edits[suggestion.id]?.skip ?? false,
    };
  });
  const chosen = rows.filter(({ skip }) => !skip);
  const edit = (id, changes) => setEdits((all) => ({ ...all, [id]: { ...all[id], ...changes } }));

  const { submit, pending, fields, message } = useSubmit(async () => {
    setProblem(null);
    const added = chosen.filter(({ existing }) => !existing).map(({ name, value, secret }) => ({ name, value, secret }));
    const variables = [...(target?.variables ?? []), ...added];
    const names = variables.map(({ name }) => name);
    const twice = names.find((name, index) => names.indexOf(name) !== index);
    if (twice) {
      setProblem(`There are two variables named ${twice}. Rename one, or choose another environment.`);
      return;
    }
    let project = projectId ?? createdProjectId;
    if (!project) {
      project = (await onCreateProject({ name: 'My project', description: '' })).id;
      setCreatedProjectId(project);
    }
    let environment = target;
    if (!target) environment = await api.environments.create(project, { name: environmentName, variables });
    else if (added.length > 0) environment = await api.environments.update(target.id, { name: target.name, variables });
    onApply({
      projectId: project,
      environmentId: environment.id,
      names: Object.fromEntries(chosen.map(({ id, name }) => [id, name])),
    });
    onClose();
  });
  const otherProblem = problem ?? message ?? Object.entries(fields).find(([field]) => field !== 'name')?.[1];

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-xl">
        <DialogTitle>Set up variables</DialogTitle>
        <DialogDescription>
          The request will use the names, so switching environments switches the values.
          {!projectId && ' Environments belong to a project, so this also creates “My project”.'}
        </DialogDescription>
        <form onSubmit={submit} noValidate className="mt-4 space-y-4">
          <div className="flex gap-3">
            {usable.length > 0 && (
              <div className="flex-1">
                <Field id="suggestion-target" label="Environment">
                  {(props) => (
                    <Select {...props} value={targetId} onChange={(event) => setTargetId(event.target.value)}>
                      {usable.map(({ id, name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                      <option value={NEW}>New environment…</option>
                    </Select>
                  )}
                </Field>
              </div>
            )}
            {!target && (
              <div className="flex-1">
                <Field id="suggestion-name" label="Environment name" error={fields.name}>
                  {(props) => (
                    <Input {...props} value={environmentName} onChange={(event) => setEnvironmentName(event.target.value)} />
                  )}
                </Field>
              </div>
            )}
          </div>
          <ul aria-label="Suggested variables" className="max-h-64 space-y-1 overflow-auto">
            {rows.map(({ id, name, value, secret, existing, skip }) => (
              <li key={id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="accent-primary"
                  aria-label={`Use ${name}`}
                  checked={!skip}
                  onChange={(event) => edit(id, { skip: !event.target.checked })}
                />
                <Input
                  className="w-40 shrink-0 font-mono text-xs"
                  aria-label={`Name for ${id === 'url' ? 'the server address' : name}`}
                  disabled={existing || skip}
                  value={name}
                  onChange={(event) => edit(id, { name: event.target.value })}
                />
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground" title={secret ? undefined : value}>
                  {secret ? '••••••••' : value}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {existing ? 'Already there' : secret ? 'Encrypted' : ''}
                </span>
              </li>
            ))}
          </ul>
          {otherProblem && (
            <p role="alert" className="text-destructive">
              {otherProblem}
            </p>
          )}
          <div className="flex justify-end gap-1">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || chosen.length === 0}>
              {target ? `Use ${target.name}` : 'Create environment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

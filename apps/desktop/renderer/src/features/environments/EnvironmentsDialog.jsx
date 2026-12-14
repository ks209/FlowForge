import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { CopyButton } from '@/components/CopyButton';
import { Field } from '@/components/Field';
import { SecretInput } from '@/components/SecretInput';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useSubmit } from '@/hooks/useSubmit';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';

const NEW = 'new';

/** Manages a project's environments. Mount it only while open. `onChanged` reloads `environments`. */
export function EnvironmentsDialog({ projectId, environments, initialId, onChanged, onClose }) {
  const [selectedId, setSelectedId] = useState(initialId ?? environments[0]?.id ?? NEW);
  const selected = environments.find(({ id }) => id === selectedId);

  const save = async (input) => {
    const saved = selected
      ? await api.environments.update(selected.id, input)
      : await api.environments.create(projectId, input);
    await onChanged();
    setSelectedId(saved.id);
  };
  const remove = async () => {
    await api.environments.delete(selected.id);
    await onChanged();
    setSelectedId(environments.find(({ id }) => id !== selected.id)?.id ?? NEW);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        className="flex h-[520px] max-w-3xl flex-col"
        // A stray click outside must not discard what was typed.
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogTitle>Environments</DialogTitle>
        <DialogDescription>
          Copy a variable and paste it anywhere in a request, or type its name in double braces.
        </DialogDescription>
        <div className="mt-4 flex min-h-0 flex-1 gap-5">
          <ul aria-label="Environments" className="w-44 shrink-0 space-y-0.5 overflow-auto border-r pr-3">
            {environments.map(({ id, name }) => (
              <li key={id}>
                <SidebarButton active={id === selectedId} onClick={() => setSelectedId(id)}>
                  <span className="truncate">{name}</span>
                </SidebarButton>
              </li>
            ))}
            <li>
              <SidebarButton active={selectedId === NEW} onClick={() => setSelectedId(NEW)}>
                <Plus className="size-4" /> New environment
              </SidebarButton>
            </li>
          </ul>
          <EnvironmentForm
            key={selectedId}
            environment={selected}
            onSave={save}
            onDelete={selected ? remove : undefined}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SidebarButton({ active, ...props }) {
  return (
    <button
      type="button"
      aria-current={active ? 'true' : undefined}
      className={cn(
        'flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-left text-muted-foreground hover:text-foreground',
        active && 'bg-accent text-accent-foreground',
      )}
      {...props}
    />
  );
}

const EMPTY = { name: '', value: '', secret: false };

function EnvironmentForm({ environment, onSave, onDelete }) {
  const [name, setName] = useState(environment?.name ?? '');
  const [variables, setVariables] = useState(environment?.variables ?? []);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { submit, pending, fields, message } = useSubmit(async () => {
    const used = variables.filter((variable) => variable.name || variable.value);
    setVariables(used); // Error positions refer to the rows that were sent.
    await onSave({ name, variables: used });
    setSaved(true);
  });
  const removal = useSubmit(async () => onDelete());

  const change = (next) => {
    setVariables(next);
    setSaved(false);
  };
  const update = (index, changes) => {
    const next = [...variables];
    next[index] = { ...(variables[index] ?? EMPTY), ...changes };
    change(next);
  };
  const problem = fields.variableNamesUnique ?? fields.variables ?? message ?? removal.message;

  return (
    <form onSubmit={submit} noValidate className="flex min-w-0 flex-1 flex-col gap-4">
      <Field id="environment-name" label="Name" error={fields.name}>
        {(props) => (
          <Input
            {...props}
            placeholder="Local"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setSaved(false);
            }}
          />
        )}
      </Field>
      <div className="min-h-0 flex-1 overflow-auto">
        <table aria-label="Variables" className="w-full table-fixed text-left">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="w-[34%] pb-1 font-medium">Variable</th>
              <th className="pb-1 font-medium">Value</th>
              <th className="w-14 pb-1 text-center font-medium">Secret</th>
              <th className="w-8">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {[...variables, EMPTY].map((variable, index) => {
              const extra = index === variables.length;
              const number = index + 1;
              const error = fields[`variables[${index}].name`];
              const value = { 'aria-label': `Value ${number}`, value: variable.value };
              return (
                <tr key={index} className="align-top">
                  <td className="py-0.5 pr-1.5">
                    <div className="relative">
                      <Input
                        className="pr-8 font-mono text-xs"
                        aria-label={`Variable ${number}`}
                        aria-invalid={Boolean(error)}
                        placeholder={extra ? 'Name' : undefined}
                        value={variable.name}
                        onChange={(event) => update(index, { name: event.target.value })}
                      />
                      {variable.name.trim() && (
                        <span className="absolute inset-y-0 right-1 grid place-items-center text-muted-foreground">
                          <CopyButton text={`{{${variable.name.trim()}}}`} />
                        </span>
                      )}
                    </div>
                    {error && (
                      <p role="alert" className="mt-1 text-destructive">
                        {error}
                      </p>
                    )}
                  </td>
                  <td className="py-0.5">
                    {variable.secret ? (
                      <SecretInput {...value} onChange={(next) => update(index, { value: next })} />
                    ) : (
                      <Input
                        {...value}
                        className="font-mono text-xs"
                        onChange={(event) => update(index, { value: event.target.value })}
                      />
                    )}
                  </td>
                  <td className="pt-2.5 text-center">
                    <input
                      type="checkbox"
                      className="accent-primary"
                      aria-label={`Secret ${number}`}
                      checked={variable.secret}
                      onChange={(event) => update(index, { secret: event.target.checked })}
                    />
                  </td>
                  <td className="pt-1.5">
                    {!extra && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove variable ${number}`}
                        onClick={() => change(variables.filter((_, i) => i !== index))}
                      >
                        <X />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      <div className="flex items-center gap-2">
        {onDelete &&
          (confirming ? (
            <>
              <Button variant="destructive" disabled={removal.pending} onClick={removal.submit}>
                Delete permanently
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => setConfirming(true)}>
              <Trash2 /> Delete
            </Button>
          ))}
        <span role="status" className="ml-auto text-muted-foreground">
          {saved ? 'Saved' : ''}
        </span>
        <Button type="submit" disabled={pending}>
          {environment ? 'Save' : 'Create environment'}
        </Button>
      </div>
    </form>
  );
}

import { useState } from 'react';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/input';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import { defaultName, MAX_STEPS, requestsFrom, workflowFrom } from './saveCalls';

/**
 * Saves the calls shown as a new collection, and with `workflow` also as a workflow that sends them in order. Mount it
 * only while open.
 *
 * @param calls    the summaries of the calls, newest first, as the list shows them
 * @param onDone   called with what to tell, once saved
 */
export function SaveCallsDialog({ workflow, calls, projects, projectId, onDone, onCancel }) {
  const [project, setProject] = useState(projectId ?? projects[0]?.id ?? '');
  const [name, setName] = useState(() => defaultName(calls));
  const [leaveOutCredentials, setLeaveOutCredentials] = useState(true);
  const [progress, setProgress] = useState(null);
  const tooMany = workflow && calls.length > MAX_STEPS;

  const { submit, pending, fields, message } = useSubmit(async () => {
    const full = await api.capture.calls(calls.map(({ id }) => id).reverse()); // oldest first
    const { requests, order } = requestsFrom(full, { leaveOutCredentials });
    const collection = await api.collections.create(project, name.trim());
    const ids = new Map();
    for (const request of requests) {
      setProgress(`Saving ${(ids.size + 1).toLocaleString()} of ${requests.length.toLocaleString()}…`);
      const saved = await api.requests.create(collection.id, { name: request.name, definition: request.definition });
      ids.set(request.key, saved.id);
    }
    const saved = `${requests.length.toLocaleString()} request${requests.length === 1 ? '' : 's'}`;
    if (!workflow) {
      onDone(`Saved ${saved} in the collection “${collection.name}”.`);
      return;
    }
    setProgress('Making the workflow…');
    const created = await api.workflows.create(project, name.trim());
    await api.workflows.update(created.id, workflowFrom(created.name, order.map((key) => ids.get(key))));
    onDone(`Made the workflow “${created.name}” with ${order.length.toLocaleString()} steps, and saved its ${saved} in a collection of the same name.`);
  });

  const problem = message ?? Object.entries(fields).find(([field]) => field !== 'name')?.[1];
  const count = `${calls.length.toLocaleString()} call${calls.length === 1 ? '' : 's'}`;
  return (
    <Dialog open onOpenChange={pending ? undefined : onCancel}>
      <DialogContent onInteractOutside={(event) => event.preventDefault()}>
        <DialogTitle>{workflow ? 'Make a workflow from the calls' : 'Save the calls as a collection'}</DialogTitle>
        <DialogDescription>
          {workflow
            ? `The ${count} shown become steps that send them again, in the order the app made them. Their requests go into a new collection.`
            : `The ${count} shown go into a new collection. A call the app made more than once is saved once.`}
        </DialogDescription>
        {projects.length === 0 ? (
          <p className="mt-5 text-muted-foreground">Create a project in the API client first.</p>
        ) : (
          <form onSubmit={submit} noValidate className="mt-5 space-y-4">
            <Field id="save-calls-project" label="Project">
              {(props) => (
                <Select {...props} value={project} onChange={(event) => setProject(event.target.value)}>
                  {projects.map(({ id, name: projectName }) => (
                    <option key={id} value={id}>
                      {projectName}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field id="save-calls-name" label="Name" error={fields.name}>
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
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 accent-primary"
                checked={leaveOutCredentials}
                onChange={(event) => setLeaveOutCredentials(event.target.checked)}
              />
              <span>
                Leave out credentials
                <span className="block text-muted-foreground">Authorization, cookie, token and key headers.</span>
              </span>
            </label>
            {tooMany && (
              <p role="alert" className="text-destructive">
                A workflow has up to {MAX_STEPS} steps. Filter the list down first.
              </p>
            )}
            {problem && (
              <p role="alert" className="text-destructive">
                {problem}
              </p>
            )}
            <div className="flex items-center gap-2 pt-1">
              {pending && progress && (
                <p role="status" className="text-muted-foreground">
                  {progress}
                </p>
              )}
              <Button variant="ghost" className="ml-auto" disabled={pending} onClick={onCancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending || tooMany || !name.trim() || !project}>
                {workflow ? 'Make workflow' : 'Save'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { useState } from 'react';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Textarea } from '@/components/ui/input';
import { useSubmit } from '@/hooks/useSubmit';

export function CreateProjectDialog({ open, onOpenChange, onCreate }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>New project</DialogTitle>
        <DialogDescription>A project keeps its requests, workflows and mock data separate.</DialogDescription>
        <ProjectForm onCreate={onCreate} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ProjectForm({ onCreate, onClose }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { submit, pending, fields, message } = useSubmit(async () => {
    await onCreate({ name, description });
    onClose();
  });

  return (
    <form onSubmit={submit} noValidate className="mt-5 space-y-4">
      <Field id="project-name" label="Name" error={fields.name}>
        {(props) => <Input {...props} autoFocus value={name} onChange={(e) => setName(e.target.value)} />}
      </Field>
      <Field id="project-description" label="Description (optional)" error={fields.description}>
        {(props) => <Textarea {...props} value={description} onChange={(e) => setDescription(e.target.value)} />}
      </Field>
      {message && (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Creating…' : 'Create project'}
        </Button>
      </div>
    </form>
  );
}

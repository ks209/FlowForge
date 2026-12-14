import { useState } from 'react';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useSubmit } from '@/hooks/useSubmit';

/** Asks for one name. Mount it only while open. `onSubmit` may throw an ApiError to keep it open. */
export function NameDialog({ title, initialName = '', submitLabel, onSubmit, onClose }) {
  const [name, setName] = useState(initialName);
  const { submit, pending, fields, message } = useSubmit(async () => {
    await onSubmit(name);
    onClose();
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        <form onSubmit={submit} noValidate className="mt-4 space-y-4">
          <Field id="name-dialog-name" label="Name" error={fields.name ?? message}>
            {(props) => <Input {...props} autoFocus value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {submitLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from 'react';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { useSubmit } from '@/hooks/useSubmit';

/** @param onImport takes the command, and throws a CurlError when it cannot be used */
export function ImportCurlDialog({ onImport, onClose }) {
  const [text, setText] = useState('');
  const { submit, message } = useSubmit(async () => {
    onImport(text);
    onClose();
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogTitle>Import cURL</DialogTitle>
        <DialogDescription>You can also paste a command straight into the URL field.</DialogDescription>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Field id="curl-command" label="Command" error={message}>
            {(props) => (
              <Textarea
                {...props}
                autoFocus
                spellCheck={false}
                className="h-56 font-mono text-xs"
                placeholder={"curl https://api.example.com/orders \\\n  -H 'Authorization: Bearer …'"}
                value={text}
                onChange={(event) => setText(event.target.value)}
              />
            )}
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Import</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

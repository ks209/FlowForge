import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useSubmit } from '@/hooks/useSubmit';

/** Asks before something that cannot be undone. Mount it only while open. */
export function ConfirmDialog({ title, description, confirmLabel, onConfirm, onClose }) {
  const { submit, pending, message } = useSubmit(async () => {
    await onConfirm();
    onClose();
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent role="alertdialog">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {message && (
          <p role="alert" className="mt-3 text-destructive">
            {message}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" autoFocus onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={pending} onClick={submit}>
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

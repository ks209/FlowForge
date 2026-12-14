import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Stands in for content that needs the backend while it is not ready. */
export function BackendNotice({ status }) {
  if (status.state !== 'failed') {
    return (
      <div role="status" className="flex items-center gap-2 px-6 py-10 text-muted-foreground">
        <LoaderCircle className="size-4 animate-spin" />
        {status.state === 'starting' ? 'Starting the local backend…' : 'The local backend is stopped.'}
      </div>
    );
  }
  return (
    <div role="alert" className="m-6 flex items-start gap-3 rounded-md border border-destructive/40 p-4">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="space-y-3">
        <div>
          <p className="font-medium">The local backend is not running</p>
          <p className="mt-1 text-muted-foreground select-text">{status.error}</p>
        </div>
        <Button variant="outline" onClick={() => window.flowforge.backend.restart()}>
          Start it again
        </Button>
      </div>
    </div>
  );
}

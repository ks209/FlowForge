import { Page } from '@/layouts/AppShell';

export function PendingPage({ section }) {
  return (
    <Page title={section.label}>
      <div className="p-6">
        <p className="font-medium">Not built yet</p>
        <p className="mt-1 max-w-prose text-muted-foreground">{section.pending}</p>
      </div>
    </Page>
  );
}

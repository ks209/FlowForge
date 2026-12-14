import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { BackendNotice } from '@/features/backend/BackendNotice';
import { CreateProjectDialog } from '@/features/projects/CreateProjectDialog';
import { ProjectTable } from '@/features/projects/ProjectTable';
import { useShortcuts } from '@/hooks/useShortcuts';
import { Page } from '@/layouts/AppShell';

/** @param projectState the result of useProjects */
export function DashboardPage({ backendStatus, projectState, onOpenProject }) {
  const ready = backendStatus.state === 'ready';
  const { projects, error, load, create } = projectState;
  const [creating, setCreating] = useState(false);
  useShortcuts(useMemo(() => ({ n: () => ready && setCreating(true) }), [ready]));

  return (
    <>
      <Page
        title="Projects"
        actions={
          <Button disabled={!ready} title="New project (Ctrl+N)" onClick={() => setCreating(true)}>
            <Plus /> New project
          </Button>
        }
      >
        {ready ? (
          <ProjectList projects={projects} error={error} onRetry={load} onOpen={onOpenProject} />
        ) : (
          <BackendNotice status={backendStatus} />
        )}
      </Page>
      {/* Outside the ready check, so a backend restart does not discard what was typed. */}
      <CreateProjectDialog open={creating} onOpenChange={setCreating} onCreate={create} />
    </>
  );
}

function ProjectList({ projects, error, onRetry, onOpen }) {
  if (error) {
    return (
      <div role="alert" className="space-y-3 px-6 py-10">
        <p>Projects could not be loaded. {error}</p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  if (!projects) return <p className="px-6 py-10 text-muted-foreground">Loading projects…</p>;
  if (projects.length === 0) {
    return (
      <div className="px-6 py-10">
        <p className="font-medium">No projects yet</p>
        <p className="mt-1 text-muted-foreground">Create one to get started. It is stored on this computer only.</p>
      </div>
    );
  }
  return <ProjectTable projects={projects} onOpen={onOpen} />;
}

import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { useBackendStatus } from '@/features/backend/useBackendStatus';
import { ClientPage } from '@/features/client/ClientPage';
import { createRequestStore } from '@/features/client/requestStore';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { InspectorPage } from '@/features/inspector/InspectorPage';
import { PendingPage } from '@/features/pending/PendingPage';
import { useProjects } from '@/features/projects/useProjects';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { useTheme } from '@/features/settings/useTheme';
import { useShortcuts } from '@/hooks/useShortcuts';
import { useStoredState } from '@/hooks/useStoredState';
import { AppShell } from '@/layouts/AppShell';
import { sections } from '@/layouts/sections';

// Loaded on the first visit, because the canvas is large and not everyone needs it.
const WorkflowsPage = lazy(() => import('@/features/workflows/WorkflowsPage'));

export function App() {
  const [activeId, setActiveId] = useState(sections[0].id);
  const [workflowsOpened, setWorkflowsOpened] = useState(false);
  if (activeId === 'workflows' && !workflowsOpened) setWorkflowsOpened(true);
  const [store] = useState(createRequestStore);
  const [theme, setTheme] = useTheme();
  const backendStatus = useBackendStatus();
  const projectState = useProjects(backendStatus.state === 'ready');
  const [projectId, setProjectId] = useStoredState('reqo.project');
  const { projects } = projectState;
  const project = projects?.find(({ id }) => id === projectId) ?? projects?.[0] ?? null;

  useShortcuts(
    useMemo(() => Object.fromEntries(sections.map(({ id }, index) => [index + 1, () => setActiveId(id)])), []),
  );

  const openProject = ({ id }) => {
    setProjectId(id);
    setActiveId('client');
  };

  const [saveKey, setSaveKey] = useState(null); // a tab opened from elsewhere, to be saved at once

  /** Opens a request from another section in the client, and asks where to keep it when `save` is set. */
  const openRequest = ({ definition, notes }, { save = false } = {}) => {
    const key = store.importDefinition(store.activeKey, definition, notes.length > 0 ? `Opened without ${notes.join(', ')}.` : null);
    if (save) setSaveKey(key);
    setActiveId('client');
  };
  const saveAsked = useCallback(() => setSaveKey(null), []);
  // Grows when another section has added to a project, so that the client reads its collections again.
  const [workspaceVersion, setWorkspaceVersion] = useState(0);

  const section = sections.find(({ id }) => id === activeId);
  return (
    <AppShell activeId={activeId} onNavigate={setActiveId} backendStatus={backendStatus}>
      {/* Always mounted, so that visiting another section keeps the open requests. */}
      <ClientPage
        active={activeId === 'client'}
        store={store}
        backendStatus={backendStatus}
        projectState={projectState}
        project={project}
        onSelectProject={setProjectId}
        saveKey={saveKey}
        onSaveAsked={saveAsked}
        workspaceVersion={workspaceVersion}
      />
      {/* Kept once visited, with its undo history and any change that is still being saved. */}
      {workflowsOpened && (
        <Suspense fallback={null}>
          <WorkflowsPage
            active={activeId === 'workflows'}
            backendStatus={backendStatus}
            projectState={projectState}
            project={project}
            onSelectProject={setProjectId}
          />
        </Suspense>
      )}
      {activeId === 'dashboard' && (
        <DashboardPage backendStatus={backendStatus} projectState={projectState} onOpenProject={openProject} />
      )}
      {activeId === 'inspector' && (
        <InspectorPage
          backendStatus={backendStatus}
          onOpenRequest={openRequest}
          projects={projectState.projects ?? []}
          projectId={project?.id ?? null}
          onSaved={() => setWorkspaceVersion((version) => version + 1)}
        />
      )}
      {activeId === 'settings' && <SettingsPage theme={theme} onThemeChange={setTheme} />}
      {section.pending && <PendingPage section={section} />}
    </AppShell>
  );
}

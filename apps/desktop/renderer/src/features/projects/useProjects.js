import { useCallback, useEffect, useState } from 'react';
import { api } from '@/services/api';
import { useWorkspaceChanges } from '@/services/workspaceChanges';

/** Loads projects whenever the backend becomes ready. `projects` is null until the first load. */
export function useProjects(ready) {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState(null);
  const { revision } = useWorkspaceChanges();

  const load = useCallback(async () => {
    setError(null);
    try {
      setProjects(await api.projects.list());
    } catch (cause) {
      setError(cause.message);
    }
  }, []);

  useEffect(() => {
    if (ready) load();
  }, [ready, load, revision]);

  const create = useCallback(async (input) => {
    const created = await api.projects.create(input);
    setProjects((current) => [created, ...(current ?? [])]);
    return created;
  }, []);

  return { projects, error, load, create };
}

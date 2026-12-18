import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { useWorkspaceChanges } from '@/services/workspaceChanges';

/** A project's collections, request summaries and environments. `data` is null until loaded, or without a project. */
export function useWorkspace(projectId, ready) {
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState(null);
  const current = useRef(projectId);
  const loads = useRef(0);
  const { revision } = useWorkspaceChanges();

  /**
   * Loads the project that is current when it is called. A dialog can create the first project and then add to it,
   * so the caller may have been rendered without one.
   */
  const load = useCallback(async () => {
    const id = current.current;
    if (!id) return;
    loads.current += 1;
    const turn = loads.current;
    try {
      const [collections, requests, environments] = await Promise.all([
        api.collections.list(id),
        api.requests.list(id),
        api.environments.list(id),
      ]);
      if (turn !== loads.current) return; // A later load knows better.
      setLoaded({ projectId: id, collections, requests, environments });
      setError(null);
    } catch (cause) {
      if (turn === loads.current) setError(cause.message);
    }
  }, []);

  useEffect(() => {
    current.current = projectId;
    if (ready) load();
  }, [ready, projectId, load, revision]);

  // What was loaded for the previous project must not show up under this one.
  const data = loaded?.projectId === projectId ? loaded : null;
  return { data, error, load };
}

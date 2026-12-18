import { useEffect, useState } from 'react';

/**
 * Counts the changes made outside the page, such as by an AI assistant through Reqo's MCP server, so what is shown can
 * be read again. `operation` is the last one, such as "workflows:update".
 */
export function useWorkspaceChanges() {
  const [change, setChange] = useState({ revision: 0, operation: null });
  useEffect(
    () => window.reqo.workspace?.onChange((operation) => setChange(({ revision }) => ({ revision: revision + 1, operation }))),
    [],
  );
  return change;
}

import { useEffect, useState } from 'react';

export function useBackendStatus() {
  const [status, setStatus] = useState({ state: 'starting', version: null, error: null });

  useEffect(() => {
    let pushed = false;
    let active = true;
    const unsubscribe = window.reqo.backend.onStatusChange((next) => {
      pushed = true;
      setStatus(next);
    });
    window.reqo.backend.getStatus().then((current) => {
      // A change that arrived first is newer than this answer.
      if (active && !pushed) setStatus(current);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return status;
}

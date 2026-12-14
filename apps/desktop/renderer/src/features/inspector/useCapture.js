import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';

const INTERVAL_MS = 700;

/**
 * Follows the captured calls while the page is shown. Only new ones are asked for, so the number kept does not matter.
 *
 * Returns { state, error } and the operations. `state` is null while loading, and has every call kept.
 */
export function useCapture(ready) {
  const [state, setState] = useState(null);
  const [error, setError] = useState(null); // of the last thing the user did
  const [failing, setFailing] = useState(false);
  const known = useRef({ latest: 0, calls: [] });
  const running = useRef(Promise.resolve());

  // One at a time, because each continues where the last one ended.
  const refresh = useCallback(() => {
    running.current = running.current.then(async () => {
      let next = await api.capture.state(known.current.latest);
      if (next.latest < known.current.latest) {
        // The backend has restarted and counts from the beginning.
        known.current = { latest: 0, calls: [] };
        next = await api.capture.state(0);
      }
      const { calls, latest } = known.current;
      const kept = calls.length > 0 && calls[0].id < next.first ? calls.filter(({ id }) => id >= next.first) : calls;
      known.current = { latest: Math.max(latest, next.latest), calls: next.calls.length > 0 ? [...kept, ...next.calls] : kept };
      setState({ ...next, calls: known.current.calls });
      setFailing(false);
    });
    const result = running.current;
    running.current = result.catch(() => {});
    return result;
  }, []);

  const active = ready && (state === null || state.running);
  useEffect(() => {
    if (!active) return undefined;
    let timer;
    let stopped = false;
    const follow = async () => {
      await refresh().catch(() => !stopped && setFailing(true));
      if (!stopped) timer = setTimeout(follow, INTERVAL_MS);
    };
    follow();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [active, refresh]);

  /** Gives whether it worked. The error is shown otherwise. */
  const act = (operation) => async (...args) => {
    setError(null);
    try {
      await operation(...args);
      await refresh();
      return true;
    } catch (cause) {
      setError(cause.message);
      return false;
    }
  };
  return {
    state,
    error: error ?? (failing ? 'FlowForge could not read the captured calls. Trying again…' : null),
    change: act(api.capture.change),
    clear: act(api.capture.clear),
    resetPairing: act(api.capture.resetPairing),
    useCode: act(api.capture.useCode),
    connectAddress: act(api.capture.connectAddress),
    connectPhone: act(api.capture.connectPhone),
    disconnectPhone: act(api.capture.disconnectPhone),
  };
}

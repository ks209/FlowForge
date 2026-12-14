import { useCallback, useState } from 'react';

/** A string or null that is remembered between launches. For interface choices only, never for user data. */
export function useStoredState(key) {
  const [, rerender] = useState(0);
  const store = useCallback(
    (next) => {
      if (next === null) localStorage.removeItem(key);
      else localStorage.setItem(key, next);
      rerender((count) => count + 1);
    },
    [key],
  );
  // Read on every render, because the key can change, for example with the project.
  return [localStorage.getItem(key), store];
}

import { useState } from 'react';

/** Runs an async action for a form or dialog, tracking progress and the last error. */
export function useSubmit(action) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (event) => {
    event?.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause);
    } finally {
      setPending(false);
    }
  };

  const fields = error?.fields ?? {};
  // A message for the form as a whole, when no field explains the problem.
  const message = error && Object.keys(fields).length === 0 ? error.message : null;
  return { submit, pending, fields, message };
}

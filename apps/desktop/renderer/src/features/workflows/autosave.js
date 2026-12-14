const DELAY_MS = 500;

/**
 * Saves the latest value shortly after it first changes, also while changes go on, and one save at a time.
 *
 * @param save     stores a value, and may fail
 * @param onStatus called with 'saving', 'saved' and the result, or 'failed' and the error
 */
export function createAutosave(save, onStatus) {
  let waiting = null; // { value } that is not saved yet
  let timer = null;
  let running = Promise.resolve();
  let busy = false;

  const run = async () => {
    if (!waiting) return;
    const current = waiting;
    waiting = null;
    busy = true;
    try {
      const result = await save(current.value);
      if (!waiting) onStatus('saved', result);
    } catch (cause) {
      waiting ??= current; // A later change replaces it.
      onStatus('failed', cause);
    } finally {
      busy = false;
    }
  };

  const autosave = {
    change(value) {
      waiting = { value };
      onStatus('saving');
      timer ??= setTimeout(autosave.flush, DELAY_MS);
    },
    settled: () => !waiting && !busy,
    /** Saves now what is not saved yet. Gives whether everything is. */
    async flush() {
      clearTimeout(timer);
      timer = null;
      running = running.then(run);
      await running;
      return !waiting;
    },
  };
  return autosave;
}

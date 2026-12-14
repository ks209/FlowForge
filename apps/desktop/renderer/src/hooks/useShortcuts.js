import { useEffect } from 'react';

/**
 * Runs handlers for Ctrl (or Cmd) plus a key, except while a dialog is open.
 * `shortcuts` maps a lower-case key to a function.
 */
export function useShortcuts(shortcuts) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const handler = shortcuts[event.key.toLowerCase()];
      if (!handler || document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      event.preventDefault();
      event.stopPropagation();
      handler();
    };
    // Capturing, so the code editor's own key bindings do not take these first.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [shortcuts]);
}

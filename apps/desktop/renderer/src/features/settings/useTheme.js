import { useEffect } from 'react';
import { useStoredState } from '@/hooks/useStoredState';

/** "system", "light" or "dark". Electron applies it to the window and to the page's color scheme. */
export function useTheme() {
  const [stored, setTheme] = useStoredState('reqo.theme');
  const theme = stored ?? 'dark';
  useEffect(() => {
    window.reqo.appearance.setTheme(theme);
  }, [theme]);
  return [theme, setTheme];
}

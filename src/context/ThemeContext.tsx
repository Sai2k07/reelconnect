import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { syncNativeStatusBar } from '../lib/native';
import type { ThemeMode } from '../types';

const STORAGE_KEY = 'reelconnect-theme-mode';

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: 'light' | 'dark';
  cycleMode: () => void;
  setMode: (next: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'auto',
  resolved: 'light',
  cycleMode: () => {},
  setMode: () => {},
});

function readStoredMode(): ThemeMode {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark' || val === 'auto') return val;
  } catch {
    // Ignore storage read errors in restricted iframes
  }
  return 'auto';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(readStoredMode);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolved: 'light' | 'dark' = mode === 'auto' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    const root = document.documentElement;
    if (resolved === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#0c111d' : '#f3f7fd');
    }
    void syncNativeStatusBar(resolved);
  }, [resolved]);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  };

  const cycleMode = () => {
    setMode(mode === 'auto' ? 'light' : mode === 'light' ? 'dark' : 'auto');
  };

  const value = useMemo(
    () => ({ mode, resolved, cycleMode, setMode }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, resolved],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

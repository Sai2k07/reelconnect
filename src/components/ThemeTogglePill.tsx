import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function ThemeTogglePill() {
  const { mode, resolved, cycleMode } = useTheme();

  const label = mode === 'auto' ? 'Auto' : mode === 'light' ? 'Light' : 'Dark';
  const nextLabel = mode === 'auto' ? 'light' : mode === 'light' ? 'dark' : 'auto';

  return (
    <button
      type="button"
      onClick={cycleMode}
      aria-label={`Theme: ${label}. Switch to ${nextLabel} mode`}
      title={`Theme: ${label} (tap to switch)`}
      className="glass-pill inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap text-[var(--accent-text)]"
    >
      {mode === 'dark' || (mode === 'auto' && resolved === 'dark') ? (
        <Moon className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Sun className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
}

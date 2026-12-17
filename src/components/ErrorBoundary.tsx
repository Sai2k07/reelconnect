import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'Something went wrong while loading the app.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error?.toLowerCase().includes('quota')) {
        friendly = 'Daily database usage limit reached. Quota resets at midnight Pacific time.';
      } else if (parsed?.error?.toLowerCase().includes('permission')) {
        friendly = 'You do not have permission to access that resource. Try signing in again.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled application error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center px-5 py-10">
        <div className="glass-card-strong w-full max-w-sm rounded-[28px] p-6 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--danger-tint)] text-[var(--danger-red)]">
            <TriangleAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[var(--text-primary)]">Unable to continue</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="glass-pill mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-[var(--accent-text)]"
          >
            <RefreshCw className="h-4 w-4" />
            Reload app
          </button>
        </div>
      </div>
    );
  }
}

import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, LoaderCircle, Lock, Trash2, TriangleAlert, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isNativeApp } from '../lib/native';

export function DeleteAccountModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const hasPasswordProvider = Boolean(
    user?.providerData?.some((provider) => provider.providerId === 'password'),
  );
  const hasGoogleProvider = Boolean(
    user?.providerData?.some((provider) => provider.providerId === 'google.com'),
  );
  const nativeOnly = isNativeApp();

  useEffect(() => {
    if (!open) {
      setPassword('');
      setShowPassword(false);
      setError('');
      setBusy(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose, open]);

  if (!open || !user) return null;

  const googleBlockedOnNative = !hasPasswordProvider && hasGoogleProvider && nativeOnly;

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || googleBlockedOnNative) return;
    setError('');

    if (hasPasswordProvider && !password) {
      setError('Enter your current password to confirm account deletion.');
      return;
    }

    setBusy(true);
    const result = await deleteAccount(hasPasswordProvider ? password : undefined);
    setBusy(false);

    if (!result.ok) {
      setError(result.error ?? 'Could not delete your account. Please try again.');
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Delete account"
      onClick={() => !busy && onClose()}
      className="glass-viewer fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in glass-card-strong w-full max-w-md rounded-t-[28px] p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-[28px] sm:p-6"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--divider-color)] sm:hidden"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--danger-tint)] text-[var(--danger-red)]">
              <TriangleAlert className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Delete account
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">This action cannot be undone</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close delete account dialog"
            className="glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
          <p>
            Permanently deleting{' '}
            <span className="font-semibold text-[var(--text-primary)]">{user.email}</span> will
            remove:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed">
            <li>Your public marketplace profile and cover details</li>
            <li>All portfolio sample links and saved favorites</li>
            <li>Your private email, phone number, and sign-in credentials</li>
          </ul>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Messages already sent in 1-on-1 conversations may remain visible to the other
            participant unless removed on request.
          </p>
        </div>

        <form onSubmit={(e) => void handleConfirm(e)} className="mt-4 space-y-3" noValidate>
          {hasPasswordProvider && (
            <div>
              <label
                htmlFor="delete-account-password"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Confirm your password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  id="delete-account-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  disabled={busy}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="glass-input h-11 w-full rounded-full pr-11 pl-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {googleBlockedOnNative && (
            <p className="rounded-2xl bg-[var(--danger-tint)] px-3.5 py-2.5 text-xs leading-relaxed font-medium text-[var(--danger-red)]">
              This account uses Google Sign-In. Open REELCONNECT in a web browser to re-verify with
              Google and delete it.
            </p>
          )}

          {error && (
            <p className="rounded-2xl bg-[var(--danger-tint)] px-3.5 py-2.5 text-center text-xs leading-relaxed font-medium text-[var(--danger-red)]">
              {error}
            </p>
          )}

          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={busy || googleBlockedOnNative}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-red-600 text-sm font-semibold text-white transition-all hover:bg-red-500 active:scale-[0.98] disabled:opacity-55"
            >
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              <span>
                {busy
                  ? 'Deleting account...'
                  : hasPasswordProvider
                    ? 'Permanently delete account'
                    : hasGoogleProvider
                      ? 'Verify with Google & delete'
                      : 'Permanently delete account'}
              </span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="glass-pill h-11 w-full rounded-full text-sm font-semibold text-[var(--text-secondary)] disabled:opacity-45"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

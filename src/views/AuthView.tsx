import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Clapperboard,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { PrivacyPolicyModal } from '../components/PrivacyPolicyModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useAuth } from '../context/AuthContext';
import { isNativeApp } from '../lib/native';
import { LIMITS } from '../lib/validation';

export function AuthView({
  adminMode = false,
  onToggleAdminMode,
}: {
  adminMode?: boolean;
  onToggleAdminMode: (toAdmin: boolean) => void;
}) {
  const {
    user,
    isAdmin,
    authError,
    clearAuthError,
    accountDeletedNotice,
    clearAccountDeletedNotice,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    logout,
  } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyMode, setBusyMode] = useState<'email' | 'google' | 'reset' | null>(null);
  const [localError, setLocalError] = useState('');
  const [notice, setNotice] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const nativeApp = isNativeApp();

  const switchTab = (next: 'login' | 'register') => {
    setTab(next);
    setLocalError('');
    setNotice('');
    clearAuthError();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setNotice('');
    clearAuthError();
    clearAccountDeletedNotice();

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Enter a valid email address.');
      return;
    }

    const isRegister = !adminMode && tab === 'register';
    if (isRegister && !fullName.trim()) {
      setLocalError('Enter your full name.');
      return;
    }
    if (!password || (isRegister && password.length < 6)) {
      setLocalError(
        isRegister ? 'Password must be at least 6 characters.' : 'Enter your password.',
      );
      return;
    }

    setBusyMode('email');
    if (isRegister) {
      await registerWithEmail(fullName, cleanEmail, password);
    } else {
      await signInWithEmail(cleanEmail, password);
    }
    setBusyMode(null);
  };

  const handleForgotPassword = async () => {
    setLocalError('');
    setNotice('');
    clearAuthError();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Enter your email address above first to reset your password.');
      return;
    }
    setBusyMode('reset');
    const ok = await sendPasswordReset(cleanEmail);
    setBusyMode(null);
    if (ok) {
      setNotice(`Password reset link sent to ${cleanEmail}. Check your inbox.`);
    }
  };

  const handleGoogleSignIn = async () => {
    setLocalError('');
    setNotice('');
    clearAuthError();
    setBusyMode('google');
    await signInWithGoogle();
    setBusyMode(null);
  };

  const displayError = localError || authError;
  const displayNotice = notice || accountDeletedNotice;
  const isRegister = !adminMode && tab === 'register';

  return (
    <div className="relative flex min-h-screen flex-col">
      <div aria-hidden="true" className="app-ambient-glow pointer-events-none absolute inset-x-0 top-0 h-80" />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-4 pt-[max(16px,env(safe-area-inset-top))]">
        {adminMode ? (
          <button
            type="button"
            onClick={() => {
              setLocalError('');
              setNotice('');
              clearAuthError();
              onToggleAdminMode(false);
            }}
            className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-[var(--text-secondary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            REELCONNECT
          </button>
        ) : (
          <div />
        )}
        <div className="flex items-center gap-2">
          {!adminMode && <PWAInstallButton showAlways />}
          <ThemeTogglePill />
        </div>
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 py-8">
        <div className="glass-card-strong w-full rounded-[32px] p-6 sm:p-8">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-[var(--accent-blue)] text-white shadow-lg shadow-sky-500/25 dark:text-slate-950">
              {adminMode ? <ShieldCheck className="h-7 w-7" /> : <Clapperboard className="h-7 w-7" />}
            </div>

            {adminMode ? (
              <>
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  Admin Access
                </h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Super Admin control panel sign-in
                </p>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  REEL<span className="text-[var(--accent-blue)]">CONNECT</span>
                </h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  The marketplace for video editing talent
                </p>
              </>
            )}
          </div>

          {adminMode && user && !isAdmin ? (
            <div className="mt-6 space-y-4">
              <p className="rounded-2xl bg-[var(--danger-tint)] px-4 py-3 text-center text-xs leading-relaxed font-medium text-[var(--danger-red)]">
                This account ({user.email}) does not have admin access.
              </p>
              <button
                type="button"
                onClick={logout}
                className="glass-pill inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold"
              >
                <LogOut className="h-4 w-4" />
                Sign out and switch account
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {!adminMode && (
                <div className="glass-pill relative grid h-11 grid-cols-2 rounded-full p-1">
                  <div
                    className="segment-bubble-2"
                    data-index={tab === 'login' ? 0 : 1}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className={`relative z-10 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                      tab === 'login'
                        ? 'text-[var(--dock-active-text)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('register')}
                    className={`relative z-10 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                      tab === 'register'
                        ? 'text-[var(--dock-active-text)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Register
                  </button>
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5" noValidate>
                {isRegister && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Full name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        maxLength={LIMITS.FULL_NAME_MAX}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Alex Johnson"
                        className="glass-input h-11 w-full rounded-full pr-4 pl-10 text-sm"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {adminMode ? 'Admin email' : 'Email'}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="glass-input h-11 w-full rounded-full pr-4 pl-10 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="auth-password"
                      className="text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {adminMode ? 'Admin password' : 'Password'}
                    </label>
                    {!isRegister && (
                      <button
                        type="button"
                        disabled={busyMode !== null}
                        onClick={() => void handleForgotPassword()}
                        className="text-xs font-medium text-[var(--accent-text)] hover:underline disabled:opacity-50"
                      >
                        {busyMode === 'reset' ? 'Sending...' : 'Forgot password?'}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isRegister ? 'At least 6 characters' : 'Your password'}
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

                <button
                  type="submit"
                  disabled={busyMode !== null}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-blue)] px-5 text-sm font-semibold text-white shadow-md shadow-sky-500/20 transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] disabled:opacity-60 dark:text-slate-950"
                >
                  {busyMode === 'email' && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  <span>
                    {adminMode
                      ? 'Sign in to dashboard'
                      : isRegister
                        ? 'Create account'
                        : 'Sign in'}
                  </span>
                </button>
              </form>

              {nativeApp ? (
                <p className="pt-1 text-center text-xs leading-relaxed text-[var(--text-muted)]">
                  {adminMode
                    ? 'Sign in with your authorized Super Admin email and password.'
                    : 'Use email and password to sign in inside the mobile app.'}
                </p>
              ) : (
                <>
                  <div className="flex items-center gap-3 py-0.5">
                    <span className="h-px flex-1 bg-[var(--divider-color)]" />
                    <span className="text-xs text-[var(--text-muted)]">or</span>
                    <span className="h-px flex-1 bg-[var(--divider-color)]" />
                  </div>

                  <button
                    type="button"
                    disabled={busyMode !== null}
                    onClick={() => void handleGoogleSignIn()}
                    className="glass-pill inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full px-5 text-sm font-semibold text-[var(--text-primary)] disabled:opacity-60"
                  >
                    {busyMode === 'google' ? (
                      <LoaderCircle className="h-4 w-4 animate-spin text-[var(--accent-blue)]" />
                    ) : (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.51a4.72 4.72 0 0 1-2.04 3.1v2.56h3.3c1.94-1.78 3.03-4.4 3.03-7.47Z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 22c2.76 0 5.07-.91 6.77-2.47l-3.3-2.56c-.92.62-2.1.98-3.47.98-2.66 0-4.92-1.8-5.73-4.22H2.86v2.64A10.22 10.22 0 0 0 12 22Z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M6.27 13.73a6.13 6.13 0 0 1 0-3.92V7.17H2.86a10.22 10.22 0 0 0 0 9.2l3.41-2.64Z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.59c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.06 2.57 14.75 1.54 12 1.54A10.22 10.22 0 0 0 2.86 7.17l3.41 2.64C7.08 7.39 9.34 5.59 12 5.59Z"
                        />
                      </svg>
                    )}
                    <span>Continue with Google</span>
                  </button>

                  {adminMode && (
                    <p className="pt-1 text-center text-xs leading-relaxed text-[var(--text-muted)]">
                      Admin sign-in is restricted to authorized Super Admin accounts.
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {displayNotice && (
            <p className="mt-4 rounded-2xl bg-[var(--accent-tint)] px-4 py-3 text-center text-xs leading-relaxed font-medium text-[var(--accent-text)]">
              {displayNotice}
            </p>
          )}

          {displayError && (
            <p className="mt-4 rounded-2xl bg-[var(--danger-tint)] px-4 py-3 text-center text-xs leading-relaxed font-medium text-[var(--danger-red)]">
              {displayError}
            </p>
          )}
        </div>

        <div className="mt-5 flex items-center justify-center gap-3 text-xs font-medium text-[var(--text-muted)]">
          {!adminMode && (
            <>
              <button
                type="button"
                onClick={() => {
                  setLocalError('');
                  setNotice('');
                  clearAuthError();
                  clearAccountDeletedNotice();
                  onToggleAdminMode(true);
                }}
                className="min-h-[36px] px-1 transition-colors hover:text-[var(--text-primary)]"
              >
                Admin sign-in
              </button>
              <span aria-hidden="true">·</span>
            </>
          )}
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="min-h-[36px] px-1 transition-colors hover:text-[var(--text-primary)]"
          >
            Privacy policy
          </button>
        </div>
      </main>

      <PrivacyPolicyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Ban, LoaderCircle, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrivacyPolicyContent } from './components/PrivacyPolicyModal';
import { ThemeTogglePill } from './components/ThemeTogglePill';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { initNativeShell, registerNativeBackButton } from './lib/native';
import type { AppRoute } from './types';
import { AdminView } from './views/AdminView';
import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { MessagesView } from './views/MessagesView';
import { OnboardingView } from './views/OnboardingView';
import { ProfileView } from './views/ProfileView';

const ADMIN_HASH = '#/admin';
const PRIVACY_HASH = '#/privacy';

function VerifyEmailGate() {
  const { user, authError, resendVerificationEmail, checkEmailVerified, logout } = useAuth();
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const handleCheck = async () => {
    setStatusNote('');
    setChecking(true);
    const ok = await checkEmailVerified();
    setChecking(false);
    if (!ok) {
      setStatusNote('Not verified yet. Open the link in your inbox, then tap again.');
    }
  };

  const handleResend = async () => {
    setStatusNote('');
    setResending(true);
    const ok = await resendVerificationEmail();
    setResending(false);
    if (ok) {
      setStatusNote('Verification email sent again. Check your inbox and spam folder.');
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <div aria-hidden="true" className="app-ambient-glow pointer-events-none fixed inset-x-0 top-0 h-72" />
      <div className="relative z-10 mx-auto flex w-full max-w-5xl justify-end px-4 pt-[max(16px,env(safe-area-inset-top))]">
        <ThemeTogglePill />
      </div>
      <main className="relative z-10 mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-5 text-center">
        <div className="glass-card-strong w-full rounded-[32px] p-7">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-[var(--accent-tint)] text-[var(--accent-blue)]">
            <MailCheck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Verify your email</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Open the verification link sent to{' '}
            <span className="font-semibold text-[var(--text-primary)]">{user?.email}</span> to
            activate your account. Tap resend below if you haven&apos;t received it yet.
          </p>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={checking || resending}
              onClick={() => void handleCheck()}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-blue)] text-sm font-semibold text-white transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] disabled:opacity-60 dark:text-slate-950"
            >
              {checking ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              I&apos;ve verified my email
            </button>

            <button
              type="button"
              disabled={checking || resending}
              onClick={() => void handleResend()}
              className="glass-pill inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-[var(--accent-text)] disabled:opacity-60"
            >
              {resending && <LoaderCircle className="h-4 w-4 animate-spin" />}
              Resend verification email
            </button>

            <button
              type="button"
              onClick={logout}
              className="glass-pill inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-[var(--text-secondary)]"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>

          {statusNote && (
            <p className="mt-4 rounded-2xl bg-[var(--accent-tint)] px-3.5 py-2.5 text-xs leading-relaxed font-medium text-[var(--accent-text)]">
              {statusNote}
            </p>
          )}
          {authError && (
            <p className="mt-4 rounded-2xl bg-[var(--danger-tint)] px-3.5 py-2.5 text-xs leading-relaxed font-medium text-[var(--danger-red)]">
              {authError}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

function AppShell() {
  const { user, emailVerified, profile, privateInfo, isAdmin, loading, logout } = useAuth();
  const [route, setRoute] = useState<AppRoute>({ name: 'dashboard' });
  const [isAdminHash, setIsAdminHash] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === ADMIN_HASH,
  );
  const [isPrivacyHash, setIsPrivacyHash] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.hash === PRIVACY_HASH,
  );

  const navStateRef = useRef({ routeName: route.name, isAdminHash, isPrivacyHash });
  navStateRef.current = { routeName: route.name, isAdminHash, isPrivacyHash };

  useEffect(() => {
    void initNativeShell();
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setIsAdminHash(window.location.hash === ADMIN_HASH);
      setIsPrivacyHash(window.location.hash === PRIVACY_HASH);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    return registerNativeBackButton(() => {
      const state = navStateRef.current;
      if (state.isPrivacyHash) {
        window.location.hash = '';
        setIsPrivacyHash(false);
        return true;
      }
      if (state.routeName === 'profile' || state.routeName === 'messages') {
        setRoute({ name: 'dashboard' });
        return true;
      }
      if (state.isAdminHash || state.routeName === 'admin') {
        window.location.hash = '';
        setIsAdminHash(false);
        setRoute({ name: 'dashboard' });
        return true;
      }
      return false;
    });
  }, []);

  useEffect(() => {
    if (!user) {
      setRoute({ name: 'dashboard' });
    }
  }, [user]);

  const setAdminHash = (enabled: boolean) => {
    window.location.hash = enabled ? ADMIN_HASH : '';
    setIsAdminHash(enabled);
    if (!enabled) setRoute({ name: 'dashboard' });
  };

  if (isPrivacyHash) {
    return (
      <div className="relative min-h-screen pb-16">
        <div aria-hidden="true" className="app-ambient-glow pointer-events-none fixed inset-x-0 top-0 h-72" />
        <div className="relative z-10 mx-auto w-full max-w-2xl px-4 pt-[max(16px,env(safe-area-inset-top))] sm:px-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                window.location.hash = '';
                setIsPrivacyHash(false);
              }}
              className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <ThemeTogglePill />
          </div>
          <main className="glass-card-strong rounded-[28px] p-6 sm:p-8">
            <h1 className="mb-4 font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Privacy policy
            </h1>
            <PrivacyPolicyContent />
          </main>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="glass-pill inline-flex h-14 w-14 items-center justify-center rounded-full">
          <LoaderCircle className="h-6 w-6 animate-spin text-[var(--accent-blue)]" />
        </div>
      </div>
    );
  }

  if (user && !emailVerified) {
    return <VerifyEmailGate />;
  }

  if (isAdminHash || route.name === 'admin') {
    if (user && isAdmin) {
      return <AdminView onExitToApp={() => setAdminHash(false)} />;
    }
    return <AuthView adminMode onToggleAdminMode={(toAdmin) => setAdminHash(toAdmin)} />;
  }

  if (!user) {
    return <AuthView onToggleAdminMode={(toAdmin) => setAdminHash(toAdmin)} />;
  }

  const isSuspended =
    profile?.accountStatus === 'suspended' || privateInfo?.accountStatus === 'suspended';

  if (isSuspended) {
    return (
      <div className="relative flex min-h-screen flex-col">
        <div className="mx-auto flex w-full max-w-5xl justify-end px-4 pt-[max(16px,env(safe-area-inset-top))]">
          <ThemeTogglePill />
        </div>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-5 text-center">
          <div className="glass-card-strong w-full rounded-[28px] p-7">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--danger-tint)] text-[var(--danger-red)]">
              <Ban className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-bold text-[var(--text-primary)]">Account deactivated</h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Your REELCONNECT account has been deactivated by an administrator. Contact support if
              you believe this is a mistake.
            </p>
            <button
              type="button"
              onClick={logout}
              className="glass-pill mt-5 inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!profile) {
    return <OnboardingView onOpenAdmin={() => setAdminHash(true)} />;
  }

  if (route.name === 'profile') {
    return (
      <ProfileView
        profileId={route.profileId}
        onBack={() => setRoute({ name: 'dashboard' })}
        onMessage={(target) => setRoute({ name: 'messages', otherProfile: target })}
      />
    );
  }

  if (route.name === 'messages') {
    return (
      <MessagesView
        otherProfile={route.otherProfile}
        onBack={() => setRoute({ name: 'dashboard' })}
        onViewProfile={(profileId) => setRoute({ name: 'profile', profileId })}
      />
    );
  }

  return (
    <DashboardView
      onOpenProfile={(profileId) => setRoute({ name: 'profile', profileId })}
      onOpenMessages={(otherProfile) => setRoute({ name: 'messages', otherProfile })}
      onOpenAdmin={() => setAdminHash(true)}
    />
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <AuthProvider>
          <OfflineIndicator />
          <AppShell />
        </AuthProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

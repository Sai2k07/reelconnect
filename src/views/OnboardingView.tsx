import { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Film,
  Image as ImageIcon,
  Link2,
  LoaderCircle,
  LogOut,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { PrivacyPolicyModal } from '../components/PrivacyPolicyModal';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useAuth } from '../context/AuthContext';
import { COVER_PRESETS } from '../lib/covers';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  clampString,
  detectMediaType,
  inferSampleTitle,
  LIMITS,
  safeExternalUrl,
  todayDateKey,
} from '../lib/validation';
import type { CoverPreset, UserRole } from '../types';

export function OnboardingView({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const { user, isAdmin, logout, refreshProfile } = useAuth();
  const [step, setStep] = useState<'role' | 'details'>('role');
  const [role, setRole] = useState<UserRole>('editor');
  const [fullName, setFullName] = useState(user?.displayName ?? '');
  const [coverPreset, setCoverPreset] = useState<CoverPreset>('tidal');
  const [contactNumber, setContactNumber] = useState('');
  const [editingSoftware, setEditingSoftware] = useState('');
  const [experience, setExperience] = useState('');
  const [photoUrl, setPhotoUrl] = useState(user?.photoURL ?? '');
  const [sampleLinksText, setSampleLinksText] = useState('');
  const [videoNeed, setVideoNeed] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [privacyOpen, setPrivacyOpen] = useState(false);

  if (!user) return null;

  const handleContinue = () => {
    setError('');
    if (!clampString(fullName, LIMITS.FULL_NAME_MAX)) {
      setError('Enter your full name to continue.');
      return;
    }
    setStep('details');
  };

  const handleCreate = async () => {
    setError('');
    const cleanName = clampString(fullName, LIMITS.FULL_NAME_MAX);
    if (!cleanName) {
      setError('Enter your full name.');
      return;
    }
    const trimmedPhoto = photoUrl.trim();
    if (trimmedPhoto && !safeExternalUrl(trimmedPhoto)) {
      setError('Profile photo URL must start with https:// or http://.');
      return;
    }

    const parsedUrls =
      role === 'editor'
        ? sampleLinksText
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, LIMITS.SAMPLES_MAX)
        : [];

    for (const raw of parsedUrls) {
      if (!safeExternalUrl(raw)) {
        setError('Each portfolio link must be a valid https:// or http:// URL.');
        return;
      }
    }

    const cleanSamples = parsedUrls
      .map((raw, idx) => {
        const url = safeExternalUrl(raw);
        if (!url) return null;
        return {
          title: inferSampleTitle(url, idx),
          url,
          mediaType: detectMediaType(url),
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);

    setSubmitting(true);
    try {
      const uid = user.uid;
      const email = user.email ?? '';
      const firstSample = cleanSamples[0];

      const batch1 = writeBatch(db);
      batch1.set(doc(db, 'profiles', uid), {
        userId: uid,
        role,
        fullName: cleanName,
        editingSoftware: role === 'editor' ? clampString(editingSoftware, LIMITS.SOFTWARE_MAX) : '',
        experience: role === 'editor' ? clampString(experience, LIMITS.EXPERIENCE_MAX) : '',
        photoUrl: trimmedPhoto ? clampString(trimmedPhoto, LIMITS.URL_MAX) : '',
        videoNeed: role === 'client' ? clampString(videoNeed, LIMITS.VIDEO_NEED_MAX) : '',
        coverPreset,
        portfolioCount: cleanSamples.length,
        primaryReelTitle: firstSample ? clampString(firstSample.title, LIMITS.SAMPLE_TITLE_MAX) : '',
        primaryReelUrl: firstSample ? clampString(firstSample.url, LIMITS.URL_MAX) : '',
        accountStatus: 'active',
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch1.set(doc(db, 'user_private', uid), {
        userId: uid,
        email,
        contactNumber: clampString(contactNumber, LIMITS.CONTACT_MAX),
        role,
        fullName: cleanName,
        accountStatus: 'active',
        totalLoginDays: 1,
        lastLoginDateKey: todayDateKey(),
        lastLoginAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch1.commit();

      if (cleanSamples.length > 0) {
        const batch2 = writeBatch(db);
        const samplesCol = collection(db, 'profiles', uid, 'samples');
        for (const sample of cleanSamples) {
          batch2.set(doc(samplesCol), {
            editorId: uid,
            title: sample.title,
            url: sample.url,
            mediaType: sample.mediaType,
            createdAt: serverTimestamp(),
          });
        }
        await batch2.commit();
      }

      await refreshProfile();
    } catch (err) {
      setError('Could not create your profile. Please try again.');
      handleFirestoreError(err, OperationType.CREATE, `profiles/${user.uid}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <div aria-hidden="true" className="app-ambient-glow pointer-events-none absolute inset-x-0 top-0 h-80" />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 pt-[max(16px,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={logout}
          className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-[var(--text-secondary)]"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-[var(--accent-text)]"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </button>
          )}
          <ThemeTogglePill />
        </div>
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
        <div className="glass-card-strong rounded-[32px] p-6 sm:p-7">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              REEL<span className="text-[var(--accent-blue)]">CONNECT</span>
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Complete your profile to join the marketplace
            </p>
          </div>

          {step === 'role' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('editor')}
                  aria-pressed={role === 'editor'}
                  className={`rounded-[22px] border p-4 text-left transition-all active:scale-[0.97] ${
                    role === 'editor'
                      ? 'border-[var(--accent-blue)] bg-[var(--accent-tint)]'
                      : 'border-[var(--divider-color)] bg-[var(--surface-subtle)] hover:border-[var(--accent-blue)]/40'
                  }`}
                >
                  <Film
                    className={`h-5 w-5 ${
                      role === 'editor' ? 'text-[var(--accent-blue)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <p className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">Editor</p>
                  <p className="text-xs text-[var(--text-secondary)]">I edit videos</p>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('client')}
                  aria-pressed={role === 'client'}
                  className={`rounded-[22px] border p-4 text-left transition-all active:scale-[0.97] ${
                    role === 'client'
                      ? 'border-[var(--accent-blue)] bg-[var(--accent-tint)]'
                      : 'border-[var(--divider-color)] bg-[var(--surface-subtle)] hover:border-[var(--accent-blue)]/40'
                  }`}
                >
                  <Briefcase
                    className={`h-5 w-5 ${
                      role === 'client' ? 'text-[var(--accent-blue)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <p className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">Client</p>
                  <p className="text-xs text-[var(--text-secondary)]">I need editing</p>
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Full name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    maxLength={LIMITS.FULL_NAME_MAX}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Johnson"
                    className="glass-input h-11 w-full rounded-full pr-4 pl-10 text-sm"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                  Card backdrop theme
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {COVER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setCoverPreset(preset.id)}
                      aria-label={`${preset.label} backdrop`}
                      aria-pressed={coverPreset === preset.id}
                      className={`h-9 w-9 rounded-full bg-gradient-to-br ${preset.swatchClass} transition-transform active:scale-90 ${
                        coverPreset === preset.id
                          ? 'ring-2 ring-[var(--accent-blue)] ring-offset-2 ring-offset-white dark:ring-offset-slate-900'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleContinue}
                className="h-12 w-full rounded-full bg-[var(--accent-blue)] text-sm font-semibold text-white shadow-md shadow-sky-500/20 transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] dark:text-slate-950"
              >
                Continue
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setStep('role');
                    setError('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <span className="text-xs font-medium text-[var(--accent-text)]">
                  {role === 'editor' ? 'Editor' : 'Client'} · {fullName.trim() || 'New member'}
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Contact number (optional, kept private)
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="tel"
                    maxLength={LIMITS.CONTACT_MAX}
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="+1 555 000 0000"
                    className="glass-input h-11 w-full rounded-full pr-4 pl-10 text-sm"
                  />
                </div>
              </div>

              {role === 'editor' ? (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      Editing software
                    </label>
                    <input
                      type="text"
                      maxLength={LIMITS.SOFTWARE_MAX}
                      value={editingSoftware}
                      onChange={(e) => setEditingSoftware(e.target.value)}
                      placeholder="Premiere Pro, DaVinci Resolve, ..."
                      className="glass-input h-11 w-full rounded-full px-4 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      Experience
                    </label>
                    <textarea
                      maxLength={LIMITS.EXPERIENCE_MAX}
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      placeholder="Years of experience, type of work, notable clients..."
                      className="glass-input min-h-[76px] w-full resize-none rounded-[20px] px-4 py-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      Profile photo URL
                    </label>
                    <div className="relative">
                      <ImageIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        type="url"
                        maxLength={LIMITS.URL_MAX}
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="https://..."
                        className="glass-input h-11 w-full rounded-full pr-4 pl-10 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                      Portfolio sample links (one per line)
                    </label>
                    <div className="relative">
                      <Link2 className="pointer-events-none absolute top-3.5 left-4 h-4 w-4 text-[var(--text-muted)]" />
                      <textarea
                        value={sampleLinksText}
                        onChange={(e) => setSampleLinksText(e.target.value)}
                        placeholder={'https://youtu.be/...\nhttps://vimeo.com/...'}
                        className="glass-input min-h-[76px] w-full resize-none rounded-[20px] py-3 pr-4 pl-10 text-sm"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Video editing requirements
                  </label>
                  <textarea
                    maxLength={LIMITS.VIDEO_NEED_MAX}
                    value={videoNeed}
                    onChange={(e) => setVideoNeed(e.target.value)}
                    placeholder="What do you need edited? e.g. Weekly YouTube videos, 10–15 minutes, talk-show format..."
                    className="glass-input min-h-[118px] w-full resize-none rounded-[20px] px-4 py-3 text-sm"
                  />
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleCreate}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-blue)] text-sm font-semibold text-white shadow-md shadow-sky-500/20 transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] disabled:opacity-60 dark:text-slate-950"
              >
                {submitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
                Create profile
              </button>
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-2xl bg-[var(--danger-tint)] px-4 py-3 text-center text-xs font-medium text-[var(--danger-red)]">
              {error}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setPrivacyOpen(true)}
          className="mt-5 min-h-[36px] self-center px-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
        >
          Privacy policy
        </button>
      </main>

      <PrivacyPolicyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}

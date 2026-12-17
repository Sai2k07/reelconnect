import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Clock,
  Cpu,
  ExternalLink,
  Film,
  Heart,
  Link2,
  LoaderCircle,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Play,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { DeleteAccountModal } from '../components/DeleteAccountModal';
import { MediaImage } from '../components/MediaImage';
import { PrivacyPolicyModal } from '../components/PrivacyPolicyModal';
import { ProfileEditModal } from '../components/ProfileEditModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ReelViewerModal } from '../components/ReelViewerModal';
import { ThemeTogglePill } from '../components/ThemeTogglePill';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatMonthYear, safeExternalUrl, timestampToDate } from '../lib/validation';
import type { PortfolioSample, Profile } from '../types';

export function ProfileView({
  profileId,
  onBack,
  onMessage,
}: {
  profileId: string;
  onBack: () => void;
  onMessage: (targetProfile: Profile) => void;
}) {
  const { user, profile: ownProfile, privateInfo, refreshProfile, logout } = useAuth();
  const [viewed, setViewed] = useState<Profile | null>(null);
  const [samples, setSamples] = useState<PortfolioSample[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [activeSample, setActiveSample] = useState<PortfolioSample | null>(null);

  const uid = user?.uid ?? '';
  const isSelf = uid === profileId;

  const loadSamples = useCallback(async (targetId: string) => {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'profiles', targetId, 'samples'),
          orderBy('createdAt', 'desc'),
          limit(12),
        ),
      );
      setSamples(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PortfolioSample, 'id'>),
        })),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `profiles/${targetId}/samples`);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const profileSnap = await getDoc(doc(db, 'profiles', profileId));
      if (!profileSnap.exists()) {
        setViewed(null);
        setLoading(false);
        return;
      }
      const loaded: Profile = {
        id: profileSnap.id,
        ...(profileSnap.data() as Omit<Profile, 'id'>),
      };
      setViewed(loaded);

      const tasks: Promise<unknown>[] = [];
      if (loaded.role === 'editor') {
        tasks.push(loadSamples(profileId));
      } else {
        setSamples([]);
      }
      if (!isSelf) {
        tasks.push(
          getDoc(doc(db, 'profiles', uid, 'favorites', profileId))
            .then((favSnap) => setIsSaved(favSnap.exists()))
            .catch(() => setIsSaved(false)),
        );
      }
      await Promise.all(tasks);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `profiles/${profileId}`);
    } finally {
      setLoading(false);
    }
  }, [isSelf, loadSamples, profileId, uid]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const toggleSave = async () => {
    if (!uid || isSelf) return;
    const prev = isSaved;
    setIsSaved(!prev);
    const ref = doc(db, 'profiles', uid, 'favorites', profileId);
    try {
      if (prev) {
        await deleteDoc(ref);
      } else {
        await setDoc(ref, { targetUserId: profileId, createdAt: serverTimestamp() });
      }
    } catch (err) {
      setIsSaved(prev);
      console.error('Failed to update saved state:', err);
    }
  };

  const activeProfile = isSelf && ownProfile ? ownProfile : viewed;

  return (
    <div className="relative min-h-screen pb-16">
      <div aria-hidden="true" className="app-ambient-glow pointer-events-none fixed inset-x-0 top-0 h-72" />

      <div className="relative z-10 mx-auto w-full max-w-2xl">
        <header className="flex items-center justify-between gap-2 px-4 pt-[max(14px,env(safe-area-inset-top))] pb-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="glass-pill inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <div className="flex items-center gap-2">
            {!isSelf && activeProfile && (
              <button
                type="button"
                onClick={toggleSave}
                aria-label={isSaved ? 'Remove from saved' : 'Save profile'}
                aria-pressed={isSaved}
                className={`glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full ${
                  isSaved ? 'text-[var(--heart-pink)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
              </button>
            )}
            {isSelf && <PWAInstallButton showAlways />}
            <ThemeTogglePill />
          </div>
        </header>

        <main className="space-y-4 px-4 pt-2 sm:px-6">
          {loading ? (
            <div className="flex items-center justify-center py-24">
              <LoaderCircle className="h-6 w-6 animate-spin text-[var(--accent-blue)]" />
            </div>
          ) : !activeProfile ? (
            <div className="glass-card rounded-[28px] px-6 py-16 text-center">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Profile not found.</p>
              <button
                type="button"
                onClick={onBack}
                className="glass-pill mt-4 h-10 rounded-full px-5 text-sm font-semibold text-[var(--accent-text)]"
              >
                Return to directory
              </button>
            </div>
          ) : (
            <>
              {/* Hero Profile Card */}
              <section className="glass-card rounded-[28px] p-3">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[20px]">
                  <MediaImage
                    src={activeProfile.photoUrl}
                    alt={activeProfile.fullName}
                    preset={activeProfile.coverPreset}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent"
                  />
                  <div className="absolute right-4 bottom-4 left-4 text-white">
                    <p className="text-xs font-medium text-white/80">
                      {activeProfile.role === 'editor' ? 'Video Editor' : 'Client'}
                      {isSelf && !activeProfile.isPublished ? ' · Hidden from directory' : ''}
                    </p>
                    <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                      {activeProfile.fullName}
                    </h1>
                  </div>
                </div>

                <div className="space-y-4 px-2 pt-4 pb-2">
                  {activeProfile.role === 'editor' ? (
                    <div className="space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      <div className="flex items-start gap-2.5">
                        <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
                        <div>
                          <p className="text-xs font-medium text-[var(--text-muted)]">
                            Editing software
                          </p>
                          <p className="mt-0.5 text-[var(--text-primary)]">
                            {activeProfile.editingSoftware || 'Software not listed'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
                        <div>
                          <p className="text-xs font-medium text-[var(--text-muted)]">Experience</p>
                          <p className="mt-0.5 whitespace-pre-wrap text-[var(--text-primary)]">
                            {activeProfile.experience || 'Experience not listed'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[18px] bg-[var(--surface-subtle)] p-4">
                      <p className="text-xs font-medium text-[var(--text-muted)]">
                        Looking to hire for
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                        {activeProfile.videoNeed || 'Video editing needs not listed yet.'}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {isSelf ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditOpen(true)}
                          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent-blue)] px-5 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] dark:text-slate-950"
                        >
                          <Pencil className="h-4 w-4" />
                          Edit profile
                        </button>
                        <button
                          type="button"
                          onClick={logout}
                          className="glass-pill inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap text-[var(--text-secondary)]"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign out
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onMessage(activeProfile)}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-blue)] px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] dark:text-slate-950"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Message {activeProfile.fullName.split(' ')[0]}
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Editor Portfolio Gallery */}
              {activeProfile.role === 'editor' && (
                <section className="glass-card rounded-[28px] p-5">
                  <div className="mb-3.5 flex items-baseline justify-between">
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">Portfolio</h2>
                    <span className="text-xs tabular-nums text-[var(--text-muted)]">
                      {samples.length} {samples.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {samples.length === 0 ? (
                    <p className="rounded-[18px] bg-[var(--surface-subtle)] px-4 py-8 text-center text-xs text-[var(--text-secondary)]">
                      {isSelf
                        ? 'No portfolio samples yet. Tap Edit profile to add video reels or image links.'
                        : 'No portfolio samples added yet.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {samples.map((sample) => {
                        const safe = safeExternalUrl(sample.url);
                        return (
                          <button
                            key={sample.id}
                            type="button"
                            onClick={() => setActiveSample(sample)}
                            className="group relative aspect-[16/10] w-full overflow-hidden rounded-[20px] text-left transition-transform duration-300 ease-[var(--spring-silky)] active:scale-[0.97]"
                          >
                            <MediaImage
                              src={sample.mediaType === 'image' ? safe : null}
                              alt={sample.title}
                              preset={activeProfile.coverPreset}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent"
                            />
                            <span className="glass-overlay-pill absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-white">
                              {sample.mediaType === 'video' ? (
                                <>
                                  <Play className="h-2.5 w-2.5 fill-current" /> Video
                                </>
                              ) : sample.mediaType === 'link' ? (
                                <>
                                  <Link2 className="h-2.5 w-2.5" /> Link
                                </>
                              ) : (
                                <>
                                  <ExternalLink className="h-2.5 w-2.5" /> View
                                </>
                              )}
                            </span>
                            <div className="glass-overlay-pill absolute right-2.5 bottom-2.5 left-2.5 flex h-8 items-center justify-between gap-2 rounded-full px-3">
                              <span className="truncate text-xs font-medium text-white">
                                {sample.title}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Details & Contact */}
              <section className="glass-card rounded-[28px] p-5">
                <h2 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
                  Member details
                </h2>
                <div className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                  {isSelf && privateInfo ? (
                    <>
                      <p className="flex items-center gap-2.5">
                        <Mail className="h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
                        <span className="truncate text-[var(--text-primary)]">
                          {privateInfo.email}
                        </span>
                      </p>
                      <p className="flex items-center gap-2.5">
                        <Phone className="h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
                        <span className="text-[var(--text-primary)]">
                          {privateInfo.contactNumber || 'No contact number listed'}
                        </span>
                      </p>
                    </>
                  ) : (
                    <p className="flex items-center gap-2.5">
                      <Lock className="h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
                      <span>Email and phone stay private — use Message to connect directly.</span>
                    </p>
                  )}

                  <p className="flex items-center gap-2.5">
                    {activeProfile.role === 'editor' ? (
                      <Film className="h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
                    ) : (
                      <Briefcase className="h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
                    )}
                    <span>Member since {formatMonthYear(timestampToDate(activeProfile.createdAt))}</span>
                  </p>
                </div>
              </section>

              {isSelf && (
                <section className="glass-card rounded-[28px] p-5">
                  <h2 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
                    Account &amp; privacy
                  </h2>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setPrivacyOpen(true)}
                      className="glass-pill inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-[var(--text-primary)]"
                    >
                      <Shield className="h-4 w-4 text-[var(--accent-blue)]" />
                      Privacy policy
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(true)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--danger-tint)] px-4 text-sm font-semibold text-[var(--danger-red)] transition-transform active:scale-[0.98]"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete account
                    </button>
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {isSelf && activeProfile && (
        <>
          <ProfileEditModal
            open={editOpen}
            profile={activeProfile}
            privateInfo={privateInfo}
            samples={samples}
            onSamplesChange={() => loadSamples(activeProfile.userId)}
            onSaved={async () => {
              await refreshProfile();
              await loadProfile();
            }}
            onClose={() => setEditOpen(false)}
          />
          <DeleteAccountModal open={deleteOpen} onClose={() => setDeleteOpen(false)} />
        </>
      )}

      <PrivacyPolicyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />

      <ReelViewerModal
        sample={activeSample}
        editorName={activeProfile?.fullName ?? ''}
        preset={activeProfile?.coverPreset ?? 'midnight'}
        onClose={() => setActiveSample(null)}
      />
    </div>
  );
}

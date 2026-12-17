import { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Link2,
  LoaderCircle,
  Phone,
  Plus,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { COVER_PRESETS } from '../lib/covers';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  clampString,
  detectMediaType,
  inferSampleTitle,
  LIMITS,
  safeExternalUrl,
} from '../lib/validation';
import type { CoverPreset, PortfolioSample, Profile, UserPrivate } from '../types';

export function ProfileEditModal({
  open,
  profile,
  privateInfo,
  samples,
  onSamplesChange,
  onSaved,
  onClose,
}: {
  open: boolean;
  profile: Profile;
  privateInfo: UserPrivate | null;
  samples: PortfolioSample[];
  onSamplesChange: () => Promise<void>;
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [contactNumber, setContactNumber] = useState(privateInfo?.contactNumber ?? '');
  const [editingSoftware, setEditingSoftware] = useState(profile.editingSoftware);
  const [experience, setExperience] = useState(profile.experience);
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl);
  const [videoNeed, setVideoNeed] = useState(profile.videoNeed);
  const [coverPreset, setCoverPreset] = useState<CoverPreset>(profile.coverPreset);
  const [isPublished, setIsPublished] = useState(profile.isPublished);

  const [newSampleTitle, setNewSampleTitle] = useState('');
  const [newSampleUrl, setNewSampleUrl] = useState('');
  const [addingSample, setAddingSample] = useState(false);
  const [removingSampleId, setRemovingSampleId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setFullName(profile.fullName);
    setContactNumber(privateInfo?.contactNumber ?? '');
    setEditingSoftware(profile.editingSoftware);
    setExperience(profile.experience);
    setPhotoUrl(profile.photoUrl);
    setVideoNeed(profile.videoNeed);
    setCoverPreset(profile.coverPreset);
    setIsPublished(profile.isPublished);
    setError('');
  }, [open, profile, privateInfo]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isEditor = profile.role === 'editor';

  const handleSave = async () => {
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

    setSaving(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'profiles', profile.userId), {
        fullName: cleanName,
        editingSoftware: isEditor ? clampString(editingSoftware, LIMITS.SOFTWARE_MAX) : '',
        experience: isEditor ? clampString(experience, LIMITS.EXPERIENCE_MAX) : '',
        photoUrl: trimmedPhoto ? clampString(trimmedPhoto, LIMITS.URL_MAX) : '',
        videoNeed: !isEditor ? clampString(videoNeed, LIMITS.VIDEO_NEED_MAX) : '',
        coverPreset,
        isPublished,
        updatedAt: serverTimestamp(),
      });
      if (privateInfo) {
        batch.update(doc(db, 'user_private', profile.userId), {
          fullName: cleanName,
          contactNumber: clampString(contactNumber, LIMITS.CONTACT_MAX),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await onSaved();
      onClose();
    } catch (err) {
      setError('Could not save your changes. Please try again.');
      handleFirestoreError(err, OperationType.UPDATE, `profiles/${profile.userId}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSample = async () => {
    setError('');
    if (samples.length >= LIMITS.SAMPLES_MAX) {
      setError(`You can add up to ${LIMITS.SAMPLES_MAX} portfolio samples.`);
      return;
    }
    const cleanUrl = safeExternalUrl(newSampleUrl);
    if (!cleanUrl) {
      setError('Enter a valid sample URL starting with https:// or http://.');
      return;
    }
    const cleanTitle =
      clampString(newSampleTitle, LIMITS.SAMPLE_TITLE_MAX) ||
      inferSampleTitle(cleanUrl, samples.length);
    const mediaType = detectMediaType(cleanUrl);

    setAddingSample(true);
    try {
      await addDoc(collection(db, 'profiles', profile.userId, 'samples'), {
        editorId: profile.userId,
        title: cleanTitle,
        url: cleanUrl,
        mediaType,
        createdAt: serverTimestamp(),
      });
      const nextCount = Math.min(LIMITS.SAMPLES_MAX, samples.length + 1);
      await updateDoc(doc(db, 'profiles', profile.userId), {
        portfolioCount: nextCount,
        primaryReelTitle: cleanTitle,
        primaryReelUrl: cleanUrl,
        updatedAt: serverTimestamp(),
      });
      setNewSampleTitle('');
      setNewSampleUrl('');
      await Promise.all([onSamplesChange(), onSaved()]);
    } catch (err) {
      setError('Could not add that sample link.');
      console.error(err);
    } finally {
      setAddingSample(false);
    }
  };

  const handleDeleteSample = async (sampleId: string) => {
    setError('');
    setRemovingSampleId(sampleId);
    try {
      await deleteDoc(doc(db, 'profiles', profile.userId, 'samples', sampleId));
      const remaining = samples.filter((s) => s.id !== sampleId);
      const first = remaining[0];
      await updateDoc(doc(db, 'profiles', profile.userId), {
        portfolioCount: remaining.length,
        primaryReelTitle: first ? clampString(first.title, LIMITS.SAMPLE_TITLE_MAX) : '',
        primaryReelUrl: first ? clampString(first.url, LIMITS.URL_MAX) : '',
        updatedAt: serverTimestamp(),
      });
      await Promise.all([onSamplesChange(), onSaved()]);
    } catch (err) {
      setError('Could not remove that sample.');
      console.error(err);
    } finally {
      setRemovingSampleId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit profile"
      onClick={onClose}
      className="glass-viewer fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in glass-card-strong flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px]"
      >
        <div className="flex items-center justify-between border-b border-[var(--divider-color)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Edit profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-5">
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
                className="glass-input h-11 w-full rounded-full pr-4 pl-10 text-sm"
                placeholder="Alex Johnson"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Contact number (private to you &amp; admins)
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="tel"
                maxLength={LIMITS.CONTACT_MAX}
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="glass-input h-11 w-full rounded-full pr-4 pl-10 text-sm"
                placeholder="+1 555 000 0000"
              />
            </div>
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
                className="glass-input h-11 w-full rounded-full pr-4 pl-10 text-sm"
                placeholder="https://..."
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Cover theme</p>
            <div className="flex flex-wrap items-center gap-2">
              {COVER_PRESETS.map((preset) => {
                const selected = coverPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setCoverPreset(preset.id)}
                    aria-label={`${preset.label} cover`}
                    aria-pressed={selected}
                    className={`h-9 w-9 rounded-full bg-gradient-to-br ${preset.swatchClass} transition-transform active:scale-90 ${
                      selected
                        ? 'ring-2 ring-[var(--accent-blue)] ring-offset-2 ring-offset-white dark:ring-offset-slate-900'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {isEditor ? (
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
                  className="glass-input h-11 w-full rounded-full px-4 text-sm"
                  placeholder="Premiere Pro, DaVinci Resolve, After Effects"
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
                  className="glass-input min-h-[88px] w-full resize-none rounded-[20px] px-4 py-3 text-sm"
                  placeholder="Years of experience, styles, notable creators..."
                />
              </div>

              <div className="rounded-[20px] bg-[var(--surface-subtle)] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Portfolio samples
                  </p>
                  <span className="text-xs tabular-nums text-[var(--text-muted)]">
                    {samples.length} / {LIMITS.SAMPLES_MAX}
                  </span>
                </div>

                {samples.length > 0 && (
                  <ul className="mb-3 space-y-2">
                    {samples.map((sample) => (
                      <li
                        key={sample.id}
                        className="flex items-center justify-between gap-2 rounded-full bg-[var(--pill-bg)] px-3.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[var(--text-primary)]">
                            {sample.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            {sample.url}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={removingSampleId === sample.id}
                          onClick={() => handleDeleteSample(sample.id)}
                          aria-label={`Remove ${sample.title}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--danger-red)] hover:bg-[var(--danger-tint)] disabled:opacity-50"
                        >
                          {removingSampleId === sample.id ? (
                            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {samples.length < LIMITS.SAMPLES_MAX && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      maxLength={LIMITS.SAMPLE_TITLE_MAX}
                      value={newSampleTitle}
                      onChange={(e) => setNewSampleTitle(e.target.value)}
                      className="glass-input h-10 w-full rounded-full px-3.5 text-xs"
                      placeholder="Title (optional, e.g. 2026 Showreel)"
                    />
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Link2 className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          type="url"
                          maxLength={LIMITS.URL_MAX}
                          value={newSampleUrl}
                          onChange={(e) => setNewSampleUrl(e.target.value)}
                          className="glass-input h-10 w-full rounded-full pr-3 pl-9 text-xs"
                          placeholder="https://youtu.be/... or image URL"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={addingSample || !newSampleUrl.trim()}
                        onClick={handleAddSample}
                        className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-[var(--accent-blue)] px-3.5 text-xs font-semibold text-white disabled:opacity-50 dark:text-slate-950"
                      >
                        {addingSample ? (
                          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        Add
                      </button>
                    </div>
                  </div>
                )}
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
                className="glass-input min-h-[110px] w-full resize-none rounded-[20px] px-4 py-3 text-sm"
                placeholder="Weekly YouTube videos, 10–15 minutes, talk-show format..."
              />
            </div>
          )}

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[18px] bg-[var(--surface-subtle)] px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Visible in directory
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Let other signed-in members discover and message you
              </p>
            </div>
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-5 w-5 accent-[var(--accent-blue)]"
            />
          </label>

          {error && (
            <p className="rounded-2xl bg-[var(--danger-tint)] px-4 py-3 text-center text-xs font-medium text-[var(--danger-red)]">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--divider-color)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="glass-pill h-11 rounded-full px-5 text-sm font-semibold text-[var(--text-secondary)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--accent-blue)] px-6 text-sm font-semibold text-white transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] disabled:opacity-60 dark:text-slate-950"
          >
            {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}

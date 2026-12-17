import type { Timestamp } from 'firebase/firestore';
import type { SampleMediaType } from '../types';

// Bounds synchronized verbatim with firebase-blueprint.json
export const LIMITS = {
  FULL_NAME_MAX: 100,
  SOFTWARE_MAX: 300,
  EXPERIENCE_MAX: 1500,
  VIDEO_NEED_MAX: 1500,
  URL_MAX: 1000,
  CONTACT_MAX: 40,
  SAMPLE_TITLE_MAX: 100,
  SAMPLES_MAX: 12,
  MESSAGE_BODY_MAX: 2000,
  LAST_MESSAGE_MAX: 500,
} as const;

export const OPTIONAL_URL_PATTERN = /^(|https?:\/\/.*)$/;
export const REQUIRED_URL_PATTERN = /^https?:\/\/.*$/;

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > LIMITS.URL_MAX) return null;
  if (!REQUIRED_URL_PATTERN.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractYouTubeId(raw: string): string | null {
  const safe = safeExternalUrl(raw);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (u.hostname.endsWith('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed') && parts[1]) {
        return /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function detectMediaType(raw: string): SampleMediaType {
  const safe = safeExternalUrl(raw);
  if (!safe) return 'link';
  const lower = safe.toLowerCase();
  if (
    extractYouTubeId(safe) ||
    lower.includes('vimeo.com') ||
    lower.includes('loom.com') ||
    lower.includes('instagram.com/reel') ||
    lower.includes('tiktok.com') ||
    /\.(mp4|webm|mov|m4v)(\?|$)/.test(lower)
  ) {
    return 'video';
  }
  if (/\.(png|jpe?g|gif|webp|avif)(\?|$)/.test(lower)) {
    return 'image';
  }
  return 'link';
}

export function inferSampleTitle(raw: string, index: number): string {
  const safe = safeExternalUrl(raw);
  if (!safe) return `Reel ${index + 1}`;
  try {
    const u = new URL(safe);
    const host = u.hostname.replace(/^www\./, '');
    if (host.includes('youtu')) return `YouTube Reel ${index + 1}`;
    if (host.includes('vimeo')) return `Vimeo Reel ${index + 1}`;
    if (host.includes('instagram')) return `Instagram Reel ${index + 1}`;
    if (host.includes('tiktok')) return `TikTok Edit ${index + 1}`;
    if (host.includes('drive.google')) return `Drive Cut ${index + 1}`;
    if (host.includes('behance') || host.includes('dribbble')) return `Showcase ${index + 1}`;
    return clampString(`${host.split('.')[0]} sample ${index + 1}`, LIMITS.SAMPLE_TITLE_MAX);
  } catch {
    return `Reel ${index + 1}`;
  }
}

export function buildConversationId(uidA: string, uidB: string): [string, [string, string]] {
  const sorted: [string, string] = uidA < uidB ? [uidA, uidB] : [uidB, uidA];
  return [`${sorted[0]}_${sorted[1]}`, sorted];
}

export function todayDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function timestampToDate(ts: Timestamp | null | undefined): Date | null {
  if (!ts) return null;
  try {
    return ts.toDate();
  } catch {
    return null;
  }
}

export function formatShortDate(date: Date | null): string {
  if (!date) return '—';
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMonthYear(date: Date | null): string {
  if (!date) return 'recently';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortTime(date: Date | null): string {
  if (!date) return '';
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

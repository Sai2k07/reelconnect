import { useEffect } from 'react';
import { ExternalLink, Film, Link2, X } from 'lucide-react';
import { extractYouTubeId, safeExternalUrl } from '../lib/validation';
import type { CoverPreset, PortfolioSample } from '../types';
import { MediaImage } from './MediaImage';

export function ReelViewerModal({
  sample,
  editorName,
  preset = 'midnight',
  onClose,
}: {
  sample: PortfolioSample | null;
  editorName: string;
  preset?: CoverPreset;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!sample) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sample, onClose]);

  if (!sample) return null;

  const safeUrl = safeExternalUrl(sample.url);
  const ytId = safeUrl ? extractYouTubeId(safeUrl) : null;
  const isImage = sample.mediaType === 'image' && safeUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={sample.title}
      onClick={onClose}
      className="glass-viewer fixed inset-0 z-50 flex flex-col justify-between p-4 pt-[max(18px,env(safe-area-inset-top))] pb-[max(22px,env(safe-area-inset-bottom))] sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3"
      >
        <div className="glass-pill inline-flex h-10 min-w-0 items-center gap-2 rounded-full px-4 text-sm font-semibold">
          <span className="truncate">{sample.title}</span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="shrink-0 font-normal text-[var(--text-secondary)]">{editorName}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close viewer"
          className="glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto my-4 flex w-full max-w-4xl flex-1 items-center justify-center"
      >
        <div className="animate-modal-in glass-card-strong relative w-full overflow-hidden rounded-[28px] shadow-2xl">
          {ytId ? (
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                title={sample.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          ) : isImage ? (
            <div className="flex max-h-[70vh] w-full items-center justify-center overflow-hidden bg-slate-950/10 dark:bg-black/30">
              <MediaImage
                src={safeUrl}
                alt={sample.title}
                preset={preset}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>
          ) : (
            <div className="relative aspect-video w-full overflow-hidden">
              <MediaImage src={null} alt={sample.title} preset={preset} className="h-full w-full object-cover" />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-slate-950/80 via-slate-950/45 to-slate-950/25 p-6 text-center text-white">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
                  {sample.mediaType === 'video' ? (
                    <Film className="h-6 w-6" />
                  ) : (
                    <Link2 className="h-6 w-6" />
                  )}
                </div>
                <p className="font-display text-lg font-bold">{sample.title}</p>
                {safeUrl && (
                  <p className="mt-1 max-w-md truncate text-xs text-white/75">{safeUrl}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto flex w-full max-w-4xl items-center justify-center gap-3"
      >
        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-pill inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold text-[var(--accent-text)]"
          >
            <ExternalLink className="h-4 w-4" />
            Open original link
          </a>
        )}
      </div>
    </div>
  );
}

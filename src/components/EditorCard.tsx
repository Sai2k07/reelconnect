import { ChevronRight, Clock, Cpu, Heart, MessageCircle, Play } from 'lucide-react';
import type { Profile } from '../types';
import { MediaImage } from './MediaImage';

export function EditorCard({
  editor,
  isSaved,
  isSelf,
  onToggleSave,
  onViewProfile,
  onMessage,
}: {
  editor: Profile;
  isSaved: boolean;
  isSelf: boolean;
  onToggleSave: () => void;
  onViewProfile: () => void;
  onMessage: () => void;
}) {
  return (
    <article className="glass-card group flex flex-col rounded-[24px] p-2.5 hover:-translate-y-0.5">
      <div
        role="button"
        tabIndex={0}
        onClick={onViewProfile}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onViewProfile();
          }
        }}
        aria-label={`View ${editor.fullName}'s profile`}
        className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-[16px]"
      >
        <MediaImage
          src={editor.photoUrl}
          alt={editor.fullName}
          preset={editor.coverPreset}
          className="h-full w-full object-cover transition-transform duration-700 ease-[var(--spring-silky)] group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/60 via-slate-950/20 to-transparent"
        />

        {editor.portfolioCount > 0 && (
          <span className="glass-overlay-pill absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white">
            <Play className="h-2.5 w-2.5 fill-current" />
            <span className="tabular-nums">
              {editor.portfolioCount} {editor.portfolioCount === 1 ? 'Reel' : 'Reels'}
            </span>
          </span>
        )}

        <div className="glass-overlay-pill absolute right-2.5 bottom-2.5 left-2.5 flex h-9 items-center justify-between gap-2 rounded-full pr-1.5 pl-3.5">
          <span className="truncate text-[13px] font-semibold text-white">
            {editor.fullName}
            {isSelf ? ' (You)' : ''}
          </span>
          {!isSelf && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave();
              }}
              aria-label={isSaved ? `Remove ${editor.fullName} from saved` : `Save ${editor.fullName}`}
              aria-pressed={isSaved}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform duration-300 ease-[var(--spring-jelly)] active:scale-125 ${
                isSaved ? 'text-[var(--heart-pink)]' : 'text-white/85 hover:text-white'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} strokeWidth={2.3} />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-2 pt-3 pb-1.5">
        <p className="text-xs font-medium text-[var(--accent-text)]">Video Editor</p>

        <div className="mt-2 space-y-1.5 text-[13.5px] leading-snug text-[var(--text-secondary)]">
          <p className="flex items-start gap-2">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
            <span className="line-clamp-1">{editor.editingSoftware || 'Software not listed'}</span>
          </p>
          <p className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-blue)]" />
            <span className="line-clamp-2">{editor.experience || 'Experience not listed'}</span>
          </p>
        </div>

        <div className="mt-auto flex items-center gap-2 pt-4">
          {!isSelf ? (
            <button
              type="button"
              onClick={onMessage}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-blue)] px-4 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition-all duration-200 hover:bg-[var(--accent-blue-hover)] active:scale-[0.97] dark:text-slate-950"
            >
              <MessageCircle className="h-4 w-4" />
              Message
            </button>
          ) : (
            <button
              type="button"
              onClick={onViewProfile}
              className="glass-pill inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap text-[var(--accent-text)]"
            >
              Manage profile
            </button>
          )}
          <button
            type="button"
            onClick={onViewProfile}
            aria-label={`Open ${editor.fullName}'s profile`}
            className="glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

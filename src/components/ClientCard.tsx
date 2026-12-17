import { Briefcase, ChevronRight, Heart, MessageCircle } from 'lucide-react';
import type { Profile } from '../types';
import { MediaImage } from './MediaImage';

export function ClientCard({
  client,
  isSaved,
  isSelf,
  onToggleSave,
  onViewProfile,
  onMessage,
}: {
  client: Profile;
  isSaved: boolean;
  isSelf: boolean;
  onToggleSave: () => void;
  onViewProfile: () => void;
  onMessage: () => void;
}) {
  return (
    <article className="glass-card flex flex-col rounded-[24px] p-4 hover:-translate-y-0.5">
      <div className="flex items-start gap-3">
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
          className="relative h-12 w-12 shrink-0 cursor-pointer overflow-hidden rounded-[14px]"
        >
          {client.photoUrl ? (
            <MediaImage src={client.photoUrl} alt={client.fullName} preset={client.coverPreset} />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[var(--accent-tint)] text-[var(--accent-text)]">
              <Briefcase className="h-5 w-5" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onViewProfile}
            className="block max-w-full truncate text-left font-display text-base font-bold text-[var(--text-primary)] hover:text-[var(--accent-text)]"
          >
            {client.fullName}
            {isSelf ? ' (You)' : ''}
          </button>
          <p className="mt-0.5 text-xs font-medium text-[var(--accent-text)]">Client</p>
        </div>

        {!isSelf && (
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? `Remove ${client.fullName} from saved` : `Save ${client.fullName}`}
            aria-pressed={isSaved}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 ease-[var(--spring-jelly)] active:scale-125 ${
              isSaved
                ? 'text-[var(--heart-pink)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} strokeWidth={2.2} />
          </button>
        )}
      </div>

      <div className="mt-3.5 flex-1 rounded-[16px] bg-[var(--surface-subtle)] p-3.5">
        <p className="text-xs font-medium text-[var(--text-muted)]">Looking to hire for</p>
        <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-[var(--text-primary)]">
          {client.videoNeed || 'Video editing needs not listed yet.'}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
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
          aria-label={`Open ${client.fullName}'s profile`}
          className="glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}

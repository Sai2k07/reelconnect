import { useEffect } from 'react';
import { Shield, X } from 'lucide-react';
import {
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_LAST_UPDATED,
  PRIVACY_SECTIONS,
} from '../lib/privacyContent';

export function PrivacyPolicyContent() {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
      <p className="text-xs text-[var(--text-muted)]">
        Last updated {PRIVACY_LAST_UPDATED} · REELCONNECT
      </p>
      {PRIVACY_SECTIONS.map((section) => (
        <section key={section.title} className="space-y-1.5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            {section.title}
          </h3>
          <p>{section.body}</p>
        </section>
      ))}
      <p className="pt-1 text-xs text-[var(--text-muted)]">
        Privacy inquiries:{' '}
        <a
          href={`mailto:${PRIVACY_CONTACT_EMAIL}`}
          className="font-medium text-[var(--accent-text)] hover:underline"
        >
          {PRIVACY_CONTACT_EMAIL}
        </a>
      </p>
    </div>
  );
}

export function PrivacyPolicyModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Privacy policy"
      onClick={onClose}
      className="glass-viewer fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in glass-card-strong flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-[28px] p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-[28px] sm:p-6"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--divider-color)] sm:hidden"
        />

        <div className="flex items-start justify-between gap-3 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-tint)] text-[var(--accent-blue)]">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Privacy policy
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                How REELCONNECT handles your data
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto border-y border-[var(--divider-color)] py-4 pr-1">
          <PrivacyPolicyContent />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 h-11 w-full shrink-0 rounded-full bg-[var(--accent-blue)] text-sm font-semibold text-white transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] dark:text-slate-950"
        >
          Close
        </button>
      </div>
    </div>
  );
}

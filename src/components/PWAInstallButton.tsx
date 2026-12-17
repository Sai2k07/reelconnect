import { useEffect, useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  compact = false,
  showAlways = false,
}: {
  compact?: boolean;
  showAlways?: boolean;
}) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [platformTab, setPlatformTab] = useState<'iphone' | 'android'>('iphone');

  useEffect(() => {
    if (isIOS) setPlatformTab('iphone');
    else if (isAndroid) setPlatformTab('android');
  }, [isAndroid, isIOS]);

  useEffect(() => {
    if (!guideOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [guideOpen]);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS && !showAlways) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label="Install REELCONNECT app"
        title="Install app on your phone"
        className={`glass-pill inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full text-sm font-semibold whitespace-nowrap text-[var(--accent-text)] ${
          compact ? 'h-10 w-10 sm:w-auto sm:px-3.5' : 'h-10 px-3.5'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isInstallable ? 'Install' : 'Get app'}
        </span>
      </button>

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install REELCONNECT on your phone"
          onClick={() => setGuideOpen(false)}
          className="glass-viewer fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in glass-card-strong w-full max-w-sm rounded-[28px] p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-tint)] text-[var(--accent-blue)]">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    Install REELCONNECT
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Add to your home screen for full-screen use
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close"
                className="glass-pill inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="glass-pill relative mt-5 grid h-10 grid-cols-2 rounded-full p-1">
              <div
                className="segment-bubble-2"
                data-index={platformTab === 'iphone' ? 0 : 1}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => setPlatformTab('iphone')}
                className={`relative z-10 rounded-full text-xs font-semibold ${
                  platformTab === 'iphone'
                    ? 'text-[var(--dock-active-text)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                iPhone / iPad
              </button>
              <button
                type="button"
                onClick={() => setPlatformTab('android')}
                className={`relative z-10 rounded-full text-xs font-semibold ${
                  platformTab === 'android'
                    ? 'text-[var(--dock-active-text)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                Android
              </button>
            </div>

            {platformTab === 'iphone' ? (
              <ol className="mt-4 space-y-3 rounded-[20px] bg-[var(--surface-subtle)] p-4 text-sm text-[var(--text-primary)]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 text-xs font-bold tabular-nums text-[var(--accent-text)]">
                    1.
                  </span>
                  <span>
                    Open this page in <strong>Safari</strong> on your iPhone or iPad.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 text-xs font-bold tabular-nums text-[var(--accent-text)]">
                    2.
                  </span>
                  <span>
                    Tap the{' '}
                    <span className="inline-flex items-center gap-1 font-semibold">
                      Share <Share className="inline h-3.5 w-3.5 text-[var(--accent-blue)]" />
                    </span>{' '}
                    button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 text-xs font-bold tabular-nums text-[var(--accent-text)]">
                    3.
                  </span>
                  <span>
                    Scroll down and tap{' '}
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <PlusSquare className="inline h-3.5 w-3.5 text-[var(--accent-blue)]" /> Add to
                      Home Screen
                    </span>
                    , keep <strong>Open as Web App</strong> on, then tap <strong>Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 rounded-[20px] bg-[var(--surface-subtle)] p-4 text-sm text-[var(--text-primary)]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 text-xs font-bold tabular-nums text-[var(--accent-text)]">
                    1.
                  </span>
                  <span>
                    Open this page in <strong>Chrome</strong> on your Android phone.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 text-xs font-bold tabular-nums text-[var(--accent-text)]">
                    2.
                  </span>
                  <span>
                    Tap the{' '}
                    <span className="inline-flex items-center gap-0.5 font-semibold">
                      menu <MoreVertical className="inline h-3.5 w-3.5 text-[var(--accent-blue)]" />
                    </span>{' '}
                    button in the top-right corner.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 text-xs font-bold tabular-nums text-[var(--accent-text)]">
                    3.
                  </span>
                  <span>
                    Tap <strong>Install app</strong> (if you tap <strong>Add to Home screen</strong>
                    , choose <strong>Install</strong>—not <em>Create shortcut</em>).
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="mt-5 h-11 w-full rounded-full bg-[var(--accent-blue)] text-sm font-semibold text-white transition-all hover:bg-[var(--accent-blue-hover)] active:scale-[0.98] dark:text-slate-950"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}

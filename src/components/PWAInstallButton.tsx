import React, { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const iosGuideModal = showIOSGuide && (
    <div
      className="fixed inset-0 z-[350] flex items-end sm:items-center justify-center bg-[var(--overlay-bg)] backdrop-blur-sm p-0 sm:p-4"
      onClick={() => setShowIOSGuide(false)}
    >
      <div
        className="w-full sm:max-w-sm bg-[var(--surface)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5 shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[var(--border)] rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--a-dim)] text-[var(--accent)] flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold text-[var(--text)]">
                Install on iPhone / iPad
              </h3>
              <p className="text-xs text-[var(--muted)]">Add to your Home Screen for offline access</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--muted)] hover:bg-[var(--s2)]"
            aria-label="Close guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3 my-4 text-sm text-[var(--text)]">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--s2)] border border-[var(--border)]">
            <span className="w-6 h-6 rounded-full bg-[var(--accent)] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <div>
              Tap the <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline text-[var(--accent)]" /> Share</strong> button in Safari&apos;s toolbar.
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--s2)] border border-[var(--border)]">
            <span className="w-6 h-6 rounded-full bg-[var(--accent)] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <div>
              Scroll down and tap <strong className="inline-flex items-center gap-1"><PlusSquare className="w-3.5 h-3.5 inline text-[var(--accent)]" /> Add to Home Screen</strong>.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowIOSGuide(false)}
          className="w-full h-11 rounded-xl bg-[var(--accent)] text-white text-sm font-bold hover:opacity-95 transition"
        >
          Got it
        </button>
      </div>
    </div>
  );

  if (isInstallable) {
    if (variant === 'menu') {
      return (
        <button
          type="button"
          onClick={install}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 transition min-h-[44px]"
        >
          <Download className="w-4 h-4" />
          Install Desktop / Mobile App
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition whitespace-nowrap shrink-0 min-h-[32px]"
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    if (variant === 'menu') {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-[var(--a-ring)] bg-[var(--a-dim)] px-4 py-3 text-sm font-bold text-[var(--accent)] min-h-[44px]"
          >
            <Share className="w-4 h-4" />
            Install App on iOS Home Screen
          </button>
          {iosGuideModal}
        </>
      );
    }
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--s2)] transition whitespace-nowrap shrink-0 min-h-[32px]"
        >
          <Share className="w-3.5 h-3.5 text-[var(--accent)]" />
          Install iOS
        </button>
        {iosGuideModal}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-4 left-4 z-[220] flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
      style={{ backgroundColor: 'var(--warn)' }}
      role="status"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Local data active</span>
    </div>
  );
};

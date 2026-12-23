import React, { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`flex items-center justify-center gap-2 rounded-2xl bg-[#0a84ff] font-semibold text-white shadow-sm transition-all hover:bg-[#0071e3] active:scale-[0.98] dark:bg-[#409cff] ${
          compact ? 'min-h-[40px] px-3 text-xs' : 'min-h-[44px] w-full px-4 text-xs'
        } ${className}`}
      >
        {isIOS && !isInstallable ? (
          <Smartphone className="h-4 w-4 shrink-0" />
        ) : (
          <Download className="h-4 w-4 shrink-0" />
        )}
        <span className="whitespace-nowrap">
          {isInstallable ? 'Install App' : isIOS ? 'Add to Home Screen' : 'Install on Mobile'}
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:items-center sm:p-6"
          onClick={() => setShowGuide(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm">
            <LiquidGlass variant="panel" radius={28} tintOverride={56} className="p-5 pb-safe">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {isIOS ? 'Install on iPhone or iPad' : 'Install Liquid Maps'}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-white/65">
                    Full-screen launch with offline saved areas
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/6 dark:text-white/75 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-4 space-y-3 text-sm text-slate-700 dark:text-white/85">
                  <li className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0a84ff]/15 text-[#0a84ff]">
                      <Share className="h-4 w-4" />
                    </span>
                    <span>
                      Tap <strong>Share</strong> in Safari’s toolbar.
                    </span>
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0a84ff]/15 text-[#0a84ff]">
                      <PlusSquare className="h-4 w-4" />
                    </span>
                    <span>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-white/85">
                  <li>1. Open your browser menu (⋮ or Share).</li>
                  <li>2. Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                  <li>3. Launch <strong>Liquid Maps</strong> straight from your home screen.</li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-2xl bg-slate-900/10 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-900/16 dark:bg-white/14 dark:text-white dark:hover:bg-white/20"
              >
                Got it
              </button>
            </LiquidGlass>
          </div>
        </div>
      )}
    </>
  );
};

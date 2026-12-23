import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { SHOP_LOGO, SHOP_NAME } from '../lib/types';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle';
}

export function PWAInstallButton({ variant = 'primary' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide completely once launched as an installed standalone app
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
        className={
          variant === 'primary'
            ? 'inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={SHOP_LOGO}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover shrink-0"
                />
                <h3 id="install-guide-title" className="text-sm font-semibold text-slate-900 truncate">
                  Install {SHOP_NAME}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-600">
              {isIOS ? (
                <div className="space-y-2.5">
                  <p className="text-slate-800 font-medium">Install on iPhone / iPad (Safari):</p>
                  <p className="flex items-start gap-2 text-xs leading-relaxed">
                    <span className="font-semibold text-slate-900">1.</span>
                    <span>
                      Tap the <Share className="w-3.5 h-3.5 inline mx-0.5 text-blue-700" />{' '}
                      <strong className="text-slate-900">Share</strong> button at the bottom of Safari.
                    </span>
                  </p>
                  <p className="flex items-start gap-2 text-xs leading-relaxed">
                    <span className="font-semibold text-slate-900">2.</span>
                    <span>
                      Scroll down and tap <strong className="text-slate-900">Add to Home Screen</strong>.
                    </span>
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-slate-800 font-medium">Save to Phone / Desktop:</p>
                  <p className="text-xs leading-relaxed">
                    <strong className="text-slate-900">1.</strong> Open this link directly in{' '}
                    <strong className="text-slate-900">Chrome</strong> (if inside a preview frame, open in a new tab).
                  </p>
                  <p className="text-xs leading-relaxed">
                    <strong className="text-slate-900">2.</strong> Tap the browser menu{' '}
                    <strong className="text-slate-900">(⋮)</strong> →{' '}
                    <strong className="text-slate-900">Install app</strong> or{' '}
                    <strong className="text-slate-900">Add to Home screen</strong>.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

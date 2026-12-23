import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center justify-center gap-1.5 min-h-[36px] sm:min-h-[42px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-sm bg-[#faf3e0] hover:bg-yellow-300 text-[#0a0a0c] font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 comic-btn"
      >
        <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center justify-center gap-1.5 min-h-[36px] sm:min-h-[42px] px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-sm bg-[#faf3e0] hover:bg-yellow-300 text-[#0a0a0c] font-bold text-xs sm:text-sm transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 comic-btn"
        >
          <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a0c]/85 p-5">
            <div className="w-full max-w-sm bg-[#faf3e0] text-[#0a0a0c] comic-panel comic-halftone p-6">
              <h3 className="font-display text-2xl tracking-wide mb-2">Install Hades Time Arena</h3>
              <p className="text-sm font-medium text-[#334155] leading-relaxed">
                1. Tap the <strong>Share</strong> button in your browser bar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] py-2.5 px-4 rounded-sm bg-yellow-400 hover:bg-yellow-300 text-[#0a0a0c] font-bold text-sm cursor-pointer comic-btn"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

import React from 'react';
import { Capacitor } from '@capacitor/core';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (Capacitor.isNativePlatform() || isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-1.5 bg-amber-400 text-[#0a0a0c] comic-panel-sm text-xs font-extrabold uppercase tracking-wide pointer-events-none whitespace-nowrap">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode · Ready to Play</span>
    </div>
  );
};

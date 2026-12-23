import React from 'react';
import { WifiOff } from 'lucide-react';
import { LiquidGlass } from './LiquidGlass';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface OfflineIndicatorProps {
  onOpenOfflineAreas?: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ onOpenOfflineAreas }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+72px)] z-40 flex justify-center px-4 sm:top-4">
      <LiquidGlass
        variant="capsule"
        radius={20}
        tintOverride={54}
        className="pointer-events-auto flex items-center gap-2 px-3.5 py-2"
      >
        <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-500" />
        <span className="text-xs font-semibold text-slate-900 dark:text-white">
          Offline — saved areas ready
        </span>
        {onOpenOfflineAreas && (
          <button
            type="button"
            onClick={onOpenOfflineAreas}
            className="ml-1 rounded-full bg-[#0a84ff]/15 px-2.5 py-1 text-[11px] font-semibold text-[#0a84ff] dark:bg-[#409cff]/25 dark:text-white"
          >
            View
          </button>
        )}
      </LiquidGlass>
    </div>
  );
};

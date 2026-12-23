import React from 'react';
import { X } from 'lucide-react';

interface QuotaBannerProps {
  onDismiss: () => void;
}

export const QuotaBanner: React.FC<QuotaBannerProps> = ({ onDismiss }) => {
  return (
    <div
      role="alert"
      className="sticky top-0 z-50 flex items-center justify-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 shadow-sm md:text-sm"
    >
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-amber-950 underline hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss quota notice"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-amber-800 transition-colors hover:bg-amber-200/70"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

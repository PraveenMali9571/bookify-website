'use client';

import React, { useEffect } from 'react';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayButton } from '@/components/ui/ClayButton';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log error safely for debugging
    console.error('Captured Runtime Error:', error);
  }, [error]);

  const errorMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : (error as any)?.message ||
        (error as any)?.type === 'error'
      ? 'A connection or network event was interrupted. Please refresh.'
      : 'An unexpected runtime error occurred.';

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <ClayCard variant="raised" className="max-w-md w-full text-center p-8 space-y-4 border-2 border-red-300">
        <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold border-2 border-red-200 shadow-sm">
          ⚠️
        </div>
        <div>
          <span className="text-[10px] font-black tracking-widest uppercase text-red-700">
            APPLICATION RUNTIME NOTICE
          </span>
          <h2 className="text-xl font-black text-bookify-maroon font-serif mt-1">
            Something went wrong
          </h2>
        </div>
        <p className="text-xs text-stone-600 leading-relaxed font-mono bg-amber-50/70 p-3 rounded-xl border border-amber-200 text-center overflow-x-auto">
          {errorMessage}
        </p>
        <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
          <ClayButton variant="primary" size="sm" onClick={() => reset()}>
            ↻ Try Again
          </ClayButton>
          <ClayButton variant="ghost" size="sm" onClick={() => window.location.reload()}>
            Reload Page
          </ClayButton>
        </div>
      </ClayCard>
    </div>
  );
}

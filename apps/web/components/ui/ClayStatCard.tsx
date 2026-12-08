import React from 'react';
import { ClayCard } from './ClayCard';

interface ClayStatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export const ClayStatCard: React.FC<ClayStatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  compact = false,
  className = '',
}) => {
  if (compact) {
    return (
      <ClayCard
        variant="flat"
        className={`!p-2.5 sm:!p-3 flex flex-col justify-between gap-1 text-left border-amber-200/80 bg-white/95 h-full min-w-0 ${className}`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {icon && (
            <span className="text-bookify-maroon shrink-0 flex items-center justify-center [&>svg]:w-3.5 [&>svg]:h-3.5">
              {icon}
            </span>
          )}
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-stone-500 truncate">
            {title}
          </p>
        </div>
        <p
          className="text-sm sm:text-base font-black text-bookify-maroon tabular-nums leading-tight truncate"
          title={String(value)}
        >
          {value}
        </p>
        {subtitle && (
          <p className="text-[10px] text-stone-500 leading-tight truncate" title={subtitle}>
            {subtitle}
          </p>
        )}
      </ClayCard>
    );
  }

  return (
    <ClayCard
      variant="raised"
      className={`flex flex-col items-center justify-center text-center p-6 space-y-2 ${className}`}
    >
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-bookify-cream border border-amber-200 shadow-clay-card flex items-center justify-center text-bookify-maroon mx-auto mb-1">
          {icon}
        </div>
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1 text-center">
          {title}
        </p>
        <p className="text-3xl font-extrabold text-bookify-maroon text-center">{value}</p>
        {subtitle && <p className="text-xs text-stone-400 mt-1 text-center">{subtitle}</p>}
      </div>
    </ClayCard>
  );
};

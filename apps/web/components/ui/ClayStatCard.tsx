import React from 'react';
import { ClayCard } from './ClayCard';

interface ClayStatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
}

export const ClayStatCard: React.FC<ClayStatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
}) => {
  return (
    <ClayCard variant="raised" className="flex flex-col items-center justify-center text-center p-6 space-y-2">
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-bookify-cream border border-amber-200 shadow-clay-card flex items-center justify-center text-bookify-maroon mx-auto mb-1">
          {icon}
        </div>
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1 text-center">{title}</p>
        <p className="text-3xl font-extrabold text-bookify-maroon text-center">{value}</p>
        {subtitle && <p className="text-xs text-stone-400 mt-1 text-center">{subtitle}</p>}
      </div>
    </ClayCard>
  );
};


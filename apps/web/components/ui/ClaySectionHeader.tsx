import React from 'react';

interface ClaySectionHeaderProps {
  badge?: string;
  title: string;
  subtitle?: string;
  centered?: boolean;
}

export const ClaySectionHeader: React.FC<ClaySectionHeaderProps> = ({
  badge,
  title,
  subtitle,
  centered = true,
}) => {
  return (
    <div className={`mb-10 ${centered ? 'text-center max-w-2xl mx-auto' : ''}`}>
      {badge && (
        <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-bookify-gold/20 text-bookify-brown border border-bookify-gold/40 mb-3 uppercase tracking-wider">
          {badge}
        </span>
      )}
      <h2 className="text-3xl sm:text-4xl font-extrabold text-bookify-maroon tracking-tight">
        {title}
      </h2>
      {subtitle && <p className="mt-3 text-base text-bookify-brown/80">{subtitle}</p>}
    </div>
  );
};


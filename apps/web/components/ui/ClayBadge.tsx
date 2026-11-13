import React from 'react';

interface ClayBadgeProps {
  children: React.ReactNode;
  variant?: 'maroon' | 'gold' | 'green' | 'amber' | 'slate';
  className?: string;
}

export const ClayBadge: React.FC<ClayBadgeProps> = ({
  children,
  variant = 'maroon',
  className = '',
}) => {
  const styles = {
    maroon: 'bg-bookify-maroon/10 text-bookify-maroon border-bookify-maroon/20',
    gold: 'bg-amber-100 text-amber-900 border-amber-300',
    green: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    amber: 'bg-orange-100 text-orange-800 border-orange-300',
    slate: 'bg-stone-200 text-stone-700 border-stone-300',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[variant]} shadow-sm ${className}`}
    >
      {children}
    </span>
  );
};


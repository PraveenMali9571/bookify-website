import React from 'react';

interface ClayCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'raised' | 'inset' | 'flat';
  className?: string;
}

export const ClayCard: React.FC<ClayCardProps> = ({
  children,
  variant = 'raised',
  className = '',
  ...props
}) => {
  const variantStyles = {
    raised: 'bg-bookify-cream-light border border-bookify-cream shadow-clay-card hover:shadow-clay-card-hover transition-all duration-300',
    inset: 'bg-bookify-cream-dark/30 shadow-clay-inset border border-bookify-cream-dark/40',
    flat: 'bg-white border border-amber-100 shadow-sm',
  };

  return (
    <div
      className={`rounded-clay p-6 ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};


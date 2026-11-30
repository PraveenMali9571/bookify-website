import React from 'react';

interface ClaySelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export const ClaySelect: React.FC<ClaySelectProps> = ({
  label,
  error,
  options,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-semibold text-bookify-brown mb-1.5 uppercase tracking-wider text-center">
          {label}
        </label>
      )}
      <select
        className={`w-full px-4 py-2.5 rounded-xl bg-bookify-cream-light/60 border ${
          error ? 'border-red-500' : 'border-amber-200/80 focus:border-bookify-maroon'
        } shadow-clay-inset text-bookify-brown text-sm focus:outline-none focus:ring-1 focus:ring-bookify-maroon transition-all ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-600 font-medium text-center">{error}</p>}
    </div>
  );
};


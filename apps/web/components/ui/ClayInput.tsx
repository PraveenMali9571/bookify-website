import React from 'react';

interface ClayInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const ClayInput: React.FC<ClayInputProps> = ({
  label,
  error,
  helperText,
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
      <input
        className={`w-full px-4 py-2.5 rounded-xl bg-bookify-cream-light/60 border ${
          error ? 'border-red-500' : 'border-amber-200/80 focus:border-bookify-maroon'
        } shadow-clay-inset text-bookify-brown text-sm placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-bookify-maroon transition-all ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600 font-medium text-center">{error}</p>}
      {helperText && !error && <p className="mt-1 text-xs text-stone-500 text-center">{helperText}</p>}
    </div>
  );
};


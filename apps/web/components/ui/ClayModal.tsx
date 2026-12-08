import React, { useEffect } from 'react';

interface ClayModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}

export const ClayModal: React.FC<ClayModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'md',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthStyles = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-2xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-bookify-brown/40 backdrop-blur-sm animate-fade-in">
      <div
        className={`w-full ${maxWidthStyles[maxWidth]} max-h-[90vh] overflow-y-auto bg-bookify-cream rounded-clay p-4 sm:p-5 shadow-2xl border-2 border-bookify-gold/40 relative transform transition-all`}
        role="dialog"
        aria-modal="true"
      >
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-bookify-cream-light border border-amber-200 flex items-center justify-center text-bookify-brown hover:bg-stone-200 transition-colors"
          aria-label="Close modal"
        >
          ✕
        </button>

        {title && (
          <h3 className="text-base sm:text-lg font-bold text-bookify-maroon mb-3 pr-9 border-b border-amber-200 pb-2">
            {title}
          </h3>
        )}

        <div>{children}</div>
      </div>
    </div>
  );
};


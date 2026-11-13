'use client';

import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

export const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="inline-flex rounded-full bg-bookify-cream border border-amber-200/80 p-0.5 shadow-clay-inset text-xs font-bold">
      <button
        onClick={() => setLanguage('en')}
        className={`px-3 py-1 rounded-full transition-all ${
          language === 'en'
            ? 'bg-bookify-maroon text-white shadow-sm'
            : 'text-bookify-brown hover:text-bookify-maroon'
        }`}
      >
        EN
      </button>
      <button
        onClick={() => setLanguage('hi')}
        className={`px-3 py-1 rounded-full transition-all ${
          language === 'hi'
            ? 'bg-bookify-maroon text-white shadow-sm'
            : 'text-bookify-brown hover:text-bookify-maroon'
        }`}
      >
        हिन्दी
      </button>
    </div>
  );
};


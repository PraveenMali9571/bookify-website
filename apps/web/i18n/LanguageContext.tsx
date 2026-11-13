'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { enTranslations, hiTranslations, TranslationDictionary } from '@bookify/translations';
import { LanguageProvider as BaseLangProvider, useLang, type Lang } from '../lib/i18n';

type Language = 'en' | 'hi';

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextProps>({
  language: 'en',
  setLanguage: () => {},
  t: enTranslations,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = (window.localStorage.getItem('bookify-lang') || window.localStorage.getItem('bookify_lang')) as Language;
      if (saved && (saved === 'en' || saved === 'hi')) {
        setLanguageState(saved);
      }
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('bookify-lang', lang);
      window.localStorage.setItem('bookify_lang', lang);
    }
  };

  const t = language === 'hi' ? hiTranslations : enTranslations;

  return (
    <BaseLangProvider>
      <LanguageContext.Provider value={{ language, setLanguage, t }}>
        {children}
      </LanguageContext.Provider>
    </BaseLangProvider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
export { useLang };

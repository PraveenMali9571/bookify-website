'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, type ReactNode } from 'react';
import { enTranslations, hiTranslations, type TranslationDictionary } from '@bookify/translations';
import { dict, type DictKey, type Lang } from '../lib/i18n';

export type Language = Lang;

interface UnifiedLanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  tObj: TranslationDictionary;
  tKey: (k: DictKey) => string;
}

const UnifiedLanguageContext = createContext<UnifiedLanguageContextProps | null>(null);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Hindi is the default for first-time visitors
  const [language, setLanguageState] = useState<Language>('hi');

  // Hydrate returning visitor preference safely on client mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = (window.localStorage.getItem('bookify-lang') || window.localStorage.getItem('bookify_lang')) as Language;
      if (saved === 'en' || saved === 'hi') {
        setLanguageState(saved);
      }
    }
  }, []);

  // Sync active language to HTML lang attribute and localStorage
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('bookify-lang', lang);
      window.localStorage.setItem('bookify_lang', lang);
    }
  };

  const tObj = useMemo(() => (language === 'hi' ? hiTranslations : enTranslations), [language]);

  const tKey = useMemo(() => {
    return (k: DictKey): string => {
      if (!dict[k]) return k as string;
      return dict[k][language] || dict[k]['en'] || (k as string);
    };
  }, [language]);

  const contextValue = useMemo<UnifiedLanguageContextProps>(() => ({
    language,
    setLanguage,
    lang: language,
    setLang: setLanguage,
    tObj,
    tKey,
  }), [language, tObj, tKey]);

  return (
    <UnifiedLanguageContext.Provider value={contextValue}>
      {children}
    </UnifiedLanguageContext.Provider>
  );
};

// Hook for object-based translations: { language, setLanguage, t }
export function useLanguage() {
  const ctx = useContext(UnifiedLanguageContext);
  if (!ctx) {
    return {
      language: 'hi' as Language,
      setLanguage: () => {},
      t: hiTranslations,
    };
  }
  return {
    language: ctx.language,
    setLanguage: ctx.setLanguage,
    t: ctx.tObj,
  };
}

// Hook for key-based translations: { lang, setLang, t }
export function useLang() {
  const ctx = useContext(UnifiedLanguageContext);
  if (!ctx) {
    return {
      lang: 'hi' as Language,
      setLang: () => {},
      t: (k: DictKey) => (dict[k] ? (dict[k]['hi'] || dict[k]['en']) : (k as string)),
    };
  }
  return {
    lang: ctx.lang,
    setLang: ctx.setLang,
    t: ctx.tKey,
  };
}

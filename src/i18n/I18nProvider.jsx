import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { DEFAULT_LANGUAGE, STORAGE_KEY, LANGUAGES } from './constants';

const I18nContext = createContext(null);

export const I18nProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && LANGUAGES[stored]) return stored;
    } catch {}
    return DEFAULT_LANGUAGE;
  });

  const setLanguage = useCallback((lang) => {
    if (LANGUAGES[lang]) {
      setLanguageState(lang);
      try { localStorage.setItem(STORAGE_KEY, lang); } catch {}
    }
  }, []);

  // t('English text', 'Русский текст') — inline translation
  const t = useCallback((en, ru) => language === 'ru' ? (ru || en) : en, [language]);

  // ts(obj, 'name') — returns obj.nameRu (if RU) or obj.name
  const ts = useCallback((obj, field) => {
    if (language === 'ru') {
      const ruField = field + 'Ru';
      if (obj[ruField] != null) return obj[ruField];
    }
    return obj[field];
  }, [language]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    languages: LANGUAGES,
    t,
    ts,
  }), [language, setLanguage, t, ts]);

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useTranslation must be used within I18nProvider');
  return context;
};

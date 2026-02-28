import React from 'react';
import { useTranslation } from '../../i18n/I18nProvider';

const LanguageSwitcher = () => {
  const { language, setLanguage, languages } = useTranslation();

  return (
    <div className="flex items-center gap-1">
      {Object.values(languages).map((lang) => (
        <button
          key={lang.code}
          onClick={() => setLanguage(lang.code)}
          className={`px-2 py-1 text-xs rounded transition-all ${
            language === lang.code
              ? 'bg-blue-600 text-white font-bold'
              : 'bg-slate-700 text-slate-400 hover:bg-slate-600 hover:text-white'
          }`}
          title={lang.label}
        >
          {lang.code.toUpperCase()}
        </button>
      ))}
    </div>
  );
};

export default LanguageSwitcher;

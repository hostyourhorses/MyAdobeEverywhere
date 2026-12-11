import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { enUS } from './en-US';
import { ptBR, type Dictionary } from './pt-BR';

export type Lang = 'pt-BR' | 'en-US';

const STORAGE_KEY = 'mae-lang';
const dictionaries: Record<Lang, Dictionary> = { 'pt-BR': ptBR, 'en-US': enUS };

function readInitialLang(): Lang {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'pt-BR' || stored === 'en-US') return stored;
  } catch {
    // localStorage indisponivel: usa o idioma padrao
  }
  return 'pt-BR';
}

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Dictionary;
}

const I18nContext = createContext<I18nValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // sem persistencia: a troca continua valendo na sessao atual
    }
  }, []);

  const value = useMemo<I18nValue>(() => ({ lang, setLang, t: dictionaries[lang] }), [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n precisa estar dentro de <I18nProvider>.');
  }
  return ctx;
}

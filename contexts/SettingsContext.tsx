import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AppLanguage, ThemeSettings } from '@/types';
import {
  defaultThemeSettings,
  loadLanguage,
  loadThemeSettings,
  saveLanguage,
  saveThemeSettings,
} from '@/lib/storage';
import { resolveInitialLanguage, setI18nLocale } from '@/i18n';

type SettingsContextValue = {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  theme: ThemeSettings;
  setBackgroundPhoto: (uri: string | null) => void;
  setBlurEnabled: (enabled: boolean) => void;
  ready: boolean;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [theme, setTheme] = useState<ThemeSettings>(defaultThemeSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const [savedLang, savedTheme] = await Promise.all([loadLanguage(), loadThemeSettings()]);
      const resolved = resolveInitialLanguage(savedLang);
      setLanguageState(resolved);
      setI18nLocale(resolved);
      setTheme(savedTheme);
      setReady(true);
    })();
  }, []);

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    setI18nLocale(lang);
    void saveLanguage(lang);
  };

  const setBackgroundPhoto = (uri: string | null) => {
    setTheme((prev) => {
      const next = { ...prev, backgroundPhotoUri: uri };
      void saveThemeSettings(next);
      return next;
    });
  };

  const setBlurEnabled = (enabled: boolean) => {
    setTheme((prev) => {
      const next = { ...prev, blurEnabled: enabled };
      void saveThemeSettings(next);
      return next;
    });
  };

  const value = useMemo(
    () => ({ language, setLanguage, theme, setBackgroundPhoto, setBlurEnabled, ready }),
    [language, theme, ready]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}

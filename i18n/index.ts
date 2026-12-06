import { I18n } from 'i18n-js';
import * as Localization from 'expo-localization';
import { translations } from './translations';
import type { AppLanguage } from '@/types';

const i18n = new I18n(translations);

i18n.enableFallback = true;

export function resolveInitialLanguage(saved: AppLanguage | null): AppLanguage {
  if (saved === 'en' || saved === 'id') return saved;
  const code = Localization.getLocales()[0]?.languageCode;
  return code === 'id' ? 'id' : 'en';
}

export function setI18nLocale(lang: AppLanguage) {
  i18n.locale = lang;
}

export function t(key: string, options?: Record<string, unknown>): string {
  return i18n.t(key, options);
}

export { i18n };

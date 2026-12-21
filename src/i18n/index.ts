import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en'
import ja from './ja'
import zhCN from './zh-CN'
import zhTW from './zh-TW'

export type AppLanguage = 'zh-TW' | 'zh-CN' | 'en' | 'ja'

const LANGUAGES: AppLanguage[] = ['zh-TW', 'zh-CN', 'en', 'ja']

const STORAGE_KEY = 'joysnap-language'

const DOCUMENT_LANGUAGES: Record<AppLanguage, string> = {
  'zh-TW': 'zh-Hant',
  'zh-CN': 'zh-Hans',
  en: 'en',
  ja: 'ja'
}

function normalizeLanguage(value: string | null): AppLanguage | null {
  return LANGUAGES.includes(value as AppLanguage) ? (value as AppLanguage) : null
}

export function getStoredLanguage(): AppLanguage {
  return normalizeLanguage(localStorage.getItem(STORAGE_KEY)) ?? 'zh-TW'
}

function applyDocumentLanguage(language: AppLanguage): void {
  document.documentElement.lang = DOCUMENT_LANGUAGES[language]
}

applyDocumentLanguage(getStoredLanguage())

void i18n.use(initReactI18next).init({
  resources: {
    'zh-TW': { translation: zhTW },
    'zh-CN': { translation: zhCN },
    en: { translation: en },
    ja: { translation: ja }
  },
  lng: getStoredLanguage(),
  fallbackLng: 'zh-TW',
  interpolation: { escapeValue: false },
  returnNull: false
})

export function setLanguage(language: AppLanguage): void {
  localStorage.setItem(STORAGE_KEY, language)
  applyDocumentLanguage(language)
  void i18n.changeLanguage(language)
  window.joysnap?.setLanguage?.(language)
}

export function currentLanguage(): AppLanguage {
  return normalizeLanguage(i18n.language) ?? 'zh-TW'
}

// 讓 Electron 選單跟隨介面語言
window.joysnap?.setLanguage?.(getStoredLanguage())

export default i18n

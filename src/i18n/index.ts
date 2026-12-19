import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en'
import zhTW from './zh-TW'

export type AppLanguage = 'zh-TW' | 'en'

const STORAGE_KEY = 'joysnap-language'

export function getStoredLanguage(): AppLanguage {
  return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'zh-TW'
}

function applyDocumentLanguage(language: AppLanguage): void {
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-Hant'
}

applyDocumentLanguage(getStoredLanguage())

void i18n.use(initReactI18next).init({
  resources: {
    'zh-TW': { translation: zhTW },
    en: { translation: en }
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
  return i18n.language === 'en' ? 'en' : 'zh-TW'
}

// 讓 Electron 選單跟隨介面語言
window.joysnap?.setLanguage?.(getStoredLanguage())

export default i18n

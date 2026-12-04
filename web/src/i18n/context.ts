import { createContext, useContext } from 'react'
import type { TranslationKey } from './ru'

/** Коды по ISO 639-1: казахский это `kk` (не `kz`), так нужно атрибуту lang и Intl. */
export type Lang = 'ru' | 'kk' | 'en'
export const LANGS: Lang[] = ['ru', 'kk', 'en']

export interface I18n {
  lang: Lang
  setLang: (l: Lang) => void
  /** Перевод по ключу. `{name}` в тексте заменяется значением из params. */
  t: (key: TranslationKey, params?: Record<string, string | number>) => string
}

export const I18nContext = createContext<I18n | null>(null)

export function useI18n(): I18n {
  const v = useContext(I18nContext)
  if (!v) throw new Error('useI18n должен вызываться внутри I18nProvider')
  return v
}

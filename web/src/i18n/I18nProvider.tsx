import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { I18nContext, type I18n, type Lang } from './context'
import { en } from './en'
import { kk } from './kk'
import { ru, type TranslationKey } from './ru'

const dictionaries: Record<Lang, Record<TranslationKey, string>> = { ru, kk, en }
const STORAGE_KEY = 'lang'

function detectLang(): Lang {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'ru' || saved === 'kk' || saved === 'en') return saved
  const nav = navigator.language.toLowerCase()
  if (nav.startsWith('kk')) return 'kk'
  if (nav.startsWith('en')) return 'en'
  return 'ru'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(STORAGE_KEY, l)
    setLangState(l)
  }, [])

  const t = useCallback<I18n['t']>(
    (key, params) => {
      const text = dictionaries[lang][key] ?? ru[key]
      if (!params) return text
      return text.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`))
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

import { useI18n } from '../i18n'

const LOCALES = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' } as const

/** Короткая дата на языке интерфейса: «2 дек.», «2 Dec». */
export function useFormatDate(): (iso: string) => string {
  const { lang } = useI18n()
  return (iso) =>
    new Date(iso).toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'short' })
}

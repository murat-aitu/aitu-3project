import { useI18n } from '../i18n'

const LOCALES = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' } as const

/** Короткая дата на языке интерфейса: «2 дек.», «2 Dec». */
export function useFormatDate(): (iso: string) => string {
  const { lang } = useI18n()
  return (iso) =>
    new Date(iso).toLocaleDateString(LOCALES[lang], { day: 'numeric', month: 'short' })
}

/** Точные дата и время для событий, где важен момент: «07.12.2026» и «14:35» отдельно, чтобы вставить в фразу. */
export function useFormatMoment(): (iso: string) => { date: string; time: string } {
  const { lang } = useI18n()
  return (iso) => {
    const d = new Date(iso)
    return {
      date: d.toLocaleDateString(LOCALES[lang], { day: '2-digit', month: '2-digit', year: 'numeric' }),
      time: d.toLocaleTimeString(LOCALES[lang], { hour: '2-digit', minute: '2-digit', hour12: false }),
    }
  }
}

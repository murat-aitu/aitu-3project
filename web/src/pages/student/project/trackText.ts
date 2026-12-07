import type { TranslationKey } from '../../../i18n/ru'

/** Ключ словаря для текста задания: `IDEA.1` → `track.IDEA.1`. */
export const itemLabel = (key: string) => `track.${key}` as TranslationKey

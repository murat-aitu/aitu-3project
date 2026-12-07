import type { TranslationKey } from '../../../i18n/ru'

/** Ключ словаря для текста задания: `IDEA.1` → `track.IDEA.1`. */
export const itemLabel = (key: string) => `track.${key}` as TranslationKey

/** Размер файла для людей: «240 КБ», «1,2 МБ». */
export function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} КБ`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} МБ`
}

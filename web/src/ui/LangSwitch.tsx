import { LANGS, useI18n, type Lang } from '../i18n'
import styles from './LangSwitch.module.css'

const LABELS: Record<Lang, string> = { ru: 'RU', kk: 'KZ', en: 'EN' }
/** Полные названия для скринридеров (каждое на своём языке). */
const NAMES: Record<Lang, string> = { ru: 'Русский', kk: 'Қазақша', en: 'English' }

/** Переключатель языка: три положения, ползунок плавно переезжает на выбранный язык. */
export function LangSwitch() {
  const { lang, setLang, t } = useI18n()
  const index = LANGS.indexOf(lang)

  return (
    <div role="group" aria-label={t('lang.label')} className={styles.switch}>
      <span
        className={styles.thumb}
        style={{ transform: `translateX(${index * 100}%)` }}
        aria-hidden="true"
      />
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          className={styles.option}
          aria-pressed={l === lang}
          aria-label={NAMES[l]}
          lang={l}
          onClick={() => setLang(l)}
        >
          {LABELS[l]}
        </button>
      ))}
    </div>
  )
}

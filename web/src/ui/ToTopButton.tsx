import { useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import styles from './ToTopButton.module.css'

/** Круглая кнопка «Наверх» справа внизу: появляется, когда страница прокручена больше чем на экран. */
export function ToTopButton() {
  const { t } = useI18n()
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight * 0.8)
    // Первое чтение прокрутки заставляет браузер сразу пересчитать раскладку всего экрана:
    // откладываем его на кадр после показа, иначе открытие проекта на телефоне подвисает
    const first = requestAnimationFrame(update)
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      cancelAnimationFrame(first)
      window.removeEventListener('scroll', update)
    }
  }, [])

  const up = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <button
      type="button"
      className={shown ? `${styles.btn} ${styles.shown}` : styles.btn}
      onClick={up}
      aria-label={t('project.toTop')}
      title={t('project.toTop')}
      tabIndex={shown ? 0 : -1}
      data-noprint
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5M6 11l6-6 6 6" />
      </svg>
    </button>
  )
}
